import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Mesh, MeshBasicMaterial, BoxGeometry, Scene, type Object3D } from 'three/webgpu';
import { shareShaders, type Builder } from '../../../src/land/render/share';
import { compileInTurn } from '../../../src/land/render/compile';

/** A stand-in for three's shader writer: it numbers each list with a serial number of its own, as r186 does. */
const writer = (serial: number): Builder => ({ getUniformBufferLimit: () => 65536, getUniformFromNode: (_n, type, _s, name) => ({ name: name || (type === 'buffer' ? `NodeBuffer_${serial++}` : 'nodeUniform3') }) });

describe('sharing shaders', () => {
  it('names the lists the same in every shader', () => {
    const names = [900, 5000].map((n) => { const b = writer(n), bones = {}, more = {}; shareShaders(b, { object: {} }); return [bones, more, bones].map((x) => b.getUniformFromNode(x, 'buffer', 'vertex').name); });
    expect(names[0]).toEqual(['NodeBuffer_0', 'NodeBuffer_1', 'NodeBuffer_0']);
    expect(names[1]).toEqual(names[0]);
  });
  it('leaves names that were asked for, and everything that is not a list', () => {
    const b = writer(1); shareShaders(b, {});
    expect(b.getUniformFromNode({}, 'buffer', 'vertex', 'mine').name).toBe('mine');
    expect(b.getUniformFromNode({}, 'float', 'vertex').name).toBe('nodeUniform3');
  });
  it('feeds copies in as vertex data, and nothing else', () => {
    const copies = writer(1), one = writer(1);
    shareShaders(copies, { object: { isInstancedMesh: true } }); shareShaders(one, { object: {} });
    expect(copies.getUniformBufferLimit()).toBe(0);
    expect(one.getUniformBufferLimit()).toBe(65536);
  });
});

describe('compiling in turn', () => {
  it('does every different thing once, never more at a time than asked, and the whole scene last', async () => {
    const scene = new Scene(), things = Array.from({ length: 9 }, () => new Mesh(new BoxGeometry(), new MeshBasicMaterial()));
    scene.add(...things, new Mesh(things[0].geometry, things[0].material));
    const asked: Object3D[] = []; let now = 0, most = 0;
    await compileInTurn({ async compileAsync(o) { asked.push(o); most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, 1)); now--; } }, scene, new PerspectiveCamera(), scene, 4);
    expect(asked).toEqual([...things, scene]);
    expect(most).toBe(4);
  });
});
