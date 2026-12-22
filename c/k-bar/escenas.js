/* K-BAR: carrito con barra de snacks en 3D, todo hecho con código */
import * as T from "three";
import { RoomEnvironment } from "./tres/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./tres/RoundedBoxGeometry.js";

const V = (x, y, z) => new T.Vector3(x, y, z), tope = (x) => Math.max(0, Math.min(1, x)), suave = (x) => { x = tope(x); return x * x * (3 - 2 * x); };
let sem = 11; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * az();
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- base: lienzo transparente que encaja el modelo en un hueco de la página ---- */
const monta = (lienzo, hueco, ancho, alza, fov = 24) => {
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "high-performance" });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.06; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const e = new T.Scene(), c = new T.PerspectiveCamera(fov, 1, .1, 120), pm = new T.PMREMGenerator(r); e.environment = pm.fromScene(new RoomEnvironment(), .03).texture; e.environmentIntensity = .55; pm.dispose();
  const sol = new T.DirectionalLight("#FFE6BE", 2.9); sol.position.set(-5, 9, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 7, bottom: -4, far: 26 }); e.add(sol);
  const contra = new T.DirectionalLight("#FFC98A", 1.1); contra.position.set(6, 4, -5); e.add(contra);
  const piso = new T.Mesh(new T.PlaneGeometry(60, 30), new T.ShadowMaterial({ opacity: .3 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; e.add(piso);
  let ult = 0, lento = 0, n = 0;
  const o = { r, e, c, sol, u: 1, nit: 1, sucio: 2,
    dibuja() { /* si el equipo va lento, baja un poco la nitidez para que siga fluido */
      const t = performance.now(), d = t - ult; ult = t; if (d < 200 && ++n > 20) { lento = lento * .95 + d * .05; if (n > 70 && lento > 24 && o.nit > .55) { o.nit *= .82; n = 0; lento = 0; o.mide(); } else if (n === 21) lento = d; }
      r.render(e, c); }, izq: 0, der: 0, mide() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight, b = hueco.getBoundingClientRect(), l = lienzo.getBoundingClientRect(); if (!w || !h || !b.width) return;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * o.nit); r.setSize(w, h, false); const u = b.width / ancho, d = h / u / 2 / Math.tan(fov * Math.PI / 360), x = b.left - l.left + b.width / 2, y = b.top - l.top + b.height / 2;
    c.aspect = w / h; c.position.set(0, alza.mira + d * Math.sin(alza.ang), d * Math.cos(alza.ang)); c.lookAt(0, alza.mira, 0); c.near = d * .2; c.far = d * 4; c.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h); c.updateProjectionMatrix(); o.sucio = 2; Object.assign(o, { u, izq: x / u, der: (w - x) / u, arriba: y / u });
  } };
  o.mide(); return o;
};
const lamina = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const fis = (color, x = {}) => new T.MeshPhysicalMaterial({ color, roughness: .5, ...x });
const malla = (g, m, s = true) => { const o = new T.Mesh(g, m); o.castShadow = s; o.receiveShadow = true; return o; };

/* ---- hotcake: orilla redonda, cara dorada con manchas ---- */
const ruido = (n) => { const g = Array.from({ length: n * n }, () => Math.random()); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), a = suave(X - i), b = suave(Y - j), q = (p, s) => g[((s % n + n) % n) * n + ((p % n + n) % n)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
const caraHotcake = () => {
  const N = 384, r1 = ruido(9), r2 = ruido(26), r3 = ruido(90), bulto = document.createElement("canvas"); bulto.width = bulto.height = N; const cb = bulto.getContext("2d"), ib = cb.createImageData(N, N);
  const mapa = lamina(N, N, (c) => {
    const im = c.createImageData(N, N), P = [[246, 214, 150], [222, 158, 78], [184, 104, 40], [140, 70, 24]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, d = Math.hypot(u - .5, v - .5) * 2, n = r1(u, v) * .5 + r2(u, v) * .33 + r3(u, v) * .17, borde = suave((.97 - d) / .13), t = Math.max(0, Math.min(2.99, borde * (1.15 + n * 1.7) + (1 - borde) * (n * .5) + suave(1 - Math.abs(d - .83) / .09) * .45)), i = Math.floor(t), f = t - i, k = (y * N + x) * 4;
      for (let q = 0; q < 3; q++) im.data[k + q] = P[i][q] * (1 - f) + P[i + 1][q] * f; im.data[k + 3] = 255;
      const poro = r3(u + .3, v) > .8 ? -60 : 0; ib.data[k] = ib.data[k + 1] = ib.data[k + 2] = 130 + n * 90 + poro; ib.data[k + 3] = 255;
    } c.putImageData(im, 0, 0);
  }); cb.putImageData(ib, 0, 0); return { map: mapa, bumpMap: new T.CanvasTexture(bulto) };
};
const GROSOR = .34;
const geoHotcake = (seg = 72) => {
  const p = [[0, 0], [.5, .002], [.8, .01]]; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; p.push([.87 + Math.cos(a) * .13, GROSOR * .48 + Math.sin(a) * GROSOR * .47]); } p.push([.78, GROSOR * .985], [.6, GROSOR], [.35, GROSOR * 1.03], [0, GROSOR * 1.05]);
  const g = new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), seg), a = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < a.count; i++) { let x = a.getX(i), z = a.getZ(i); const y = a.getY(i), n = Math.atan2(z, x), k = 1 + .018 * Math.sin(n * 3 + 1) + .012 * Math.sin(n * 5 + 2) + .006 * Math.sin(n * 11); uv.setXY(i, .5 + x * .497, .5 + z * .497); a.setXYZ(i, x * k, y, z * k); }
  g.computeVertexNormals(); return g;
};
let matHot; const hotcake = () => matHot ??= new T.MeshPhysicalMaterial({ ...caraHotcake(), bumpScale: 1.4, roughness: .62, sheen: .35, sheenColor: new T.Color("#FFD79A"), sheenRoughness: .5 });

/* junta en una sola pieza todo lo que comparte material, para que pinte rápido */
const junta = (g) => {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), por = new Map(), M = new T.Matrix4(), quita = [];
  g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.renderOrder || o.material.transparent) return; const k = o.material.uuid + o.castShadow; if (!por.has(k)) por.set(k, []); por.get(k).push(o); });
  for (const l of por.values()) { if (l.length < 2) continue; const P = { position: [], normal: [], uv: [] }, col = l.every((o) => o.geometry.attributes.color); if (col) P.color = [];
    for (const o of l) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); const n = q.attributes.position.count; for (const a in P) { const t = q.attributes[a]; P[a].push(t ? t.array : new Float32Array(n * (a === "uv" ? 2 : 3))); } quita.push(o); }
    const b = new T.BufferGeometry(); for (const a in P) { const N = P[a].reduce((x, y) => x + y.length, 0), v = new Float32Array(N); let i = 0; for (const x of P[a]) { v.set(x, i); i += x.length; } b.setAttribute(a, new T.BufferAttribute(v, a === "uv" ? 2 : 3)); }
    const m = malla(b, l[0].material, l[0].castShadow); g.add(m); }
  quita.forEach((o) => o.removeFromParent()); return g;
};
/* ---- barra de snacks de la vitrina ---- */
const barra = () => {
  const g = new T.Group(), Y = 1.95, madera = fis("#7A4A26", { roughness: .55 }), loza = fis("#FBF4E4", { roughness: .25, clearcoat: 1, side: T.DoubleSide }), laton = fis("#D6A24C", { metalness: 1, roughness: .24 });
  const pon = (m, x, y, z, p = g) => { m.position.set(x, y, z); p.add(m); return m; }, caja = (w, h, d, m, x, y, z) => pon(malla(new RoundedBoxGeometry(w, h, d, 3, .015), m), x, y, z);
  const base = (x, z, r, y) => { pon(malla(new T.CylinderGeometry(r, r * .96, .03, 40), loza), x, y, z); const a = pon(malla(new T.TorusGeometry(r, .012, 8, 40), laton), x, y + .012, z); a.rotation.x = Math.PI / 2; };
  /* escalón de atrás */
  caja(2.6, .42, .5, madera, 0, Y + .2, -.36); caja(2.62, .025, .52, laton, 0, Y + .42, -.36); const Y2 = Y + .435;
  /* galletas con chispas de chocolate */
  const gal = new T.CylinderGeometry(1, .94, .24, 30, 2); { const q = gal.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), n = Math.atan2(z, x), k = 1 + .035 * Math.sin(n * 5) + .025 * Math.sin(n * 9 + 1); q.setX(i, x * k); q.setZ(i, z * k); } gal.computeVertexNormals(); }
  const dGal = (n, f) => lamina(256, 256, (c) => { c.fillStyle = f; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${az() > .5 ? "255,214,140" : "120,66,22"},.16)`; c.beginPath(); c.arc(az() * 256, az() * 256, 3 + az() * 11, 0, 7); c.fill(); } for (let i = 0; i < n; i++) { const a = az() * 6.28, d = Math.sqrt(az()) * 100; c.fillStyle = "#32180B"; c.beginPath(); c.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 13 + az() * 6, 10 + az() * 5, az() * 3, 0, 7); c.fill(); } });
  const mG = fis("#fff", { map: dGal(17, "#C98A45"), roughness: .8 }), mGo = fis("#BE7E3C", { roughness: .85 }), galleta = (r) => { const m = malla(gal, [mGo, mG, mG]); m.scale.setScalar(r); return m; };
  base(-1.0, .3, .3, Y + .02); for (const [dx, dz, n] of [[-.12, -.04, 5], [.13, -.07, 4], [.01, .13, 3]]) for (let i = 0; i < n; i++) { const c = pon(galleta(.145), -1.0 + dx + entre(-.012, .012), Y + .055 + i * .037, .3 + dz); c.rotation.y = az() * 6; } { const c = pon(galleta(.15), -.98, Y + .27, .42); c.rotation.set(1.15, .3, 0); }
  /* mini hotcakes con fresa */
  const gh = geoHotcake(32); base(-.3, .3, .3, Y + .02); for (const [dx, dz, n] of [[-.12, -.05, 4], [.13, -.05, 3], [0, .13, 3]]) { for (let i = 0; i < n; i++) { const h = pon(malla(gh, hotcake()), -.3 + dx, Y + .036 + i * .052, .3 + dz); h.scale.setScalar(.15); h.rotation.y = az() * 6; } const f = pon(fresa(.058), -.3 + dx, Y + .09 + n * .052, .3 + dz); f.rotation.set(entre(-.3, .3), az() * 6, entre(-.3, .3)); }
  /* donas glaseadas */
  const masa = fis("#D79A50", { roughness: .7 }), gd = new T.TorusGeometry(.105, .058, 16, 32), gz = new T.TorusGeometry(.105, .061, 14, 32), chi = new T.CapsuleGeometry(.006, .022, 3, 6), cc = ["#F2B632", "#F7F0DF", "#3F8E6B", "#E4475B"].map((c) => fis(c, { roughness: .4 }));
  const dona = (color) => { const d = new T.Group(); const a = malla(gd, masa); a.rotation.x = Math.PI / 2; const z = malla(gz, fis(color, { roughness: .2, clearcoat: 1 })); z.rotation.x = Math.PI / 2; z.position.y = .014; z.scale.set(.99, .99, .93); d.add(a, z); for (let i = 0; i < 16; i++) { const u = az() * 6.28, v = entre(-.034, .034), m = new T.Mesh(chi, cc[i % 4]); m.position.set(Math.cos(u) * (.105 + v), .014 + Math.sqrt(.058 ** 2 - v * v), Math.sin(u) * (.105 + v)); m.rotation.set(Math.PI / 2, 0, az() * 6); d.add(m); } return d; };
  base(.4, .3, .31, Y + .02); [["#E98AA6", -.14, 0, -.06], ["#4A2413", .14, 0, -.06], ["#F6E7C8", 0, 0, .14], ["#E98AA6", 0, 1, -.02]].forEach(([c, dx, n, dz]) => { const d = pon(dona(c), .4 + dx, Y + .095 + n * .108, .3 + dz); d.rotation.set(n ? .1 : .05, az() * 6, 0); });
  /* palomitas en cajita */
  const raya = lamina(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#F8EFDB" : "#B5242C"; c.fillRect(i * 32, 0, 32, 256); } }), mR = fis("#fff", { map: raya, roughness: .6 }), mPal = fis("#FFF3CF", { roughness: .85 }), gb = new T.IcosahedronGeometry(1, 1);
  const palomitas = (x, y, z, e) => { const c = pon(new T.Group(), x, y, z); c.scale.setScalar(e); const b = malla(new T.CylinderGeometry(.17, .125, .3, 4, 1, true).rotateY(Math.PI / 4), mR); pon(b, 0, .15, 0, c); for (let i = 0; i < 46; i++) { const a = az() * 6.28, d = Math.sqrt(az()) * .125, m = malla(gb, mPal), h = .3 + (1 - (d / .13) ** 2) * .085 * az(); m.scale.set(entre(.026, .04), entre(.024, .036), entre(.026, .04)); m.rotation.set(az() * 6, az() * 6, 0); pon(m, Math.cos(a) * d, h, Math.sin(a) * d, c); } };
  palomitas(1.05, Y, .32, 1.12);
  /* bolsas de papas */
  const bolsa = (fondo, tinta, txt) => { const N = 20, geo = new T.PlaneGeometry(.4, .56, N, N), at = geo.clone().rotateY(Math.PI), infla = (q, s) => { const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .2, v = p.getY(i) / .28, k = Math.pow(Math.max(0, 1 - u * u), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 5)), .7), arr = .006 * Math.sin(u * 26) * suave((Math.abs(v) - .62) / .3); p.setZ(i, s * (k * .085 + .002) + arr); p.setX(i, p.getX(i) * (1 - .06 * (1 - Math.abs(v)))); } q.computeVertexNormals(); }; infla(geo, 1); infla(at, -1);
    const t = lamina(400, 560, (c) => { c.fillStyle = fondo; c.fillRect(0, 0, 400, 560); c.fillStyle = tinta; c.fillRect(0, 0, 400, 34); c.fillRect(0, 526, 400, 34); c.beginPath(); c.ellipse(200, 205, 150, 92, 0, 0, 7); c.fill(); c.fillStyle = fondo; c.font = '82px "Abril Fatface", serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 200, 210); for (const [x, y, r] of [[130, 400, -.4], [262, 392, .5], [198, 446, .1]]) { c.save(); c.translate(x, y); c.rotate(r); const q = c.createRadialGradient(0, 0, 6, 0, 0, 66); q.addColorStop(0, "#FBDD84"); q.addColorStop(1, "#E3A634"); c.fillStyle = q; c.beginPath(); c.ellipse(0, 0, 68, 48, 0, 0, 7); c.fill(); c.restore(); } });
    const m = fis("#fff", { map: t, roughness: .3, metalness: .15, clearcoat: .6, clearcoatRoughness: .25 }), b = new T.Group(); b.add(malla(geo, m), malla(at, m)); return b; };
  [["#D9A02B", "#8C1D22", "Papas", -1.06], ["#B5242C", "#F8EFDB", "Fritas", -.68], ["#1F6B4A", "#F6E3AE", "Papas", -.3]].forEach(([a, b, t, x], i) => { const q = pon(bolsa(a, b, t), x, Y2 + .275, -.32 - (i % 2) * .05); q.rotation.set(-.1, entre(-.1, .1), entre(-.04, .04)); });
  /* frascos de dulces */
  const vidrio = new T.MeshPhysicalMaterial({ color: "#F3FBF6", transparent: true, opacity: .2, roughness: .04, envMapIntensity: 2, depthWrite: false }), gs = new T.SphereGeometry(1, 14, 10);
  const frasco = (x, cols, alto) => { const n = Math.round(alto * 190), im = new T.InstancedMesh(gs, fis("#fff", { roughness: .22, clearcoat: 1 }), n), d = new T.Object3D(); for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt((i % 11 + .5) / 11) * .108; d.position.set(x + Math.cos(a) * r, Y2 + .035 + i / n * (alto - .1), -.34 + Math.sin(a) * r); d.scale.setScalar(.03); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, new T.Color(cols[Math.floor(az() * cols.length)])); } im.castShadow = im.receiveShadow = true; g.add(im); const v = pon(new T.Mesh(new T.CylinderGeometry(.148, .148, alto, 32), vidrio), x, Y2 + alto / 2, -.34); v.renderOrder = 2; pon(malla(new T.CylinderGeometry(.152, .152, .045, 32), laton), x, Y2 + alto + .02, -.34); pon(malla(gs, laton), x, Y2 + alto + .062, -.34).scale.setScalar(.028); };
  frasco(.1, ["#E4475B", "#F2B632", "#3F8E6B", "#F39A3D", "#8B5FB0"], .46); frasco(.46, ["#5A2C16", "#3A1A0C", "#F6E7C8"], .4);
  /* pretzels en barra y churros */
  const mCh = fis("#C27A35", { roughness: .85 }), vaso = pon(malla(new T.CylinderGeometry(.13, .1, .24, 30, 1, true), loza), .82, Y2 + .12, -.34); vaso.material = loza; const gc = new T.CylinderGeometry(.026, .026, .48, 7); for (let i = 0; i < 9; i++) { const a = i * .698, m = pon(malla(gc, mCh), .82 + Math.cos(a) * .07, Y2 + .28 + (i % 3) * .02, -.34 + Math.sin(a) * .07); m.rotation.set(Math.sin(a) * .16, a, -Math.cos(a) * .16); }
  palomitas(1.13, Y2, -.34, 1); return g;
};

/* ================= carrito ================= */
export const carrito = async (lienzo, hueco) => {
  const letraLista = document.fonts.load('80px "Abril Fatface"').catch(() => {}); await Promise.race([letraLista, new Promise((r) => setTimeout(r, 900))]);
  const o = monta(lienzo, hueco, 4, { mira: 2.26, ang: .07 }), g = new T.Group(), caja = new T.Group(); g.add(caja); o.e.add(g); g.rotation.y = -.3;
  const laton = fis("#D6A24C", { metalness: 1, roughness: .24 }), laca = fis("#F1E3C4", { roughness: .32, clearcoat: 1, clearcoatRoughness: .12 }), verde = fis("#123B2C", { roughness: .4, clearcoat: .8, clearcoatRoughness: .2 }), hule = fis("#17120f", { roughness: .75 });
  const caj = (w, h, d, m, x, y, z, r = .05) => { const b = malla(new RoundedBoxGeometry(w, h, d, 4, r), m); b.position.set(x, y, z); caja.add(b); return b; }, tubo = (r, h, m, x, y, z) => { const b = malla(new T.CylinderGeometry(r, r, h, 18), m); b.position.set(x, y, z); caja.add(b); return b; };
  caj(3.16, 1.1, 1.5, laca, 0, 1.2, 0, .08); caj(3.2, .1, 1.54, verde, 0, .7, 0, .04); caj(3.42, .13, 1.76, laton, 0, 1.82, 0, .05); caj(3.1, .06, 1.44, verde, 0, 1.91, 0, .02);
  /* letrero y filete */
  const pintaLetrero = (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "#B98533"; c.lineWidth = 9; c.beginPath(); c.roundRect(26, 26, w - 52, h - 52, 46); c.stroke(); c.lineWidth = 3; c.beginPath(); c.roundRect(46, 46, w - 92, h - 92, 32); c.stroke(); c.fillStyle = "#143C2D"; c.font = '300px "Abril Fatface", serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("K-BAR", w / 2, h / 2 + 12); }, letra = lamina(1400, 480, pintaLetrero); letraLista.then(() => { pintaLetrero(letra.image.getContext("2d"), 1400, 480); letra.needsUpdate = true; o.sucio = 2; });
  const placa = new T.Mesh(new T.PlaneGeometry(2.98, 1.02), fis("#fff", { map: letra, transparent: true, roughness: .35, clearcoat: 1 })); placa.position.set(0, 1.22, .757); placa.receiveShadow = true; caja.add(placa);
  for (const x of [-1.52, 1.52]) for (const z of [-.76, .76]) { tubo(.045, 1.95, laton, x, 2.85, z); const b = malla(new T.SphereGeometry(.075, 18, 12), laton); b.position.set(x, 1.95, z); caja.add(b); }
  /* vitrina con mini hotcakes */
  const vid = new T.MeshPhysicalMaterial({ color: "#EAF6EE", transparent: true, opacity: .13, roughness: .03, metalness: 0, envMapIntensity: 2.2, depthWrite: false, side: T.DoubleSide }), cris = new T.Mesh(new T.BoxGeometry(2.72, 1.36, 1.3), vid); cris.position.set(0, 2.63, 0); cris.renderOrder = 3; caja.add(cris);
  for (const y of [1.97, 3.32]) for (const z of [-.66, .66]) { const b = malla(new T.CylinderGeometry(.025, .025, 2.76, 10), laton); b.rotation.z = Math.PI / 2; b.position.set(0, y, z); caja.add(b); }
  for (const x of [-1.37, 1.37]) for (const z of [-.66, .66]) tubo(.025, 1.36, laton, x, 2.63, z);
  caja.add(barra());
  /* toldo a rayas con ondas */
  const pos = [], col = [], CA = new T.Color("#F6EAD0"), CB = new T.Color("#0C3626"), quad = (a, b, c, e, k) => { for (const p of [a, b, c, a, c, e]) { pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); } };
  const Y1 = 4.36, Y0 = 3.78, tira = (A, B, A2, B2, N) => { for (let i = 0; i < N; i++) { const k = i % 2 ? CA : CB, t = i / N, s = (i + 1) / N, a = A.clone().lerp(B, t), b = A.clone().lerp(B, s), c = A2.clone().lerp(B2, s), e = A2.clone().lerp(B2, t); const m = 5; for (let j = 0; j < m; j++) { const q = j / m, w = (j + 1) / m, pan = (x) => Math.sin(x * Math.PI) * .05, l = (p, u, x) => { const r = p.clone().lerp(u, x); r.y -= pan(x); return r; }; quad(l(a, e, q), l(a, e, w), l(b, c, w), l(b, c, q), k); }
    const w2 = c.clone().sub(e), M = 10; for (let j = 0; j < M; j++) { const u = j / M, v = (j + 1) / M, cae = (x) => .1 + .17 * Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2)), p = e.clone().addScaledVector(w2, u), r = e.clone().addScaledVector(w2, v); quad(p, V(p.x, p.y - cae(u), p.z), V(r.x, r.y - cae(v), r.z), r, k); } } };
  const F = [V(-1.4, Y1, .3), V(1.4, Y1, .3), V(-1.8, Y0, 1.12), V(1.8, Y0, 1.12)], B = [V(1.4, Y1, -.3), V(-1.4, Y1, -.3), V(1.8, Y0, -1.12), V(-1.8, Y0, -1.12)];
  tira(...F, 9); tira(F[1], B[0], F[3], B[2], 5); tira(...B, 9); tira(B[1], F[0], B[3], F[2], 5); quad(F[0], F[1], B[0], B[1], CB);
  const gt = new T.BufferGeometry(); gt.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gt.setAttribute("color", new T.Float32BufferAttribute(col, 3)); gt.computeVertexNormals();
  caja.add(malla(gt, new T.MeshPhysicalMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .8, envMapIntensity: .6 }))); caj(2.86, .07, .66, laton, 0, Y1 + .02, 0, .03);
  const foco = new T.MeshStandardMaterial({ color: "#FFE9B8", emissive: "#FFC76A", emissiveIntensity: 1.5 }); for (let i = 0; i < 10; i++) { const b = new T.Mesh(new T.SphereGeometry(.048, 14, 10), foco); b.position.set(-1.62 + i * .36, 3.5, .98); caja.add(b); }
  const luz = new T.PointLight("#FFCE86", 5, 3.2, 1.6); luz.position.set(0, 3.25, .2); caja.add(luz);
  const as = malla(new T.TorusGeometry(.17, .04, 12, 24, Math.PI), laton); as.position.set(1.6, 1.5, 0); as.rotation.set(0, 0, -Math.PI / 2); caja.add(as);
  junta(caja);
  /* ruedas */
  const R = .5, ruedas = []; for (const x of [-.96, .96]) for (const z of [-.84, .84]) {
    const w = new T.Group(); w.add(malla(new T.TorusGeometry(R - .045, .05, 14, 56), hule), malla(new T.TorusGeometry(R - .105, .028, 10, 48), laton)); for (let i = 0; i < 12; i++) { const s = malla(new T.CylinderGeometry(.013, .017, R - .1, 8), laton); s.position.y = (R - .1) / 2; const q = new T.Group(); q.add(s); q.rotation.z = i * Math.PI / 6; w.add(q); }
    const c = malla(new T.CylinderGeometry(.085, .085, .13, 24), laton); c.rotation.x = Math.PI / 2; w.add(c); junta(w); w.position.set(x, R, z); g.add(w); ruedas.push(w);
  } for (const x of [-.96, .96]) { const b = malla(new T.CylinderGeometry(.04, .04, 1.7, 14), laton); b.rotation.x = Math.PI / 2; b.position.set(x, R, 0); g.add(b); caj(.12, .5, .12, verde, x, .68, .6, .03); }
  let entra = quieto ? 0 : -1, sale = 0, t0 = 0, mece = 0, ax, am;
  return { o, llega() { t0 = performance.now(); }, sale(p) { sale = p; }, pinta(ya) {
    if (t0) { const p = tope((ya - t0) / 2100); entra = quieto ? 0 : -Math.pow(1 - p, 3); const q = (ya - t0) / 1000 - 1.05; mece = q > 0 && !quieto ? .042 * Math.exp(-q * 2.3) * Math.sin(q * 8.5) : 0; }
    const x = entra * (o.izq + 3) + sale * (o.der + 3); g.position.x = x; ruedas.forEach((w) => (w.rotation.z = -x / R)); caja.rotation.z = -mece; caja.position.y = Math.abs(mece) * .3;
    /* quieto: se pinta una vez con toda la nitidez y ya no se vuelve a pintar */
    const m = Math.abs(mece) < 2e-4 ? 0 : mece; if (!m) caja.rotation.z = 0; if (x === ax && m === am) { if (o.nit < 1) { o.nit = 1; o.mide(); } if (o.sucio > 0) { o.sucio--; o.r.render(o.e, o.c); } } else { ax = x; am = m; o.sucio = 2; o.dibuja(); }
  } };
};

/* ================= fresa ================= */
let mF, mH, gF; function fresa(r) {
  mF ??= fis("#fff", { roughness: .3, clearcoat: .7, clearcoatRoughness: .2, map: lamina(512, 256, (c, w, h) => { const q = c.createLinearGradient(0, h, 0, 0); q.addColorStop(0, "#C40F1E"); q.addColorStop(.75, "#D91E26"); q.addColorStop(1, "#F08A6A"); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) for (let i = 0; i < 18; i++) { const x = (i + (j % 2) / 2) * w / 18 + 6, y = 26 + j * 25; c.fillStyle = "#8E0A14"; c.beginPath(); c.ellipse(x, y, 5.2, 7, 0, 0, 7); c.fill(); c.fillStyle = "#F2C95C"; c.beginPath(); c.ellipse(x, y, 2.6, 4.4, 0, 0, 7); c.fill(); } }) });
  mH ??= fis("#4C8A2B", { roughness: .6, side: T.DoubleSide });
  if (!gF) { const p = []; for (let i = 0; i <= 22; i++) { const t = i / 22; p.push(new T.Vector2(Math.max(0, Math.pow(Math.sin(Math.pow(t, .72) * Math.PI * .985), .82) * .92), -1.15 + t * 2.1)); } gF = new T.LatheGeometry(p, 28); }
  const g = new T.Group(), f = malla(gF, mF); g.add(f); const h = new T.BufferGeometry(), a = []; for (let i = 0; i < 8; i++) { const u = i * Math.PI / 4, w = .26; a.push(0, .93, 0, Math.cos(u - w) * .5, .99, Math.sin(u - w) * .5, Math.cos(u) * .92, .8 + (i % 2) * .16, Math.sin(u) * .92, 0, .93, 0, Math.cos(u) * .92, .8 + (i % 2) * .16, Math.sin(u) * .92, Math.cos(u + w) * .5, .99, Math.sin(u + w) * .5); }
  h.setAttribute("position", new T.Float32BufferAttribute(a, 3)); h.computeVertexNormals(); g.add(malla(h, mH)); const t = malla(new T.CylinderGeometry(.05, .07, .3, 8), mH); t.position.y = 1.05; g.add(t); g.scale.setScalar(r); return g;
}
