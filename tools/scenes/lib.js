// Shared helpers for the location builders: painted canvas textures, simple parts, named empties.
// Units: 1 = 1 m. Game plane: z = 0, camera looks from +z. Hero (Nutcracker) is 0.25 m tall.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const C = { red: "#B3262B", redD: "#6E1216", gold: "#E8B04A", goldD: "#8A5A12", snow: "#F4F8FF", pine: "#2F6B2A", pineD: "#1C4419", paper: "#F4E9CF", plum: "#2A2130" };

// seeded random so every export gives the same scene
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const reseed = s => { seed = s; };

function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}

// painterly speckle on top of a base color: gives the hand-painted look
function brush(g, w, h, n, colors, size = [4, 22], alpha = 0.12) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + rnd());
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    const s = size[0] + rnd() * (size[1] - size[0]);
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, s, s * (0.3 + rnd() * 0.5), rnd() * 3.14, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;
}

const cache = {};
export const TEX = {
  wood: (base = "#7a4a2c", rep = [1, 1]) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.strokeStyle = rnd() > 0.5 ? "#00000022" : "#ffffff14"; g.lineWidth = 1 + rnd() * 3; g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (rnd() - 0.5) * 30, w * 0.7, y + (rnd() - 0.5) * 30, w, y + (rnd() - 0.5) * 10); g.stroke(); }
    brush(g, w, h, 160, ["#000000", "#ffffff", base], [6, 30], 0.06);
  }, rep),
  planks: (base = "#6b3f24", rep = [1, 1]) => canvasTex(1024, 512, (g, w, h) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const sh = 0.85 + rnd() * 0.3; g.fillStyle = base; g.fillRect(0, (i * h) / n, w, h / n);
      g.fillStyle = `rgba(${sh > 1 ? 255 : 0},${sh > 1 ? 255 : 0},${sh > 1 ? 255 : 0},${Math.abs(sh - 1) * 0.5})`; g.fillRect(0, (i * h) / n, w, h / n);
      g.fillStyle = "#00000055"; g.fillRect(0, (i * h) / n, w, 3);
      const cut = rnd() * w; g.fillRect(cut, (i * h) / n, 3, h / n);
      for (let k = 0; k < 6; k++) { g.strokeStyle = "#00000018"; g.lineWidth = 2; g.beginPath(); const y = (i * h) / n + rnd() * (h / n); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 6); g.stroke(); }
    }
    brush(g, w, h, 200, ["#000", "#fff"], [8, 40], 0.04);
  }, rep),
  wallpaper: (base = "#5a2a34", stripe = "#6e3640", rep = [1, 1]) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = stripe; g.fillRect(x + 8, 0, 22, h); g.fillStyle = C.gold + "55"; g.fillRect(x + 40, 0, 3, h); }
    g.fillStyle = C.gold + "66";
    for (let x = 0; x < w; x += 64) for (let y = 16; y < h; y += 64) { g.beginPath(); g.moveTo(x + 50, y); g.lineTo(x + 56, y + 8); g.lineTo(x + 50, y + 16); g.lineTo(x + 44, y + 8); g.fill(); }
    brush(g, w, h, 220, ["#000", "#fff", stripe], [10, 50], 0.05);
  }, rep),
  plaster: (base = "#3a2c3a", rep = [1, 1]) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); brush(g, w, h, 400, ["#000", "#fff", base], [10, 60], 0.05);
  }, rep),
  snow: (rep = [1, 1]) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = C.snow; g.fillRect(0, 0, w, h); brush(g, w, h, 300, ["#c9d6ee", "#ffffff", "#dfe8f7"], [6, 40], 0.25);
  }, rep),
  fabric: (base, rep = [1, 1]) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); brush(g, w, h, 160, ["#000", "#fff"], [4, 18], 0.07);
  }, rep),
  giftPaper: (base, ribbon) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff22"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 4 + rnd() * 5, 0, 6.29); g.fill(); }
    g.fillStyle = ribbon; g.fillRect(w / 2 - 14, 0, 28, h); g.fillRect(0, h / 2 - 14, w, 28);
  }),
  dial: () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#f3e6c4"; g.fillRect(0, 0, w, h);
    g.strokeStyle = C.goldD; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 236, 0, 6.29); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 190, 0, 6.29); g.stroke();
    g.fillStyle = "#2b1a08"; g.font = "bold 50px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const R = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    R.forEach((r, i) => { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; g.save(); g.translate(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160); g.rotate(a + Math.PI / 2); g.fillText(r, 0, 0); g.restore(); });
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.fillRect(256 + Math.cos(a) * 205 - 2, 256 + Math.sin(a) * 205 - 2, 4, 4); }
  }),
  night: () => canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0c0f2a"); gr.addColorStop(1, "#2a3060"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.fillRect(rnd() * w, rnd() * h * 0.6, 2, 2); }
    g.globalAlpha = 1; g.fillStyle = "#fffbe8"; g.beginPath(); g.arc(w * 0.72, h * 0.22, 26, 0, 6.29); g.fill();
    // sleeping town: dark roofs, a few lit windows, snow on top
    g.fillStyle = "#141326"; let x = 0;
    while (x < w) { const bw = 50 + rnd() * 60, bh = 70 + rnd() * 90; g.fillRect(x, h - bh, bw, bh); g.beginPath(); g.moveTo(x - 4, h - bh); g.lineTo(x + bw / 2, h - bh - 40); g.lineTo(x + bw + 4, h - bh); g.fill();
      g.fillStyle = "#e8f0ff"; g.beginPath(); g.moveTo(x - 4, h - bh); g.lineTo(x + bw / 2, h - bh - 40); g.lineTo(x + bw / 2, h - bh - 34); g.lineTo(x, h - bh + 2); g.fill();
      g.fillStyle = "#ffcf6a"; for (let k = 0; k < 3; k++) if (rnd() > 0.4) g.fillRect(x + 8 + rnd() * (bw - 20), h - bh + 16 + rnd() * (bh - 40), 8, 10);
      g.fillStyle = "#141326"; x += bw + 4; }
    g.fillStyle = "#e8eefc"; g.fillRect(0, h - 14, w, 14);
  }),
};

const mats = {};
export function mat(key, opts) {
  if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...opts, name: key });
  return mats[key];
}
export const M = {
  wood: () => mat("wood", { map: TEX.wood("#6e3f22") }),
  woodDark: () => mat("wood_dark", { map: TEX.wood("#3f2414") }),
  woodLight: () => mat("wood_light", { map: TEX.wood("#9a6a3e") }),
  gold: () => mat("gold", { color: C.gold, metalness: 0.7, roughness: 0.35 }),
  brass: () => mat("brass", { color: "#c8963a", metalness: 0.8, roughness: 0.3 }),
  snow: () => mat("snow", { map: TEX.snow([2, 2]), roughness: 0.95 }),
  wax: () => mat("wax", { color: "#f3ead2", emissive: "#5a3a10", emissiveIntensity: 0.6, roughness: 0.6 }),
  flame: () => mat("flame", { color: "#ffcf6a", emissive: "#ffb43a", emissiveIntensity: 2.5 }),
  glass: () => mat("glass", { color: "#cfe3ff", transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1 }),
  black: () => mat("iron", { color: "#1c1a1f", roughness: 0.6, metalness: 0.4 }),
  stone: () => mat("stone", { map: TEX.plaster("#7a6a62", [2, 2]) }),
  ember: () => mat("ember", { color: "#ff7a2a", emissive: "#ff5a10", emissiveIntensity: 2 }),
  windowNight: () => mat("window_night", { map: TEX.night(), emissive: "#ffffff", emissiveMap: null, emissiveIntensity: 0, roughness: 1 }),
};

export function box(name, w, h, d, material, x = 0, y = 0, z = 0, r = 0) {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, material); m.name = name; m.position.set(x, y, z); return m;
}
export function cyl(name, rt, rb, h, material, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material); m.name = name; m.position.set(x, y, z); return m;
}
export function sphere(name, r, material, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), material); m.name = name; m.position.set(x, y, z); return m;
}
export function lathe(name, pts, material, x = 0, y = 0, z = 0, seg = 32) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), material); m.name = name; m.position.set(x, y, z); return m;
}
export function group(name, ...children) { const g = new THREE.Group(); g.name = name; children.forEach(c => c && g.add(c)); return g; }
export function empty(name, x, y, z) { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); return o; }

// hidden collision box: exported, invisible in game
export function col(name, w, h, d, x, y, z) {
  const m = box(name, w, h, d, mat("collision", { color: "#ff00ff", wireframe: true }), x, y, z); m.visible = false; m.userData.collision = true; return m;
}

// wax candle with flame and a light empty above the flame
export function candle(name, x, y, z, h = 0.18, r = 0.018) {
  const g = group(name.replace("light_", "candle_"),
    cyl("wax", r, r * 1.05, h, M.wax(), 0, h / 2, 0, 16),
    lathe("flame", [[0, 0], [r * 0.55, r * 0.9], [r * 0.4, r * 2], [0, r * 3]], M.flame(), 0, h + 0.004, 0, 12),
    empty(name, 0, h + r * 2, 0));
  g.position.set(x, y, z); return g;
}

// soft heap of snow: squashed sphere with noisy top
export function drift(name, w, h, d, x, y, z) {
  const geo = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (rnd() - 0.5) * 0.12 * p.getY(i); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.snow()); m.name = name; m.scale.set(w / 2, h, d / 2); m.position.set(x, y, z); return m;
}

// wrapped gift: box + bow
export function gift(name, w, h, d, base, ribbon, x, y, z, rotY = 0) {
  const g = group(name, box("box", w, h, d, mat("gift_" + base + ribbon, { map: TEX.giftPaper(base, ribbon), roughness: 0.6 }), 0, h / 2, 0, 0.004),
    lathe("bow", [[0, 0], [0.03, 0.01], [0.025, 0.03], [0, 0.035]], mat("bow_" + ribbon, { color: ribbon, roughness: 0.5 }), 0, h, 0, 8));
  g.position.set(x, y, z); g.rotation.y = rotY; return g;
}

// stylized fir: stacked cones, baubles and candles on the tiers (stand-in for person 3's tree)
export function fir(name, height, x, y, z) {
  const tiers = 6, g = group(name);
  g.add(cyl("trunk", height * 0.035, height * 0.045, height * 0.12, M.woodDark(), 0, height * 0.06, 0, 10));
  g.add(box("tree_stand", height * 0.22, height * 0.06, height * 0.22, mat("tree_stand", { color: C.red, roughness: 0.6 }), 0, height * 0.03, 0, 0.01));
  const needle = mat("needles", { map: TEX.fabric(C.pine, [3, 3]), roughness: 0.9 });
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, r = height * (0.36 - t * 0.27), h = height * 0.26, yy = height * (0.1 + t * 0.14);
    const cg = new THREE.ConeGeometry(r, h, 24, 2, true), cp = cg.attributes.position;
    // scalloped, drooping hem so each tier reads on its own
    for (let v = 0; v < cp.count; v++) if (cp.getY(v) < -h / 2 + 1e-4) { const k = 1 + 0.14 * (v % 2); cp.setXYZ(v, cp.getX(v) * k, cp.getY(v) - 0.04 * h * (v % 2), cp.getZ(v) * k); }
    cg.computeVertexNormals();
    const cone = new THREE.Mesh(cg, needle); cone.name = "tier_" + i; cone.position.y = yy + h / 2; g.add(cone);
    const n = 6 - i;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i * 0.7, rr = r * 0.82;
      if ((k + i) % 2) g.add(sphere("bauble", height * 0.018, mat("bauble_" + (k % 3), { color: [C.red, C.gold, "#d9e4f5"][k % 3], metalness: 0.6, roughness: 0.25 }), Math.cos(a) * rr, yy + h * 0.25, Math.sin(a) * rr));
      else g.add(candle(`light_tree_${i}_${k}`, Math.cos(a) * rr, yy + h * 0.28, Math.sin(a) * rr, height * 0.03, height * 0.004));
    }
  }
  g.add(lathe("star", [[0, 0], [height * 0.03, height * 0.02], [0, height * 0.06]], M.gold(), 0, height * 0.94, 0, 5));
  g.position.set(x, y, z); return g;
}

// arched window with frame, muntins, sill and the night town behind it
export function archWindow(name, w, h, x, y, z, open = false) {
  const g = group(name), fw = 0.06, frame = M.woodDark();
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h - w / 2); shape.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); shape.lineTo(-w / 2, 0);
  const view = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), M.windowNight()); view.name = "night_view"; view.position.z = 0.004;
  // map the night texture across the whole opening
  const uv = view.geometry.attributes.uv, p = view.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, p.getY(i) / h);
  g.add(view);
  const outer = new THREE.Shape(); outer.moveTo(-w / 2 - fw, -fw); outer.lineTo(w / 2 + fw, -fw); outer.lineTo(w / 2 + fw, h - w / 2); outer.absarc(0, h - w / 2, w / 2 + fw, 0, Math.PI, false); outer.lineTo(-w / 2 - fw, -fw);
  outer.holes.push(shape);
  const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.08, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, curveSegments: 24 }), frame); fr.name = "frame"; fr.position.z = -0.02; g.add(fr);
  if (!open) {
    g.add(box("mullion", 0.03, h - 0.02, 0.03, frame, 0, h / 2, 0));
    g.add(box("transom", w, 0.03, 0.03, frame, 0, h * 0.55, 0));
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), M.glass()); glass.name = "glass"; glass.position.z = 0.03; g.add(glass);
  } else {
    // one sash swung into the room
    const sash = group("sash_open", box("sash_frame", w / 2, h * 0.7, 0.03, frame, w / 4, h * 0.35, 0), box("sash_glass", w / 2 - 0.06, h * 0.7 - 0.06, 0.01, M.glass(), w / 4, h * 0.35, 0.01));
    sash.position.set(w / 2, 0, 0); sash.rotation.y = -1.9; g.add(sash);
  }
  g.add(box("sill", w + 0.24, 0.05, 0.22, frame, 0, -0.03, 0.06, 0.01));
  g.add(drift("sill_snow", w * 0.9, 0.04, 0.16, 0, 0, 0.06));
  g.add(empty("light_window", 0, h * 0.55, 0.2));
  g.position.set(x, y, z); return g;
}

// wall as one extruded slab with arched or square holes (so cameras can look through windows)
export function wallWithHoles(name, w, h, d, holes, material, x, y, z) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  for (const o of holes) {
    const p = new THREE.Path(); p.moveTo(o.x - o.w / 2, o.y); p.lineTo(o.x + o.w / 2, o.y);
    if (o.arch) { p.lineTo(o.x + o.w / 2, o.y + o.h - o.w / 2); p.absarc(o.x, o.y + o.h - o.w / 2, o.w / 2, 0, Math.PI, false); }
    else { p.lineTo(o.x + o.w / 2, o.y + o.h); p.lineTo(o.x - o.w / 2, o.y + o.h); }
    p.lineTo(o.x - o.w / 2, o.y); s.holes.push(p);
  }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 }), material);
  m.name = name; m.position.set(x, y, z - d); return m;
}

// glass-front toy cabinet stand-in (person 2 owns the real one: cabinet_prop.glb)
export function cabinetPlaceholder(name = "cabinet_placeholder", w = 1.0, h = 1.9, d = 0.42) {
  const g = group(name), wood = M.wood(), dark = M.woodDark();
  g.add(box("base", w + 0.06, 0.12, d + 0.04, dark, 0, 0.06, 0, 0.01));
  g.add(box("top", w + 0.08, 0.08, d + 0.06, dark, 0, h - 0.04, 0, 0.01));
  g.add(box("back", w, h - 0.2, 0.02, mat("cabinet_back", { map: TEX.wallpaper("#2b2340", "#342a4c") }), 0, h / 2, -d / 2 + 0.01));
  g.add(box("side_l", 0.04, h - 0.2, d, wood, -w / 2 + 0.02, h / 2, 0));
  g.add(box("side_r", 0.04, h - 0.2, d, wood, w / 2 - 0.02, h / 2, 0));
  for (let i = 0; i < 4; i++) g.add(box("shelf_" + (i + 1), w - 0.08, 0.025, d - 0.04, wood, 0, 0.14 + i * ((h - 0.3) / 4), 0));
  g.add(box("door_l", w / 2 - 0.02, h - 0.24, 0.02, M.glass(), -w / 4, h / 2, d / 2));
  g.add(box("door_r", w / 2 - 0.02, h - 0.24, 0.02, M.glass(), w / 4, h / 2, d / 2));
  g.add(box("door_frame_mid", 0.03, h - 0.24, 0.03, dark, 0, h / 2, d / 2));
  return g;
}

// fireplace: stone surround, mantel, firebox, logs and flames
export function fireplace(name, x, y, z) {
  const g = group(name), st = M.stone(), wood = M.woodDark();
  g.add(box("pillar_l", 0.22, 1.0, 0.36, st, -0.55, 0.5, 0, 0.02));
  g.add(box("pillar_r", 0.22, 1.0, 0.36, st, 0.55, 0.5, 0, 0.02));
  g.add(box("lintel", 1.32, 0.22, 0.36, st, 0, 0.98, 0, 0.02));
  g.add(box("mantel", 1.56, 0.07, 0.46, wood, 0, 1.12, 0.03, 0.015));
  g.add(box("firebox", 0.9, 0.86, 0.3, mat("soot", { color: "#141012", roughness: 1 }), 0, 0.43, -0.06));
  g.add(box("hearth", 1.6, 0.05, 0.6, st, 0, 0.025, 0.12, 0.01));
  for (let i = 0; i < 3; i++) { const l = cyl("log_" + i, 0.05, 0.05, 0.6, M.woodDark(), 0, 0.1 + (i === 2 ? 0.08 : 0), -0.02 + (i - 1) * 0.06 * (i < 2 ? 1 : 0), 10); l.rotation.z = Math.PI / 2 + (i - 1) * 0.15; g.add(l); }
  for (let i = 0; i < 5; i++) g.add(lathe("flame_" + i, [[0, 0], [0.06, 0.05], [0.04, 0.16], [0, 0.26 + (i % 2) * 0.08]], M.flame(), -0.24 + i * 0.12, 0.14, 0.0, 10));
  g.add(empty("light_fire", 0, 0.45, 0.3));
  g.position.set(x, y, z); return g;
}
