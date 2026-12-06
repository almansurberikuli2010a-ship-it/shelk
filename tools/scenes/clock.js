// Grandfather clock prop (shared with living_room) and the "clock" location: moonlit corner, open window, snow.
import * as THREE from "three";
import { M, C, box, cyl, lathe, group, empty, mat, TEX, archWindow, drift, rnd, reseed } from "./lib.js";

// Tall carved clock, 2.15 m. Hands and pendulum have their pivots at the axle so code can rotate them.
export function clockProp() {
  const wood = M.wood(), dark = M.woodDark(), gold = M.brass();
  const g = group("clock_prop");
  g.add(box("plinth", 0.56, 0.28, 0.34, dark, 0, 0.14, 0, 0.02));
  g.add(box("plinth_trim", 0.6, 0.04, 0.38, wood, 0, 0.3, 0, 0.01));
  g.add(box("trunk", 0.44, 1.02, 0.28, wood, 0, 0.83, 0, 0.015));
  g.add(box("trunk_door", 0.3, 0.82, 0.02, dark, 0, 0.84, 0.145, 0.01));
  g.add(box("trunk_window", 0.2, 0.62, 0.01, M.glass(), 0, 0.88, 0.158));
  g.add(box("waist_trim", 0.52, 0.05, 0.34, wood, 0, 1.36, 0, 0.01));
  g.add(box("hood", 0.54, 0.56, 0.34, dark, 0, 1.66, 0, 0.02));
  g.add(cyl("hood_column_l", 0.025, 0.025, 0.5, gold, -0.24, 1.66, 0.16, 12));
  g.add(cyl("hood_column_r", 0.025, 0.025, 0.5, gold, 0.24, 1.66, 0.16, 12));
  // carved crest: broken pediment as two rounded blocks and a finial
  g.add(box("crest_l", 0.24, 0.12, 0.3, wood, -0.15, 2.0, 0, 0.04));
  g.add(box("crest_r", 0.24, 0.12, 0.3, wood, 0.15, 2.0, 0, 0.04));
  g.add(lathe("finial", [[0, 0], [0.04, 0.01], [0.05, 0.05], [0.02, 0.09], [0.035, 0.12], [0, 0.16]], gold, 0, 2.0, 0, 16));
  // dial: 0.36 m disc facing +z
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.18, 48), mat("dial", { map: TEX.dial(), roughness: 0.7 })); dial.name = "dial"; dial.position.set(0, 1.68, 0.172); g.add(dial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.012, 8, 48), gold); ring.name = "dial_ring"; ring.position.set(0, 1.68, 0.172); g.add(ring);
  const axle = new THREE.Vector3(0, 1.68, 0.18);
  // geometry shifted so the object's origin is the axle and 0 rotation = pointing at XII
  const hand = (name, len, wdt, z) => { const geo = new THREE.BoxGeometry(wdt, len, 0.004); geo.translate(0, len / 2 - 0.02, 0); const m = new THREE.Mesh(geo, M.black()); m.name = name; m.position.copy(axle).setZ(z); return m; };
  g.add(hand("clock_hand_hour", 0.1, 0.014, 0.18));
  g.add(hand("clock_hand_minute", 0.15, 0.009, 0.185));
  const cap = cyl("axle_cap", 0.012, 0.012, 0.01, gold, 0, 1.68, 0.19, 12); cap.rotation.x = Math.PI / 2; g.add(cap);
  // pendulum: pivot at the top, swings around z
  const pend = group("clock_pendulum", cyl("rod", 0.006, 0.006, 0.5, gold, 0, -0.25, 0, 8), cyl("bob", 0.07, 0.07, 0.015, gold, 0, -0.52, 0, 24));
  pend.children[1].rotation.x = Math.PI / 2;
  pend.position.set(0, 1.26, 0.1); g.add(pend);
  g.add(empty("light_clock_face", 0, 1.68, 0.4));
  return g;
}

export function build() {
  reseed(11);
  const root = group("clock");
  const W = 3.2, H = 3.2, D = 2.4;
  // corner of the living room: floor, back wall, left wall
  const floor = box("floor", W, 0.06, D, mat("floor_planks", { map: TEX.planks("#5e361d", [2, 2]) }), 0, -0.03, -D / 2 + 0.6);
  root.add(floor);
  const wall = mat("wall_paper", { map: TEX.wallpaper("#3d2232", "#4a2a3c", [3, 3]) });
  root.add(box("wall_back", W, H, 0.1, wall, 0, H / 2, -D + 0.6 - 0.05));
  root.add(box("wall_left", 0.1, H, D, wall, -W / 2 - 0.05, H / 2, -D / 2 + 0.6));
  root.add(box("wainscot", W, 0.9, 0.04, M.woodDark(), 0, 0.45, -D + 0.6 + 0.02));
  root.add(box("baseboard", W, 0.12, 0.06, M.wood(), 0, 0.06, -D + 0.6 + 0.04));
  const clock = clockProp(); clock.position.set(0.35, 0, -D + 0.6 + 0.2); root.add(clock);
  // clock shows 12:00: both hands up (rotation 0)
  // open window on the left of the back wall, snow blowing in
  const win = archWindow("window", 0.9, 1.6, -0.9, 0.95, -D + 0.6 + 0.02, true); root.add(win);
  root.add(drift("snow_floor_1", 1.3, 0.12, 0.9, -0.95, 0, -D + 1.05));
  root.add(drift("snow_floor_2", 0.6, 0.06, 0.5, -0.3, 0, -D + 1.5));
  for (let i = 0; i < 14; i++) root.add(drift("snow_clump", 0.06 + rnd() * 0.1, 0.02, 0.06 + rnd() * 0.08, -1.3 + rnd() * 1.6, 0, -1.3 + rnd() * 1.2));
  // curtain blown into the room
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.9, 6, 10), mat("curtain", { map: TEX.fabric(C.red), side: THREE.DoubleSide }));
  const p = curtain.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, Math.sin((y + 0.95) * 2.2) * 0.12 * ((0.95 - y) / 1.9) + x * 0.4); }
  curtain.geometry.computeVertexNormals(); curtain.name = "curtain_blown"; curtain.position.set(-1.5, 1.7, -D + 0.85); root.add(curtain);
  root.add(empty("light_moon", -0.9, 1.8, -D + 0.3));
  const cg = empty("cam_game", 0, 1.5, 3.9); cg.userData.target = [-0.1, 1.15, -1]; root.add(cg);
  root.add(empty("spawn_hero", 0.0, 0, 0.1));
  return root;
}

export const extras = { clock_prop: clockProp };
export const cast = [{ file: "nutcracker_v2", h: 0.25, x: 0.0, y: 0, z: 0.1 }];
