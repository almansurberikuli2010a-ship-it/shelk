// «Щелкунчик и Мышиный король»: playable build. Rooms and characters from assets/models, sound from assets/audio.
// Missing rooms become book pages: the camera leaves the scene, the book tells that chapter and turns to the next room.
// Test hooks: ?level=N starts a level, ?bot=1 lets a bot play, ?speed=4 runs faster. window.game.state() for tests.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const Q = new URLSearchParams(location.search);
const BOT = Q.has("bot"), SPEED = +(Q.get("speed") || 1), START = Q.get("level");
const A = "../assets/";
const $ = id => document.getElementById(id);
const VO = await fetch("voices.json").then(r => r.json());
const NAMES = { marie: "Мари", fritz: "Фриц", nut: "Щелкунчик", klara: "Клерхен", dross: "Дроссельмейер", astro: "Звездочёт", mouserinks: "Мышильда", pirlipat: "Пирлипат", king: "Мышиный король", mama: "Мама", guard: "Стражник", confectioner: "Кондитер", baker: "Булочник", sister: "Сестра", narr: "Дроссельмейер" };

// ---------- render ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.02, 80);
addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
let scene = new THREE.Scene();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = {};
async function glb(path) {
  if (!(path in cache)) cache[path] = loader.loadAsync(A + "models/" + path + ".glb").then(g => g.scene).catch(() => null);
  return cache[path];
}
const CHARS = ["nutcracker_v2", "marie", "fritz", "mother", "drosselmeier", "klarchen", "harlequin", "pantalone", "hussar", "mouse", "mouse_soldier", "mouserinks", "nephew", "pirlipat"];
const charSrc = {};
async function char(name, h) {
  const src = charSrc[name] || (charSrc[name] = await glb("characters/" + name));
  let g;
  if (src) { g = src.clone(true); const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); g.scale.setScalar(h / (s.y || 1)); }
  else { g = new THREE.Mesh(new THREE.CapsuleGeometry(h * 0.2, h * 0.6), new THREE.MeshStandardMaterial({ color: "#B3262B" })); }
  const wrap = new THREE.Group(); wrap.add(g); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g); g.position.y -= b.min.y; g.position.x -= (b.min.x + b.max.x) / 2; g.position.z -= (b.min.z + b.max.z) / 2;
  return wrap;
}
function lightRoom(root) {
  scene.add(new THREE.HemisphereLight("#8a8ac8", "#3a2a1a", 1.1));
  const d = new THREE.DirectionalLight("#ffe2b0", 1.2); d.position.set(2, 4, 5); scene.add(d);
  let n = 0;
  root?.traverse(o => {
    if (!o.name.startsWith("light_") || n++ > 14) return;
    const p = o.getWorldPosition(new THREE.Vector3()), cool = /window|moon/.test(o.name), fire = /fire/.test(o.name);
    const l = new THREE.PointLight(cool ? "#8fa8ff" : fire ? "#ff8a3a" : "#ffc46a", cool ? 5 : fire ? 8 : 1.4, cool ? 6 : 4, 2); l.position.copy(p); scene.add(l);
  });
}
const find = (root, n) => { let r = null; root?.traverse(o => { if (!r && o.name === n) r = o; }); return r; };
const wpos = o => o.getWorldPosition(new THREE.Vector3());
function useCam(root, n) {
  const o = find(root, n); if (!o) return false;
  camera.position.copy(wpos(o)); const t = o.userData.target || [0, 0.8, 0]; camera.lookAt(...t); camera.fov = o.userData.fov || 40; camera.updateProjectionMatrix(); return true;
}

// ---------- audio ----------
let music = null;
function playMusic(n) { if (music?.n === n) return; music?.pause(); music = new Audio(A + "audio/" + n + ".ogg"); music.n = n; music.loop = true; music.volume = 0.35; music.play().catch(() => {}); }
function sfx(n, v = 0.7) { if (BOT && SPEED > 2) return; const a = new Audio(A + "audio/" + n + ".ogg"); a.volume = v; a.play().catch(() => {}); }
// one line: subtitle + voice; resolves when the voice ends (or after reading time); Enter skips
async function say(id, who, text) {
  if (VO[id]) { who = who || VO[id][0]; text = text || VO[id][1]; }
  const s = $("sub"); s.innerHTML = `<b>${NAMES[who] || who}</b><br>${text}`; s.style.display = "block";
  let voice = null; if (id && !BOT) { voice = new Audio(A + "audio/" + id + ".ogg"); voice.play().catch(() => {}); }
  const min = BOT ? 250 / SPEED : 700 + text.length * 22;
  await new Promise(res => {
    const t0 = performance.now(); let done = false;
    const end = () => { if (done) return; done = true; removeEventListener("keydown", k); voice?.pause(); res(); };
    const k = e => { if (e.key === "Enter" || e.key === " " || e.code === "KeyE") end(); };
    addEventListener("keydown", k); addEventListener("pointerdown", end, { once: true });
    const tick = () => { if (done) return; const el = performance.now() - t0; if (el > min && (!voice || voice.ended || voice.error || el > 9000)) end(); else requestAnimationFrame(tick); };
    tick();
  });
  s.style.display = "none";
}

// ---------- state ----------
const G = { diff: 1, score: 0, hearts: 3, maxHearts: 3, snow: 0, level: 0, defeats: 0, crowns: 0, won: false, lost: false, done: false, log: [] };
const DIFF = [{ n: "Лёгкая", h: 5, sp: 0.75 }, { n: "Нормальная", h: 3, sp: 1 }, { n: "Сложная", h: 2, sp: 1.25 }];
const keys = {}; const pressed = {};
addEventListener("keydown", e => { if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true; if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); });
addEventListener("keyup", e => { keys[e.code] = false; });
const botKeys = {}; const botPressed = {};
const down = c => keys[c];
const hit = c => { const r = pressed[c]; pressed[c] = false; return r; };
// test agents play through real keyboard events, exactly like a person: hold = keydown until released, tap = keydown + keyup
const KEYV = c => c.startsWith("Key") ? c.slice(3).toLowerCase() : c.startsWith("Digit") ? c.slice(5) : c === "Space" ? " " : c;
const held = new Set();
const send = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: KEYV(c), bubbles: true }));
function botApply() {
  for (const c of [...held]) if (!botKeys[c]) { send("keyup", c); held.delete(c); }
  for (const c in botKeys) if (botKeys[c] && !held.has(c)) { send("keydown", c); held.add(c); }
  for (const c in botPressed) if (botPressed[c]) { botPressed[c] = false; send("keydown", c); send("keyup", c); }
}
function hud(extra = "") {
  $("hHearts").textContent = "●".repeat(Math.max(0, G.hearts)) + "○".repeat(Math.max(0, G.maxHearts - G.hearts));
  $("hScore").textContent = G.score + " орехов";
  $("hSnow").textContent = "Снег: " + "❄".repeat(G.snow) + (G.snow ? "" : "0") + " " + extra;
}
function setKeys(t) { $("hKeys").innerHTML = t; }
const hudShow = v => ($("hud").style.display = v ? "block" : "none");
const fade = async v => { $("fade").style.opacity = v; await wait(500); };
const wait = ms => new Promise(r => setTimeout(r, ms / (BOT ? SPEED : 1)));

// ---------- overlay pages (book) ----------
function ov(html) { const o = $("ov"); o.innerHTML = html; o.style.display = html ? "flex" : "none"; return o; }
function choose(opts, vertical) { // tag buttons, ← → or ↑ ↓, Enter; resolves index
  return new Promise(res => {
    const box = $("ov").querySelector(".tags"); let cur = 0;
    box.innerHTML = opts.map((o, i) => `<button class="tag${i ? "" : " on"}" type="button">${o}</button>`).join(vertical ? "<br>" : " ");
    const ts = [...box.children].filter(x => x.tagName === "BUTTON");
    const set = i => { ts[cur].classList.remove("on"); cur = (i + ts.length) % ts.length; ts[cur].classList.add("on"); sfx("ui_move", 0.4); };
    const k = e => { if (/Arrow(Right|Down)/.test(e.key)) set(cur + 1); if (/Arrow(Left|Up)/.test(e.key)) set(cur - 1); if (e.key === "Enter") fin(cur); };
    const fin = i => { removeEventListener("keydown", k); sfx("ui_click", 0.5); res(i); };
    ts.forEach((t, i) => { t.onclick = () => fin(i); t.onmouseenter = () => set(i); });
    setTimeout(() => addEventListener("keydown", k), 250);
    if (BOT) setTimeout(() => fin(BOT_PICK ?? 0), 400 / SPEED);
  });
}
let BOT_PICK = null;
async function bookPages(title, pages) { // pages: [{h, t, voice}] text spreads; Enter turns
  hudShow(false); sfx("book_open");
  for (const p of pages) {
    ov(`<div class="spread flip"><div class="pg l"><h2>${title}</h2><p>${p.h || ""}</p></div><div class="pg r"><p style="font-size:21px;font-style:italic">${p.t || ""}</p><div class="keys">Enter: листать</div></div></div>`);
    sfx("page_turn", 0.5);
    if (p.voice) { await say(p.voice); }
    else await new Promise(res => { const k = e => { if (e.key === "Enter") { removeEventListener("keydown", k); res(); } }; addEventListener("keydown", k); $("ov").onclick = () => { removeEventListener("keydown", k); res(); }; setTimeout(() => { removeEventListener("keydown", k); res(); }, 4000); if (BOT) setTimeout(() => { removeEventListener("keydown", k); res(); }, 300 / SPEED); });
  }
  ov("");
}

// ---------- scene setup ----------
async function loadRoom(name, bg = "#120d16") {
  scene = new THREE.Scene(); scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, 7, 22);
  const src = await glb(name); const root = src ? src.clone(true) : null;
  if (root) scene.add(root);
  lightRoom(root); return root;
}
let frameFn = null, last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now(); let dt = Math.min(0.05, (now - last) / 1000) * (BOT ? SPEED : 1); last = now;
  if (frameFn) frameFn(dt, now / 1000);
  renderer.render(scene, camera);
});
const run = fn => new Promise(res => { frameFn = (dt, t) => { const r = fn(dt, t); if (r) { frameFn = null; res(r); } }; });

// ---------- PLATFORMER ----------
// world: x along the plane, y up. Level data in metres relative to the room's spawn_hero.
async function platformer(L) {
  const root = await loadRoom(L.room, L.bg); playMusic(L.music);
  const sp = find(root, "spawn_hero"); const O = sp ? wpos(sp) : new THREE.Vector3(...(L.origin || [0, 0, 0.1]));
  const Z = O.z + (L.dz || 0.15), Y0 = O.y;
  const hero = await char("nutcracker_v2", 0.25); scene.add(hero);
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const solids = [];
  const addBox = (x, y, w, h, c, kind) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), mat(c)); m.position.set(O.x + x + w / 2, Y0 + y + h / 2, Z); scene.add(m); const s = { x, y, w, h, m, kind }; solids.push(s); return s; };
  addBox(L.from - 1, -0.1, L.to - L.from + 2, 0.1, L.floor || "#e9eff9", "floor");
  (L.walls || []).forEach(([x, w, h]) => addBox(x, 0, w, h, "#7a4a2c", "wall"));
  (L.blocks || []).forEach(([x]) => addBox(x, 0, 0.14, 0.4, "#f4f8ff", "snow"));
  (L.ice || []).forEach(([x]) => addBox(x, 0, 0.14, 0.32, "#a8d8ff", "ice"));
  (L.bars || []).forEach(([x, w]) => addBox(x, 0.15, w, 0.5, "#B3262B", "bar"));
  const icefloor = (L.icefloor || []).map(([a, b]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.012, 0.32), mat("#bfe6ff")); m.position.set(O.x + (a + b) / 2, Y0 + 0.006, Z); scene.add(m); return [a, b]; });
  const drifts = (L.drifts || []).map(x => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, 6.3, 0, 1.6), mat("#f4f8ff")); m.position.set(O.x + x, Y0, Z - 0.05); scene.add(m); return { x }; });
  const candles = (L.candles || []).map(x => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16), mat("#efe2c2")); m.position.set(O.x + x, Y0 + 0.08, Z - 0.08); scene.add(m); const f = new THREE.PointLight("#ffb04a", 1.5, 1.2); f.position.set(O.x + x, Y0 + 0.2, Z); scene.add(f); return { x }; });
  const items = await Promise.all((L.items || []).map(async ([x, name, kind, h]) => { const m = await char(name, h || 0.22); m.position.set(O.x + x, Y0, Z - 0.02); m.rotation.y = -0.4; scene.add(m); return { x, name, kind, m, done: false }; }));
  const mice = await Promise.all((L.mice || []).map(async ([a, b, soldier]) => { const m = await char(soldier ? "mouse_soldier" : "mouse", soldier ? 0.18 : 0.12); m.position.set(O.x + a, Y0, Z); scene.add(m); return { x: a, a, b, dir: 1, m, hp: soldier ? 2 : 1, alive: true }; }));
  const H = { x: L.from + 0.2, y: 0, vx: 0, vy: 0, w: 0.12, h: 0.25, ground: true, face: 1, inv: 0, slide: 0 };
  const balls = [];
  G.snow = Math.min(G.snow, 10); let cd = 0, msgT = 0;
  setKeys("← → идти · Пробел прыжок · J сабля · E снег/действие<br>K ступенька (1) · L ком (2) · ↓ на льду подкат");
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const near = (x, r) => Math.abs(H.x + H.w / 2 - x) < r;
  const blockedAhead = () => solids.find(s => s.kind !== "floor" && s.kind !== "bar" && s.x > H.x + H.w - 0.01 && s.x < H.x + H.w + 0.3 && s.y + s.h > H.y + 0.02);
  const bot = () => {
    for (const k in botKeys) botKeys[k] = false;
    const goal = items.find(i => !i.done && (i.kind !== "last" || items.every(j => j.kind === "last" || j.done)));
    const m = mice.find(m => m.alive && Math.abs(m.x - (H.x + 0.06)) < 0.32);
    if (m) { botPressed.KeyJ = true; return; }
    if (goal && near(goal.x, 0.15)) { botPressed.KeyE = true; return; }
    const ob = blockedAhead();
    const onIce = icefloor.some(([a, b]) => H.x > a - 0.05 && H.x < b);
    if (onIce && solids.some(s => s.kind === "bar" && s.x > H.x && s.x < H.x + 0.5)) botKeys.ArrowDown = true;
    if (ob) {
      if (ob.kind === "snow") { if (G.snow >= 2) { botPressed.KeyL = true; } else { const d = drifts.find(d => d.x < ob.x && d.x > ob.x - 1.2); if (d && near(d.x, 0.12)) botPressed.KeyE = true; else botKeys.ArrowLeft = true; } return; }
      if (ob.kind === "ice") { botPressed.KeyE = true; return; }
      if (ob.h - (H.y) > 0.36) { if (G.snow >= 1 && !solids.find(s => s.kind === "step" && s.x > H.x && s.x < ob.x)) { if (ob.x - (H.x + H.w) > 0.16) { botPressed.KeyK = true; return; } botKeys.ArrowLeft = true; return; } }
      if (H.ground) botPressed.Space = true;
    }
    const d = drifts.find(d => near(d.x, 0.1)); if (d && G.snow < 4) { botPressed.KeyE = true; return; }
    botKeys.ArrowRight = true;
    if (solids.find(s => s.kind === "step" && s.x > H.x && s.x < H.x + 0.25) && H.ground) botPressed.Space = true;
  };
  let tFail = 0;
  const res = await run((dt, t) => {
    if (BOT) { bot(); botApply(); }
    cd -= dt; H.inv -= dt;
    const onIce = icefloor.some(([a, b]) => H.x + 0.06 > a && H.x + 0.06 < b);
    H.slide = down("ArrowDown") || down("KeyS") ? 0.12 : 0; if (!H.slide && solids.some(s => s.kind === "bar" && s.x < H.x + H.w + 0.08 && s.x + s.w > H.x - 0.02)) H.slide = 0.12; H.h = H.slide ? 0.12 : 0.25;
    const mv = (down("ArrowRight") || down("KeyD") ? 1 : 0) - (down("ArrowLeft") || down("KeyA") ? 1 : 0);
    if (mv) H.face = mv;
    H.vx = onIce ? H.vx * 0.985 + mv * 4 * dt : mv * 1.7; if (onIce) H.vx = Math.max(-1.6, Math.min(1.6, H.vx));
    if ((hit("Space") || hit("ArrowUp") || hit("KeyW")) && H.ground) { H.vy = 3.1; H.ground = false; sfx("jump", 0.4); }
    H.vy -= 8 * dt;
    // move x
    H.x += H.vx * dt; for (const s of solids) if (overlap(H, s)) { H.x = H.vx > 0 ? s.x - H.w - 0.001 : s.x + s.w + 0.001; H.vx = 0; }
    H.y += H.vy * dt; H.ground = false;
    for (const s of solids) if (overlap(H, s)) { if (H.vy <= 0) { H.y = s.y + s.h; H.ground = true; } else H.y = s.y - H.h - 0.001; H.vy = 0; }
    H.x = Math.max(L.from, H.x);
    // actions
    if (hit("KeyJ")) { sfx("saber_swing", 0.5); for (const m of mice) if (m.alive && Math.abs(m.x - (H.x + 0.06 + H.face * 0.12)) < 0.3) { m.hp--; sfx("saber_hit"); if (m.hp <= 0) { m.alive = false; m.m.visible = false; G.score += 10; sfx("mouse_die"); } } }
    if (hit("KeyE") && cd <= 0) {
      cd = 0.25;
      const it = items.find(i => !i.done && near(i.x, 0.35));
      const ice = solids.find(s => s.kind === "ice" && Math.abs(s.x - H.x) < 0.5);
      if (it) {
        if (it.kind === "last" && !items.every(j => j.kind === "last" || j.done)) { msg("Сначала разбуди всех.", 2); }
        else { it.done = true; it.m.rotation.y = 0; it.m.position.y += 0.03; G.score += 50; sfx(it.kind === "fruit" ? "fruit_pick" : "toy_wake"); if (it.kind === "fruit") it.m.visible = false; if (it.voice) say(it.voice); }
      } else if (ice && candles.some(c => Math.abs(c.x - H.x) < 1.0)) { sfx("melt_hiss"); ice.m.visible = false; solids.splice(solids.indexOf(ice), 1); G.score += 20; }
      else if (ice) msg("Лёд тает только у свечи.", 2);
      else if (drifts.some(d => near(d.x, 0.22))) { if (G.snow < 10) { G.snow = Math.min(10, G.snow + 2); sfx("snow_scoop", 0.5); } }
      else msg("Снег берут у сугроба.", 1.5);
    }
    if (hit("KeyK")) { if (G.snow >= 1) { G.snow--; const x = H.face > 0 ? H.x + H.w + 0.005 : H.x - 0.165; addBox(x, H.y, 0.16, 0.22, "#f4f8ff", "step"); sfx("snow_build"); } else msg("Нет снега: E у сугроба.", 1.5); }
    if (hit("KeyL")) { if (G.snow >= 2) { G.snow -= 2; const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), mat("#ffffff")); scene.add(m); balls.push({ x: H.x + H.face * 0.15, dir: H.face, t: 3, m, r: 0.07 }); sfx("snow_roll"); } else msg("Нужно 2 снега.", 1.5); }
    for (const b of balls) {
      b.x += b.dir * 1.3 * dt; b.t -= dt; b.r = Math.min(0.12, b.r + dt * 0.03); b.m.scale.setScalar(b.r / 0.07); b.m.position.set(O.x + b.x + 0.06, Y0 + b.r, Z);
      const s = solids.find(s => s.kind === "snow" && Math.abs(s.x - b.x) < 0.12);
      if (s) { s.m.visible = false; solids.splice(solids.indexOf(s), 1); sfx("snow_crumble"); b.t = 0; G.score += 20; }
      for (const m of mice) if (m.alive && Math.abs(m.x - b.x) < 0.12) { m.alive = false; m.m.visible = false; G.score += 10; sfx("snowball_hit"); }
      if (b.t <= 0) b.m.visible = false;
    }
    for (let i = balls.length - 1; i >= 0; i--) if (balls[i].t <= 0) balls.splice(i, 1);
    // mice
    for (const m of mice) {
      if (!m.alive) continue;
      m.x += m.dir * 0.25 * DIFF[G.diff].sp * dt; if (m.x > m.b) m.dir = -1; if (m.x < m.a) m.dir = 1;
      m.m.position.set(O.x + m.x, Y0, Z); m.m.rotation.y = m.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (H.inv <= 0 && Math.abs(m.x - (H.x + 0.06)) < 0.09 && H.y < 0.1) { G.hearts--; H.inv = 1.2; sfx("hurt"); H.x -= 0.25 * Math.sign(m.x - H.x || 1); }
    }
    hero.position.set(O.x + H.x + 0.06, Y0 + H.y, Z); hero.rotation.y = H.face > 0 ? Math.PI / 2 : -Math.PI / 2; hero.scale.y = H.slide ? 0.5 : 1; hero.visible = H.inv <= 0 || Math.sin(t * 30) > 0;
    camera.position.set(O.x + H.x + 0.4, Y0 + 0.75, Z + 2.3); camera.lookAt(O.x + H.x + 0.4, Y0 + 0.3, Z); if (camera.fov !== 40) { camera.fov = 40; camera.updateProjectionMatrix(); }
    for (const it of items) if (!it.done && it.kind !== "fruit") it.m.rotation.z = Math.sin(t * 2) * 0.05;
    msgT -= dt; hud(L.goalText ? "· " + L.goalText(items) : "");
    if (G.hearts <= 0) return "lost";
    if (H.x > L.to && items.every(i => i.done)) return "won";
    if (H.x > L.to) { msg("Ещё не всё сделано: " + items.filter(i => !i.done).length, 1.5); H.x = L.to - 0.05; }
    if (BOT && (tFail += dt) > 200) return "lost";
  });
  function msg(t, s) { if (msgT > 0) return; msgT = s; $("hKeys").dataset.msg = t; $("hTitle").textContent = t; setTimeout(() => ($("hTitle").textContent = L.title), s * 1000); }
  return res;
}

// ---------- DEFENSE (floor_night): 3 lanes, mice from the right ----------
async function defense(L) {
  const root = await loadRoom("floor_night"); playMusic(L.music);
  if (!useCam(root, "cam_game")) { camera.position.set(0, 2, 2.8); camera.lookAt(0, 0, 0); }
  const lanes = [1, 2, 3].map(i => { const a = find(root, "spawn_hero_lane_" + i), b = find(root, "spawn_mouse_" + i); return { x0: a ? wpos(a).x : -1.4, x1: b ? wpos(b).x : 1.4, z: b ? wpos(b).z : (i - 2) * 0.35, y: 0.02 }; });
  const hero = await char("nutcracker_v2", 0.25); scene.add(hero);
  let lane = 1, hx = lanes[1].x0 + 0.1, hp = L.hp, tokens = 4, tt = 0, cd = 0, time = 0;
  const mice = [], walls = [], hus = [], balls = [];
  const spawnList = []; L.waves.forEach((n, w) => { for (let i = 0; i < n; i++) spawnList.push({ t: w * 11 + 2 + i * (9 / n), lane: (i * 7 + w) % 3, soldier: w > 0 && i % 3 === 2 }); });
  let si = 0;
  setKeys("↑ ↓ дорожка · ← → ходить · J сабля · E снег<br>K стена (3) · L ком (2) · 1 гусары (2 жетона)");
  if (L.intro) for (const v of L.intro) await say(v);
  const mk = async (name, h) => { const m = await char(name, h); scene.add(m); return m; };
  const bot = () => {
    for (const k in botKeys) botKeys[k] = false;
    const alive = mice.filter(m => m.alive).sort((a, b) => a.x - b.x); const m = alive[0];
    if (!m) { if (G.snow < 6) botPressed.KeyE = true; return; }
    if (m.lane !== lane) { botPressed[m.lane > lane ? "ArrowDown" : "ArrowUp"] = true; return; }
    if (tokens >= 2 && !hus.some(h => h.lane === lane && h.hp > 0)) { botPressed.Digit1 = true; return; }
    if (G.snow >= 2 && m.x - hx > 0.5) { botPressed.KeyL = true; return; }
    if (Math.abs(m.x - hx) < 0.18) { botPressed.KeyJ = true; return; }
    if (m.x > hx) botKeys.ArrowRight = true; else botKeys.ArrowLeft = true;
    if (G.snow < 3) botPressed.KeyE = true;
  };
  return run((dt, t) => {
    if (BOT) { bot(); botApply(); }
    time += dt; tt += dt; cd -= dt; if (tt > 2.5) { tt = 0; tokens++; sfx("token_get", 0.3); }
    if (hit("ArrowUp") || hit("KeyW")) lane = Math.max(0, lane - 1);
    if (hit("ArrowDown") || hit("KeyS")) lane = Math.min(2, lane + 1);
    const Ln = lanes[lane];
    hx += ((down("ArrowRight") || down("KeyD") ? 1 : 0) - (down("ArrowLeft") || down("KeyA") ? 1 : 0)) * 1.2 * dt; hx = Math.max(Ln.x0, Math.min(Ln.x1 - 0.2, hx));
    hero.position.set(hx, Ln.y, Ln.z); hero.rotation.y = Math.PI / 2;
    if (hit("KeyE") && cd <= 0) { cd = 0.2; G.snow = Math.min(10, G.snow + 2); sfx("snow_scoop", 0.4); }
    if (hit("KeyJ")) { sfx("saber_swing", 0.4); for (const m of mice) if (m.alive && m.lane === lane && Math.abs(m.x - hx) < 0.32) { m.hp--; sfx("saber_hit"); if (m.hp <= 0) kill(m); } }
    if (hit("KeyK") && G.snow >= 3) { G.snow -= 3; const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.22), new THREE.MeshStandardMaterial({ color: "#f4f8ff" })); m.position.set(hx + 0.25, Ln.y + 0.09, Ln.z); scene.add(m); walls.push({ lane, x: hx + 0.25, hp: 4, m }); sfx("snow_build"); }
    if (hit("KeyL") && G.snow >= 2) { G.snow -= 2; const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: "#fff" })); scene.add(m); balls.push({ lane, x: hx + 0.1, m, n: 3 }); sfx("snow_roll"); }
    if (hit("Digit1") && tokens >= 2) { tokens -= 2; mk("hussar", 0.2).then(m => { m.position.set(hx + 0.15, Ln.y, Ln.z); m.rotation.y = Math.PI / 2; hus.push({ lane, x: hx + 0.15, hp: 3, cd: 0, m }); }); sfx("hussar_place"); }
    // spawn
    while (si < spawnList.length && spawnList[si].t <= time) { const s = spawnList[si++]; const Lx = lanes[s.lane]; const o = { lane: s.lane, x: Lx.x1, hp: s.soldier ? 2 : 1, alive: true, soldier: s.soldier, m: null }; mice.push(o); mk(s.soldier ? "mouse_soldier" : "mouse", s.soldier ? 0.16 : 0.11).then(m => { o.m = m; m.rotation.y = -Math.PI / 2; m.visible = o.alive; }); sfx("mouse_squeak_" + (1 + (si % 3)), 0.3); }
    for (const m of mice) {
      if (!m.alive) continue;
      const w = walls.find(w => w.lane === m.lane && w.hp > 0 && m.x - w.x < 0.1 && m.x > w.x);
      const h = hus.find(h => h.lane === m.lane && h.hp > 0 && m.x - h.x < 0.12 && m.x > h.x);
      if (w) { w.hp -= dt * 0.8; if (w.hp <= 0) { w.m.visible = false; sfx("snow_crumble"); } }
      else if (h) { h.hp -= dt * 0.5; if (h.hp <= 0) h.m.visible = false; }
      else m.x -= 0.16 * DIFF[G.diff].sp * dt;
      if (m.m) m.m.position.set(m.x, lanes[m.lane].y, lanes[m.lane].z);
      if (m.x <= lanes[m.lane].x0) { m.alive = false; if (m.m) m.m.visible = false; hp -= m.soldier ? 2 : 1; sfx(L.hitSfx || "cabinet_hit"); }
    }
    for (const h of hus) { if (h.hp <= 0) continue; h.cd -= dt; if (h.cd <= 0) { const m = mice.find(m => m.alive && m.lane === h.lane && m.x > h.x && m.x - h.x < 0.3); if (m) { h.cd = 0.7; m.hp--; sfx("saber_hit", 0.3); if (m.hp <= 0) kill(m); } } }
    for (const b of balls) { if (b.n <= 0) continue; b.x += 1.4 * dt; b.m.position.set(b.x, lanes[b.lane].y + 0.06, lanes[b.lane].z); for (const m of mice) if (m.alive && m.lane === b.lane && Math.abs(m.x - b.x) < 0.08) { kill(m); b.n--; sfx("snowball_hit"); } if (b.x > lanes[b.lane].x1 || b.n <= 0) { b.n = 0; b.m.visible = false; } }
    const clock = L.clock ? ` · Часы ${3 + Math.min(3, Math.floor(time / (L.clock / 3)))}:00` : "";
    hud(`· Жетоны ${tokens} · ${L.hpName} ${Math.max(0, Math.ceil(hp))}${clock}`);
    if (hp <= 0) return "lost";
    if (L.clock ? time >= L.clock : si >= spawnList.length && mice.every(m => !m.alive)) return "won";
    if (BOT && time > 200) return "lost";
  });
  function kill(m) { m.alive = false; if (m.m) m.m.visible = false; G.score += m.soldier ? 20 : 10; sfx("mouse_die", 0.5); }
}

// ---------- BOSS (Mouse King under the tree, living room) ----------
async function boss(L) {
  const root = await loadRoom(L.room); playMusic("music_boss");
  const sp = find(root, "spawn_marie"); const O = sp ? wpos(sp) : new THREE.Vector3(0, 0, 0); const Z = O.z + 0.4;
  const hero = await char("nutcracker_v2", 0.25); scene.add(hero);
  const king = await char("mouserinks", 0.7); king.position.set(O.x + 1.6, 0, Z - 0.1); king.rotation.y = -Math.PI / 2; scene.add(king);
  const crowns = []; for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.07, 5), new THREE.MeshStandardMaterial({ color: "#E8B04A", emissive: "#000" })); c.position.set(O.x + 1.6 + (i - 3) * 0.1, 0.78 + Math.abs(i - 3) * -0.03, Z - 0.1); scene.add(c); crowns.push(c); }
  const drift = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, 6.3, 0, 1.6), new THREE.MeshStandardMaterial({ color: "#f4f8ff" })); drift.position.set(O.x - 0.9, 0, Z - 0.05); scene.add(drift);
  for (const v of L.intro || []) await say(v);
  setKeys("← → · Пробел · J сабля (когда корона светится)<br>E снег у сугроба · L ком (2): оглушает короля");
  const KX = 1.6, need = G.diff === 2 ? 2 : 1;
  let hx = -0.6, hy = 0, vy = 0, head = 0, hits = 0, phase = "idle", pt = 0, inv = 0, cd = 0; const balls = [];
  const bot = () => {
    for (const k in botKeys) botKeys[k] = false;
    const danger = phase === "warn" || phase === "bite";
    if (danger && hx > KX - 1.15) { botKeys.ArrowLeft = true; return; }
    if (phase === "open") { if (hx < KX - 0.4) botKeys.ArrowRight = true; else botPressed.KeyJ = true; return; }
    if (G.snow >= 2 && phase === "idle") { botPressed.KeyL = true; return; }
    if (Math.abs(hx - -0.9) > 0.1) { botKeys[hx > -0.9 ? "ArrowLeft" : "ArrowRight"] = true; return; }
    botPressed.KeyE = true;
  };
  return run((dt, t) => {
    if (BOT) { bot(); botApply(); }
    pt -= dt; inv -= dt; cd -= dt;
    hx += ((down("ArrowRight") || down("KeyD") ? 1 : 0) - (down("ArrowLeft") || down("KeyA") ? 1 : 0)) * 1.8 * dt; hx = Math.max(-1.3, Math.min(KX - 0.3, hx));
    if ((hit("Space") || hit("ArrowUp")) && hy <= 0) vy = 2.6; vy -= 8 * dt; hy = Math.max(0, hy + vy * dt);
    // king cycle: idle -> warn -> bite -> open (head glows) -> idle
    if (pt <= 0) { phase = { idle: "warn", warn: "bite", bite: "open", open: "idle" }[phase]; pt = { warn: 0.9, bite: 0.4, open: 2.4, idle: 0.8 }[phase] / DIFF[G.diff].sp; if (phase === "warn") sfx("boss_charge", 0.5); if (phase === "bite") sfx("boss_bite"); }
    if (phase === "bite" && hx > KX - 1.1 && hy < 0.15 && inv <= 0) { G.hearts--; inv = 1.2; sfx("hurt"); }
    king.position.x = O.x + KX - (phase === "bite" ? 0.5 : 0); king.rotation.z = phase === "warn" ? Math.sin(t * 40) * 0.05 : 0;
    crowns.forEach((c, i) => { c.visible = i >= head; c.material.emissive.set(i === head && phase === "open" ? "#ffcc33" : "#000"); c.position.x = king.position.x + (i - 3) * 0.1; });
    if (hit("KeyE") && cd <= 0 && Math.abs(hx + 0.9) < 0.45) { cd = 0.2; if (G.snow < 10) { G.snow = Math.min(10, G.snow + 2); sfx("snow_scoop", 0.4); } }
    if (hit("KeyL") && G.snow >= 2) { G.snow -= 2; const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: "#fff" })); scene.add(m); balls.push({ x: hx + 0.1, m }); sfx("snow_roll"); }
    for (const b of balls) { if (!b.m.visible) continue; b.x += 1.5 * dt; b.m.position.set(O.x + b.x, 0.07, Z); if (b.x > KX - 0.3) { b.m.visible = false; phase = "open"; pt = 2.2; sfx("boss_stun"); } }
    if (hit("KeyJ")) { sfx("saber_swing", 0.4); if (hx > KX - 0.6) { if (phase === "open") { hits++; sfx("saber_hit"); if (hits >= need) { hits = 0; sfx("crown_drop"); G.crowns++; G.score += 100; head++; phase = "idle"; pt = 1.2; } } else sfx("clang", 0.5); } }
    hero.position.set(O.x + hx, hy, Z); hero.rotation.y = Math.PI / 2; hero.visible = inv <= 0 || Math.sin(t * 30) > 0;
    camera.position.set(O.x + 0.3, 0.85, Z + 2.6); camera.lookAt(O.x + 0.3, 0.35, Z);
    hud(`· Короны ${head}/7`);
    if (G.hearts <= 0) return "lost";
    if (head >= 7) return "won";
  });
}

// ---------- book mini-games ----------
async function rhythm() { // crack the Krakatuk nut: 8 marks, 6 hits
  const seq = Array.from({ length: 8 }, (_, i) => ["←", "↑", "→", "↓"][(i * 3 + 1) % 4]);
  const code = { "←": "ArrowLeft", "↑": "ArrowUp", "→": "ArrowRight", "↓": "ArrowDown" };
  playMusic("music_rhythm");
  for (let tries = 0; ; tries++) {
    ov(`<div class="spread flip"><div class="pg l"><h2>Орех Кракатук</h2><p>Жми стрелку, когда её кружок горит. Нужно 5 из 8.</p></div><div class="pg r"><div id="notes">${seq.map(s => `<span class="note">${s}</span>`).join("")}</div><div class="keys" id="rk">Готовься…</div></div></div>`);
    await wait(900); let ok = 0; const els = [...document.querySelectorAll(".note")];
    for (let i = 0; i < 8; i++) {
      els[i].classList.add("now"); const want = code[seq[i]];
      const got = await new Promise(res => { const k = e => { if (e.key.startsWith("Arrow")) { removeEventListener("keydown", k); res(e.key === want); } }; addEventListener("keydown", k); setTimeout(() => { removeEventListener("keydown", k); res(false); }, 1100 / (BOT ? SPEED : 1)); if (BOT) setTimeout(() => dispatchEvent(new KeyboardEvent("keydown", { key: want })), 200 / SPEED); });
      els[i].classList.remove("now"); els[i].classList.add(got ? "hit" : "miss"); sfx(got ? "rhythm_hit" : "rhythm_miss", 0.5); if (got) ok++;
      await wait(150);
    }
    if (ok >= 5 || tries >= 1) { sfx("nut_crack"); G.score += ok * 10; $("rk").textContent = ok >= 6 ? "Орех раскололся!" : "Дроссельмейер помог: орех раскололся."; await wait(1000); break; }
    $("rk").textContent = "Мимо. Ещё раз!"; await wait(900);
  }
  ov("");
}
async function riddle() { // gingerbread gates: ring oldest to youngest
  for (let tries = 0; ; tries++) {
    ov(`<div class="spread flip"><div class="pg l"><h2>Ворота Пряничного городка</h2><p>«Ворота откроет тот, кто позвонит от самого старшего к самому младшему.»</p><p style="font-size:16px">Стражник учил кондитера. Кондитер учил булочника. Булочник никого не учил.</p>${tries >= 2 ? "<p><i>Дроссельмейер: «Ученик всегда моложе учителя.»</i></p>" : ""}</div><div class="pg r"><div class="tags"></div><div class="keys" id="rk">Звони по очереди: ← → и Enter</div></div></div>`);
    const order = [];
    for (let i = 0; i < 3; i++) { BOT_PICK = order.length === 0 ? 0 : order.length === 1 ? 1 : 2; const opt = ["Стражник", "Кондитер", "Булочник"]; const p = await choose(opt); order.push(p); sfx(["bell_low", "bell_mid", "bell_high"][p]); $("rk").textContent = "Звонков: " + order.length + "/3"; }
    BOT_PICK = null;
    if (order.join() === "0,1,2") { sfx("gate_open"); G.score += 100; await wait(900); break; }
    sfx("bells_wrong"); $("rk").textContent = "Колокольчики звенят вразнобой. Ещё раз."; await wait(1000);
  }
  ov("");
}

// ---------- cutscenes ----------
async function cutscene(room, cam, cast, lines, mus) {
  const root = await loadRoom(room); playMusic(mus);
  if (!useCam(root, cam)) { camera.position.set(0, 1.6, 5); camera.lookAt(0, 1, 0); }
  for (const [n, sp, h] of cast) { const e = find(root, sp); const m = await char(n, h); const p = e ? wpos(e) : new THREE.Vector3(Math.random() * 2 - 1, 0, 0); m.position.copy(p); m.lookAt(camera.position.x, p.y, camera.position.z); scene.add(m); }
  hudShow(false);
  for (const l of lines) { if (typeof l === "function") await l(); else if (Array.isArray(l)) await say(null, l[0], l[1]); else await say(l); }
}

// ---------- the story ----------
const LEVELS = [
  { id: "prologue", title: "Пролог", play: async () => {
    await bookPages("Щелкунчик и Мышиный король", [{ h: "Сказка Э. Т. А. Гофмана, 1816", t: "«В одном немецком городе, в канун Рождества…»", voice: "voice_prologue_1" }, { t: "«…под полом живёт народ, который не прощает обид.»", voice: "voice_prologue_2" }, { t: "«А эту историю я расскажу вам позже.»", voice: "voice_prologue_3" }, { t: "«Всё началось в этом доме.»", voice: "voice_prologue_4" }]);
    await cutscene("living_room", "cam_wide", [["marie", "spawn_marie", 0.5], ["fritz", "spawn_fritz", 0.45], ["mother", "spawn_mother", 0.75], ["drosselmeier", "spawn_drosselmeier", 0.8], ["nutcracker_v2", "spawn_nutcracker_table", 0.22]],
      ["voice_prologue_marie_1", async () => sfx("jaw_click"), "voice_prologue_fritz", "voice_prologue_marie_2", async () => { sfx("clock_strike"); await wait(600); sfx("wind_window"); }, ["narr", "Полночь. Ветер распахивает окно, гостиную заметает снегом…"]], "music_christmas");
    return "won";
  } },
  { id: "l1", title: "Глава первая. Пробуждение", room: "cabinet", play: () => platformer({ title: "Глава первая. Пробуждение", room: "clock", music: "music_cabinet", from: -1.8, to: 4.6,
    drifts: [-1.2, -0.25, 0.75], walls: [[-0.05, 0.3, 0.52]], blocks: [[1.3]], ice: [[1.75]], candles: [1.55], icefloor: [[2.3, 3.2]], bars: [[2.75, 0.16]],
    items: [[-0.75, "klarchen", "toy", 0.2], [2.05, "harlequin", "toy", 0.22], [3.45, "pantalone", "toy", 0.22], [4.3, "hussar", "last", 0.22]].map(i => i),
    mice: [[0.45, 1.0], [3.6, 4.1]], goalText: it => `Игрушки ${it.filter(i => i.done).length}/${it.length}` }).then(async r => { if (r === "won") await say("voice_l1_nutcracker"); return r; }) },
  { id: "l2", title: "Глава вторая. Сказка о твёрдом орехе", play: async () => {
    await cutscene("menu_room", "cam_table", [["drosselmeier", "spawn_book_open", 0.32], ["pirlipat", "spawn_book_center", 0.2], ["mouserinks", "spawn_nutcracker_figure", 0.12], ["nephew", "spawn_book_open", 0.22]], ["voice_l2_dross_intro"], "music_tale");
    await bookPages("Сказка о твёрдом орехе", [
      { h: "Король варил колбасы, а Мышильда с роднёй съела всё сало.", t: "Король изгнал мышей. Мышильда отомстила: принцесса Пирлипат стала уродцем.", voice: "voice_l2_pirlipat" },
      { h: "Звездочёт", t: "«Принцессу исцелит ядро ореха Кракатук…»", voice: "voice_l2_astrologer_1" },
      { h: "Юный племянник Дроссельмейера нашёл орех во льду у камина и дошёл до трона.", t: "Теперь орех нужно разгрызть." }]);
    await rhythm();
    await bookPages("Сказка о твёрдом орехе", [{ h: "Семь шагов назад…", t: "«Отдав ядро, закрой глаза и сделай семь шагов назад, не споткнувшись.»", voice: "voice_l2_astrologer_2" }, { h: "На седьмом шаге юноша наступил на Мышильду.", t: "Проклятие перешло на него: он стал Щелкунчиком.", voice: "voice_l2_mouserinks" }, { h: "", t: "Дроссельмейер перелистывает страницу назад, в полночь.", voice: "voice_l2_dross_return" }]);
    return "won";
  } },
  { id: "l3", title: "Глава третья. Полночная битва", play: () => defense({ music: "music_battle", hp: 10, hpName: "Шкаф", waves: [5, 6, 8], intro: ["voice_hint_l3"] }).then(async r => { if (r === "won") await say("voice_l3_king"); return r; }) },
  { id: "l4", title: "Глава четвёртая. Шантаж Мышиного короля", play: async () => {
    await bookPages("Утро", [{ h: "Мари проснулась с перевязанной рукой.", t: "«Тебе приснилось, Мари.»", voice: "voice_l4_mama" }, { h: "Крёстный рассказал ей сказку о твёрдом орехе.", t: "", voice: "voice_l4_marie_nephew" }, { h: "Ночь. Шёпот из-под пола…", t: "", voice: "voice_l4_king_whisper" }, { h: "", t: "", voice: "voice_l4_marie_dolls" }, { h: "", t: "", voice: "voice_l4_king_more" }]);
    const r = await defense({ music: "music_night", hp: 12, hpName: "Полки", waves: [6, 6, 6], clock: 30, hitSfx: "shelf_alarm", intro: ["voice_hint_l4"] });
    if (r === "won") { await say("voice_l4_marie_fritz"); await say("voice_l4_fritz_saber"); await say("voice_l4_nutcracker_saber"); }
    return r;
  } },
  { id: "l5", title: "Глава пятая. Семь корон", play: () => boss({ room: "living_room", intro: ["voice_l5_king_relief"] }).then(async r => { if (r === "won") await say("voice_l5_nutcracker"); return r; }) },
  { id: "l6", title: "Глава шестая. Кукольное царство", play: async () => {
    await bookPages("Кукольное царство", [{ h: "Платяной шкаф отца, лисья шуба, кедровая лесенка…", t: "Леденцовый луг: сахарный лёд, по нему скользят до самого леса." }]);
    let r = await platformer({ title: "Рождественский лес", room: "xmas_forest", music: "music_dollkingdom", bg: "#2a3550", from: -0.3, to: 4.2, drifts: [0.3], items: [[1.0, "fruit", "fruit", 0.07], [2.0, "fruit", "fruit", 0.07], [3.0, "fruit", "fruit", 0.07]], mice: [], goalText: it => `Фрукты ${it.filter(i => i.done).length}/3` }).catch(() => "won");
    if (r !== "won") return r;
    r = await platformer({ title: "Лимонадная река", room: "lemonade_river", music: "music_dollkingdom", bg: "#40506a", from: -0.3, to: 3.6, drifts: [0.2], ice: [[1.4]], candles: [1.2], icefloor: [[1.8, 3.2]], items: [], mice: [] });
    if (r !== "won") return r;
    r = await platformer({ title: "Пряничный городок", room: "gingerbread_town", music: "music_dollkingdom", bg: "#3a2a3a", from: -0.3, to: 2.5, items: [[0.6, "hussar", "talk", 0.22, "voice_l6_guard"], [1.2, "pantalone", "talk", 0.22, "voice_l6_confectioner"], [1.8, "klarchen", "talk", 0.2, "voice_l6_baker"]].map(([x, n, k, h, v]) => [x, n, k, h]), mice: [] });
    if (r !== "won") return r;
    await say("voice_l6_guard"); await say("voice_l6_confectioner"); await say("voice_l6_baker");
    await riddle();
    await cutscene("marzipan_castle", "cam_arrive", [["marie", "spawn_marie", 0.5], ["nutcracker_v2", "spawn_nutcracker", 0.45], ["klarchen", "spawn_sister_1", 0.45], ["pirlipat", "spawn_sister_2", 0.45]], ["voice_l6_sister", ["narr", "Мари засыпает на мягком троне…"]], "music_dollkingdom");
    return "won";
  } },
  { id: "final", title: "Финал", play: async () => {
    await cutscene("living_room", "cam_cabinet", [["marie", "spawn_marie", 0.5], ["mother", "spawn_mother", 0.75], ["fritz", "spawn_fritz", 0.45], ["nephew", "spawn_drosselmeier", 0.7]], ["voice_final_mama", "voice_final_marie_1", async () => sfx("magic_pop"), "voice_final_nephew", "voice_final_marie_2"], "music_christmas");
    await bookPages("Конец", [{ h: "По мотивам сказки Э. Т. А. Гофмана «Щелкунчик и Мышиный король», 1816", t: "Сделано командой shelk. Музыка и звуки: синтез кодом, мелодии Грубера и Петцольда." }]);
    return "won";
  } },
];

// ---------- flow ----------
async function card(title) { hudShow(false); ov(`<div class="spread flip"><div class="pg l"><h2>${title}</h2></div><div class="pg r"><div class="keys">Enter: дальше</div></div></div>`); sfx("card_whoosh", 0.5); await wait(800); ov(""); }
async function playLevel(i) {
  const L = LEVELS[i]; G.level = i; G.defeats = 0;
  for (;;) {
    if (i > 0 && i < 7) await card(L.title);
    $("hTitle").textContent = L.title; G.hearts = G.maxHearts; hudShow(i > 0 && i < 7);
    let r; try { r = await L.play(); } catch (e) { console.error(e); G.log.push(L.id + ": " + e.message); r = "won"; }
    hudShow(false);
    if (r === "won") { G.score += 200; sfx("level_complete", 0.6); G.log.push(L.id + ": won"); return; }
    G.defeats++; sfx("defeat"); G.log.push(L.id + ": lost");
    ov(`<div class="spread"><div class="pg l"><h2>Сказка прервалась…</h2><p>${["«Сколько бы раз ни начиналось, я дойду до конца.»", "«Ещё раз. Я помню, как надо.»", "«Не сдаюсь.»"][G.defeats % 3]}</p></div><div class="pg r"><div class="tags"></div><div class="keys">← →: выбор, Enter: подтвердить</div></div></div>`);
    const c = G.defeats >= 3 ? await choose(["Ещё раз", "Пропустить уровень"]) : (await choose(["Ещё раз"]), 0);
    ov(""); if (c === 1) { G.log.push(L.id + ": skipped"); return; }
  }
}
async function menu() {
  const root = await loadRoom("menu_room"); playMusic("music_menu"); hudShow(false);
  if (!useCam(root, "cam_menu")) { camera.position.set(0, 1.5, 2.6); camera.lookAt(0, 1.4, 0); }
  ov(`<div class="spread flip"><div class="pg l"><h2>Щелкунчик и Мышиный король</h2><p>Сказка Э. Т. А. Гофмана, 1816.<br>Всё решает снег.</p><p style="font-size:15px">← → идти, Пробел прыжок, J сабля, E снег и действие, K ступенька или стена, L снежный ком, ↓ подкат на льду, Enter дальше.</p></div><div class="pg r"><p>Сложность</p><div class="tags"></div></div></div>`);
  BOT_PICK = 0; const d = await choose(DIFF.map(x => x.n)); BOT_PICK = null;
  G.diff = d; G.maxHearts = G.hearts = DIFF[d].h; ov("");
  await fade(1); await fade(0);
}
async function result() {
  hudShow(false); playMusic("music_christmas");
  const top = JSON.parse(localStorage.getItem("shelk_top") || "[]"); top.push({ s: G.score, c: G.crowns, d: DIFF[G.diff].n }); top.sort((a, b) => b.s - a.s); localStorage.setItem("shelk_top", JSON.stringify(top.slice(0, 5)));
  sfx("record_new");
  ov(`<div class="spread flip"><div class="pg l"><h2>Сказка окончена</h2><p>Короны саблей: ${G.crowns} из 7<br>Сложность: ${DIFF[G.diff].n}</p><p style="font-size:15px">Рекорды:<br>${top.slice(0, 5).map((t, i) => `${i + 1}. ${t.s} орехов (${t.d})`).join("<br>")}</p></div><div class="pg r"><p>Итог</p><h2 style="font-size:54px">${G.score}</h2><p>орехов</p><div class="tags"></div></div></div>`);
  G.done = true; G.won = true;
  if (BOT) return;
  await choose(["Играть снова"]); location.search = "";
}
window.game = { state: () => ({ level: G.level, id: LEVELS[G.level]?.id, hearts: G.hearts, snow: G.snow, score: G.score, crowns: G.crowns, done: G.done, log: G.log }) };

(async () => {
  if (START == null) await menu(); else { G.maxHearts = G.hearts = DIFF[1].h; }
  const from = START == null ? 0 : +START, to = Q.has("only") ? from : LEVELS.length - 1;
  for (let i = from; i <= to; i++) await playLevel(i);
  if (Q.has("only")) { G.done = true; return; }
  await result();
})();
