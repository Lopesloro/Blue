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
    const resto = $$('[data-intro]', hero).filter(el => el.tagName !== 'H1');
    const h1 = $('h1', hero);
    const tl = gsap.timeline({ delay: .15 });
    gsap.set(h1, { opacity: 1 });
    tl.fromTo(linhas, { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: .09, ease: 'circ.out' })
      .fromTo(resto, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: .08, ease: EXPO }, '-=.7')
      .fromTo('.h-gl', { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.out' }, 0);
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
