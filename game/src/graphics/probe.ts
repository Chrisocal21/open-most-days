/** A one-second speed test of the graphics chip, run before anything loads: one job of heavy pixels and one of many triangles. */
import type { Score } from './auto';

/** What Chris's laptop manages (steps of each job per ms), so that it scores 1. Measured Dec 26, 2026. */
export const LAPTOP: Score = { pixels: 0.4, shapes: 1.4 };
const SIDE = 1024, TRIANGLES = 400_000, BUDGET = 400;
const CODE = /* wgsl */ `
struct Out { @builtin(position) p: vec4f, @location(0) c: vec2f };
@vertex fn cover(@builtin(vertex_index) i: u32) -> Out { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Out(vec4f(q * 2.0 - 1.0, 0.0, 1.0), q); }
@fragment fn heavy(v: Out) -> @location(0) vec4f {
  var a = vec3f(v.c * 7.0, 0.37); var s = 0.0;
  for (var i = 0; i < 48; i++) { a = fract(sin(a.yzx * 12.9898 + f32(i)) * 43.5453 + a.zxy); s += dot(a, vec3f(0.33)); }
  return vec4f(vec3f(s / 48.0), 1.0);
}
@vertex fn many(@builtin(vertex_index) i: u32) -> Out {
  let t = i / 3u; let k = i % 3u; let at = vec2f(f32(t % 800u), f32(t / 800u)) / vec2f(800.0, 500.0); var w = vec3f(at, f32(t));
  for (var n = 0; n < 6; n++) { w = sin(w.yzx * 1.7 + w); }
  return Out(vec4f(at * 2.0 - 1.0 + vec2f(f32(k & 1u), f32(k >> 1u)) * 0.004 + w.xy * 0.002, fract(w.z) * 0.5, 1.0), at);
}
@fragment fn plain(v: Out) -> @location(0) vec4f { return vec4f(v.c, 0.5, 1.0); }`;


export const chipName = (i: Partial<GPUAdapterInfo> | undefined) => [i?.vendor, i?.architecture, i?.description].filter(Boolean).join(' ') || 'unknown';

/** The chip the game will draw with. Asks the same way three.js does. */
export const chip = async () => (await navigator.gpu.requestAdapter({ featureLevel: 'compatibility' } as GPURequestAdapterOptions)) ?? null;

/** Never throws: a chip that cannot be tested gives `null`. */
export async function probe(adapter: GPUAdapter): Promise<Score | null> {
  let device: GPUDevice | null = null;
  try {
    device = await adapter.requestDevice();
    const d = device, module = d.createShaderModule({ code: CODE });
    const make = (vertex: string, fragment: string) => d.createRenderPipelineAsync({
      layout: 'auto', vertex: { module, entryPoint: vertex }, fragment: { module, entryPoint: fragment, targets: [{ format: 'rgba16float' }] },
      primitive: { topology: 'triangle-list' }, depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less-equal' },
    });
    const [pixels, shapes] = await Promise.all([make('cover', 'heavy'), make('many', 'plain')]);
    const size = [SIDE, SIDE], usage = GPUTextureUsage.RENDER_ATTACHMENT;
    const view = d.createTexture({ size, format: 'rgba16float', usage }).createView(), depth = d.createTexture({ size, format: 'depth24plus', usage }).createView();
    /** The most runs of a job per ms. The best try counts: chips take a moment to wake up. */
    const run = async (pipeline: GPURenderPipeline, vertices: number) => {
      let best = 0, times = 1;
      for (const start = performance.now(); performance.now() - start < BUDGET;) {
        const e = d.createCommandEncoder();
        for (let i = 0; i < times; i++) {
          const p = e.beginRenderPass({
            colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }], depthStencilAttachment: { view: depth, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' },
          });
          p.setPipeline(pipeline); p.draw(vertices); p.end();
        }
        const t = performance.now();
        d.queue.submit([e.finish()]);
        await d.queue.onSubmittedWorkDone();
        const ms = performance.now() - t;
        if (ms > 6) best = Math.max(best, times / ms); // shorter than that is mostly waiting, not work
        if (ms < 12) times = Math.min(512, times * 2);
      }
      return best;
    };
    const p = await run(pixels, 3), s = await run(shapes, TRIANGLES * 3);
    return p > 0 && s > 0 ? { pixels: p / LAPTOP.pixels, shapes: s / LAPTOP.shapes } : null;
  } catch (e) {
    console.warn('graphics: the quick test did not work', e);
    return null;
  } finally {
    device?.destroy();
  }
}
