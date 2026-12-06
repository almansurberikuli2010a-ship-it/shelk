// Level 3 (tower defense): living-room floor at night under snow. Cabinet left, 3 cracks right, 3 lanes between.
import * as THREE from "three";
import { M, C, box, cyl, lathe, group, empty, col, mat, TEX, archWindow, drift, candle, sphere, wallWithHoles, cabinetPlaceholder, reseed, rnd } from "./lib.js";

export const LANES = [-0.4, 0, 0.4];      // z of lanes 1..3 (1 = back, 3 = front)
const X0 = -1.75, X1 = 1.85, BACK = -1.25;

export function build() {
  reseed(31);
  const root = group("floor_night");
  root.add(box("floor", 5.2, 0.06, 3.0, mat("floor_planks", { map: TEX.planks("#4e2c18", [3, 2]) }), 0, -0.03, 0.2));

  // snow layer: bumpy white sheet, flattened and trodden along the lanes
  const geo = new THREE.PlaneGeometry(4.8, 2.6, 120, 64); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, cols = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + 0.05;
    const lane = Math.min(...LANES.map(l => Math.abs(z - l)));
    const edge = Math.min(1, Math.max(Math.abs(x) - 2.0, Math.abs(z) - 1.0, 0) * 6);
    let y = 0.02 + Math.max(0, Math.min(1, (lane - 0.14) * 12)) * 0.022 + Math.sin(x * 7 + z * 3) * 0.005 + Math.sin(x * 19 - z * 11) * 0.003 + rnd() * 0.002;
    const trod = lane < 0.13 ? 1 : lane < 0.18 ? (0.18 - lane) / 0.05 : 0;
    y = y * (1 - 0.7 * trod) - edge * 0.02;
    p.setY(i, Math.max(0.001, y));
    const c = new THREE.Color(C.snow).lerp(new THREE.Color("#7d8bb4"), trod * 0.8);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const snow = new THREE.Mesh(geo, mat("snow_layer", { map: TEX.snow([4, 3]), vertexColors: true, roughness: 0.95 })); snow.name = "snow_layer"; snow.position.set(0.05, 0, 0.05); root.add(snow);

  // back wall with the open window and the big snowdrift under it (snow source)
  const paper = mat("wall_paper", { map: TEX.wallpaper("#3d2232", "#4a2a3c") }); paper.map.repeat.set(1.5, 1.5);
  root.add(wallWithHoles("wall_back", 5.2, 2.6, 0.12, [{ x: 0.9, y: 0.75, w: 0.85, h: 1.5, arch: true }], paper, 0, 0, BACK));
  root.add(box("baseboard", 5.2, 0.12, 0.05, M.wood(), 0, 0.06, BACK + 0.025));
  root.add(archWindow("window", 0.85, 1.5, 0.9, 0.75, BACK, true));
  root.add(drift("snowdrift", 1.5, 0.3, 0.6, 0.9, 0, BACK + 0.32));
  root.add(drift("snowdrift_small", 0.6, 0.14, 0.4, 0.15, 0, BACK + 0.28));
  root.add(empty("spawn_snow", 0.9, 0.1, BACK + 0.65));

  // glass cabinet at the left, doors turned toward the lanes (person 2 owns the real cabinet)
  const cab = cabinetPlaceholder(); cab.rotation.y = Math.PI / 2; cab.position.set(X0 - 0.45, 0, 0.0); root.add(cab);
  root.add(col("col_cabinet", 0.45, 1.9, 1.1, X0 - 0.45, 0.95, 0));

  // three cracks in the floorboards at the right: mice come out here
  const dark = mat("crack_dark", { color: "#050306", roughness: 1 });
  LANES.forEach((z, i) => {
    const crack = group("crack_" + (i + 1), box("hole", 0.16, 0.02, 0.2, dark, 0, 0.002, 0),
      box("plank_up_a", 0.12, 0.015, 0.05, M.woodDark(), -0.06, 0.02, -0.11, 0.004), box("plank_up_b", 0.1, 0.015, 0.04, M.woodDark(), 0.05, 0.016, 0.12, 0.004));
    crack.children[1].rotation.z = 0.35; crack.children[2].rotation.z = -0.3;
    crack.position.set(X1 + 0.05, 0.012, z); root.add(crack);
    root.add(empty("spawn_mouse_" + (i + 1), X1, 0.02, z));
    root.add(empty("spawn_hero_lane_" + (i + 1), X0 + 0.15, 0.02, z));
    root.add(col("col_lane_" + (i + 1), X1 - X0, 0.02, 0.26, (X0 + X1) / 2, 0.01, z));
    // a candle in a brass holder in the middle of each lane; its fire never goes out
    const holder = group("candle_holder_" + (i + 1), cyl("dish", 0.06, 0.07, 0.015, M.brass(), 0, 0.008, 0, 24), cyl("cup", 0.022, 0.026, 0.035, M.brass(), 0, 0.03, 0, 16));
    holder.position.set(0, 0.012, z); root.add(holder);
    root.add(candle("light_candle_" + (i + 1), 0, 0.06, z, 0.12, 0.018));
    root.add(col("col_candle_" + (i + 1), 0.12, 0.2, 0.12, 0, 0.1, z));
    // wall cells: where a snow wall can stand (3 per lane)
    [-1.05, -0.5, 0.6].forEach((x, k) => root.add(empty(`cell_${i + 1}_${k + 1}`, x, 0.02, z)));
  });

  // a few things the night left on the floor
  for (let i = 0; i < 5; i++) root.add(sphere("walnut", 0.022, mat("walnut", { color: "#8a5a2a", roughness: 0.9 }), -1.2 + rnd() * 2.6, 0.03, (rnd() > 0.5 ? 0.62 : -0.65) + rnd() * 0.1, 10));
  root.add(lathe("bauble_fallen", [[0, 0], [0.03, 0.01], [0.04, 0.04], [0.03, 0.07], [0, 0.08]], mat("bauble_0", { color: C.red, metalness: 0.6, roughness: 0.25 }), 1.3, 0.01, 0.75, 16));
  for (let i = 0; i < 20; i++) root.add(drift("snow_clump", 0.05 + rnd() * 0.12, 0.015 + rnd() * 0.02, 0.05 + rnd() * 0.1, -2 + rnd() * 4, 0.01, (rnd() > 0.5 ? 0.6 : -0.62) + rnd() * 0.2));

  const cg = empty("cam_game", -0.1, 1.95, 2.75); cg.userData.target = [-0.1, 0.02, -0.05]; cg.userData.fov = 44; root.add(cg);
  const cs = empty("cam_side", -3.2, 0.5, 1.6); cs.userData.target = [0, 0.15, 0]; root.add(cs);
  return root;
}

const face = -Math.PI / 2;
export const cast = [
  { file: "nutcracker_v2", h: 0.25, x: X0 + 0.15, y: 0.01, z: 0, rotY: face + 0.7 },
  { file: "hussar", h: 0.2, x: -0.95, y: 0.01, z: LANES[0], rotY: 0 },
  { file: "hussar", h: 0.2, x: -0.85, y: 0.01, z: LANES[0] + 0.07, rotY: 0 },
  { file: "harlequin", h: 0.24, x: X0 + 0.3, y: 0.01, z: LANES[2] + 0.05, rotY: face + 0.6 },
  { file: "pantalone", h: 0.24, x: X0 + 0.3, y: 0.01, z: LANES[0] - 0.05, rotY: face + 0.6 },
  { file: "klarchen", h: 0.22, x: X0 + 0.05, y: 0.01, z: LANES[1] + 0.2, rotY: face },
  { file: "mouse", h: 0.2, long: true, x: 1.2, y: 0.01, z: LANES[1], rotY: Math.PI },
  { file: "mouse", h: 0.2, long: true, x: 0.5, y: 0.01, z: LANES[2], rotY: Math.PI },
  { file: "mouse_soldier", h: 0.26, long: true, x: 1.45, y: 0.01, z: LANES[0], rotY: Math.PI },
];
