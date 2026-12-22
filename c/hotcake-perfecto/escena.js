/* Hotcake dibujado con código. El juego solo usa: crea(lienzo) -> { v, pinta(ahora), ok }.
   Para cambiarlo por el de Blender basta otro archivo que entregue lo mismo. */
const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT, uCam, uCy, uCook, uBot, uR, uPour, uLad, uLift, uPhi, uGana, uHumo;

float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return ruido(p) * .55 + ruido(p * 2.1 + 7.) * .28 + ruido(p * 4.3 + 3.) * .17; }
vec2 gira(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float cap(vec3 p, vec3 a, vec3 b){ vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }

float grueso(){ return mix(.055, .125, smoothstep(0., 7., max(uCook, uBot))); }
vec3 local(vec3 p){ p.y -= grueso() + uLift; p.yz = gira(p.yz, uPhi); return p; }
float orilla(vec2 x){ float a = atan(x.y, x.x); return uR * (1. + .014 * sin(3. * a + 1.) + .009 * sin(5. * a + 4.) + .005 * sin(11. * a)); }
float hotcake(vec3 p){
  vec3 q = local(p); float r = length(q.xz), R = orilla(q.xz), h = min(grueso(), R);
  float hh = h * (1. - .22 * smoothstep(.2, 1., r / max(R, .01)));
  return (length(vec2(max(r - (R - hh), 0.), q.y)) - hh) * .92;
}
const vec3 CUCH = vec3(-.62, 1.75, -.62);
vec2 mapa(vec3 p){
  float r = length(p.xz);
  vec2 q = vec2(r, p.y), m;
  float s = min(seg(q, vec2(0., -.055), vec2(1.52, -.055)), seg(q, vec2(1.6, -.03), vec2(1.98, .46))) - .05;
  m = vec2(s, 1.);
  vec3 dir = vec3(.80, .06, .60);
  float mg = cap(p, dir * 1.98 + vec3(0, .36, 0), dir * 4.4 + vec3(0, .42, 0)) - .13;
  if (mg < m.x) m = vec2(mg, 2.);
  float pa = length(vec2(r - 2.42, p.y + .28)) - .065;
  vec2 b = abs(gira(p.xz, .42)); float ba = max(max(abs(p.y + .28) - .05, min(b.x, b.y) - .055), 1.7 - r);
  pa = min(pa, max(ba, r - 3.1));
  if (pa < m.x) m = vec2(pa, 3.);
  if (uR > .02) { float t = hotcake(p); if (t < m.x) m = vec2(t, 4.); }
  if (uPour > .001) {
    float ch = max(cap(p, vec3(.02 * sin(p.y * 9. - uT * 14.), 0., 0.), vec3(-.1, 1.66, -.1)) - .055 * uPour, 0.0005 - p.y);
    if (ch < m.x) m = vec2(ch, 6.);
  }
  if (uLad < .99) {
    vec3 c = p - CUCH - vec3(-3.4, 1., -3.) * uLad * uLad;
    vec3 n = normalize(vec3(.55, 1., .55) - vec3(.55, 0., .55) * uLad);
    float bola = length(c), corte = dot(c, n) - .08;
    float cu = max(abs(bola - .56) - .028, corte);
    cu = min(cu, cap(c, vec3(-.4, .05, -.4), vec3(-2.6, 1.5, -2.6)) - .07);
    if (cu * .9 < m.x) m = vec2(cu * .9, 5.);
    float ma = max(bola - .53, corte + .1);
    if (ma < m.x) m = vec2(ma, 6.);
  }
  if (uGana > .01) {
    vec3 c = p - vec3(.04, 2. * grueso() + .075 * uGana + uLift, -.02); c.xz = gira(c.xz, .5);
    vec3 e = abs(c) - vec3(.17, .07, .17) * uGana; float bu = length(max(e, 0.)) + min(max(e.x, max(e.y, e.z)), 0.) - .025;
    if (bu < m.x) m = vec2(bu, 7.);
  }
  return m;
}
vec3 normal(vec3 p){ vec2 e = vec2(1, -1) * .0016;
  return normalize(e.xyy * mapa(p + e.xyy).x + e.yyx * mapa(p + e.yyx).x + e.yxy * mapa(p + e.yxy).x + e.xxx * mapa(p + e.xxx).x); }
float sombra(vec3 p, vec3 l){ float s = 1., t = .05; for (int i = 0; i < 14; i++) { float d = mapa(p + l * t).x; s = min(s, 9. * d / t); t += clamp(d, .05, .35); if (s < .01 || t > 3.4) break; } return clamp(s, 0., 1.); }
float hueco(vec3 p, vec3 n){ float o = 0., k = 1.; for (int i = 1; i < 4; i++) { float d = .07 * float(i); o += (d - mapa(p + n * d).x) * k; k *= .65; } return clamp(1. - 2.6 * o, 0., 1.); }

/* color de lo tostado: 0 masa, 1 en su punto, 1.6 carbón */
vec3 tostado(float g){
  vec3 c = mix(vec3(.94, .82, .62), vec3(.91, .74, .48), smoothstep(.1, .5, g));
  c = mix(c, vec3(.80, .55, .29), smoothstep(.45, .8, g));
  c = mix(c, vec3(.60, .385, .215), smoothstep(.72, .98, g));
  c = mix(c, vec3(.32, .195, .125), smoothstep(1.06, 1.32, g));
  return mix(c, vec3(.12, .10, .095), smoothstep(1.28, 1.62, g));
}
/* burbujas de la cara de arriba: suben, revientan y dejan hoyito. x = altura, y = hoyo */
vec2 burbujas(vec2 x, float c){
  vec2 r = vec2(0.); float rho = length(x);
  for (int capa = 0; capa < 2; capa++) {
    float k = capa == 0 ? 4.6 : 9.; vec2 g = x * k + float(capa) * 17.3, i0 = floor(g);
    for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) {
      vec2 i = i0 + vec2(a, b), rr = vec2(h1(i + 1.7), h1(i + 9.2)); float s = h1(i + 4.4);
      vec2 o = i + .5 + (rr - .5) * .7; float tam = mix(.13, .34, rr.x * rr.y + .15 * s);
      float ini = mix(.2, 1., s) - .12 * rho, ed = (c - ini) / .16, cre = clamp(ed, 0., 1.), rev = smoothstep(1., 1.25, ed);
      if (h1(i + 2.2) > (capa == 0 ? .8 : .42) || length((o - float(capa) * 17.3) / k) > .9 * uR) continue;
      float d = length(g - o) / (tam * (.55 + .45 * cre));
      float domo = sqrt(max(0., 1. - d * d)) * cre * (1. - rev), hoyo = rev * smoothstep(1.05, .55, d);
      r.x += tam / k * (.75 * domo - .7 * hoyo + .22 * rev * smoothstep(.35, 0., abs(d - 1.1))); r.y = max(r.y, hoyo);
    }
  }
  return r;
}
vec3 fondo(vec3 rd){ /* lo que se refleja: lámpara cálida, orilla vino */
  float k = pow(max(dot(rd, normalize(vec3(-.55, .7, -.45))), 0.), 14.), v = pow(max(dot(rd, normalize(vec3(.7, .5, -.5))), 0.), 7.);
  return vec3(1.7, .98, .52) * k + vec3(.62, .16, .30) * v + vec3(.022, .014, .014);
}
void main(){
  float medio = min(uRes.x * .5, uRes.y * .285);
  vec2 uv = (gl_FragCoord.xy - vec2(uRes.x * .5, uRes.y * uCy)) / medio;
  float a = uCam; const float D = 7.5;
  vec3 mira = vec3(0., .12, 0.), ro = mira + D * vec3(0., cos(a), sin(a));
  vec3 f = -vec3(0., cos(a), sin(a)), up = vec3(0., sin(a), -cos(a));
  vec3 rd = normalize(f * (D / 1.92) + vec3(1, 0, 0) * uv.x + up * uv.y);
  float techo = uLad < .99 ? 4.2 : uLift > .01 ? uLift + 1.5 : .72;
  float t = max(2.6, (techo - ro.y) / rd.y), tp = (-.62 - ro.y) / rd.y, id = 0.; vec3 col = vec3(0.);
  for (int i = 0; i < 64; i++) { vec2 m = mapa(ro + rd * t); if (m.x < .0014 * t) { id = m.y; break; } t += m.x; if (t > tp) break; } if (id > .5 && t > tp) id = 0.;
  vec3 luz = normalize(vec3(-.55, 1., -.35)), LC = vec3(1.62, 1.24, .90), RC = vec3(.66, .17, .33);
  vec3 rim = normalize(vec3(.8, .45, -.6));
  if (id < .5) { /* estufa */
    vec3 p = ro + rd * tp; float r = length(p.xz);
    float so = r < 4.2 ? sombra(p, luz) : 1.; col = vec3(.026, .018, .019) * (.25 + .9 * so) + .02 * fondo(reflect(rd, vec3(0, 1, 0))) * (.7 + .3 * ruido(p.xz * vec2(3., 60.)));
    float an = atan(p.z, p.x), fl = .75 + .25 * sin(an * 26. + 3. * ruido(vec2(an * 5., uT * 5.)));
    col += vec3(1.25, .36, .07) * exp(-pow((r - 1.75) / .32, 2.)) * fl * .15 + vec3(.55, .13, .03) * exp(-max(r - 1.8, 0.) * 1.7) * .16;
    col *= smoothstep(5.8, 1.6, r);
  } else {
    vec3 p = ro + rd * t, n = normal(p), base = vec3(.03), v = -rd; float brillo = .3, liso = 40., sss = 0.;
    float r = length(p.xz);
    if (id < 1.5) { /* sartén */
      float ray = ruido(vec2(r * 90., 3.)) * .5 + ruido(vec2(atan(p.z, p.x) * 3., r * 30.)) * .5;
      base = vec3(.017, .014, .014) * (.7 + .6 * ray); brillo = mix(.12, .42, smoothstep(.02, .4, p.y)); liso = 20.;
      n = normalize(n + .05 * vec3(ruido(p.xz * 34.) - .5, 0., ruido(p.xz * 34. + 9.) - .5));
      if (p.y < .02 && uR > .1 && uLift < .1) { /* mantequilla que chisporrotea alrededor */
        float dd = (r - orilla(p.xz)) / .13; vec2 g = p.xz * 26.; float cel = h1(floor(g) + floor(uT * 7. + h1(floor(g)) * 9.));
        float an = exp(-dd * dd) * step(0., dd + .4); base += vec3(.10, .055, .018) * an; brillo += .55 * an;
        base += vec3(.75, .5, .24) * an * step(.86, cel) * smoothstep(.45, .1, length(fract(g) - .5)) * smoothstep(0., 1.5, uCook + uBot);
      }
    } else if (id < 2.5) { base = vec3(.035, .027, .026); brillo = .35; liso = 22.; }
    else if (id < 3.5) { base = vec3(.012, .010, .010); brillo = .13; liso = 18.; }
    else if (id < 4.5) { /* hotcake */
      vec3 q = local(p); float rho = length(q.xz) / max(orilla(q.xz), .01), man = fbm(q.xz * 5.), fino = fbm(q.xz * 23.);
      float c = uCook / 10., lado = smoothstep(-.35, .35, q.y / grueso());
      /* cara de arriba: masa que se va secando de la orilla al centro */
      float seco = smoothstep(.95 - c * 1.05, 1.15 - c * 1.05, rho);
      vec3 arr = mix(vec3(.92, .80, .60), vec3(.89, .745, .51), seco * .9) * (.95 + .1 * man);
      float eb = 0.; vec2 bu = vec2(0.);
      if (q.y > 0. && uR > .3) {
        vec2 e = vec2(.006, 0.); bu = burbujas(q.xz, c); float hx = burbujas(q.xz + e, c).x, hz = burbujas(q.xz + e.yx, c).x;
        vec3 gr = vec3(hx - bu.x, 0., hz - bu.x) / e.x; gr.xz += .16 * seco * (vec2(fbm(q.xz * 19.), fbm(q.xz * 19. + 5.)) - .47);
        gr.yz = gira(gr.yz, -uPhi); n = normalize(n - gr * .8);
      }
      arr = mix(arr, tostado(.35 + .6 * c) * .82, bu.y * .75);
      eb = c * smoothstep(1.02 - .22 * c, 1.02, rho + .05 * (man - .5)); arr = mix(arr, tostado(c * (.82 + .3 * man)), eb > 0. ? clamp(eb * 1.25, 0., 1.) : 0.);
      arr = mix(arr, tostado(c * .92), smoothstep(1.15, 1.75, c) * .75 * smoothstep(.25, .7, man + .4 * rho));
      /* cara de abajo: la que se ve al voltear */
      float g = uBot / 10.; float gg = g * (1. + .30 * (man - .5) + .16 * (fino - .5)) * (1. - .30 * smoothstep(.82, 1., rho + .06 * (man - .5)));
      vec3 aba = tostado(gg);
      if (q.y < 0.) { vec2 e = vec2(.02, 0.); float h0 = fbm(q.xz * 23.); vec3 gr = vec3(fbm((q.xz + e) * 23.) - h0, 0., fbm((q.xz + e.yx) * 23.) - h0); gr.yz = gira(gr.yz, -uPhi); n = normalize(n - gr * .55); }
      vec3 can = mix(vec3(.95, .80, .53), tostado(max(c, g) * .8), .45);
      base = mix(aba, arr, lado); base = mix(base, can, smoothstep(.5, 0., abs(q.y) / grueso()) * smoothstep(.93, .99, rho));
      brillo = mix(.10, .5 * (1. - seco), lado * step(uPhi, 1.)); liso = 46.; sss = .5 * (1. - smoothstep(.9, 1.5, max(c, g)));
      if (uGana > .01 && n.y > .1) { /* miel */
        float an = atan(q.z, q.x), bor = .64 + .12 * sin(an * 2. + .7) + .07 * sin(an * 3. + 2.) + .035 * sin(an * 5. + 1.);
        float mi = smoothstep(.03, -.03, rho - bor * uGana * 1.12);
        base = mix(base, base * vec3(.66, .59, .36) + vec3(.02, .012, 0.), mi); brillo = mix(brillo, 2.6, mi); liso = mix(liso, 140., mi); n = normalize(mix(n, vec3(0., 1., 0.), mi * .85) + .05 * mi * vec3(fbm(q.xz * 4. + uT * .06) - .5, 0., fbm(q.xz * 4. + 8.) - .5));
      }
    } else if (id < 5.5) { base = vec3(.16, .135, .12); brillo = 1.3; liso = 60.; }
    else if (id < 6.5) { base = vec3(.95, .81, .56); brillo = .45; liso = 50.; sss = .5; }
    else { base = vec3(1., .87, .46); brillo = .7; liso = 60.; sss = .7; }
    base = pow(base, vec3(id > 3.5 ? 2.15 : 1.));
    float dl = max(dot(n, luz), 0.), so = dl > .01 ? sombra(p + n * .01, luz) : 0., oc = hueco(p, n);
    float env = .5 + .5 * n.y;
    col = base * (LC * dl * so + RC * 1.15 * max(dot(n, rim), 0.) + vec3(.24, .16, .125) * env * oc + sss * vec3(.13, .075, .035) * oc);
    vec3 hv = normalize(luz + v); float fr = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.);
    col += LC * pow(max(dot(n, hv), 0.), liso) * brillo * .5 * so + fondo(reflect(rd, n)) * brillo * (.16 + fr * .8) * oc;
    if (id < 3.5) col += vec3(1.2, .34, .06) * .38 * smoothstep(.12, -.32, p.y) * smoothstep(1.4, 2., r) * max(-n.y * .6 + .5, 0.);
  }
  /* vapor, y humo si se quema */
  vec2 w = uv * vec2(1.5, .9) + vec2(.25 * sin(uv.y * 2. + uT * .5), -uT * .42);
  float va = smoothstep(.46, .95, fbm(w * 1.5 + fbm(w * 1.1 + 4.) * .9)) * exp(-uv.x * uv.x * 1.3) * smoothstep(-.55, .5, uv.y) * smoothstep(1.9, .5, uv.y);
  float quema = smoothstep(11., 15.5, max(uCook, uBot));
  col = mix(col, mix(vec3(.62, .44, .38), vec3(.17, .14, .14), quema), clamp(va * uHumo * mix(.32, 1.15, quema), 0., .9));
  col *= 1. - .16 * min(3., dot(uv * vec2(.6, .32), uv * vec2(.6, .32)));
  col = max(col, 0.); col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14);
  col = pow(col, vec3(1. / 2.2)); col += (h1(gl_FragCoord.xy + fract(uT)) - .5) * .014;
  gl_FragColor = vec4(col, 1.);
}`;
const UNI = { uT: 0, uCam: .66, uCy: .5, uCook: 10, uBot: 10, uR: 1.08, uPour: 0, uLad: 1, uLift: 0, uPhi: Math.PI, uGana: 1, uHumo: 1 };

export const crea = (lienzo) => {
  const v = { ...UNI }, nada = { v, ok: false, pinta() {} };
  const gl = lienzo.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return nada;
  const pr = gl.createProgram();
  for (const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return nada; }
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return nada; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["uRes", ...Object.keys(UNI)].map((n) => [n, gl.getUniformLocation(pr, n)]));
  /* nitidez: en movimiento va fluido; con la cámara quieta dibuja menos veces por segundo pero más fino. Si el celular va lento, baja sola */
  const PX = 9e5; let nivel = 1, quieta = false, antes = 0, ultimo = 0, suma = 0, n = 0;
  const mide = () => {
    const w = lienzo.clientWidth || 2, h = lienzo.clientHeight || 2, e = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(PX / (w * h)), nivel * (quieta ? 1.55 : 1));
    const a = Math.max(2, w * e | 0), b = Math.max(2, h * e | 0); if (a !== lienzo.width || b !== lienzo.height) { lienzo.width = a; lienzo.height = b; gl.viewport(0, 0, a, b); }
  };
  mide(); let cambio = false; new ResizeObserver(() => { cambio = true; }).observe(lienzo);
  const api = { v, ok: true, info: () => ({ nivel, quieta, w: lienzo.width, h: lienzo.height, ms: api.ms }), pinta(ahora, sinMover = false) {
    const dt = ahora - antes; antes = ahora;
    if (dt > 0 && dt < 400) { suma += dt; if (++n === 20) { api.ms = suma / n; if (api.ms > 24 && nivel > .5) { nivel = Math.max(.5, nivel * .84); cambio = true; } suma = n = 0; } }
    if (sinMover !== quieta) { quieta = sinMover; cambio = true; }
    if (quieta && !cambio && ahora - ultimo < 45) return;
    if (cambio) { cambio = false; mide(); } ultimo = ahora;
    gl.uniform2f(u.uRes, lienzo.width, lienzo.height);
    for (const k in UNI) gl.uniform1f(u[k], v[k]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } };
  lienzo.addEventListener("webglcontextlost", () => { api.ok = false; });
  return api;
};
