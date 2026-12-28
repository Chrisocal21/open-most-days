// Adds the sitting move to the farmhand that is already in the game. Needs nothing but node.
// node tools/farmhand/sit.mjs <folder of Meshy downloads> game/public/assets/farmhand/farmhand.glb
import fs from 'node:fs';
const [, , from, to] = process.argv, KEYS = 10; // keys a second: he barely moves
const open = (f) => { const b = fs.readFileSync(f), n = b.readUInt32LE(12); return { j: JSON.parse(b.subarray(20, 20 + n)), bin: Buffer.from(b.subarray(28 + n)) }; };
const src = open(`${from}/farmhand11.glb`), out = open(to), a = src.j.animations[0];
const read = (i) => { const c = src.j.accessors[i], v = src.j.bufferViews[c.bufferView], n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[c.type]; if (c.componentType !== 5126 || v.byteStride) throw new Error('not plain floats'); const at = (v.byteOffset ?? 0) + (c.byteOffset ?? 0); return Array.from({ length: c.count }, (_, k) => Array.from({ length: n }, (_, q) => src.bin.readFloatLE(at + (k * n + q) * 4))); };
if (out.j.animations.some((q) => q.name === 'sit')) throw new Error('he can sit already');
const chunks = [out.bin]; let end = out.bin.length;
const add = (rows, type, short) => { // floats, or whole numbers of 1/32767 for turns
  const flat = rows.flat(), b = Buffer.alloc(Math.ceil((flat.length * (short ? 2 : 4)) / 4) * 4); flat.forEach((v, i) => (short ? b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2) : b.writeFloatLE(v, i * 4)));
  out.j.bufferViews.push({ buffer: 0, byteOffset: end, byteLength: b.length }); chunks.push(b); end += b.length;
  const acc = { bufferView: out.j.bufferViews.length - 1, componentType: short ? 5122 : 5126, count: rows.length, type }; if (short) acc.normalized = true; if (type === 'SCALAR') { acc.min = [Math.min(...flat)]; acc.max = [Math.max(...flat)]; }
  out.j.accessors.push(acc); return out.j.accessors.length - 1;
};
const long = Math.max(...a.samplers.map((s) => read(s.input).at(-1)[0])), n = Math.round(long * KEYS) + 1, times = Array.from({ length: n }, (_, i) => [(i / (n - 1)) * long]);
let every = null, still = null; const made = { name: 'sit', channels: [], samplers: [] };
for (const c of a.channels) {
  const { path } = c.target, name = src.j.nodes[c.target.node].name, node = out.j.nodes.findIndex((q) => q.name === name); if (path === 'scale' || node < 0) continue;
  if (path === 'translation' && !name.endsWith('Hips')) continue;
  const s = a.samplers[c.sampler], T = read(s.input).map((v) => v[0]), V = read(s.output), turn = path === 'rotation';
  let rows = times.map(([t]) => { let i = 1; while (i < T.length - 1 && T[i] < t) i++; const k = T.length < 2 ? 0 : Math.max(0, Math.min(1, (t - T[i - 1]) / (T[i] - T[i - 1]))), p = V[Math.max(0, i - 1)], q = V[Math.min(i, V.length - 1)], w = turn && p.reduce((m, v, x) => m + v * q[x], 0) < 0 ? -1 : 1, r = p.map((v, x) => v + (q[x] * w - v) * k), l = turn ? Math.hypot(...r) : 1; return r.map((v) => v / l); });
  if (turn) for (let i = 1; i < rows.length; i++) if (rows[i].reduce((m, v, x) => m + v * rows[i - 1][x], 0) < 0) rows[i] = rows[i].map((v) => -v);
  if (!turn) { const side = rows.reduce((m, r) => m + r[0], 0) / rows.length; rows = rows.map(([x, y, z]) => [x - side, y, z]); } // the chair stood a little to his left: sit him straight behind where he stood
  const flat = rows.every((r) => r.every((v, x) => Math.abs(v - rows[0][x]) < 1e-4)); if (flat) rows = [rows[0]];
  made.samplers.push({ input: flat ? (still ??= add([[0]], 'SCALAR')) : (every ??= add(times, 'SCALAR')), output: add(rows, turn ? 'VEC4' : 'VEC3', turn), interpolation: 'LINEAR' });
  made.channels.push({ sampler: made.samplers.length - 1, target: { node, path } });
}
out.j.animations.push(made); out.j.buffers[0].byteLength = end;
let text = Buffer.from(JSON.stringify(out.j)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + end, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16); mid.writeUInt32LE(end, 0); mid.write('BIN\0', 4);
fs.writeFileSync(to, Buffer.concat([head, text, mid, ...chunks])); console.log(made.channels.length, 'channels,', n, 'keys,', 28 + text.length + end, 'bytes');
