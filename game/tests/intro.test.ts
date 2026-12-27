import { expect, test } from 'vitest';
import { playsItself } from '../src/intro/intro';
import { writeMp4 } from '../trailer/mp4';

test('the trailer plays by itself once a visit, and never on a test link or for somebody who wants less movement', () => {
  expect(playsItself({ seen: false, calm: false, test: false })).toBe(true);
  for (const k of ['seen', 'calm', 'test'] as const) expect(playsItself({ seen: false, calm: false, test: false, [k]: true })).toBe(false);
});

test('the video file keeps its contents list in front, and the list points at the right bytes', () => {
  const bit = (n: number, size: number) => new Uint8Array(size).fill(n), file = writeMp4(640, 360, [
    { kind: 'video', rate: 30, setup: bit(1, 9), packets: Array.from({ length: 32 }, (_, i) => ({ data: bit(i + 1, 50 + i), key: i % 30 === 0, ticks: 1 })) },
    { kind: 'audio', rate: 48000, setup: bit(2, 2), packets: Array.from({ length: 50 }, (_, i) => ({ data: bit(i + 100, 20), key: true, ticks: 1024 })) },
  ]), view = new DataView(file.buffer), name = (at: number) => String.fromCharCode(...file.subarray(at, at + 4));
  const tops: string[] = []; for (let at = 0; at < file.length; at += view.getUint32(at)) tops.push(name(at + 4));
  expect(tops).toEqual(['ftyp', 'moov', 'mdat']);
  const lists: number[] = []; for (let at = 0; at < file.length - 4; at++) if (name(at) === 'stco') lists.push(at);
  // chunks of 15: the first of each starts with the packet it should
  expect([0, 1, 2].map((i) => file[view.getUint32(lists[0] + 12 + i * 4)])).toEqual([1, 16, 31]);
  expect([0, 1, 2, 3].map((i) => file[view.getUint32(lists[1] + 12 + i * 4)])).toEqual([100, 115, 130, 145]);
});
