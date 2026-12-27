/** Puts finished H.264 pictures and AAC sound into one MP4 file, with its table of contents first so a web page can start playing it before it has all arrived. */
export type Packet = { data: Uint8Array<ArrayBuffer>; key: boolean; /** How long it lasts, in its track's own ticks. */ ticks: number };
export type Track = { kind: 'video' | 'audio'; /** Ticks a second. */ rate: number; /** The decoder's setup, as the encoder gave it. */ setup: Uint8Array<ArrayBuffer>; packets: Packet[] };

type Bytes = Uint8Array<ArrayBuffer>;
const join = (parts: Bytes[]): Bytes => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const u8 = (...n: number[]): Bytes => new Uint8Array(n), u16 = (...n: number[]): Bytes => u8(...n.flatMap((v) => [(v >> 8) & 255, v & 255])), u32 = (...n: number[]): Bytes => u8(...n.flatMap((v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255])), text = (s: string): Bytes => u8(...[...s].map((c) => c.charCodeAt(0)));
const box = (name: string, ...parts: Bytes[]): Bytes => { const body = join(parts); return join([u32(body.length + 8), text(name), body]); };
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), LANGUAGE = 0x55c4; // undetermined
const PER_CHUNK = 15;

export function writeMp4(width: number, height: number, tracks: Track[]): Bytes {
  const chunks = tracks.map((t) => { const out: Packet[][] = []; for (let i = 0; i < t.packets.length; i += PER_CHUNK) out.push(t.packets.slice(i, i + PER_CHUNK)); return out; });
  // the chunks of both tracks take turns in the file, in the order they are played
  const order: { track: number; n: number; when: number }[] = [];
  chunks.forEach((list, track) => { let ticks = 0; list.forEach((c, n) => { order.push({ track, n, when: ticks / tracks[track].rate }); ticks += c.reduce((s, p) => s + p.ticks, 0); }); });
  order.sort((a, b) => a.when - b.when);
  const size = (c: Packet[]) => c.reduce((s, p) => s + p.data.length, 0), ftyp = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
  const moov = (start: number) => {
    const at = chunks.map((c) => new Array<number>(c.length)); let pos = start;
    for (const o of order) { at[o.track][o.n] = pos; pos += size(chunks[o.track][o.n]); }
    const seconds = tracks.map((t) => t.packets.reduce((s, p) => s + p.ticks, 0) / t.rate), long = Math.round(Math.max(...seconds) * 1000);
    return box('moov', box('mvhd', u32(0, 0, 0, 1000, long, 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, tracks.length + 1)), ...tracks.map((t, i) => {
      const video = t.kind === 'video', runs: [number, number][] = [];
      for (const p of t.packets) { const last = runs.at(-1); if (last && last[1] === p.ticks) last[0]++; else runs.push([1, p.ticks]); }
      const setup = video
        ? box('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(width, height), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box('avcC', t.setup), box('colr', text('nclx'), u16(1, 1, 1), u8(0)))
        : box('mp4a', u32(0), u16(0, 1), u32(0, 0), u16(2, 16, 0, 0), u32(t.rate * 65536), esds(t.setup));
      const lastChunk = chunks[i].at(-1)!.length, whole = chunks[i].length;
      const stbl = box('stbl', box('stsd', u32(0, 1), setup), box('stts', u32(0, runs.length, ...runs.flat())),
        ...(video ? [box('stss', u32(0, t.packets.filter((p) => p.key).length, ...t.packets.flatMap((p, k) => (p.key ? [k + 1] : []))))] : []),
        box('stsc', lastChunk === PER_CHUNK || whole === 1 ? u32(0, 1, 1, whole === 1 ? lastChunk : PER_CHUNK, 1) : u32(0, 2, 1, PER_CHUNK, 1, whole, lastChunk, 1)),
        box('stsz', u32(0, 0, t.packets.length), join(t.packets.map((p) => u32(p.data.length)))), box('stco', u32(0, at[i].length), join(at[i].map((n) => u32(n)))));
      return box('trak', box('tkhd', u32(3, 0, 0, i + 1, 0, Math.round(seconds[i] * 1000), 0, 0), u16(0, 0, video ? 0 : 0x100, 0), MATRIX, u32(video ? width * 65536 : 0, video ? height * 65536 : 0)),
        box('mdia', box('mdhd', u32(0, 0, 0, t.rate, Math.round(seconds[i] * t.rate)), u16(LANGUAGE, 0)), box('hdlr', u32(0, 0), text(video ? 'vide' : 'soun'), u32(0, 0, 0), text(video ? 'Picture\0' : 'Sound\0')),
          box('minf', video ? box('vmhd', u32(1), u16(0, 0, 0, 0)) : box('smhd', u32(0, 0)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))), stbl)));
    }));
  };
  const head = ftyp.length + moov(0).length + 8, data = order.flatMap((o) => chunks[o.track][o.n].map((p) => p.data));
  return join([ftyp, moov(head), box('mdat', ...data)]);
}
/** How AAC says what it is. */
function esds(setup: Bytes): Bytes {
  const part = (tag: number, ...p: Bytes[]) => { const body = join(p); return join([u8(tag, 0x80, 0x80, 0x80, body.length), body]); };
  return box('esds', u32(0), part(3, u16(2), u8(0), part(4, u8(0x40, 0x15, 0, 0, 0), u32(192000, 192000), part(5, setup)), part(6, u8(2))));
}
