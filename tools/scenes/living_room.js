// Living room, Christmas Eve (prologue 0:34-0:60 and finale). Stahlbaum house, Biedermeier.
import * as THREE from "three";
import { M, C, box, cyl, lathe, group, empty, mat, TEX, archWindow, drift, gift, fir, candle, wallWithHoles, cabinetPlaceholder, fireplace, sphere, reseed, rnd } from "./lib.js";
import { clockProp } from "./clock.js";

const W = 7.4, H = 3.2, BACK = -2.6;

export function build() {
  reseed(21);
  const root = group("living_room");
  root.add(box("floor", W, 0.06, 4.2, mat("floor_planks", { map: TEX.planks("#5e361d", [3, 3]) }), 0, -0.03, BACK + 2.1));
  const paper = mat("wall_paper", { map: TEX.wallpaper("#4a2232", "#5a2a3c", [1, 1]) });
  paper.map.repeat.set(1.5, 1.5);
  root.add(wallWithHoles("wall_back", W, H, 0.12, [{ x: -0.9, y: 0.95, w: 0.95, h: 1.75, arch: true }], paper, 0, 0, BACK));
  root.add(box("wall_left", 0.12, H, 4.2, paper, -W / 2 - 0.06, H / 2, BACK + 2.1));
  root.add(box("wall_right", 0.12, H, 4.2, paper, W / 2 + 0.06, H / 2, BACK + 2.1));
  root.add(box("ceiling_beam", W, 0.16, 0.2, M.woodDark(), 0, H - 0.08, BACK + 0.1));
  root.add(box("wainscot", W, 0.9, 0.03, M.woodDark(), 0, 0.45, BACK + 0.015));
  root.add(box("chair_rail", W, 0.05, 0.05, M.wood(), 0, 0.92, BACK + 0.03));
  root.add(box("baseboard", W, 0.12, 0.05, M.wood(), 0, 0.06, BACK + 0.03));
  root.add(box("rug", 3.4, 0.01, 2.0, mat("rug", { map: TEX.fabric(C.redD, [2, 2]), roughness: 1 }), 0.2, 0.005, BACK + 1.8, 0.004));
  root.add(box("rug_border", 3.6, 0.008, 2.2, mat("rug_border", { color: C.goldD, roughness: 1 }), 0.2, 0.002, BACK + 1.8));

  // window with snowy town (the prologue camera flies in through it)
  root.add(archWindow("window", 0.95, 1.75, -0.9, 0.95, BACK));
  const curtain = mat("curtain", { map: TEX.fabric(C.red), side: THREE.DoubleSide });
  for (const sx of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 2.4, 4, 8), curtain); const p = c.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 18) * 0.03);
    c.geometry.computeVertexNormals(); c.name = "curtain_" + (sx < 0 ? "l" : "r"); c.position.set(-0.9 + sx * 0.66, 1.75, BACK + 0.08); root.add(c);
  }
  root.add(box("curtain_rod", 1.8, 0.03, 0.03, M.brass(), -0.9, 2.96, BACK + 0.1));

  // fireplace with candles and a pine garland on the mantel
  root.add(fireplace("fireplace", 0.9, 0, BACK + 0.2));
  for (let i = 0; i < 4; i++) root.add(candle("light_candle_mantel_" + i, 0.35 + i * 0.37, 1.155, BACK + 0.22, 0.16 + (i % 2) * 0.04, 0.014));
  for (let i = 0; i < 12; i++) root.add(lathe("garland_" + i, [[0, 0], [0.05, 0.02], [0, 0.07]], mat("needles_g", { color: C.pine }), 0.18 + i * 0.13, 1.1 - Math.sin((i / 11) * Math.PI) * 0.06, BACK + 0.45, 7));
  const frame = group("painting", box("frame", 0.9, 0.7, 0.04, M.gold(), 0, 0, 0, 0.01), box("canvas", 0.78, 0.58, 0.01, mat("painting", { map: TEX.plaster("#2e3a2a") }), 0, 0, 0.022));
  frame.position.set(0.9, 1.9, BACK + 0.04); root.add(frame);

  // shared props: clock (person 1), tree and cabinet stand-ins (persons 3 and 2)
  const clock = clockProp(); clock.position.set(3.2, 0, BACK + 0.2); root.add(clock);
  const cab = cabinetPlaceholder(); cab.position.set(2.15, 0, BACK + 0.25); root.add(cab);
  const tree = fir("tree_placeholder", 2.7, -2.5, 0, BACK + 1.0); root.add(tree);
  const gifts = [["#B3262B", "#E8B04A"], ["#2F6B2A", "#F4E9CF"], ["#2b3f6e", "#E8B04A"], ["#F4E9CF", "#B3262B"], ["#6a2a5a", "#E8B04A"]];
  gifts.forEach(([a, b], i) => root.add(gift("gift_" + i, 0.22 + rnd() * 0.18, 0.14 + rnd() * 0.16, 0.2 + rnd() * 0.12, a, b, -2.9 + i * 0.32, 0, BACK + 1.55 + (i % 2) * 0.35, rnd())));

  // round table with a bowl of walnuts and the gift box the Nutcracker came in
  const table = group("table_round",
    cyl("top", 0.45, 0.45, 0.04, M.wood(), 0, 0.72, 0, 32), cyl("leg", 0.04, 0.06, 0.7, M.woodDark(), 0, 0.36, 0, 12), cyl("foot", 0.22, 0.25, 0.04, M.woodDark(), 0, 0.02, 0, 24),
    lathe("bowl", [[0, 0], [0.12, 0.01], [0.14, 0.06], [0.13, 0.065]], mat("china", { color: "#efe8da", roughness: 0.3 }), 0.15, 0.74, -0.1, 24));
  for (let i = 0; i < 7; i++) table.add(sphere("walnut", 0.022, mat("walnut", { color: "#8a5a2a", roughness: 0.9 }), 0.15 + (rnd() - 0.5) * 0.14, 0.78 + rnd() * 0.02, -0.1 + (rnd() - 0.5) * 0.14, 10));
  table.position.set(-0.5, 0, BACK + 2.4); root.add(table);
  root.add(empty("spawn_nutcracker_table", -0.65, 0.74, BACK + 2.45));

  // armchair by the fire
  const chair = group("armchair", box("seat", 0.7, 0.42, 0.65, mat("upholstery", { map: TEX.fabric("#2b3f6e") }), 0, 0.21, 0, 0.06), box("backrest", 0.7, 0.6, 0.16, mat("upholstery"), 0, 0.68, -0.25, 0.06),
    box("arm_l", 0.12, 0.26, 0.65, mat("upholstery"), -0.35, 0.52, 0, 0.05), box("arm_r", 0.12, 0.26, 0.65, mat("upholstery"), 0.35, 0.52, 0, 0.05));
  chair.position.set(1.2, 0, BACK + 2.1); chair.rotation.y = -0.6; root.add(chair);

  // cutscene cameras
  const cam = (n, p, t, fov) => { const o = empty(n, ...p); o.userData.target = t; if (fov) o.userData.fov = fov; root.add(o); };
  cam("cam_wide", [0, 1.7, 5.6], [0, 1.15, BACK + 0.6], 45);
  cam("cam_cabinet", [2.15, 1.1, BACK + 1.25], [2.15, 1.0, BACK + 0.2], 50);
  cam("cam_window", [-0.9, 1.75, BACK - 1.6], [-0.9, 1.6, BACK + 2.0], 40);
  root.add(empty("spawn_marie", -1.5, 0, BACK + 2.0));
  root.add(empty("spawn_fritz", -0.9, 0, BACK + 2.9));
  root.add(empty("spawn_mother", 1.6, 0, BACK + 2.2));
  root.add(empty("spawn_drosselmeier", 3.0, 0, BACK + 2.0));
  return root;
}

const face = -Math.PI / 2; // character files face +X; this turns them to the camera
export const cast = [
  { file: "marie", h: 1.25, x: -1.5, y: 0, z: BACK + 2.0, rotY: face + 0.4 },
  { file: "fritz", h: 1.3, x: -0.9, y: 0, z: BACK + 2.9, rotY: face - 0.3 },
  { file: "mother", h: 1.65, x: 1.4, y: 0, z: BACK + 2.3, rotY: face - 0.5 },
  { file: "drosselmeier", h: 1.7, x: 3.0, y: 0, z: BACK + 2.0, rotY: face - 0.3 },
  { file: "nutcracker_v2", h: 0.25, x: -0.65, y: 0.74, z: BACK + 2.45, rotY: face },
];
