/* Hotcake de Blender: videos y fotos de media/ pintados en un lienzo.
   dorado-00 a dorado-32 = un cuadro cada medio segundo. Los volteos salen de los segundos 4, 10 y 16. */
const M = "media/", W = 720, H = 1280, dos = (n) => String(n).padStart(2, "0");
const TIPOS = ["palido", "perfecto", "quemado"], tope = (x) => Math.max(0, Math.min(1, x));

export const crea = (lienzo) => {
  const c = lienzo.getContext("2d", { alpha: false }), foto = {}, video = {};
  const baja = async (r) => { const x = await fetch(M + r); if (!x.ok) throw new Error(r); return URL.createObjectURL(await x.blob()); };
  const carga = async (k, r) => { const i = new Image(); i.src = await baja(r); await i.decode(); foto[k] = i; };
  const cinta = async (k, r) => {
    const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto";
    const lista = new Promise((si, no) => { v.addEventListener("loadedmetadata", si, { once: true }); v.addEventListener("error", no, { once: true }); });
    v.src = await baja(r); v.load(); await lista; video[k] = v;
  };
  /* primero la foto de inicio; luego todo lo demás */
  const listo = (async () => {
    await carga("fin1", "volteo-perfecto-final.webp"); sucio = true;
    await Promise.all([carga("fin0", "volteo-palido-final.webp"), carga("fin2", "volteo-quemado-final.webp"), cinta("vertido", "vertido.mp4"), ...TIPOS.map((t) => cinta(t, `volteo-${t}.mp4`)), ...Array.from({ length: 33 }, (_, n) => carga("d" + n, `dorado/dorado-${dos(n)}.webp`))]);
  })();

  let modo = "quieto", seg = 10, ini = 0, act = null, falla = false, fin = false, sucio = true, ultimo = 0, visto = 0;
  let ex = 1, ox = 0, oy = 0;
  const mide = () => {
    const w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1, z = Math.max(w / W, h / H), e = Math.min(devicePixelRatio || 1, 1 / z, 2);
    lienzo.width = w * e | 0; lienzo.height = h * e | 0; ex = z * e; ox = (lienzo.width - W * ex) / 2; oy = (lienzo.height - H * ex) / 2; sucio = true;
  };
  mide(); let cambio = false; new ResizeObserver(() => { cambio = true; }).observe(lienzo);
  const pon = (f, a = 1) => { if (!f || a <= 0) return; c.globalAlpha = a; c.drawImage(f, ox, oy, W * ex, H * ex); c.globalAlpha = 1; };
  const dorado = (s, a = 1) => { const p = Math.max(0, Math.min(32, s * 2)), n = Math.floor(p); pon(foto["d" + n], a); if (n < 32) pon(foto["d" + (n + 1)], (p - n) * a); };
  /* cara de abajo según el segundo exacto: mezcla pálido, perfecto y quemado */
  const cara = (s, a = 1) => { const x = s <= 4 ? 0 : s < 10 ? Math.pow((s - 4) / 6, .75) : 1 + tope((s - 10) / 3.5), n = Math.min(1, Math.floor(x)); pon(foto["fin" + n], a); pon(foto["fin" + (n + 1)], (x - n) * a); };

  /* vapor: manchas suaves que suben; gris oscuro si se quema */
  const mancha = document.createElement("canvas"); mancha.width = mancha.height = 128;
  { const m = mancha.getContext("2d"); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, r = Math.random() * 30, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, t = 12 + Math.random() * 18, g = m.createRadialGradient(x, y, 0, x, y, t); g.addColorStop(0, "rgba(255,232,214,.10)"); g.addColorStop(1, "rgba(255,232,214,0)"); m.fillStyle = g; m.fillRect(0, 0, 128, 128); } }
  const humo = document.createElement("canvas"); humo.width = humo.height = 128;
  { const m = humo.getContext("2d"); m.drawImage(mancha, 0, 0); m.globalCompositeOperation = "source-in"; m.fillStyle = "#6d625e"; m.fillRect(0, 0, 128, 128); }
  const vapor = (ya, s) => {
    const fuerza = tope(s / 4), quema = tope((s - 11) / 4);
    for (let i = 0; i < 12; i++) {
      const dura = 3600 + (i * 613) % 1500, p = ((ya + i * 977) % dura) / dura, lado = Math.sin(i * 12.9) * 130 + Math.sin(p * 4 + i) * 34, t = 150 + p * 260;
      c.globalAlpha = Math.sin(Math.PI * p) * fuerza * (.42 + .5 * quema); c.drawImage(quema > .5 ? humo : mancha, ox + (360 + lado - t / 2) * ex, oy + (620 - p * 430 - t / 2) * ex, t * ex, t * ex);
    }
    c.globalAlpha = 1;
  };
  const corre = (k) => {
    act = video[k]; ini = performance.now(); falla = fin = false; visto = 0;
    try { act.currentTime = 0; } catch {}
    const p = act.play(); p?.catch?.(() => { falla = true; });
  };
  const avanza = (ya) => { /* de 0 a 1; si el video no arranca, sigue por tiempo */
    const d = act.duration || 1; if (!falla && ya - ini > 600 && act.currentTime === 0) falla = true;
    if (falla) return tope((ya - ini) / (d * 1000));
    visto = Math.max(visto, act.currentTime); return act.ended || ya - ini > d * 1000 + 1500 ? 1 : Math.min(.999, visto / d);
  };
  const para = () => { try { act?.pause(); } catch {} };
  return {
    blender: true, ok: true, listo, v: {},
    /* dentro del toque de "Empezar": deja los videos con permiso de correr */
    despierta() { for (const k in video) if (k !== "vertido") { const v = video[k]; v.play()?.then?.(() => { if (v !== act || modo !== "voltea") { v.pause(); try { v.currentTime = 0; } catch {} } }).catch(() => {}); } },
    vierte() { modo = "vierte"; corre("vertido"); },
    cocina(s) { if (modo !== "cocina") { modo = "cocina"; para(); } seg = s; },
    voltea(s) { seg = s; modo = "voltea"; corre(TIPOS[s < 7 ? 0 : s < 13 ? 1 : 2]); },
    quieto(s) { para(); seg = s; modo = "quieto"; sucio = true; },
    get acabo() { return fin; }, get modo() { return modo; }, get falla() { return falla; },
    pinta(ya0) {
      const ya = performance.now(); if (cambio) { cambio = false; mide(); }
      if ((modo === "quieto" || modo === "cocina") && !sucio && ya - ultimo < 38) return; ultimo = ya; sucio = false;
      if (modo === "vierte") {
        const x = avanza(ya); if (falla) { c.fillStyle = "#0C0B0A"; c.fillRect(0, 0, lienzo.width, lienzo.height); pon(foto.d0, tope(x * 1.4)); } else if (act.readyState > 1) pon(act);
        if (x >= 1) { fin = true; pon(foto.d0); }
      } else if (modo === "cocina") { dorado(seg); vapor(ya, seg); }
      else if (modo === "voltea") {
        const x = avanza(ya), t = ya - ini;
        if (falla) { dorado(seg); cara(seg, tope(x)); } else { if (act.readyState > 1) pon(act); dorado(seg, 1 - tope(t / 110)); cara(seg, tope((x - .86) / .13)); }
        if (x >= 1) { fin = true; cara(seg); }
      } else { cara(seg); vapor(ya, seg); }
    },
  };
};
