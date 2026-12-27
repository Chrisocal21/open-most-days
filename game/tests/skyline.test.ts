import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { readSkyline } from '../src/land/world/skyline';

const file = readFileSync(new URL('../public/assets/mountains/utah.bin', import.meta.url));
const { geometry, half, near } = readSkyline(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const pos = geometry.getAttribute('position'), index = geometry.getIndex()!;

test('the red-rock skyline stands north of the square mile, well clear of it', () => {
  expect(half).toBeLessThan(Math.PI / 2);
  for (let i = 0; i < pos.count; i++) {
    expect(Math.hypot(pos.getX(i), pos.getZ(i))).toBeGreaterThan(near - 1);
    expect(pos.getZ(i)).toBeLessThan(0);
    expect(pos.getY(i)).toBeLessThan(1500);
  }
});

test('its triangles face up, stay in range and stay few enough for the laptop', () => {
  expect(index.count / 3).toBeLessThan(50_000);
  let down = 0;
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index.getX(t + k));
    expect(Math.max(a, b, c)).toBeLessThan(pos.count);
    const up = (pos.getZ(b) - pos.getZ(a)) * (pos.getX(c) - pos.getX(a)) - (pos.getX(b) - pos.getX(a)) * (pos.getZ(c) - pos.getZ(a));
    if (up < 0) down++;
  }
  expect(down).toBe(0);
});
