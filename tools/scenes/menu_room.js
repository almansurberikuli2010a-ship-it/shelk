// Main menu: room at night, window with snowy town, candle on the table, bookshelf with the 5 menu books.
// Each menu book is book_<id>; its cover is book_<id>_cover with the pivot on the spine (rotate around y to open).
import * as THREE from "three";
import { M, C, box, cyl, group, empty, mat, TEX, archWindow, candle, wallWithHoles, reseed, rnd } from "./lib.js";

export const BOOKS = [
  ["play", C.red, 0.1], ["records", C.pine, 0.075], ["settings", "#2b3f6e", 0.08], ["controls", "#7a4a2c", 0.075], ["exit", "#4a2a48", 0.07],
];
const SHELF_Y = 1.2, BACK = -0.6;

// book standing on its tail: spine faces +z, front cover is the +x side, pages toward -z
function book(id, color, t, h = 0.42, w = 0.3) {
  const leather = mat("leather_" + id, { map: TEX.fabric(color), roughness: 0.55 });
  const g = group("book_" + id);
  g.add(box("pages", t - 0.008, h - 0.012, w - 0.008, mat("pages", { color: "#efe2c2", roughness: 0.9 }), 0, h / 2, -0.004));
  g.add(box("back_cover", 0.004, h, w, leather, -t / 2 + 0.002, h / 2, 0));
  g.add(box("spine", t, h, 0.006, leather, 0, h / 2, w / 2 - 0.003, 0.002));
  for (const y of [0.04, h - 0.04, h - 0.08]) g.add(box("spine_band", t + 0.002, 0.008, 0.008, M.gold(), 0, y, w / 2));
  // cover: geometry offset so the object's origin sits on the hinge at the spine
  const cover = group("book_" + id + "_cover", box("cover_board", 0.004, h, w, leather, 0, h / 2, -w / 2), box("cover_frame", 0.002, h - 0.04, w - 0.04, M.gold(), 0.0025, h / 2, -w / 2));
  cover.children[1].scale.set(1, 1, 1);
  cover.position.set(t / 2 - 0.002, 0, w / 2); g.add(cover);
  g.add(empty("book_" + id + "_title", t / 2 + 0.01, h * 0.62, 0));
  return g;
}

export function build() {
  reseed(41);
  const root = group("menu_room");
  const paper = mat("wall_paper", { map: TEX.wallpaper("#3a1f30", "#46263a") }); paper.map.repeat.set(1.5, 1.5);
  root.add(wallWithHoles("wall_back", 4.4, 2.8, 0.1, [{ x: -1.2, y: 0.95, w: 0.7, h: 1.3, arch: true }], paper, 0, 0, BACK));
  root.add(box("floor", 4.4, 0.04, 2.0, mat("floor_planks", { map: TEX.planks("#4e2c18", [2, 1]) }), 0, -0.02, 0.4));
  root.add(archWindow("window", 0.7, 1.3, -1.2, 0.95, BACK));

  // bookshelf on the right
  const sh = group("bookshelf"), wood = M.woodDark();
  sh.add(box("back", 2.0, 2.0, 0.02, mat("shelf_back", { color: "#1e1218", roughness: 1 }), 0, 1.25, -0.16));
  sh.add(box("side_l", 0.06, 2.1, 0.36, wood, -1.0, 1.2, 0, 0.01));
  sh.add(box("side_r", 0.06, 2.1, 0.36, wood, 1.0, 1.2, 0, 0.01));
  sh.add(box("cornice", 2.2, 0.12, 0.42, M.wood(), 0, 2.28, 0.01, 0.02));
  sh.add(box("board_main", 2.0, 0.04, 0.36, M.wood(), 0, SHELF_Y - 0.02, 0, 0.005));
  sh.add(box("board_low", 2.0, 0.04, 0.36, M.wood(), 0, 0.7, 0, 0.005));
  sh.add(box("board_high", 2.0, 0.04, 0.36, M.wood(), 0, 1.72, 0, 0.005));
  // brass plaque on the cornice, left empty: code writes the game title on it
  sh.add(box("plaque", 0.9, 0.08, 0.01, M.brass(), 0, 2.28, 0.225, 0.004));
  sh.add(empty("plaque_text", 0, 2.28, 0.235));
  sh.position.set(0.65, 0, BACK + 0.2); root.add(sh);

  // main shelf: 5 menu books spaced out, plain books and the nutcracker figure between them
  const filler = ["#3a2a22", "#2a3028", "#3e2020", "#22283a", "#3a3222", "#30202a", "#2a2a2a"];
  const slots = [-0.62, -0.38, -0.1, 0.36, 0.62];
  BOOKS.forEach(([id, color, t], i) => {
    const b = book(id, color, t); b.position.set(0.65 + slots[i], SHELF_Y, BACK + 0.2); root.add(b);
    root.add(empty("book_" + id + "_tag", 0.65 + slots[i], SHELF_Y - 0.1, BACK + 0.45));
  });
  const fill = (x0, x1, y, k) => { let x = x0; while (x < x1) { const t = 0.03 + rnd() * 0.035, h = 0.24 + rnd() * 0.08; const f = box("book_filler", t, h, 0.26, mat("filler_" + (k++ % filler.length), { map: TEX.fabric(filler[k % filler.length]) }), x + t / 2, y + h / 2, BACK + 0.19, 0.003); f.rotation.z = rnd() > 0.85 ? 0.12 : 0; root.add(f); x += t + 0.004; } };
  fill(0.65 - 0.97, 0.65 - 0.7, SHELF_Y, 0); fill(0.65 - 0.54, 0.65 - 0.43, SHELF_Y, 2); fill(0.65 - 0.3, 0.65 - 0.16, SHELF_Y, 4);
  fill(0.65 + 0.43, 0.65 + 0.56, SHELF_Y, 1); fill(0.65 + 0.68, 0.65 + 0.96, SHELF_Y, 3);
  fill(0.65 - 0.97, 0.65 + 0.96, 1.74, 5);
  root.add(empty("light_fill_shelf_l", 0.25, 1.6, BACK + 0.6)); root.add(empty("light_fill_shelf_r", 1.15, 1.6, BACK + 0.6));
  root.add(empty("spawn_nutcracker_figure", 0.65 + 0.12, SHELF_Y, BACK + 0.2));

  // table along the bottom with the candle; the play book lands here
  root.add(box("table_top", 4.0, 0.05, 0.8, M.wood(), 0, 0.75, 0.55, 0.01));
  root.add(box("table_apron", 3.9, 0.12, 0.7, M.woodDark(), 0, 0.665, 0.55));
  const ch = group("candlestick", cyl("dish", 0.07, 0.08, 0.015, M.brass(), 0, 0.008, 0, 24), cyl("stem", 0.015, 0.025, 0.12, M.brass(), 0, 0.07, 0, 12), cyl("cup", 0.025, 0.02, 0.03, M.brass(), 0, 0.14, 0, 12));
  ch.position.set(-1.25, 0.775, 0.45); root.add(ch);
  root.add(candle("light_candle", -1.25, 0.93, 0.45, 0.26, 0.02));
  root.add(empty("spawn_book_open", 0.1, 0.78, 0.5));
  root.add(empty("spawn_book_center", 0.2, 1.4, 0.9));

  const cam = (n, p, t, fov) => { const o = empty(n, ...p); o.userData.target = t; o.userData.fov = fov; root.add(o); };
  cam("cam_menu", [0.1, 1.5, 2.6], [0.1, 1.48, BACK], 40);
  cam("cam_table", [0.1, 1.75, 1.6], [0.1, 0.78, 0.45], 38);
  return root;
}

const face = -Math.PI / 2;
export const cast = [{ file: "nutcracker_v2", h: 0.3, x: 0.65 + 0.12, y: SHELF_Y, z: BACK + 0.2, rotY: face }];
