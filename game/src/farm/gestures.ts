/** Bends a body to greet: the head turns, the right arm waves, the hands move in talk. Over whatever recording is playing, and with no rules in it (those are in greet.ts). */
import { BoxGeometry, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import type { Gesture } from './greet';

export type Limbs = { head: Object3D; /** Right shoulder, elbow and hand, then the left ones. Hal, Walt and Gus have none here: their hands are part of their clothes, and a raised arm pulls the jacket out like a cape. */ arms?: [Object3D, Object3D, Object3D, Object3D, Object3D, Object3D]; /** Something is in their left hand, so they talk with the right one only. */ holds?: boolean };
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How far a head turns (radians). */
const NECK = 1.05;
const limit = (v: number, m: number) => Math.max(-m, Math.min(m, v));
export type Gestures = { /** Take our bends off again. Call before the recording moves on: it only writes what changes, so they would pile up. */ undo(): void; /** Put them on, after it. `turns`: this body may turn round where it stands. `scrolls`: looking at their phone, unless somebody greets them. */ apply(dt: number, g: Gesture, yaw: number, turns: boolean, scrolls?: boolean): void;
  /** The phone in their right hand, already on the body. Only for those with arms. */ phone: Object3D | null };
const CASE = new BoxGeometry(0.078, 0.155, 0.011), GLASS = new BoxGeometry(0.068, 0.14, 0.002).translate(0, 0, 0.0062), black = new MeshStandardNodeMaterial({ color: 0x15171a, roughness: 0.5 }), screen = new MeshBasicNodeMaterial({ color: 0x9db4cc });
const createPhone = () => { const g = new Group(); g.name = 'phone'; g.add(new Mesh(CASE, black), new Mesh(GLASS, screen)); g.visible = false; return g; };

/** The limbs of a body with Mixamo's bones. */
export const mixamo = (scene: Object3D): Limbs => {
  const b = (n: string) => { const o = scene.getObjectByName(`mixamorig${n}`); if (!o) throw new Error(`this body has no ${n}`); return o; };
  return { head: b('Head'), arms: [b('RightArm'), b('RightForeArm'), b('RightHand'), b('LeftArm'), b('LeftForeArm'), b('LeftHand')] };
};

/** `body` is what stands on the ground and faces +z. `noHead`: something else already turns the head. */
export function createGestures(body: Object3D, limbs: Limbs, noHead = false): Gestures {
  const { arms } = limbs, bones = [limbs.head, ...(arms ? [arms[0], arms[1], arms[3], arms[4]] : [])], rest = bones.map((b) => b.quaternion.clone());
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), turn = new Quaternion(), inv = new Quaternion(), facing = new Quaternion(), none = new Quaternion(), way = new Vector3();
  let time = Math.random() * 9, wave = 0, talk = 0, scroll = 0, look = 0, nod = 0, round = 0, bent = false;
  const phone = arms ? createPhone() : null; if (phone) body.add(phone);
  /** Turn a bone by `turn`, given in the world. */
  const by = (o: Object3D) => { o.parent!.getWorldQuaternion(inv); o.quaternion.premultiply(inv.clone().invert().multiply(turn).multiply(inv)); };
  /** Point a bone `k` of the way toward (x, y, z), as seen by whoever it is. */
  const aim = (o: Object3D, end: Object3D, k: number, x: number, y: number, z: number) => {
    o.updateWorldMatrix(true, true); o.getWorldPosition(a);
    end.getWorldPosition(b).sub(a).normalize();
    turn.setFromUnitVectors(b, c.set(x, y, z).applyQuaternion(facing).normalize());
    if (k < 1) turn.slerp(none, 1 - k);
    by(o);
  };
  return {
    phone,
    undo() { if (bent) bones.forEach((o, i) => o.quaternion.copy(rest[i])); },
    apply(dt, g, yaw, turns, scrolls = false) {
      time += dt;
      bones.forEach((o, i) => rest[i].copy(o.quaternion));
      const ease = (v: number, to: number, s: number) => { const n = v + (to - v) * Math.min(1, dt * s); return Math.abs(n - to) < 0.004 ? to : n; };
      const off = g.at ? wrap(Math.atan2(g.at.x - body.position.x, g.at.z - body.position.z) - yaw) : 0;
      wave = ease(wave, Number(g.wave), 6); nod = ease(nod, Number(g.nod), 6); talk = ease(talk, Number(g.speaks), 4);
      round += limit(wrap((turns && g.at ? off : 0) - round), 2.6 * dt);
      // somebody right behind them is not worth breaking a neck for
      look = ease(look, g.at && Math.abs(wrap(off - round)) < 2.1 ? limit(wrap(off - round), NECK) : 0, 5);
      body.rotation.y = yaw + round;
      scroll = ease(scroll, Number(!!phone && scrolls && !g.at), 3);
      if (phone) phone.visible = scroll > 0.35;
      bent = wave > 0 || talk > 0 || nod > 0 || scroll > 0 || look !== 0;
      if (!bent) return;
      body.updateWorldMatrix(true, false); body.getWorldQuaternion(facing);
      if (arms) {
        const [ra, rf, rh, la, lf, lh] = arms;
        if (scroll > 0) { // the phone up in front of them, and now and then a flick of the thumb that moves the whole hand a little
          const flick = Math.max(0, Math.sin(time * 1.7)) ** 12 * 0.05;
          aim(ra, rf, scroll, -0.12, -1, 0.42); aim(rf, rh, scroll, 0.42, 0.42 + flick, 0.85);
          body.worldToLocal(rh.getWorldPosition(a)); phone!.position.copy(a).add(c.set(0.045, 0.055, 0.06)); phone!.rotation.set(-0.75, Math.PI, 0, 'YXZ');
        }
        if (talk > 0) { // one hand, then the other, never still and never far from the body
          const s = Math.sin(time * 2.7), t = Math.sin(time * 1.9 + 1), r = talk * (0.55 + 0.45 * Math.sin(time * 1.1)), l = limbs.holds ? 0 : talk * (0.5 - 0.5 * Math.sin(time * 1.1));
          aim(ra, rf, r, -0.3, -1, 0.2); aim(rf, rh, r, 0.05 + s * 0.3, 0.12 + t * 0.35, 1);
          aim(la, lf, l, 0.3, -1, 0.2); aim(lf, lh, l, -0.05 + t * 0.3, 0.1 + s * 0.35, 1);
        }
        if (wave > 0) { aim(ra, rf, wave, -1, 0.12, 0.35); aim(rf, rh, wave, -0.22 + Math.sin(time * 10) * 0.42, 1, 0.22); }
      }
      if (!noHead && (look !== 0 || nod > 0)) {
        limbs.head.parent!.updateWorldMatrix(true, false);
        turn.setFromAxisAngle(way.set(0, 1, 0), look); by(limbs.head);
      }
      if (scroll > 0) { limbs.head.parent!.updateWorldMatrix(true, false); turn.setFromAxisAngle(way.set(1, 0, 0).applyQuaternion(facing), scroll * 0.42); by(limbs.head); }
      if (nod > 0) { limbs.head.parent!.updateWorldMatrix(true, false); turn.setFromAxisAngle(way.set(1, 0, 0).applyQuaternion(facing).applyAxisAngle(c.set(0, 1, 0), look), nod * (0.16 + 0.16 * Math.sin(time * 6))); by(limbs.head); }
      body.updateMatrixWorld(true);
    },
  };
}
