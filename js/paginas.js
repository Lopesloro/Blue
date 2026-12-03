/* =====================================================================
   BlueShieldPro — páginas internas (27/11/2026)
   - Cabeça da página ganha blocos: índice "Nesta página" e três garantias.
   - Títulos sobem palavra por palavra (ideia do Ripen).
   - Seções e quadros aparecem ao rolar.
   Regra de segurança: nada usa IntersectionObserver para mostrar conteúdo
   (no navegador do Instagram ele falha e a página fica em branco). A checagem
   é por rolagem + getBoundingClientRect, e um timeout libera tudo.
   ===================================================================== */
(() => {
  'use strict';
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const home = !!$('.conteudo--home');
  const form0 = !!$('#form-orcamento');
  const pagina = location.pathname.split('/').pop() || 'index.html';
  const semBlocos = ['orcamento.html', 'obrigado.html', 'politica-privacidade.html', 'termos-de-uso.html', 'skills.html'];

  /* ---------- blocos na cabeça da página ---------- */
  if (!home && !semBlocos.includes(pagina)) {
    const heroC = $('.hero--pagina .hero-conteudo');
    const titulos = $$('main .titulo-secao');
    if (heroC && titulos.length && !$('.pg-blocos', heroC)) { // as páginas já trazem os blocos no HTML (sem salto de layout); isto é só reserva
      titulos.forEach((h, i) => { if (!h.id) h.id = 'secao-' + (i + 1); });
      const itens = titulos.slice(0, 6).map(h => `<li><a href="#${h.id}">${h.textContent.trim()}</a></li>`).join('');
      const blocos = document.createElement('div');
      blocos.className = 'pg-blocos';
      blocos.innerHTML = `
        <nav class="pg-bloco pg-indice" aria-label="Nesta página"><b>Nesta página</b><ol>${itens}</ol></nav>
        <a class="pg-bloco" href="orcamento.html"><i>01</i><div><b>Preço e prazo por escrito</b><br><span>antes de começar, sem custo para pedir</span></div></a>
        <a class="pg-bloco" href="sobre.html"><i>02</i><div><b>Código e domínio seus</b><br><span>tudo fica no nome da sua empresa</span></div></a>
        <a class="pg-bloco" data-whats href="https://wa.me/5519998334896"><i>03</i><div><b>Fala com quem faz</b><br><span>sem intermediário, pelo WhatsApp</span></div></a>`;
      heroC.appendChild(blocos);
    }
  }

  /* ---------- orçamento: rascunho do pedido ao vivo (ideia do Ripen, página de lançamento) ---------- */
  (() => {
    const form = $('#form-orcamento'), pv = $('[data-previa]');
    if (!form || !pv) return;
    const campos = $$('[data-pv]', pv), desc = $('[data-pv-desc]', pv), tit = $('[data-pv-titulo]', pv);
    const pct = $('[data-pv-pct]', pv), barra = $('[data-pv-barra]', pv);
    const descPadrao = desc.textContent;
    const obrig = ['Ramo', 'Cidade', 'O que precisa', 'Prazo desejado', 'Pedido', 'Nome', 'WhatsApp', 'Prefere contato por'];
    const atualiza = () => {
      const f = new FormData(form);
      campos.forEach(dd => {
        const v = (f.get(dd.dataset.pv) || '').toString().trim();
        dd.textContent = v || 'a escolher'; dd.classList.toggle('vazio', !v);
      });
      const empresa = (f.get('Nome da empresa') || '').toString().trim(), precisa = (f.get('O que precisa') || '').toString();
      tit.textContent = precisa ? `${precisa}${empresa ? ' para ' + empresa : ''}` : (empresa ? `Projeto da ${empresa}` : 'Seu projeto');
      const d = (f.get('Pedido') || '').toString().trim();
      desc.textContent = d ? (d.length > 180 ? d.slice(0, 177) + '…' : d) : descPadrao;
      desc.classList.toggle('vazio', !d);
      const feitos = obrig.filter(k => (f.get(k) || '').toString().trim()).length;
      const p = Math.round(feitos / obrig.length * 100);
      pct.textContent = p; barra.style.transform = `scaleX(${p / 100})`;
      pv.classList.toggle('pronto', p === 100);
    };
    form.addEventListener('input', atualiza); form.addEventListener('change', atualiza); atualiza();
  })();

  /* Página de orçamento: nada entra animado. O título e os quadros ao lado do
     formulário já nascem no lugar, para a pessoa ler e começar a preencher sem
     esperar. (O rascunho ao vivo acima continua funcionando.) */
  if (reduce || form0) return;

  /* ---------- títulos palavra por palavra ---------- */
  const alvosSplit = home ? [] : $$('.hero--pagina h1, main .titulo-secao, .chamada-final h2');
  alvosSplit.forEach(el => {
    if (el.children.length) return; // só texto puro, para não quebrar links e marcação
    const texto = el.textContent.trim();
    el.setAttribute('aria-label', texto);
    el.innerHTML = texto.split(/\s+/).map((w, i) => `<span class="sp-w" aria-hidden="true"><span style="--d:${(i * .045).toFixed(3)}s">${w}</span></span>`).join(' ');
    el.classList.add('sp');
  });

  /* ---------- quadros que aparecem ---------- */
  const alvosRv = home ? [] : $$('main .secao .corpo, main .resposta-direta, main .secao .corpo > ul > li, main .card-exemplo, main .timeline > li, .pg-bloco, main .card');
  alvosRv.forEach((el, i) => { el.classList.add('pg-rv'); if (el.matches('li, .pg-bloco')) el.style.transitionDelay = ((i % 6) * .06).toFixed(2) + 's'; });

  const pendentes = new Set([...alvosSplit.filter(el => el.classList.contains('sp')), ...alvosRv]);
  if (!pendentes.size) return;
  html.classList.add('pg-anima');
  let aoRolar;
  const checar = () => {
    const lim = innerHeight * .92;
    pendentes.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < lim && r.bottom > 0) { el.classList.add('in'); pendentes.delete(el); } });
    if (!pendentes.size) removeEventListener('scroll', aoRolar);
  };
  let agendado = false;
  aoRolar = () => { if (agendado) return; agendado = true; setTimeout(() => { agendado = false; checar(); }, 60); };
  addEventListener('scroll', aoRolar, { passive: true });
  addEventListener('resize', aoRolar);
  setTimeout(checar, 60);
  addEventListener('load', checar);
  // rede de segurança: em 9 s, o que ainda estiver escondido aparece
  setTimeout(() => { pendentes.forEach(el => el.classList.add('in')); pendentes.clear(); }, 9000);
})();
