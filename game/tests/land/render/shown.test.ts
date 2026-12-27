import { describe, expect, it } from 'vitest';
import { Group, Object3D } from 'three/webgpu';
import { placeShown } from '../../../src/land/render/shown';

describe('placeShown', () => {
  it('puts what shows where three would', () => {
    const a = new Group(), b = new Group(), c = new Object3D();
    a.position.set(1, 2, 3); a.rotation.y = 0.7; b.scale.setScalar(2); b.position.x = 4; c.position.z = 5;
    a.add(b); b.add(c);
    placeShown(a);
    const mine = c.matrixWorld.toArray();
    a.updateMatrixWorld(true);
    mine.forEach((n, i) => expect(n).toBeCloseTo(c.matrixWorld.elements[i], 9));
  });

  it('skips what is hidden, and has it right the first time it shows', () => {
    const a = new Group(), b = new Group(), c = new Object3D();
    a.add(b); b.add(c); b.visible = false;
    a.position.x = 3; c.position.y = 2;
    placeShown(a);
    expect(c.matrixWorld.elements[12]).toBe(0);
    b.visible = true;
    placeShown(a);
    expect([c.matrixWorld.elements[12], c.matrixWorld.elements[13]]).toEqual([3, 2]);
  });
});
