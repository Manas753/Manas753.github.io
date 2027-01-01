/* Everything after the opening: curved screens, words coming into focus, glass cards and the contact photo. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-aspect-ratio: 4/5)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (v, a, b) => clamp((v - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
  const out = (t) => 1 - Math.pow(1 - t, 4), inOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const make = (tag, props = {}, kids = []) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const through = (el) => clamp(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - innerHeight));

  /* ---------- project films and app screens ---------- */
  const reel = $(".reel"), list = $(".reel-list"), groups = [];
  const cap = (c) => make("figcaption", {}, [make("b", { textContent: c.title }), make("span", { textContent: c.text })]);
  for (const pr of window.PROJECTS) {
    for (const s of pr.screens || []) { const v = make("video", { muted: true, loop: true, playsInline: true, preload: "none", poster: s.poster }); v.dataset.src = s.video; v.setAttribute("aria-label", `${pr.title}: ${s.title}`); const c = cap(s); list.append(make("figure", {}, [v, c])); groups.push({ kind: "film", media: [v], posters: [s.poster], cap: c }); }
    if (pr.phones) { const im = pr.phones.map((p) => make("img", { src: p.src, alt: p.alt, loading: "eager", decoding: "async" })), c = cap(pr.phonesText); list.append(make("figure", { className: "wall" }, [...im, c])); groups.push({ kind: "wall", media: im, cap: c }); }
  }
  const startVideo = (v) => { if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.preload = "auto"; } };

  const SHAPE = `#version 300 es
  in vec2 p; uniform vec4 box; uniform vec2 view; uniform float bend; out vec2 uv, px; out float away;
  void main(){ uv=p; px=p*box.zw; vec2 q=box.xy+(p-.5)*box.zw; vec2 n=q/vec2(view.x*.5,.5); float d=1.+bend*(.10*n.x*n.x+.17*n.y*n.y); q=q*(1.+bend*.07)/d; away=n.y; gl_Position=vec4(q/(view*.5),0.,1.); }`;
  const PAINT = `#version 300 es
  precision highp float; in vec2 uv, px; in float away; out vec4 o; uniform sampler2D tex; uniform vec4 box; uniform float split, rad, one;
  void main(){ float s=split*(.35+abs(away)); vec2 t=vec2(uv.x,1.-uv.y), e=vec2(s,0.); vec3 c=vec3(texture(tex,t+e).r,texture(tex,t).g,texture(tex,t-e).b);
    vec2 d=abs(px-box.zw*.5)-box.zw*.5+rad; float m=length(max(d,0.))+min(max(d.x,d.y),0.)-rad; float a=1.-smoothstep(-one,one*.3,m);
    c*=mix(1.,.30,smoothstep(.45,1.5,abs(away))); o=vec4(c,1.)*a; }`;
  let curve = null;
  function makeCurve() {
    const cv = $("#curve"), gl = cv.getContext("webgl2", { alpha: false, antialias: true }); if (!gl || still) return null;
    const pr = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, SHAPE], [gl.FRAGMENT_SHADER, PAINT]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); }
    gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr); const U = {}; for (const n of ["box", "view", "bend", "tex", "split", "rad", "one"]) U[n] = gl.getUniformLocation(pr, n);
    const NX = 48, NY = 28, pts = [], idx = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) pts.push(i / NX, j / NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(5 / 255, 5 / 255, 6 / 255, 1);
    const fill = (t, src, mip) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } };
    const blank = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([18, 19, 24])); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
    for (const g of groups) { g.tex = g.media.map(blank); g.at = g.media.map(() => -1); (g.posters || g.media).forEach((m, i) => { const im = typeof m === "string" ? Object.assign(new Image(), { src: m }) : m; im.decode().then(() => { if (g.at[i] < 0) fill(g.tex[i], im, g.kind === "wall"); }).catch(() => {}); }); }
    reel.classList.add("gl"); let W = 1, end = 0;
    /* sizes are in screen heights, so 1 = one full screen of scrolling */
    const plan = () => { const k = Math.min(devicePixelRatio || 1, 1.75); cv.width = innerWidth * k; cv.height = innerHeight * k; gl.viewport(0, 0, cv.width, cv.height); W = cv.clientWidth / innerHeight; let y = 0;
      for (const g of groups) { if (g.kind === "film") { g.w = Math.min(W * .9, 1.36); g.h = g.w * 9 / 16; g.boxes = [[0, 0, g.w, g.h]]; } else { const n = g.media.length, cols = W > .9 ? n : 2, rows = Math.ceil(n / cols), h = Math.min(rows > 1 ? .345 : .80, W * .92 / cols / .5 * .94), w = h / 2, gap = Math.min(.045, W * .04); g.h = rows * h + (rows - 1) * gap; g.boxes = g.media.map((_, i) => [(i % cols - (cols - 1) / 2) * (w + gap), (Math.floor(i / cols) - (rows - 1) / 2) * (h + gap), w, h]); }
        y += g.h / 2; g.y = y; y += g.h / 2 + (W > .9 ? .2 : .46); } 
      groups.forEach((g) => (g.y += .08)); end = groups.at(-1).y; reel.style.height = `${(end + 1) * innerHeight}px`; };
    plan(); addEventListener("resize", plan); let y = 0, vel = 0;
    return (dt) => {
      const r = reel.getBoundingClientRect(), near = r.top < innerHeight * 1.5 && r.bottom > -innerHeight * .5; if (near) groups.forEach((g) => g.kind === "film" && startVideo(g.media[0]));
      const goal = clamp(-r.top / innerHeight, 0, end), was = y; y = Math.abs(goal - y) > 2.5 ? goal : mix(y, goal, 1 - Math.exp(-dt * 11)); vel = mix(vel, clamp((y - was) / Math.max(dt, .004), -3, 3), .18);
      const seen = r.top < innerHeight && r.bottom > 0; if (seen) { gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.view, W, 1); gl.uniform1f(U.bend, 1 + Math.abs(vel) * .35); gl.uniform1f(U.one, 1.4 / innerHeight); }
      for (const g of groups) { const off = g.y - y, show = seen && Math.abs(off) < .55 + g.h / 2; g.cap.style.opacity = seen ? 1 - span(Math.abs(off), .10, .26) : 0;
        if (g.kind === "film") { const v = g.media[0]; if (show && v.paused && v.src) v.play().catch(() => {}); if (!show && !v.paused) v.pause(); if (show && v.readyState >= 2 && v.currentTime !== g.at[0]) { fill(g.tex[0], v); g.at[0] = v.currentTime; } }
        if (!show) continue; const lift = W > .9 ? .035 : .085; const calm = span(Math.abs(off), .04, .5); gl.uniform1f(U.split, .0015 * calm * 3 + Math.abs(vel) * .0045); gl.uniform1f(U.rad, g.kind === "wall" ? .022 : .012);
        g.boxes.forEach((b, i) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex[i]); gl.uniform4f(U.box, b[0], -(b[1] + off) + lift, b[2], b[3]); gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_SHORT, 0); }); }
    };
  }
  try { curve = makeCurve(); } catch (e) { console.warn("Curved screens are off:", e.message); }
  if (!curve) { reel.classList.remove("gl"); $$("video", list).forEach((v) => { v.controls = true; startVideo(v); }); }

  /* ---------- the menu steps aside while scrolling down, and returns when scrolling up ---------- */
  const top = $(".top"); let last = scrollY; addEventListener("scroll", () => { const d = scrollY - last; if (Math.abs(d) < 6) return; top.classList.toggle("away", d > 0 && scrollY > innerHeight * .5); last = scrollY; }, { passive: true }); top.addEventListener("focusin", () => top.classList.remove("away"));

  /* ---------- words that come into focus ---------- */
  const words = []; $$(".focus w, .focus b").forEach((e) => { const parts = e.textContent.split(" "); e.textContent = ""; parts.forEach((p, i) => { const s = make("span", { className: "word", textContent: p }); e.append(s); if (i < parts.length - 1) e.append(" "); }); });
  $$(".focus .word, .focus .chip").forEach((e) => words.push({ e, k: -1 }));
  function focusWords() { if (still) return; const r = $(".focus").getBoundingClientRect(), vh = innerHeight; if (r.top > vh * 1.1 || r.bottom < -50) return; const w = innerWidth;
    for (const o of words) { const b = o.e.getBoundingClientRect(), k = Math.round(span(b.top + b.left / w * vh * .09, vh * .90, vh * .60) * 50) / 50; if (k === o.k) continue; o.k = k; o.e.style.filter = k >= 1 ? "none" : `blur(${((1 - k) * 13).toFixed(1)}px)`; o.e.style.opacity = .10 + .90 * k; } }

  /* ---------- glass cards ---------- */
  const sv = $(".services"), cards = $$(".card"); let sp = 0;
  function glass(dt) { if (still) return; if (tall.matches) return cards.forEach((c) => { const t = c.parentElement.getBoundingClientRect().top + c.offsetTop, k = out(span(t, innerHeight * 1.02, innerHeight * .62)); c.style.transform = k >= 1 ? "none" : `translateX(${(1 - k) * 46}%) rotate(${(1 - k) * 7}deg)`; });
    const r = sv.getBoundingClientRect(); if (r.top > innerHeight * 1.2 || r.bottom < 0) return; sp = mix(sp, through(sv), 1 - Math.exp(-dt * 9));
    cards.forEach((c, i) => { const k = out(span(sp, .03 + i * .19, .38 + i * .19)); c.style.transform = k > .999 ? "none" : `translate3d(${(1 - k) * innerWidth * (1.02 - i * .2)}px,${(1 - k) * 30}px,0) rotate(${(1 - k) * 9}deg)`; }); }

  /* ---------- the photo takes over the screen and makes room for the form ---------- */
  const ct = $(".contact"), stage = $(".ct-stage"), photo = $(".ct-photo"), [wa, wb] = $$(".ct-word"), form = $(".ct-form"); let cp = 0;
  function contact(dt) { const r = ct.getBoundingClientRect(); if (!still && r.top > innerHeight * 1.2) return; const goal = still ? 1 : through(ct); cp = still || Math.abs(goal - cp) > .6 ? goal : mix(cp, goal, 1 - Math.exp(-dt * 9)); if (goal === 1 && cp > .999) cp = 1;
    const g = inOut(span(cp, .06, .62)), s = mix(tall.matches ? .42 : .36, 1, g), w = innerWidth, h = innerHeight, gap = tall.matches ? 14 : w * .022; photo.style.transform = `scale(${s})`;
    if (tall.matches) { wa.style.transform = `translate(-50%,calc(-100% - ${s * h / 2 + gap + g * h * .2}px))`; wb.style.transform = `translate(-50%,${s * h / 2 + gap + g * h * .2}px)`; } else { wa.style.transform = `translate(calc(-100% - ${s * w / 2 + gap + g * w * .1}px),-50%)`; wb.style.transform = `translate(${s * w / 2 + gap + g * w * .1}px,-50%)`; }
    const k = out(span(cp, .62, .9)); stage.style.setProperty("--veil", k); form.style.visibility = k > .02 ? "visible" : "hidden"; form.style.opacity = k; form.style.transform = `translateY(calc(-50% + ${(1 - k) * 50}px))`; }

  const f = $("form"), note = $(".note"), mail = $(".copy"); let topic = "";
  $$("[data-about]").forEach((a) => a.addEventListener("click", () => { topic = a.dataset.about; const t = f.elements.message; if (!t.value) t.value = `I would like to talk about ${topic}. `; }));
  f.addEventListener("submit", (e) => { e.preventDefault(); const d = new FormData(f); location.href = `mailto:${mail.dataset.mail}?subject=${encodeURIComponent("A project for you" + (topic ? ": " + topic : ""))}&body=${encodeURIComponent(`${d.get("message")}\n\n${d.get("name")}`)}`; note.textContent = "If nothing opened, copy the address below and write to me directly."; });
  mail.title = "Copy the address"; mail.addEventListener("click", async () => { try { await navigator.clipboard.writeText(mail.dataset.mail); mail.textContent = "Address copied"; setTimeout(() => (mail.textContent = mail.dataset.mail), 1600); } catch { getSelection().selectAllChildren(mail); } });

  let before = performance.now(); const loop = (now) => { const dt = Math.min(.05, (now - before) / 1000); before = now; curve?.(dt); focusWords(); glass(dt); contact(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
})();
