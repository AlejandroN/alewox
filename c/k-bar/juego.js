/* Hotcake de Blender: videos y fotos de media/ pintados en un lienzo.
   dorado-00 a dorado-32 = un cuadro cada medio segundo. Los volteos salen de los segundos 4, 10 y 16. */
const M = "../hotcake-perfecto/media/", W = 720, H = 1280, dos = (n) => String(n).padStart(2, "0");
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

/* al atinarle: chispas de colores que caen y destellos dorados que salen del número; dura menos de 3 segundos */
const fiesta = (sec, num) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  sec.querySelector(".fiesta")?.remove(); const l = document.createElement("canvas"), w = sec.clientWidth, h = sec.clientHeight, d = Math.min(devicePixelRatio || 1, 2), s = sec.getBoundingClientRect(), b = num.getBoundingClientRect(), az = (a, z) => a + Math.random() * (z - a);
  l.className = "fiesta"; l.setAttribute("aria-hidden", "true"); l.width = w * d; l.height = h * d; sec.append(l); const c = l.getContext("2d"), X = b.left - s.left + b.width / 2, Y = b.top - s.top + b.height / 2, g = h * 1.5, P = [];
  const COL = ["#E8516F", "#F7C948", "#5BB98C", "#F4E8CE", "#5AA9E6", "#F28C38"]; for (let i = 0; i < Math.min(110, 50 + w / 16); i++) P.push({ x: az(0, w), y: az(-.5, -.03) * h, vx: az(-30, 30), vy: az(.1, .45) * h, a: az(0, 6.3), va: az(-7, 7), r: az(2.4, 3.8), k: az(9, 15), c: COL[i % 6], g });
  for (let i = 0; i < 34; i++) { const a = az(0, 6.3), v = az(120, 430); P.push({ x: X, y: Y, vx: Math.cos(a) * v * 1.3, vy: Math.sin(a) * v - 120, a: 0, va: 0, r: az(1.4, 3.2), k: 0, c: i % 3 ? "#F2C56F" : "#FFF3D2", g: 420, oro: true }); }
  let t0, an; const paso = (t) => { t0 ??= t; an ??= t; const s = (t - t0) / 1000, dt = Math.min(.04, (t - an) / 1000); an = t; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); if (s > 2.8 || !l.isConnected) return l.remove(); c.lineCap = "round";
    for (const p of P) { p.vy += p.g * dt; if (!p.oro) p.vy = Math.min(p.vy, h * .75); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; c.globalAlpha = Math.max(0, Math.min(1, p.oro ? 1.25 - s : (2.8 - s) * 2)); if (!c.globalAlpha || p.y > h + 20 || p.y < -20) continue;
      if (p.oro) { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.3); c.fill(); continue; } const ux = Math.cos(p.a) * p.k / 2, uy = Math.sin(p.a) * p.k / 2, tr = (q, col, dx, dy, m) => { c.strokeStyle = col; c.lineWidth = q; c.beginPath(); c.moveTo(p.x - ux * m + dx, p.y - uy * m + dy); c.lineTo(p.x + ux * m + dx, p.y + uy * m + dy); c.stroke(); }; tr(p.r * 2, p.c, 0, 0, 1); tr(p.r * .55, "rgba(255,255,255,.6)", -p.r * .35, -p.r * .4, .8); }
    requestAnimationFrame(paso); }; requestAnimationFrame(paso);
};

/* ---- el reto de hoy: mismo número que en alewox.com, cambia a medianoche ---- */
const RETOS = [7.5, 11, 6.5, 9, 12, 8, 10.5, 7, 9.5, 6, 11.5, 8.5], MARGEN = .05, RELOJ = 1.5, SEVA = 1.6;
export const reto = (sec) => {
  const HOY = Math.floor((Date.now() - 7 * 36e5) / 864e5), RETO = RETOS[HOY % RETOS.length], RITMO = 10 / RETO, $ = (s) => sec.querySelector(s), num = $(".num"), tit = $("h2"), dice = $(".dice"), b1 = $(".uno"), b2 = $(".dos"), lienzo = $("canvas");
  let esc, listo = false, estado = "inicio", t0 = 0, seg = 0, ve = false, ultimo;
  const lee = () => { try { return JSON.parse(localStorage.getItem("hc-reto")); } catch { return null; } }, guarda = (x) => { try { localStorage.setItem("hc-reto", JSON.stringify(x)); } catch {} };
  const numero = (s) => { num.innerHTML = [...s.toFixed(2)].map((x) => `<i${x === "." ? ' class="p"' : ""}>${x}</i>`).join("") + "<small>s</small>"; };
  const pon = (id, t, d, uno, dos = "") => { sec.dataset.e = id; tit.innerHTML = t; dice.innerHTML = d; b1.textContent = uno; b1.disabled = !uno; b2.textContent = dos; b2.disabled = !dos; num.style.opacity = ""; };
  const inicio = () => { estado = "inicio"; numero(RETO); pon("inicio", "El reto de hoy", "Voltea el hotcake en ese segundo exacto", listo ? "Jugar" : "Cargando"); b1.disabled = !listo; };
  const carga = () => { esc = crea(lienzo); esc.listo.then(() => { listo = true; inicio(); }, () => { b1.textContent = "No cargó, toca otra vez"; b1.disabled = false; esc = null; }); };
  const empieza = () => {
    if (!esc) { b1.textContent = "Cargando"; b1.disabled = true; return carga(); } if (!listo || estado === "vierte" || estado === "cocina" || estado === "voltea") return;
    esc.despierta(); sec.scrollIntoView({ behavior: "smooth", block: "start" }); lienzo.classList.add("corte"); estado = "corte"; pon("vierte", "Prepárate", `Pícale al botón cuando lleve <b>${RETO.toFixed(2)} segundos</b> en el comal`, "");
    setTimeout(() => { esc.vierte(); estado = "vierte"; lienzo.classList.remove("corte"); }, 290);
  };
  const voltea = (cuando) => { if (estado !== "cocina") return; const ya = performance.now(); if (!(Math.abs(ya - cuando) < 1000)) cuando = ya; seg = Math.max(0, Math.round((cuando - t0) / 10) / 100); estado = "voltea"; esc.voltea(seg * RITMO); pon("voltea", "", "", ""); navigator.vibrate?.(25); };
  const resultado = () => {
    estado = "fin"; esc.quieto(seg * RITMO); navigator.vibrate?.(40); const falta = Math.round((RETO - seg) * 100) / 100, lejos = Math.abs(falta), gano = lejos <= MARGEN + 1e-9, a = lee();
    ultimo = a && a.dia === HOY && a.lejos <= lejos ? a : { dia: HOY, lejos, seg }; guarda(ultimo); numero(seg);
    pon("fin", gano ? "Hotcake perfecto" : falta > 0 ? "Te faltó" : "Te pasaste", (gano ? "" : `Por ${lejos.toFixed(2)} s<br>`) + `Reto <b>${RETO.toFixed(2)}</b>, tu mejor de hoy <b>${ultimo.seg.toFixed(2)}</b>`, gano ? "Jugar otra vez" : "Intenta otra vez", "Compartir"); sec.classList.toggle("gana", gano); if (gano) { dice.insertAdjacentHTML("afterbegin", '<span class="oye">Recibe tu recompensa. </span>'); fiesta(sec, num); }
  };
  b1.addEventListener("pointerdown", (e) => { if (estado === "cocina" && e.isPrimary && e.button === 0) { voltea(e.timeStamp); b1.sordo = performance.now(); } });
  b1.addEventListener("click", (e) => { if (performance.now() - (b1.sordo || -1e4) < 700) return; if (estado === "cocina") voltea(e.timeStamp); else empieza(); });
  b2.onclick = async () => {
    const text = `Volteé el hotcake a los ${ultimo.seg.toFixed(2)} s. El reto de hoy es ${RETO.toFixed(2)}. ¿Le ganas?`, url = "https://alewox.com/c/k-bar/";
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ text, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); b2.textContent = "Copiado, pégalo donde quieras"; } catch { b2.textContent = "alewox.com/c/k-bar"; }
  };
  /* si se sale de la página a media vuelta, esa no cuenta */
  document.addEventListener("visibilitychange", () => { if (document.hidden && ["vierte", "cocina", "corte"].includes(estado) && listo) { esc.quieto(10); inicio(); } });
  const cuadro = () => {
    requestAnimationFrame(cuadro); if (!esc || (!ve && (estado === "inicio" || estado === "fin"))) return; const ya = performance.now();
    if (estado === "vierte" && esc.acabo) { t0 = ya; estado = "cocina"; numero(0); pon("cocina", "", "", "Voltear"); navigator.vibrate?.(15); }
    if (estado === "cocina") { const s = (ya - t0) / 1000; esc.cocina(s * RITMO); if (s < RELOJ + SEVA + .3) { numero(s); num.style.opacity = 1 - Math.max(0, Math.min(1, (s - RELOJ) / SEVA)); } if (s > 25) voltea(ya); }
    if (estado === "voltea" && esc.acabo) resultado();
    esc.pinta(ya);
  };
  inicio(); requestAnimationFrame(cuadro);
  new IntersectionObserver(([x], o) => { if (x.isIntersecting) { o.disconnect(); carga(); } }, { rootMargin: "120% 0px" }).observe(sec);
  new IntersectionObserver(([x]) => { ve = x.isIntersecting; }).observe(sec);
};
