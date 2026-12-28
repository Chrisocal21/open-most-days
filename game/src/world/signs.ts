/** Painted signs: every one shares a single sheet of lettering, and all of them are one draw. */
import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshStandardNodeMaterial, SRGBColorSpace } from 'three/webgpu';
import { texture, uv } from 'three/tsl';

export type Sign = { text: string; x: number; y: number; z: number; yaw: number; w: number; h: number; style: 'board' | 'warn' | 'depot' | 'navy' | 'paint' };
const INK: Record<Sign['style'], [string, string]> = { board: ['#cfc4ab', '#3a2c22'], warn: ['#c9691c', '#1c1712'], depot: ['#e4dcc6', '#5b2a20'], navy: ['#e4dcc6', '#263a5c'], paint: ['#b3b9ba', '#2f4468'] };

export function createSigns(signs: Sign[]): Mesh {
  const W = 1024, ROW = 96, keys = [...new Set(signs.map((s) => `${s.style}|${s.text}`))], H = 2 ** Math.ceil(Math.log2((ROW * Math.ceil(keys.length / 2)) || 1));
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!, cell = W / 2;
  canvas.width = W; canvas.height = H;
  keys.forEach((k, i) => {
    const [style, text] = k.split('|') as [Sign['style'], string], x = (i % 2) * cell, y = Math.floor(i / 2) * ROW, [back, ink] = INK[style];
    g.save(); g.beginPath(); g.rect(x, y, cell, ROW); g.clip();
    g.fillStyle = back; g.fillRect(x, y, cell, ROW);
    if (style !== 'paint') { g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, cell - 18, ROW - 18); }
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 62px ${style === 'depot' || style === 'navy' ? 'Georgia, serif' : 'Arial Narrow, Arial, sans-serif'}`;
    g.fillText(text, x + cell / 2, y + ROW / 2 + 4, cell - 48);
    // sun and weather
    for (let q = 0; q < 500; q++) { const a = Math.abs(Math.sin(q * 12.9 + i) * 43758.5) % 1, b = Math.abs(Math.sin(q * 78.2 + i) * 9631.7) % 1; g.fillStyle = q % 3 ? back : '#7d7264'; g.globalAlpha = 0.4; g.fillRect(x + a * cell, y + b * ROW, 1 + ((q * 7) % 9), 1.5); }
    g.restore();
  });
  const pos: number[] = [], nor: number[] = [], st: number[] = [], idx: number[] = [];
  for (const s of signs) {
    const i = keys.indexOf(`${s.style}|${s.text}`), u0 = (i % 2) / 2, v1 = 1 - (Math.floor(i / 2) * ROW) / H, v0 = v1 - ROW / H, c = Math.cos(s.yaw), q = Math.sin(s.yaw), n = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(s.x + (a * s.w * c) / 2 + q * 0.03, s.y + (b * s.h) / 2, s.z - (a * s.w * q) / 2 + c * 0.03);
      nor.push(q, 0, c); st.push(u0 + ((a + 1) / 2) * 0.5, b < 0 ? v0 : v1);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const geo = new BufferGeometry(), map = new CanvasTexture(canvas), mat = new MeshStandardNodeMaterial({ side: 2, roughness: 0.9, metalness: 0 });
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(st), 2));
  geo.setIndex(idx);
  map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  mat.colorNode = texture(map, uv());
  const mesh = new Mesh(geo, mat);
  mesh.name = 'signs'; mesh.receiveShadow = true;
  return mesh;
}
