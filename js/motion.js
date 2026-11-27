/* =====================================================================
   BlueShieldPro — motion (GSAP 3.13 + ScrollTrigger + Lenis 1.3.8)
   Contrato de segurança:
   - O HTML nasce visível. O <head> põe html.m e, em 2,2 s, html.m-ok.
   - Só o hero esconde algo antes do JS (html.m:not(.m-ok) [data-intro]).
   - Abaixo da dobra, reveal é gsap.fromTo com immediateRender:false no
     gatilho: se o gatilho nunca disparar, o conteúdo continua visível.
   - Preço nunca é animado. Todo loop rAF para em aba oculta.
   ===================================================================== */
(() => {
  'use strict';
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const largo = () => innerWidth >= 900;
  const pronto = () => html.classList.add('m-ok');

  /* ---------- seda de grafite em WebGL (M18), reaproveitada do HUSH ---------- */
  const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec2 m;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/r; vec2 p=uv*vec2(r.x/r.y,1.)*1.5;
 p+=(m-.5)*.22;
 vec2 q=vec2(fbm(p+t*.04),fbm(p+vec2(5.2,1.3)-t*.035));
 vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*.025),fbm(p+3.*q+vec2(8.3,2.8)));
 float f=fbm(p+2.5*w);
 vec3 col=mix(c1,c2,smoothstep(.3,.8,f));
 col=mix(col,c3,smoothstep(.6,1.,length(w)*f));
 col+=h(gl_FragCoord.xy+t)*.03-.015;
 gl_FragColor=vec4(col,1.);
}`;
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  function seda(canvas) {
    const cores = (canvas.dataset.silk || '#0E0E0F,#2A2A2D,#8C8A86').split(',');
    let gl = null;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (_) {}
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    ['c1', 'c2', 'c3'].forEach((k, i) => gl.uniform3fv(U(k), hex(cores[i].trim())));
    const uR = U('r'), uT = U('t'), uM = U('m');
    const mouse = [.5, .5], alvo = [.5, .5];
    let visivel = false, raf = 0;
    const t0 = performance.now() - 20000 * Math.random();
    const medir = () => {
      const d = Math.min(devicePixelRatio || 1, 1.25) * .55;
      canvas.width = Math.max(2, canvas.clientWidth * d | 0);
      canvas.height = Math.max(2, canvas.clientHeight * d | 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uR, canvas.width, canvas.height);
    };
    const quadro = agora => {
      mouse[0] += (alvo[0] - mouse[0]) * .04; mouse[1] += (alvo[1] - mouse[1]) * .04;
      gl.uniform1f(uT, reduce ? 12 : (agora - t0) / 1000);
      gl.uniform2f(uM, mouse[0], mouse[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visivel && !reduce && !document.hidden) raf = requestAnimationFrame(quadro);
    };
    medir(); quadro(performance.now());
    canvas.style.background = 'none';
    addEventListener('resize', () => { medir(); quadro(performance.now()); });
    if (fino) canvas.parentElement.addEventListener('pointermove', e => {
      const b = canvas.getBoundingClientRect();
      alvo[0] = (e.clientX - b.left) / b.width; alvo[1] = 1 - (e.clientY - b.top) / b.height;
    });
    new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting; cancelAnimationFrame(raf);
      if (visivel) raf = requestAnimationFrame(quadro);
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && visivel) raf = requestAnimationFrame(quadro); });
  }
  $$('canvas[data-silk]').forEach(c => { try { seda(c); } catch (_) {} });

  /* ---------- header some quando lê, volta quando sobe (M10) + progresso (M11) ---------- */
  const header = $('.header');
  const barra = $('.h-progresso');
  let ultimoY = scrollY;
  const aoRolar = () => {
    const y = scrollY;
    if (header) header.classList.toggle('header--oculto', y > 240 && y > ultimoY + 2);
    if (header && y < ultimoY - 2) header.classList.remove('header--oculto');
    if (barra) { const max = document.documentElement.scrollHeight - innerHeight; barra.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`; }
    ultimoY = y;
  };
  addEventListener('scroll', aoRolar, { passive: true });

  /* ---------- faixa curva de telas (Ripen): fileira correndo por dentro de um cilindro.
     Cada tela é cortada em tiras verticais, cada tira uma face do arco; um
     rotateY leva a tela inteira pela curva. CSS puro depois de montado. ---------- */
  (() => {
    const host = $('[data-curva]');
    if (!host) return;
    const TELAS = (host.dataset.telas || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!TELAS.length) return;
    TELAS.forEach(s => { new Image().src = s; });
    const FATIAS = 14, CAMERA = 1.6, ALT = 64, ASP = 16 / 9, VAO = 7, EIXO = 50, CURVA = 72 * Math.PI / 180, FADE = 9, VEL = 4.2;
    let MAXW = 50, ultimo = '';
    const arco = b => (CAMERA - 1 + Math.cos(b)) / (2 * CAMERA * Math.sin(b));
    const id = 'cv' + Math.random().toString(36).slice(2, 7);
    const estilo = document.createElement('style'); document.head.appendChild(estilo);
    const faixa = document.createElement('div'); faixa.className = 'h-curva-faixa'; faixa.style.opacity = 0; host.appendChild(faixa);
    const medir = (w, h) => {
      const alt = Math.min(ALT / 100 * h, MAXW / 100 * w / ASP);
      const raio = w * arco(CURVA), grau = r => r * 180 / Math.PI;
      const uni = grau(alt / raio), passo = (ASP + VAO / 100) * uni, lim = grau(CURVA) + ASP * uni / 2;
      const col = Math.min(40, Math.max(2, Math.ceil(2 * lim / passo)));
      const varre = +(col * passo / 2).toFixed(4);
      return { col, varre, uni: +uni.toFixed(4), lim: +Math.min(varre, lim).toFixed(4) };
    };
    const montar = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      MAXW = width < 700 ? 78 : 32;
      const L = medir(width, height);
      const chave = `${L.col}|${L.varre}|${L.uni}`;
      if (chave === ultimo) return; ultimo = chave;
      const u = n => `calc(${+n.toFixed(4)} * min(${ALT}cqh, ${+(MAXW / ASP).toFixed(4)}cqw))`;
      const r = 100 * arco(CURVA), raio = `${+r.toFixed(3)}cqw`;
      const gira = d => `translateZ(${raio}) rotateY(${+d.toFixed(4)}deg) translateZ(-${raio})`;
      const some = +((L.varre - L.lim) / (2 * L.varre || 1) * 100).toFixed(4);
      estilo.textContent = `@keyframes ${id}{from{transform:${gira(-L.varre)}}to{transform:${gira(L.varre)}}` +
        `0%,${some}%,${100 - some}%,100%{visibility:hidden}${some + .001}%,${100 - some - .001}%{visibility:visible}}` +
        `@media(prefers-reduced-motion:reduce){.${id}{animation-play-state:paused}}`;
      const parte = ASP / FATIAS, dur = L.col * VEL;
      const masc = `linear-gradient(90deg,transparent,#000 ${FADE}%,#000 ${100 - FADE}%,transparent)`;
      Object.assign(faixa.style, { perspective: `${+(r * CAMERA).toFixed(3)}cqw`, perspectiveOrigin: `50% ${EIXO}%`, maskImage: masc, webkitMaskImage: masc });
      faixa.innerHTML = '';
      for (let t = 0; t < L.col; t++) {
        const primeiro = L.col - 1 - t;
        const tela = document.createElement('div');
        tela.className = id;
        Object.assign(tela.style, { position: 'absolute', left: `calc(50% - ${u(ASP / 2)})`, top: `calc(${EIXO}% - ${u(.5)})`,
          width: u(ASP), height: u(1), transformStyle: 'preserve-3d', animation: `${id} ${dur}s linear ${-t * VEL}s infinite` });
        const imgs = [];
        for (let k = 0; k < FATIAS; k++) {
          const s = document.createElement('div'); s.className = 'h-curva-tira';
          if (k === 0) s.style.borderRadius = '12px 0 0 12px';
          if (k === FATIAS - 1) s.style.borderRadius = '0 12px 12px 0';
          Object.assign(s.style, { left: u((ASP - parte) / 2), width: k === FATIAS - 1 ? u(parte) : `calc(${u(parte)} + 1px)`, height: u(1), transform: gira((ASP / 2 - (k + .5) * parte) * L.uni) });
          const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.decoding = 'async';
          Object.assign(img.style, { left: u(-k * parte), width: u(ASP), height: u(1) });
          img.src = TELAS[primeiro % TELAS.length];
          s.appendChild(img); tela.appendChild(s); imgs.push(img);
        }
        tela.addEventListener('animationiteration', e => {
          const volta = Math.round(e.elapsedTime / dur);
          const src = TELAS[(volta * L.col + primeiro) % TELAS.length];
          imgs.forEach(i => { i.src = src; });
        });
        faixa.appendChild(tela);
      }
      requestAnimationFrame(() => { faixa.style.opacity = 1; });
      setTimeout(() => { faixa.style.opacity = 1; }, 400);
    };
    new ResizeObserver(() => { clearTimeout(montar.t); montar.t = setTimeout(montar, 80); }).observe(host);
    montar();
  })();

  /* ---------- caminho de quem procura (Boron): faíscas de nó em nó.
     Sem site, chegam cinza e se apagam no meio; com site, laranja até o fim. ---------- */
  (() => {
    const box = $('[data-caminho]'), cv = $('[data-caminho-cv]');
    if (!box || !cv) return;
    const ctx = cv.getContext('2d');
    const palco = cv.parentElement;
    const nos = $$('[data-no]', box), aneis = nos.map(n => $('.anel', n));
    const T = { sem: ['Não encontra nada', 'só um telefone, ou um perfil parado', 'Fecha com o concorrente', 'o cliente estava procurando você'],
      com: ['Encontra o seu site', 'entende o que você faz e onde atende', 'Chama no seu WhatsApp', 'o pedido chega para você'] };
    const tm = $('[data-t-meio]', box), sm = $('[data-s-meio]', box), tf = $('[data-t-fim]', box), sf = $('[data-s-fim]', box);
    let rota = 'sem', pts = [], W = 0, H = 0, visivel = false, tocou = false;
    const faiscas = [], calor = [0, 0, 0];
    const medir = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), r = palco.getBoundingClientRect();
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = aneis.map(el => { const q = el.getBoundingClientRect(); return [q.left - r.left + q.width / 2, q.top - r.top + q.height / 2]; });
    };
    const troca = nova => {
      rota = nova; box.classList.toggle('com-site', rota === 'com');
      $$('[data-rota]', box).forEach(b => { const on = b.dataset.rota === rota; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const t = T[rota]; tm.textContent = t[0]; sm.textContent = t[1]; tf.textContent = t[2]; sf.textContent = t[3];
      faiscas.length = 0;
    };
    $$('[data-rota]', box).forEach(b => b.addEventListener('click', () => { tocou = true; troca(b.dataset.rota); }));
    new ResizeObserver(medir).observe(palco); medir();
    new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(box);
    const largo2 = () => W > 700;
    const pos = k => {
      const i = Math.min(1, Math.floor(k)), f = k - i, a = pts[i], b = pts[i + 1];
      const arcoY = Math.sin(f * Math.PI) * (largo2() ? -24 : 0), arcoX = largo2() ? 0 : Math.sin(f * Math.PI) * 18;
      return [a[0] + (b[0] - a[0]) * f + arcoX, a[1] + (b[1] - a[1]) * f + arcoY];
    };
    let nasce = 0, ult = 0, autoT = 0;
    const quadro = agora => {
      requestAnimationFrame(quadro);
      if (!visivel || document.hidden || pts.length < 3) { ult = 0; return; }
      const dt = ult ? Math.min(.05, (agora - ult) / 1000) : 1 / 60; ult = agora;
      if (!tocou && !reduce) { autoT += dt; if (autoT > 5.5) { autoT = 0; troca(rota === 'sem' ? 'com' : 'sem'); } }
      nasce -= dt;
      if (nasce <= 0) { nasce = reduce ? 1 : .18; faiscas.push({ k: 0, v: .34 + Math.random() * .16, o: (Math.random() - .5) * 10, s: 1.4 + Math.random() * 1.8, a: 1 }); calor[0] = 1; }
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.setLineDash([3, 6]); ctx.strokeStyle = 'rgba(119,115,108,.45)';
      ctx.beginPath(); for (let k = 0; k <= 2.0001; k += .02) { const p = pos(k); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); ctx.setLineDash([]);
      for (let i = faiscas.length - 1; i >= 0; i--) {
        const f = faiscas[i], antes = f.k;
        f.k += f.v * dt;
        if (antes < 1 && f.k >= 1) calor[1] = 1;
        if (rota === 'sem' && f.k > 1) f.a -= dt * 1.6; // sem site o caminho morre no meio
        if (f.k >= 2 || f.a <= 0) { if (f.k >= 2) calor[2] = 1; faiscas.splice(i, 1); continue; }
        const [x, y0] = pos(f.k), y = y0 + f.o * Math.sin(f.k * Math.PI);
        const cor = rota === 'com' ? `rgba(226,85,47,${(.95 * f.a).toFixed(2)})` : `rgba(119,115,108,${(.8 * f.a).toFixed(2)})`;
        const g = ctx.createRadialGradient(x, y, 0, x, y, f.s * 5);
        g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, f.s * 5, 0, 7); ctx.fill();
      }
      calor.forEach((c, i) => { nos[i].classList.toggle('quente', c > .35); calor[i] *= .9; });
    };
    requestAnimationFrame(quadro);
  })();

  /* ---------- trilho de etiquetas por cargo, pêndulo amortecido (M19, do Boron) ---------- */
  (() => {
    const lista = $('[data-trilho]');
    if (!lista) return;
    const etqs = $$('.h-etq', lista).map(el => ({ el, th: 0, w: 0, x: 0 }));
    if (!etqs.length) return;
    let tocou = false, px = null, pt = 0, ultimo = 0, auto = 0, autoT = 0, visivel = false;
    const centro = () => etqs.forEach(s => { const b = s.el.getBoundingClientRect(); s.x = b.left + b.width / 2; s.larg = b.width; });
    lista.addEventListener('pointermove', e => {
      const agora = performance.now();
      if (px != null) {
        const vx = (e.clientX - px) / Math.max(8, agora - pt);
        centro();
        etqs.forEach(s => { const dx = Math.abs(e.clientX - s.x); if (dx > s.larg * .9) return; s.w += vx * 30 * (1 - dx / (s.larg * .9)); });
      }
      px = e.clientX; pt = agora; tocou = true;
    });
    lista.addEventListener('pointerleave', () => { px = null; });
    etqs.forEach(s => s.el.addEventListener('focusin', () => { s.w += 40; tocou = true; }));
    new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(lista);
    const K = 30, C = 2.2;
    const passo = agora => {
      requestAnimationFrame(passo);
      if (!visivel || document.hidden || reduce) { ultimo = 0; return; }
      const dt = ultimo ? Math.min(.05, (agora - ultimo) / 1000) : 1 / 60; ultimo = agora;
      if (!tocou && agora - autoT > 2200) { autoT = agora; etqs[auto % etqs.length].w += 70; auto++; }
      const sub = 3, h = dt / sub;
      for (let k = 0; k < sub; k++) etqs.forEach((s, i) => {
        s.w += (-K * s.th - C * s.w) * h; s.th += s.w * h;
        const viz = (etqs[i - 1] ? etqs[i - 1].th : 0) + (etqs[i + 1] ? etqs[i + 1].th : 0);
        s.w += (viz * .5 - s.th) * .5 * h;
        s.th = Math.max(-28, Math.min(28, s.th));
      });
      etqs.forEach(s => { s.el.style.transform = `rotate(${s.th.toFixed(2)}deg)`; });
    };
    requestAnimationFrame(passo);
  })();

  /* ---------- doca flutuante de seções (Ripen): aparece depois do hero ---------- */
  (() => {
    const doca = $('[data-doca]'), heroEl = $('.h-hero');
    if (!doca || !heroEl) return;
    const links = $$('a[href^="#"]', doca);
    new IntersectionObserver(([en]) => doca.classList.toggle('visivel', !en.isIntersecting), { threshold: .15 }).observe(heroEl);
    const rodape = $('.footer');
    if (rodape) new IntersectionObserver(([en]) => doca.classList.toggle('no-fim', en.isIntersecting)).observe(rodape);
    const secoes = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const io = new IntersectionObserver(ens => ens.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.classList.toggle('atual', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    secoes.forEach(s => io.observe(s));
  })();

  /* ---------- mostrador "segure para avançar" (Ripen) ---------- */
  (() => {
    const box = $('[data-mostrador]'), bot = $('[data-segure]');
    if (!box || !bot) return;
    const arco = $('.arco', box), etapa = $('[data-m-etapa]', box), titulo = $('[data-m-titulo]', box), texto = $('[data-m-texto]', box);
    const lista = $('[data-passos]'), itens = lista ? $$('li', lista) : [];
    const passos = itens.map((li, i) => ({ t: $('h3', li).textContent, p: $('p', li).textContent, n: i + 1 }));
    const inicial = { e: etapa.textContent, t: titulo.textContent, x: texto.textContent };
    const total = passos.length || 4, DUR = 4.2; // segundos segurando para encher
    let v = 0, segurando = false, raf = 0, ultimo = 0, atual = -1, completo = false;
    const pinta = () => {
      arco.style.strokeDashoffset = (100 - v * 100).toFixed(2);
      const i = v <= 0.001 ? -1 : Math.min(total - 1, Math.floor(v * total - 1e-6));
      if (i === atual) return;
      atual = i;
      if (lista) { lista.classList.toggle('tem-atual', i >= 0); itens.forEach((li, k) => li.classList.toggle('atual', k === i)); }
      if (i < 0) { etapa.textContent = inicial.e; titulo.textContent = inicial.t; texto.textContent = inicial.x; return; }
      const p = passos[i];
      etapa.textContent = `Passo ${p.n} de ${total}`; titulo.textContent = p.t; texto.textContent = p.p;
    };
    const fecha = () => {
      completo = true; segurando = false; bot.classList.remove('ativo'); bot.textContent = 'Pedir orçamento';
      try { if (window.gtag) window.gtag('event', 'mostrador_completo'); } catch (_) {}
    };
    const quadro = agora => {
      const dt = ultimo ? Math.min(.05, (agora - ultimo) / 1000) : 0; ultimo = agora;
      if (segurando) v = Math.min(1, v + dt / DUR);
      else if (!completo) v = Math.max(0, v - dt / 2.4);
      if (v >= 1 && !completo) fecha();
      pinta();
      if (segurando || (!completo && v > 0)) raf = requestAnimationFrame(quadro); else ultimo = 0;
    };
    const comeca = e => {
      if (completo) { location.href = 'orcamento.html'; return; }
      if (e) e.preventDefault();
      segurando = true; bot.classList.add('ativo'); cancelAnimationFrame(raf); ultimo = 0; raf = requestAnimationFrame(quadro);
    };
    const para = () => { if (!segurando) return; segurando = false; bot.classList.remove('ativo'); cancelAnimationFrame(raf); ultimo = 0; raf = requestAnimationFrame(quadro); };
    if (reduce) { // sem animação: cada toque avança um passo
      bot.addEventListener('click', () => { if (completo) { location.href = 'orcamento.html'; return; } v = Math.min(1, (atual + 2) / total); pinta(); if (v >= 1) fecha(); });
      return;
    }
    bot.addEventListener('pointerdown', comeca);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => bot.addEventListener(t, para));
    bot.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) comeca(e); });
    bot.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') para(); });
    bot.addEventListener('contextmenu', e => e.preventDefault());
  })();

  /* ---------- sem GSAP ou com movimento reduzido: tudo já está visível ---------- */
  if (!window.gsap || !window.ScrollTrigger || reduce || !html.classList.contains('m')) { pronto(); return; }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out', duration: .8 });
  const EXPO = 'expo.out';

  /* rolagem suave só na roda do mouse (M01) */
  let lenis = null;
  if (window.Lenis && fino && document.querySelector('.h-hero')) {
    try {
      lenis = new Lenis({ lerp: .1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      html.classList.add('lenis');
    } catch (_) { lenis = null; }
  }

  /* intro do hero (M02): linhas sobem com máscara, depois base e ações */
  const hero = $('.h-hero');
  if (hero) {
    const linhas = $$('h1 .h-linha > span', hero);
    /* o <p> do hero é o maior texto da primeira tela (LCP): fica parado e visível desde o primeiro
       quadro. Animar a opacidade dele empurrava o LCP para 7,4 s no celular. */
    const resto = $$('[data-intro]', hero).filter(el => el.tagName !== 'H1' && el.tagName !== 'P');
    const h1 = $('h1', hero);
    const tl = gsap.timeline({ delay: .15 });
    gsap.set(h1, { opacity: 1 });
    tl.fromTo(linhas, { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: .09, ease: 'circ.out' })
      .fromTo(resto, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: .08, ease: EXPO }, '-=.7');
    if ($('.h-gl', hero)) tl.fromTo($('.h-gl', hero), { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.out' }, 0);
    /* webview que congela o rAF (Instagram, aba em segundo plano) deixaria o título
       preso embaixo da máscara: em 3,2 s a intro é finalizada à força. */
    setTimeout(() => { if (tl.progress() < 1) tl.progress(1); }, 3200);
  }

  /* constelação do hero (Floema): telas chegam do centro, seguem o mouse e se abrem na rolagem */
  const constel = $('[data-constel]');
  if (constel && hero) {
    const astros = $$('.h-astro', constel).filter(el => el.offsetParent !== null);
    const meio = innerWidth / 2;
    const chegada = gsap.fromTo(astros, { opacity: 0, scale: .6, x: (i, el) => (meio - (el.getBoundingClientRect().left + el.offsetWidth / 2)) * .35, y: 40 },
      { opacity: 1, scale: 1, x: 0, y: 0, duration: 1.8, stagger: { each: .07, from: 'random' }, ease: 'expo.out', delay: .35});
    setTimeout(() => { if (chegada.progress() < 1) chegada.progress(1); }, 3600);
    astros.forEach(el => {
      const p = parseFloat(el.dataset.p || 1);
      const interno = el.firstElementChild;
      const lado = el.getBoundingClientRect().left + el.offsetWidth / 2 < meio ? -1 : 1;
      gsap.to(interno, { x: lado * 140 * p, y: -120 * p, rotate: lado * 4 * p, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .8 } });
      if (fino) {
        const xTo = gsap.quickTo(interno, 'xPercent', { duration: 1.4, ease: 'expo.out' }), yTo = gsap.quickTo(interno, 'yPercent', { duration: 1.4, ease: 'expo.out' });
        el._m = (nx, ny) => { xTo(nx * 22 * p); yTo(ny * 22 * p); };
      }
    });
    if (fino) hero.addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      astros.forEach(el => el._m && el._m(nx, ny));
    });
  }
  pronto(); // a partir daqui o GSAP controla os estados (inline); o CSS não esconde mais nada

  /* títulos por linha com máscara (M03) */
  $$('[data-linhas]').forEach(el => {
    if (el.closest('.h-hero')) return;
    const spans = $$('.h-linha > span', el);
    if (!spans.length) return;
    gsap.fromTo(spans, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .08, ease: 'circ.out', immediateRender: false,
      scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  /* leitura palavra a palavra, presa à rolagem (M04) */
  $$('[data-palavras]').forEach(el => {
    const texto = el.textContent.trim().replace(/\s+/g, ' ');
    el.setAttribute('aria-label', texto);
    el.innerHTML = texto.split(' ').map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    gsap.fromTo($$('.w', el), { opacity: .16 }, { opacity: 1, stagger: .05, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: .6 } });
  });

  /* reveal genérico (M08): blocos e cards em lote */
  ScrollTrigger.batch('[data-rv]', {
    start: 'top 92%', once: true,
    onEnter: lote => gsap.fromTo(lote, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1, stagger: .1, ease: EXPO, overwrite: true })
  });

  /* filetes que se desenham (M07): li::before usa scaleX(var(--f)) */
  $$('[data-filetes]').forEach(grupo => {
    const itens = [...grupo.children];
    gsap.fromTo(itens, { '--f': 0 }, { '--f': 1, duration: 1.4, stagger: .12, ease: 'expo.inOut', immediateRender: false,
      scrollTrigger: { trigger: grupo, start: 'top 88%', once: true } });
  });

  /* mídia revelada por clip (M05) + parallax interno (M06) */
  $$('[data-clip]').forEach(box => {
    const img = $('img', box);
    gsap.fromTo(box, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', immediateRender: false,
      scrollTrigger: { trigger: box, start: 'top 90%', once: true } });
    if (img) {
      gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.8, ease: EXPO, immediateRender: false, scrollTrigger: { trigger: box, start: 'top 90%', once: true } });
      gsap.fromTo(img, { yPercent: -8 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
  });

  /* barras da tela de sistema crescem */
  $$('.h-tela-barra i').forEach(b => gsap.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'expo.inOut', immediateRender: false,
    scrollTrigger: { trigger: b, start: 'top 92%', once: true } }));

  /* marquee reativo à velocidade (M09) */
  $$('[data-marquee]').forEach(box => {
    const trilho = $('.h-prova-trilho', box), grupo = $('.h-prova-grupo', box);
    if (!trilho || !grupo) return;
    const copia = grupo.cloneNode(true); copia.setAttribute('aria-hidden', 'true');
    $$('a', copia).forEach(a => a.tabIndex = -1);
    trilho.appendChild(copia);
    let x = 0, vel = 0, larg = grupo.offsetWidth;
    addEventListener('resize', () => { larg = grupo.offsetWidth; });
    if (lenis) lenis.on('scroll', e => { vel = Math.min(18, Math.abs(e.velocity || 0)); });
    gsap.ticker.add((t, dt) => {
      if (document.hidden) return;
      vel *= .92;
      x -= (0.6 + vel * .5) * (dt / 16.67);
      if (-x >= larg) x += larg;
      trilho.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    });
  });

  /* botão magnético (M14), só com mouse */
  if (fino) $$('[data-magnetico]').forEach(b => {
    const xTo = gsap.quickTo(b, 'x', { duration: .6, ease: 'expo.out' }), yTo = gsap.quickTo(b, 'y', { duration: .6, ease: 'expo.out' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .25); yTo((e.clientY - r.top - r.height / 2) * .35); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  /* wordmark do rodapé: letras sobem (M25) */
  $$('[data-wordmark]').forEach(el => {
    const letras = [];
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...n.textContent].forEach(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; frag.appendChild(s); letras.push(s); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) { n.style.display = 'inline-block'; letras.push(n); }
    });
    el.setAttribute('aria-hidden', 'true');
    gsap.fromTo(letras, { yPercent: 100 }, { yPercent: 0, duration: 1.2, stagger: .03, ease: 'circ.out', immediateRender: false,
      scrollTrigger: { trigger: el, start: 'top 98%', once: true } });
  });

  /* âncoras internas com Lenis */
  if (lenis) $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const alvo = document.getElementById(id.slice(1)); if (!alvo) return;
    e.preventDefault(); lenis.scrollTo(alvo, { offset: -80, duration: 1.4 });
  }));

  addEventListener('load', () => ScrollTrigger.refresh());
})();
