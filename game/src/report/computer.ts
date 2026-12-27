/** What the browser will say about the computer. Nothing about the person: no name, place, language or address. */
import type { WebGPURenderer } from 'three/webgpu';

export type Computer = Record<string, string | number | boolean | null>;
const quick = <T>(p: Promise<T> | undefined, ms = 1500): Promise<T | null> => Promise.race([(p ?? Promise.resolve(null)).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
const mb = (n: number | undefined) => (n ? Math.round(n / 1048576) : null);

type Nav = Navigator & {
  deviceMemory?: number; getBattery?: () => Promise<{ charging: boolean; level: number }>;
  userAgentData?: { brands: { brand: string; version: string }[]; getHighEntropyValues(k: string[]): Promise<Record<string, unknown>> };
};

/** The chip's everyday name. WebGPU only gives its family, so this asks the older way too. */
function fullName(): string | null {
  const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : null;
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}

export async function readComputer(renderer: WebGPURenderer | null, chip: string): Promise<Computer> {
  const nav = navigator as Nav, info = renderer?.info.memory as unknown as { total?: number; texturesSize?: number } | undefined;
  const [hints, battery, store] = await Promise.all([
    quick(nav.userAgentData?.getHighEntropyValues(['platform', 'platformVersion', 'architecture', 'fullVersionList'])), quick(nav.getBattery?.()), quick(nav.storage?.estimate()),
  ]);
  const heap = (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
  const list = (hints?.fullVersionList ?? nav.userAgentData?.brands ?? []) as { brand: string; version: string }[];
  const system = hints?.platform === 'Windows' ? `Windows ${parseInt(String(hints.platformVersion)) >= 13 ? 11 : 10}` : hints?.platform ? `${hints.platform} ${hints.platformVersion ?? ''}`.trim() : null;
  return {
    system, browser: list.filter((b) => !/not.?a.?brand/i.test(b.brand)).map((b) => `${b.brand} ${b.version}`).join(', ') || null, 'browser signature': nav.userAgent,
    'graphics chip': fullName(), 'graphics chip family': chip, 'processor cores': nav.hardwareConcurrency ?? null, 'memory (GB, rounded by the browser)': nav.deviceMemory ?? null,
    'plugged in': battery ? battery.charging : null, 'battery %': battery ? Math.round(battery.level * 100) : null,
    screen: `${screen.width} x ${screen.height}`, 'pixel ratio': devicePixelRatio, window: `${innerWidth} x ${innerHeight}`, 'full screen': !!document.fullscreenElement,
    'drawn at': renderer ? `${renderer.domElement.width} x ${renderer.domElement.height}` : null,
    'graphics memory used by the game (MB)': mb(info?.total), 'pictures in it (MB)': mb(info?.texturesSize), 'game memory (MB)': mb(heap?.usedJSHeapSize), 'game memory limit (MB)': mb(heap?.jsHeapSizeLimit),
    'space used in the browser (MB)': mb(store?.usage), 'touch screen': nav.maxTouchPoints > 0,
  };
}

/** The files the game fetched. The leaf photos are extras that are not part of the game yet, so they are always missing. */
export function readFiles(): { files: number; megabytes: number; missing: string[]; slowest: string[] } {
  const all = performance.getEntriesByType('resource') as PerformanceResourceTiming[], name = (r: PerformanceResourceTiming) => new URL(r.name, location.href).pathname;
  return {
    files: all.length, megabytes: Math.round(all.reduce((s, r) => s + r.transferSize, 0) / 104857.6) / 10,
    missing: all.filter((r) => r.responseStatus >= 400 && !/textures\/leaves\//.test(r.name)).map((r) => `${name(r)} (${r.responseStatus})`),
    slowest: [...all].sort((a, b) => b.duration - a.duration).slice(0, 5).map((r) => `${name(r)} ${(r.duration / 1000).toFixed(1)} s`),
  };
}
