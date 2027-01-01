/* Opening of the portfolio: ink loader, tilting name, WORK pill.
   Plain WebGL 2 and CSS, no libraries. */
(() => {
  const $ = (s) => document.querySelector(s), body = document.body;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (v, a, b) => clamp((v - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
  const out = (t) => 1 - Math.pow(1 - t, 4), inOut = (t) => (t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);
  history.scrollRestoration = "manual";

  /* ---------- words ---------- */
  const name = $(".name"); name.innerHTML = [..."MANAS"].map((c) => `<span class="letter" aria-hidden="true">${c}</span>`).join("");
  const letters = [...name.children], work = $(".work"), first = window.PROJECTS[0];
  const add = (tag, text, to) => { const e = document.createElement(tag); e.textContent = text; to.append(e); return e; };
  add("h2", first.title, work); add("p", first.line, work); const ul = add("ul", "", work); first.facts.forEach((f) => add("li", f, ul));

  /* ---------- WebGL helpers ---------- */
  const VERT = `#version 300 es
  in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
  function program(gl, frag) {
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); const loc = {};
    for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; loc[n] = gl.getUniformLocation(pr, n); }
    return { pr, loc };
  }
  function quad(gl) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }

  window.GLKIT = { program, quad };

  /* ---------- ink ---------- */
  const INK = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform vec2 res; uniform float t, cover;
  float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
  float front(vec2 q, vec2 box){ vec2 w=vec2(ns(q*2.6+t*.16),ns(q*2.6+9.3-t*.13))-.5; float n=fbm(q*3.2+w*1.9+vec2(0.,t*.07));
    vec2 b=box*.5-.16, d=abs(q)-b; float e=.16-(length(max(d,0.))+min(max(d.x,d.y),0.)); return cover*.80-.10+(n-.5)*.42-e; }
  void main(){ vec2 box=res/min(res.x,res.y); vec2 q=(uv-.5)*box; float s=front(q,box), e=.0032;
    float fine_=fbm(q*13.+t*.10); float H=smoothstep(0.,.10,s)*.10+fine_*.030*smoothstep(0.,.05,s);
    vec2 qx=q+vec2(e,0.), qy=q+vec2(0.,e); float sx=front(qx,box), sy=front(qy,box);
    float Hx=smoothstep(0.,.10,sx)*.10+fbm(qx*13.+t*.10)*.030*smoothstep(0.,.05,sx), Hy=smoothstep(0.,.10,sy)*.10+fbm(qy*13.+t*.10)*.030*smoothstep(0.,.05,sy);
    vec3 N=normalize(vec3((H-Hx)/e,(H-Hy)/e,.55)); float ink=smoothstep(-.004,.006,s);
    float gloss=pow(max(dot(N,normalize(vec3(-.45,.72,.62))),0.),46.)*1.25+pow(max(dot(N,normalize(vec3(.75,-.35,.6))),0.),70.)*.8;
    float rim=smoothstep(.20,.015,s)*smoothstep(-.002,.02,s);
    float smoke=fbm(q*1.7+vec2(t*.05,-t*.03)); vec3 back=vec3(.115,.118,.128)*(.25+1.25*smoke)*smoothstep(1.1,.1,length(q/box)*1.5);
    vec3 c=mix(back,vec3(.006,.006,.008)+gloss*rim*vec3(.93,.96,1.),ink); o=vec4(c+(h21(uv*res+t)-.5)*.012,1.); }`;
  const ink = (() => {
    const cv = $("#ink"), gl = still ? null : cv.getContext("webgl2", { alpha: false, antialias: false }); if (!gl) return { draw() {}, end() {} };
    try { const { pr, loc } = program(gl, INK); quad(gl); gl.useProgram(pr);
      const size = () => { const k = Math.min(1, 1100 / Math.max(innerWidth, innerHeight)); cv.width = innerWidth * k; cv.height = innerHeight * k; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(loc.res, cv.width, cv.height); }; size();
      addEventListener("resize", size);
      return { draw(t, c) { gl.uniform1f(loc.t, t); gl.uniform1f(loc.cover, c); gl.drawArrays(gl.TRIANGLES, 0, 3); }, end() { removeEventListener("resize", size); gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
    } catch (e) { console.warn("Ink is off:", e.message); return { draw() {}, end() {} }; }
  })();

  const fig = $(".photo"), img = fig.querySelector("img");

  /* ---------- the name fills the width, whatever the screen ---------- */
  function fitName() { name.style.fontSize = "100px"; const w = letters.reduce((s, l) => s + l.offsetWidth, 0); name.style.fontSize = Math.min(document.documentElement.clientWidth * .975 / w * 100, innerHeight * .62) + "px"; }

  /* ---------- scroll ---------- */
  const hero = $(".hero"), pill = $(".pill-word"), ring = $(".ring"), sides = [$(".intro")]; let p = 0, intro = 0;
  const vary = [[-2, 0], [1.5, .05], [-3, -.03], [3.5, .05], [-5, .02]];
  function layout(dt) {
    const goal = clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight - innerHeight)); p = still || Math.abs(goal - p) < .0002 ? goal : mix(p, goal, 1 - Math.exp(-dt * 9)); const vh = innerHeight, vw = innerWidth;
    const a = span(p, 0, .52), e = out(span(intro, .1, 1));
    fig.style.transform = `translate(-50%,${-a * vh * 1.05}px) scale(${mix(1.14, 1, e)})`; ring.style.transform = `translateY(${-a * vh * 1.2}px)`;
    sides.forEach((s) => { s.style.transform = `translateY(${-a * vh * .8 + (1 - e) * 24}px)`; s.style.opacity = e * (1 - span(p, .05, .2)); });
    name.style.transform = `translateY(${-a * vh * 1.28}px) rotate(${still ? 0 : -a * 7}deg)`; const sh = still ? 0 : span(p, 0, .22);
    name.style.textShadow = sh > .001 ? `${-.018 * sh}em ${.032 * sh}em 0 #9b9ea4` : "none";
    letters.forEach((l, i) => { const k = still ? 1 : out(span(intro, .18 + i * .07, .72 + i * .07)), f = still ? 0 : span(p, .03, .45); l.style.transform = `translateY(${(1 - k) * 130 + vary[i][1] * 100 * f}%) rotate(${vary[i][0] * f}deg)`; });
    const s = span(p, .26, .36), g = inOut(span(p, .44, .74)), pw = mix(66 * out(s), vw, g), ph = mix(mix(20, 176, out(s)), vh, g), x = (vw - pw) / 2, y = (vh - ph) / 2;
    work.style.clipPath = s <= 0 ? "inset(50%)" : `inset(${y}px ${x}px round ${mix(33, 0, span(g, .5, 1))}px)`; work.style.visibility = s <= 0 ? "hidden" : "visible";
    pill.style.opacity = s > 0 ? 1 - span(p, .44, .5) : 0; [...pill.children].forEach((c, i) => { const k = out(span(p, .29 + i * .012, .36 + i * .012)); c.style.transform = `translateY(${(1 - k) * 60}%)`; c.style.opacity = k; });
    [...work.children].forEach((c, i) => { const k = out(span(p, .70 + i * .05, .84 + i * .05)); c.style.opacity = k; c.style.transform = still ? "none" : `translateY(${(1 - k) * 50}px)`; });
  }

  /* ---------- loading: the bar follows what has really arrived, and never jumps ---------- */
  let have = 0; const jobs = [document.fonts.load("900 100px 'Mona Sans'"), document.fonts.load("500 16px 'Mona Sans'"), img.decode().catch(() => {}), new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r)))];
  jobs.forEach((j) => Promise.resolve(j).catch(() => {}).then(() => have++));
  const loader = $(".loader"), bars = [...document.querySelectorAll(".bars i")], line = $(".load-line i"), num = $(".load-num"), word = $(".load-word"), box = $(".load-box");
  let shown = 0, phase = "load", at = 0; const began = performance.now();
  function load(now, dt) {
    if (phase === "load") { const real = now - began > 8000 ? 1 : have / jobs.length; shown = Math.min(real, shown + dt / (still ? .3 : 2.1)); line.style.transform = `scaleX(${shown})`; num.textContent = Math.round(shown * 100) + "%"; ink.draw((now - began) / 1000, shown * .44);
      if (shown >= 1) { phase = "close"; at = now; word.textContent = "Loaded"; fitName(); } }
    else if (phase === "close") { const k = clamp((now - at) / (still ? 200 : 900)); box.style.opacity = 1 - span(k, .35, .8); ink.draw((now - began) / 1000, mix(.44, 1.25, k * k)); if (k >= 1) { phase = "open"; at = now; loader.remove(); ink.end(); } }
    else if (phase === "open") { const k = clamp((now - at) / (still ? 300 : 1150)), e = inOut(k); bars[0].style.transform = `translateY(${-e * 101}%)`; bars[1].style.transform = `translateY(${e * 101}%)`; intro = clamp((now - at - 250) / 1500);
      if (k > .55) body.classList.remove("loading"); if (intro >= 1) { phase = "done"; $(".bars").remove(); } }
  }
  let before = performance.now();
  function loop(now) { const dt = Math.min(.05, (now - before) / 1000); before = now; if (phase !== "done") load(now, dt); layout(dt); requestAnimationFrame(loop); }
  addEventListener("resize", fitName); fitName(); document.fonts.ready.then(fitName); requestAnimationFrame(loop);
})();
