// Whale rigs (video 03): a sperm whale (box head, narrow underslung jaw) and a humpback (long white flippers, huge
// pleated jaw). Same rules as every rig body: hulls of balls, brush strokes, keys prefixed so flashes can recolour.
// Local frame: x along the body (snout at 0, tail at -16), y up the back, z to the whale's right.
import {Ball, V, add, cross, mul, norm, rotAxis, sub} from '../../lib/rig/core';
import {INK, Part, Scene} from '../../lib/rig/Draw';

export type Whale = {
  kind: 'sperm' | 'hump';
  pos: V; // snout tip
  fwd: V; // heading
  up: V; // roughly the back direction
  jaw: number; // 0 shut .. 1 wide open
  tail: number; // tail phase (radians), drives the body wave and the fluke beat
  lid?: number; // 0..1 lowered lids (unimpressed)
  look?: V; // world point the eye looks at
};

const SPERM = {body: '#4a5866', belly: '#8a96a1', scar: '#c9d1d8'};
const HUMP = {body: '#2b3440', belly: '#dfe6ea', scar: '#9aa7b3'};

export const whaleFrame = (w: Whale) => {
  const fwd = norm(w.fwd);
  const side = norm(cross(fwd, w.up));
  const up = norm(cross(side, fwd));
  // vertical body wave, growing toward the tail
  const wave = (x: number) => Math.sin(w.tail + x * 0.22) * 0.07 * Math.max(0, -x - 5);
  const P = (x: number, y: number, z: number): V => add(w.pos, add(mul(fwd, x), add(mul(up, y + wave(x)), mul(side, z))));
  return {fwd, side, up, P};
};

// the mouth opening for placing things inside it (a point a little behind the teeth)
export const mouthPoint = (w: Whale): V => {
  const {P} = whaleFrame(w);
  return w.kind === 'sperm' ? P(-2.2, -1.9, 0) : P(-2.2, -0.9, 0);
};

export const drawWhale = (sc: Scene, key: string, w: Whale, f: number) => {
  const C = w.kind === 'sperm' ? SPERM : HUMP;
  const {fwd, side, up, P} = whaleFrame(w);
  const B = (x: number, y: number, z: number, r: number): Ball => ({p: P(x, y, z), r});
  const zc = sc.v.cam(P(-5, 0, 0))[2];
  const sperm = w.kind === 'sperm';
  const head: Ball[] = sperm
    ? [B(-1.2, 0.55, 0, 1.3), B(-1.2, -0.55, 0, 1.25), B(-5, 0.8, 0, 1.9), B(-5, -0.5, 0, 1.8)]
    : [B(-0.9, 0.1, 0, 0.75), B(-3.4, 0.35, 0, 1.55)];
  const body: Ball[] = sperm
    ? [B(-5.5, 0.2, 0, 2.0), B(-8, 0.3, 0, 2.0), B(-10.5, 0, 0, 1.4), B(-13, -0.1, 0, 0.8), B(-14.8, 0, 0, 0.4)]
    : [B(-3.4, 0.2, 0, 1.6), B(-6.2, 0.4, 0, 2.1), B(-9.5, 0.2, 0, 1.7), B(-12.5, 0, 0, 0.9), B(-14.5, 0, 0, 0.42)];
  sc.group(`${key}-body`, [{balls: [...head, ...body], fill: C.body, wMul: 1.4}], {merged: true});
  // dorsal hump
  sc.group(`${key}-hump`, [{balls: [B(sperm ? -10 : -10.5, sperm ? 1.4 : 1.65, 0, 0.35), B(sperm ? -11 : -11.2, 1.0, 0, 0.5)], fill: C.body}], {z: zc + 0.4});
  // flukes (horizontal), beating with the tail
  const beat = Math.sin(w.tail) * 0.6;
  for (const sg of [-1, 1]) {
    sc.group(`${key}-fluke${sg}`, [{balls: [B(-15.1, beat * 0.6, 0, 0.35), B(-16.1, beat + 0.1, 1.7 * sg, 0.3), B(-16.5, beat, 0.9 * sg, 0.38)], fill: C.body}], {merged: true});
  }
  // flippers
  for (const sg of [-1, 1]) {
    const near = sc.facing(P(-5.5, -1, 1.6 * sg), mul(side, sg), -0.1);
    const parts: Part[] = sperm
      ? [{balls: [B(-5.4, -1.3, 1.5 * sg, 0.4), B(-6.6, -1.9, 2.3 * sg, 0.26)], fill: C.body}]
      : [{balls: [B(-4.6, -0.9, 1.6 * sg, 0.5), B(-7.2, -1.9, 3.3 * sg, 0.42), B(-9.4, -2.6, 4.6 * sg, 0.26)], fill: C.belly}];
    sc.group(`${key}-flip${sg}`, parts, {merged: true, z: near ? sc.v.cam(P(-6, -1.6, 2 * sg))[2] : zc + 2});
  }
  // the lower jaw swings down about its hinge
  const hinge = sperm ? P(-4.6, -1.6, 0) : P(-4.4, -0.9, 0);
  const restTip = sperm ? P(-0.9, -1.75, 0) : P(-0.5, -0.65, 0);
  const tip = add(hinge, rotAxis(sub(restTip, hinge), side, -w.jaw * (sperm ? 72 : 48)));
  const jm = (t: number): V => add(hinge, mul(sub(tip, hinge), t));
  const jz = sc.v.cam(jm(0.5))[2];
  if (w.jaw > 0.04) {
    const snoutLow = sperm ? P(-1.0, -1.45, 0) : P(-0.6, -0.4, 0);
    const inner = sperm ? 0.7 : 1.1;
    sc.group(`${key}-mouth`, [{balls: [{p: hinge, r: inner}, {p: snoutLow, r: 0.45}, {p: jm(0.92), r: 0.35}, {p: jm(0.5), r: inner * 0.9}], fill: '#6e1f33', ink: '#2a0c14'}], {z: Math.min(jz, zc) - (sperm ? 1.0 : 1.6)});
  }
  const jawParts: Part[] = sperm
    ? [{balls: [{p: hinge, r: 0.5}, {p: jm(0.5), r: 0.4}, {p: tip, r: 0.27}], fill: C.belly}]
    : [{balls: [{p: hinge, r: 1.2}, {p: jm(0.5), r: 1.0}, {p: tip, r: 0.55}], fill: C.body}];
  if (sperm && w.jaw > 0.12) {
    // a row of peg teeth along the top of the jaw
    const jawUp = rotAxis(up, side, -w.jaw * 72);
    for (let k = 0; k < 7; k++) {
      const b = jm(0.25 + k * 0.1);
      jawParts.push({line: [add(b, mul(jawUp, 0.25)), add(b, mul(jawUp, 0.55))], w: 0.13, taper: true, c: '#fffdf4'});
    }
  }
  if (!sperm && sc.facing(jm(0.5), mul(up, -1), -0.4)) {
    // throat pleats
    for (let k = -2; k <= 2; k++) jawParts.push({line: [add(jm(0.15), mul(side, k * 0.35)), add(jm(0.85), mul(side, k * 0.2))], w: 0.06, taper: true, c: C.belly});
  }
  sc.group(`${key}-jaw`, jawParts, {merged: true, z: Math.min(jz, zc) - (sperm ? 1.2 : 1.8)});
  // scars / knobs on the near side of the head
  for (const sg of [-1, 1]) {
    if (!sc.facing(P(-3, 0.6, 1.7 * sg), mul(side, sg), 0)) continue;
    const s: Part[] = [];
    if (sperm) {
      for (let k = 0; k < 3; k++) s.push({line: [P(-1.8 - k * 1.1, 1.1 - k * 0.15, 1.42 * sg), P(-2.6 - k * 1.1, 0.4 - k * 0.2, 1.5 * sg)], w: 0.09, taper: true, c: C.scar});
      for (let k = 0; k < 4; k++) s.push({line: [P(-8 - k * 1.2, 1.2, 1.55 * sg), P(-8.4 - k * 1.2, 0.2, 1.75 * sg)], w: 0.07, taper: true, c: '#3a4652'});
    } else {
      for (let k = 0; k < 4; k++) s.push({balls: [B(-0.8 - k * 0.8, 0.75, (0.25 + k * 0.08) * sg, 0.12)], fill: C.scar, wMul: 0.5});
    }
    sc.group(`${key}-marks${sg}`, s, {z: zc - 2.2});
  }
  // the eye: small and low on the head, a big white for reading, lid lowered when unimpressed
  for (const sg of [-1, 1]) {
    const n = mul(side, sg);
    const ec = sperm ? P(-4.9, -0.95, 1.75 * sg) : P(-3.9, -0.45, 1.5 * sg);
    if (!sc.facing(ec, n, -0.05)) continue;
    const ez = sc.v.cam(ec)[2];
    const er = 0.34;
    const lookDir = w.look ? norm(sub(w.look, ec)) : fwd;
    const po = mul(norm(add(lookDir, mul(n, 0.4))), er * 0.55);
    const parts: Part[] = [{balls: [{p: ec, r: er}], fill: '#fffdf4'}, {balls: [{p: add(ec, po), r: 0.13}], fill: INK, ink: null}];
    if (w.lid) parts.push({balls: [{p: add(ec, mul(up, er * (2.05 - w.lid))), r: er * 1.05}], fill: C.body, clip: [{p: ec, r: er}], wMul: 0.8});
    sc.group(`${key}-eye${sg}`, parts, {z: ez - 1.5});
  }
  void f;
};
