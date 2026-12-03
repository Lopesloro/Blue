/* ============================================================
   BLUESHIELDPRO — Interações (padrão "Autoridade", preto e branco)

   Saíram em 07/10/2026, porque o padrão de design proíbe: loader,
   cursor personalizado, barra de progresso de rolagem, contadores
   animados (data-count) e o "burst" de nós do hero em canvas. O
   número dos contadores já vem escrito no HTML, então nada some.
   ============================================================ */

// ------------- CONFIGURAÇÃO CENTRAL (edite aqui) -------------
const BSP = {
  // Número do WhatsApp (não é exibido no site — usado só para abrir a conversa)
  whatsapp: '5519998334896',
  whatsappMsg: 'Olá! Vim pelo site da BlueShieldPro. Minha empresa é de ____ e preciso de ____.',

  /* Mensagem do WhatsApp por página: o lead já chega dizendo o ramo e o
     que procura, e a primeira resposta vai direto ao ponto. Página que não
     está aqui usa a mensagem geral acima, com as lacunas para preencher. */
  whatsappMsgPagina: {
    'site-para-dentista': 'Olá! Vim pelo site da BlueShieldPro. Tenho consultório odontológico e quero saber sobre um site.',
    'site-para-clinica-medica': 'Olá! Vim pelo site da BlueShieldPro. Tenho clínica/consultório médico e quero saber sobre um site.',
    'site-para-contabilidade': 'Olá! Vim pelo site da BlueShieldPro. Tenho escritório de contabilidade e quero saber sobre um site.',
    'site-para-advogado': 'Olá! Vim pelo site da BlueShieldPro. Tenho escritório de advocacia e quero saber sobre um site.',
    'sistema-para-industria': 'Olá! Vim pelo site da BlueShieldPro. Tenho uma indústria e quero saber sobre um sistema para organizar a produção.',
    'campinas': 'Olá! Vim pelo site da BlueShieldPro. Sou de Campinas e região e quero marcar uma conversa. Minha empresa é de ____.',
    'skills': 'Olá! Vim pelo site da BlueShieldPro e tenho uma dúvida sobre as Skills de IA.',
    'orcamento': 'Olá! Vim pelo site da BlueShieldPro e prefiro explicar por aqui. Minha empresa é de ____ e preciso de ____.'
  },

  /* Ações de conversão do Google Ads (AW-17972527330).

     ATENÇÃO: as duas apontam para o MESMO rótulo hoje. No Google Ads isso faz
     lead de formulário e lead de WhatsApp virarem a mesma linha do relatório —
     não dá para saber qual origem traz cliente, e o lance é otimizado no
     escuro para as duas.

     Para separar: Google Ads → Metas → Conversões → Nova ação de conversão →
     Site → "Criar manualmente". Crie duas, uma por origem, e cole aqui o
     rótulo de cada uma (formato AW-17972527330/XXXXXXXXXXXXXXXXXXX). */
  conversaoFormulario: 'AW-17972527330/YEcKCOn7r88cEOKB_PlC',
  conversaoWhatsapp: 'AW-17972527330/YEcKCOn7r88cEOKB_PlC'
};

// Dispara a conversão no Google Ads e o evento de lead no Google Analytics 4.
// Silencioso se o gtag ainda não carregou — nunca quebra a página.
function bspConversao(sendTo, valor, origem, extra) {
  /* Meta vem PRIMEIRO, de proposito.

     O `return` do gtag logo abaixo aborta a funcao inteira quando o Google
     esta bloqueado — e bloqueador de anuncio derruba o gtag com muito mais
     frequencia que o fbevents. Com a chamada do Meta depois do guard, todo
     lead de quem usa bloqueador sumiria dos dois lados em vez de um.

     Antes desta linha o site avisava o Google a cada lead e nunca o Meta:
     campanha de lead no Meta rodava cega, sem evento para otimizar e sem
     custo por lead no Gerenciador. */
  var idEvento = 'Lead-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  var interno = !!window.BSP_INTERNO;   // teste interno: so o GA4 fica sabendo, marcado como interno

  if (!interno && typeof fbq === 'function') {
    fbq('track', 'Lead', {
      value: valor,
      currency: 'BRL',
      content_name: origem || 'site'
    }, { eventID: idEvento });
  }

  /* O mesmo Lead tambem pelo servidor, com o MESMO event_id — a Meta funde os
     dois e conta uma vez. Isso atravessa bloqueador de anuncio e ITP, e cobre
     o caso ja medido em 09/09/2026 na Anchorline, onde o fbevents carregava,
     inicializava e nao mandava nada. */
  if (!interno) try {
    fetch('https://blue-skills-api.onrender.com/meta/evento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        evento: 'Lead',
        event_id: idEvento,
        url: location.href,
        valor: valor,
        moeda: 'BRL',
        conteudo: origem || 'site',
        fbp: (document.cookie.match(/(?:^|; )_fbp=([^;]+)/) || [])[1] || null,
        fbc: (document.cookie.match(/(?:^|; )_fbc=([^;]+)/) || [])[1] || null
      })
    }).catch(function () {});
  } catch (e) {}

  if (typeof gtag !== 'function') return;

  // Google Ads: conversão da campanha.
  if (!interno) gtag('event', 'conversion', { send_to: sendTo, value: valor, currency: 'BRL' });

  // Google Analytics 4: evento de lead. O ID vem de js/google.js.
  // `extra` diz de qual pagina e de qual botao veio (ex.: WhatsApp do topo).
  if (window.BSP_GA4_ID) {
    var params = { send_to: window.BSP_GA4_ID, value: valor, currency: 'BRL', method: origem || 'site' };
    if (extra) Object.keys(extra).forEach(function (k) { params[k] = extra[k]; });
    gtag('event', 'generate_lead', params);
  }
}

/* Autoriza o CSS a esconder os elementos de animacao.

   Enquanto esta classe nao existe, `.reveal` fica visivel: e o que
   garante que uma pagina sem JavaScript, ou com o script quebrado,
   nunca apareca vazia. Fica FORA do DOMContentLoaded de proposito,
   para valer no primeiro quadro em vez de depois do parse. */
document.documentElement.classList.add('js-anima');

/* Rede de seguranca da rede de seguranca.

   Se o bloco de reveal abaixo nunca chegar a rodar (um erro antes dele,
   o arquivo cortado no meio do download), a classe acima ficaria
   escondendo conteudo para sempre. Tres segundos depois, sem o sinal de
   que o reveal ligou, a autorizacao e retirada e tudo aparece. */
window.setTimeout(function () {
  if (!window.__bspRevealLigado) document.documentElement.classList.remove('js-anima');
}, 3000);

/* De onde veio a visita: assistentes de IA viram um evento próprio no GA4,
   porque o relatório padrão joga tudo em "referral" e a IA some no meio.
   Também marca clique em link externo (trabalhos no ar, Instagram). */
(function () {
  try {
    var ref = document.referrer || '';
    var ias = { 'chatgpt.com': 'ChatGPT', 'chat.openai.com': 'ChatGPT', 'perplexity.ai': 'Perplexity', 'gemini.google.com': 'Gemini',
      'copilot.microsoft.com': 'Copilot', 'bing.com/chat': 'Copilot', 'claude.ai': 'Claude', 'you.com': 'You', 'meta.ai': 'Meta AI', 'deepseek.com': 'DeepSeek' };
    var origem = null;
    Object.keys(ias).forEach(function (k) { if (!origem && ref.indexOf(k) > -1) origem = ias[k]; });
    var utm = (location.search.match(/[?&]utm_source=([^&]+)/) || [])[1];
    if (!origem && utm && /chatgpt|openai|perplexity|gemini|copilot|claude/i.test(utm)) origem = decodeURIComponent(utm);
    var manda = function (nome, params) { if (typeof window.gtag === 'function') window.gtag('event', nome, params); };
    if (origem && !sessionStorage.getItem('bsp_ia')) {
      sessionStorage.setItem('bsp_ia', origem);
      window.addEventListener('load', function () { manda('visita_de_ia', { assistente: origem, pagina: location.pathname }); });
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="http"]');
      if (!a || a.hostname === location.hostname || /wa\.me|whatsapp/.test(a.href)) return;
      manda('clique_saida', { destino: a.hostname, texto: (a.textContent || '').trim().slice(0, 60) });
    }, true);
  } catch (e) {}
})();

/* ============================================================
   VISIBILIDADE: de onde a pessoa veio e o que ela fez.

   O GA4 so mostra numeros somados; nao diz de onde veio QUEM pediu
   orcamento. Aqui a origem da visita fica guardada no proprio navegador
   (primeira visita: localStorage, 90 dias; esta visita: sessionStorage)
   e vai junto no pedido de orcamento, em campos ocultos. Assim cada
   e-mail do Web3Forms ja chega dizendo "veio do Google", "veio do
   anuncio do Instagram", "veio do ChatGPT" etc.

   Nada aqui identifica a pessoa: e so a origem da visita e as paginas
   vistas, o mesmo que o GA4 ja registra.
   ============================================================ */
// Fila do Clarity (o mesmo formato do script oficial): como clarity.js carrega
// em async, o que for enviado antes dele fica guardado e e entregue quando ele chega.
window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };

window.BSP_VISITA = (function () {
  var vazio = { primeira: null, sessao: null, paginas: [] };
  try {
    var q = new URLSearchParams(location.search);
    var ref = document.referrer || '';
    var refHost = '';
    try { refHost = ref ? new URL(ref).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    if (refHost === location.hostname.replace(/^www\./, '')) refHost = '';

    var utmS = q.get('utm_source'), utmM = q.get('utm_medium'), utmC = q.get('utm_campaign');
    var fonte;
    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid')) fonte = 'Google Ads (anúncio)';
    else if (q.get('fbclid') || /facebook|instagram|^ig$|^fb$|meta/i.test(utmS || '')) fonte = (/paid|cpc|ads|anuncio/i.test(utmM || '') || q.get('fbclid') && /ads|paid/i.test(utmM || '')) ? 'Meta (anúncio Instagram/Facebook)' : 'Instagram/Facebook';
    else if (utmS) fonte = utmS + (utmM ? ' / ' + utmM : '');
    else if (/chatgpt\.com|openai\.com/.test(refHost)) fonte = 'ChatGPT';
    else if (/perplexity\.ai/.test(refHost)) fonte = 'Perplexity';
    else if (/gemini\.google\.com/.test(refHost)) fonte = 'Gemini';
    else if (/claude\.ai/.test(refHost)) fonte = 'Claude';
    else if (/copilot\.microsoft\.com/.test(refHost)) fonte = 'Copilot';
    else if (/(^|\.)google\./.test(refHost)) fonte = 'Google (busca)';
    else if (/bing\.com|duckduckgo\.com|search\.yahoo|ecosia\.org/.test(refHost)) fonte = 'Outra busca (' + refHost + ')';
    else if (/instagram\.com/.test(refHost)) fonte = 'Instagram';
    else if (/facebook\.com|fb\.com/.test(refHost)) fonte = 'Facebook';
    else if (/linkedin\.com|lnkd\.in/.test(refHost)) fonte = 'LinkedIn';
    else if (/whatsapp|wa\.me/.test(refHost)) fonte = 'WhatsApp';
    else if (refHost) fonte = 'Link em ' + refHost;
    else fonte = 'Direto (digitou o endereço, favorito ou app)';

    var agora = new Date();
    var entrada = location.pathname || '/';
    var registro = { fonte: fonte, campanha: utmC || '', entrada: entrada, quando: agora.toISOString().slice(0, 10) };

    // Esta visita: grava so na primeira pagina da sessao.
    var sessao = JSON.parse(sessionStorage.getItem('bsp_visita') || 'null');
    if (!sessao) { sessao = registro; sessionStorage.setItem('bsp_visita', JSON.stringify(sessao)); }

    // Primeira visita de todas: guarda por 90 dias.
    var primeira = JSON.parse(localStorage.getItem('bsp_primeira_visita') || 'null');
    if (!primeira || (agora - new Date(primeira.quando)) > 90 * 864e5) {
      primeira = registro; localStorage.setItem('bsp_primeira_visita', JSON.stringify(primeira));
    }

    // Paginas vistas nesta visita (ultimas 12).
    var paginas = JSON.parse(sessionStorage.getItem('bsp_paginas') || '[]');
    if (paginas[paginas.length - 1] !== entrada) paginas.push(entrada);
    paginas = paginas.slice(-12);
    sessionStorage.setItem('bsp_paginas', JSON.stringify(paginas));

    // Clarity: etiqueta a gravacao com a origem, para filtrar por "veio do Google", "veio do anuncio"...
    try {
      if (typeof window.clarity === 'function') {
        window.clarity('set', 'origem', sessao.fonte);
        if (sessao.campanha) window.clarity('set', 'campanha', sessao.campanha);
        if (window.BSP_INTERNO) window.clarity('set', 'teste_interno', 'sim');
      }
    } catch (e) {}

    return { primeira: primeira, sessao: sessao, paginas: paginas };
  } catch (e) { return vazio; }
})();

// Envia evento ao GA4 com a pagina junto. Silencioso se o gtag nao carregou.
function bspEvento(nome, params) {
  // Clarity: o mesmo evento vira filtro de gravacao (ex.: ver so quem abandonou o orcamento).
  try { if (typeof window.clarity === 'function') window.clarity('event', nome); } catch (e) {}
  try {
    if (typeof window.gtag !== 'function') return;
    var p = { pagina: location.pathname };
    if (params) Object.keys(params).forEach(function (k) { p[k] = params[k]; });
    window.gtag('event', nome, p);
  } catch (e) {}
}

// Em que parte da pagina o clique aconteceu (menu, topo, rodape, secao X...).
function bspLocal(el) {
  if (!el || !el.closest) return 'outro';
  if (el.closest('.mobile-nav')) return 'menu_celular';
  if (el.closest('header')) return 'menu';
  if (el.closest('footer')) return 'rodape';
  if (el.closest('.whatsapp-float, .wa-float, .btn-whats-float, [class*="flutuante"]')) return 'botao_flutuante';
  var sec = el.closest('section');
  if (sec) return sec.id || sec.getAttribute('aria-labelledby') || (sec.className || 'secao').split(' ')[0];
  return 'outro';
}

document.addEventListener('DOMContentLoaded', () => {

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cada bloco roda isolado: um erro em um nao derruba os outros.
  const bloco = (nome, fn) => {
    try { fn(); } catch (err) { if (window.console) console.error('[main.js] ' + nome, err); }
  };

  // ---------- Scroll reveal (primeiro, de proposito) ----------
  bloco('reveal', () => {
    const els = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-zoom, .reveal-grupo, .regua');
    const pendentes = new Set(els);
    window.__bspRevealLigado = true;

    /* `direto` usa `.revelado`, que corta a transicao e escreve o valor
       final. Medido em 08/09 na servicos.html: com a aba em segundo plano,
       `.in` sozinho deixava a opacidade computada em 0, porque transicao
       precisa de quadro e o navegador suspende quadro. */
    const revelar = (el, direto) => {
      if (!pendentes.has(el)) return;
      pendentes.delete(el);
      el.classList.add('in');
      if (direto) el.classList.add('revelado');
    };

    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(el => revelar(el, true));
      return;
    }

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { revelar(e.target, false); io.unobserve(e.target); }
      });
    }, { threshold: 0.18 });

    /* A régua acende quando a SEÇÃO entra, não quando o filete de 6px
       aparece: o observador vigia o pai dela (o cabeçalho da seção) e
       dispara quando ele passa da linha de 88% da tela. Assim a régua
       cresce logo depois do título, nunca junto com ele. */
    const reguasPorPai = new Map();
    const ioRegua = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        (reguasPorPai.get(e.target) || []).forEach(r => revelar(r, false));
        ioRegua.unobserve(e.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });

    els.forEach(el => {
      if (!el.classList.contains('regua')) { io.observe(el); return; }
      const pai = el.parentElement || el;
      if (!reguasPorPai.has(pai)) { reguasPorPai.set(pai, []); ioRegua.observe(pai); }
      reguasPorPai.get(pai).push(el);
    });

    /* Piso de tempo, independente do observador.

       O caso real nao e navegador SEM IntersectionObserver: e o que TEM e
       nao dispara (navegador embutido do Instagram, aba em segundo plano).
       setTimeout continua contando nessas situacoes. A partir de 2s, a
       cada segundo, tudo o que ja esta na tela (ou acima dela, pulado por
       um link de ancora) aparece direto. O que esta abaixo continua
       esperando a rolagem, entao a animacao de entrada segue valendo para
       quem rola normalmente. */
    let relogio = null;
    const varrer = () => {
      if (!pendentes.size) { if (relogio) clearInterval(relogio); return; }
      const alt = window.innerHeight || document.documentElement.clientHeight;
      pendentes.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom <= 0 || (r.top < alt * 0.85 && r.bottom > 0)) {
          io.unobserve(el);
          revelar(el, true);
        }
      });
    };
    setTimeout(() => { varrer(); relogio = setInterval(varrer, 1000); }, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) varrer(); });
  });

  // ---------- Links WhatsApp (número oculto) ----------
  bloco('whatsapp', () => {
    const pagina = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/, '') || 'index';
    const msg = BSP.whatsappMsgPagina[pagina] || BSP.whatsappMsg;
    const waUrl = `https://wa.me/${BSP.whatsapp}?text=${encodeURIComponent(msg)}`;
    document.querySelectorAll('[data-whats]').forEach(el => {
      el.setAttribute('href', waUrl);
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });

    // ---------- Conversão: clique em qualquer CTA de WhatsApp ----------
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href*="wa.me"], [data-whats]');
      if (link) bspConversao(BSP.conversaoWhatsapp, 1.0, 'whatsapp', { pagina: location.pathname, local: bspLocal(link) });
    });
  });

  // ---------- Visibilidade: cliques, rolagem e tempo de leitura ----------
  bloco('visibilidade', () => {
    // Qual botão, card ou link interno a pessoa clicou, e em que parte da página.
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.matches('[data-whats], a[href*="wa.me"]')) return;
      const href = a.getAttribute('href') || '';
      if (/^(mailto:|tel:|#|javascript:)/i.test(href)) return;
      let destino;
      try { const u = new URL(a.href); if (u.hostname !== location.hostname) return; destino = u.pathname; } catch (_) { return; }
      const texto = (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      const local = bspLocal(a);
      if (/orcamento/.test(destino)) bspEvento('clique_orcamento', { local: local, texto: texto });
      else bspEvento('clique_link', { destino: destino, local: local, texto: texto });
    }, true);

    // A skills.html já tem medição própria (js/medicao.js): não duplica.
    if (document.querySelector('script[src*="medicao.js"]')) return;

    // Até onde leu: 25, 50, 75 e 100% da página.
    const marcos = [25, 50, 75, 100];
    const feitos = {};
    const medirRolagem = () => {
      const alt = document.documentElement.scrollHeight - innerHeight;
      if (alt <= 0) return;
      const pct = Math.round((scrollY / alt) * 100);
      marcos.forEach(m => { if (pct >= m - 2 && !feitos[m]) { feitos[m] = 1; bspEvento('leitura_rolagem', { percentual: m }); } });
    };
    addEventListener('scroll', medirRolagem, { passive: true });

    // Tempo com a página visível: 15 s, 45 s e 2 min. Enviado durante a
    // visita, porque o navegador do Instagram fecha a aba sem avisar.
    const tempos = [15, 45, 120];
    let seg = 0;
    setInterval(() => {
      if (document.hidden) return;
      seg += 1;
      if (tempos.indexOf(seg) > -1) bspEvento('leitura_tempo', { segundos: seg });
    }, 1000);
  });

  // ---------- Item ativo do menu ----------
  bloco('menu-ativo', () => {
    // Compara pelo nome da página, com ou sem ".html" e com "/" = início,
    // para funcionar tanto com links relativos quanto com URL limpa.
    const nome = caminho => {
      const arq = (caminho || '').split('#')[0].split('?')[0].split('/').pop() || 'index.html';
      return arq.replace(/\.html?$/, '') || 'index';
    };
    const atual = nome(location.pathname);
    document.querySelectorAll('.nav a, .mobile-nav a').forEach(a => {
      const href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || href.indexOf('#') > -1 || /^[a-z]+:/i.test(href)) return;
      if (a.classList.contains('btn')) return;
      if (nome(href) === atual) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
    });
  });

  // ---------- Header: recolhe a faixa utilitária depois de 80px ----------
  bloco('header', () => {
    const header = document.querySelector('.header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  });

  // ---------- Menu mobile ----------
  bloco('menu-mobile', () => {
    const burger = document.querySelector('.hamburger');
    const mobileNav = document.querySelector('.mobile-nav');
    if (!burger || !mobileNav) return;
    const definir = open => {
      mobileNav.classList.toggle('open', open);
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => definir(!mobileNav.classList.contains('open')));
    mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => definir(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) { definir(false); burger.focus(); }
    });
    // Girou o celular ou abriu a janela com o menu aberto: destrava a rolagem.
    const largo = window.matchMedia('(min-width: 1181px)');
    const aoMudar = ev => { if (ev.matches && mobileNav.classList.contains('open')) definir(false); };
    if (largo.addEventListener) largo.addEventListener('change', aoMudar);
  });

  // ---------- FAQ accordion ----------
  bloco('faq', () => {
    document.querySelectorAll('.faq-item').forEach(item => {
      // <details> abre e fecha sozinho; o acordeão daqui só inverteria o estado.
      if (item.tagName === 'DETAILS') return;
      const q = item.querySelector('.faq-q');
      const a = item.querySelector('.faq-a');
      if (!q || !a) return;
      q.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        item.parentElement.querySelectorAll('.faq-item.open').forEach(o => {
          o.classList.remove('open');
          o.querySelector('.faq-a').style.maxHeight = null;
          o.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          item.classList.add('open');
          a.style.maxHeight = a.scrollHeight + 'px';
          q.setAttribute('aria-expanded', 'true');
        }
      });
    });
  });

  // ---------- Formulário de orçamento (Web3Forms) ----------
  bloco('formulario', () => {
    const form = document.querySelector('#form-orcamento');
    if (!form) return;

    /* Formulário em etapas (opcional: <form data-etapas>).
       Sem este script, todas as etapas ficam visíveis e o formulário
       envia direto para o Web3Forms. Com ele, uma etapa por vez, com
       validação antes de avançar. */
    const etapas = form.hasAttribute('data-etapas')
      ? Array.prototype.slice.call(form.querySelectorAll('.form-etapa'))
      : [];
    let atual = 0;
    const barra = form.querySelectorAll('.form-etapas-barra span');

    const erroDe = campo => {
      const caixa = campo.closest('.campo') || campo.parentElement;
      let msg = caixa.querySelector('.campo-erro');
      if (!msg) {
        msg = document.createElement('p');
        msg.className = 'campo-erro';
        msg.id = (campo.id || campo.name || 'campo').replace(/[^a-z0-9_-]/gi, '') + '-erro';
        msg.hidden = true;
        caixa.appendChild(msg);
      }
      return msg;
    };
    const marcar = (campo, invalido) => {
      const msg = erroDe(campo);
      const grupo = campo.closest('.opcoes');
      const alvo = grupo || campo;
      if (invalido) {
        msg.textContent = campo.dataset.erro || (grupo && grupo.dataset.erro) || campo.validationMessage;
        msg.hidden = false;
        alvo.setAttribute('aria-invalid', 'true');
        const desc = (campo.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
        if (desc.indexOf(msg.id) < 0) { desc.push(msg.id); campo.setAttribute('aria-describedby', desc.join(' ')); }
      } else {
        msg.hidden = true;
        alvo.removeAttribute('aria-invalid');
      }
    };
    const validar = escopo => {
      let primeiro = null;
      escopo.querySelectorAll('input, select, textarea').forEach(c => {
        if (c.type === 'hidden' || c.name === 'botcheck' || c.disabled) return;
        const ok = c.checkValidity();
        marcar(c, !ok);
        if (!ok && !primeiro) primeiro = c;
      });
      if (primeiro) {
        primeiro.focus();
        // Onde as pessoas travam: o campo que barrou o avanco.
        bspEvento('formulario_campo_invalido', { campo: primeiro.name || primeiro.id || 'campo', etapa: atual + 1 });
      }
      return !primeiro;
    };
    form.addEventListener('input', e => {
      const c = e.target;
      if (c.matches && c.matches('[aria-invalid="true"], .opcoes[aria-invalid="true"] input') && c.checkValidity()) marcar(c, false);
    });
    form.addEventListener('change', e => {
      const c = e.target;
      if (c.type === 'radio' && c.checkValidity()) marcar(c, false);
    });

    const mostrar = (i, focar) => {
      const antes = atual;
      atual = Math.max(0, Math.min(i, etapas.length - 1));
      // So conta quando a pessoa avancou de verdade (nao no carregamento).
      if (focar && atual > antes) bspEvento('formulario_etapa', { etapa: atual + 1, de: etapas.length });
      etapas.forEach((f, n) => f.classList.toggle('is-ativa', n === atual));
      barra.forEach((b, n) => b.classList.toggle('feita', n <= atual));
      if (focar) {
        const alvo = etapas[atual].querySelector('input:not([type="hidden"]), select, textarea');
        if (alvo) alvo.focus();
        else etapas[atual].scrollIntoView({ block: 'start' });
      }
    };

    if (etapas.length) {
      form.setAttribute('novalidate', '');   // a validação passa a ser nossa, por etapa
      form.classList.add('etapas-ligadas');
      mostrar(0, false);
      form.addEventListener('click', e => {
        const seguir = e.target.closest('[data-etapa-seguir]');
        const voltar = e.target.closest('[data-etapa-voltar]');
        if (seguir) { e.preventDefault(); if (validar(etapas[atual])) mostrar(atual + 1, true); }
        if (voltar) { e.preventDefault(); mostrar(atual - 1, true); }
      });
    }

    // Comecou a preencher? E desistiu antes de enviar?
    let comecou = false, enviado = false;
    form.addEventListener('change', () => {
      if (comecou) return;
      comecou = true;
      bspEvento('formulario_inicio', { etapa: atual + 1 });
    });
    const abandono = () => {
      if (comecou && !enviado && !form.dataset.abandonoEnviado) {
        form.dataset.abandonoEnviado = '1';
        bspEvento('formulario_abandono', { etapa: atual + 1, de: etapas.length || 1, transport_type: 'beacon' });
      }
    };
    window.addEventListener('pagehide', abandono);
    document.addEventListener('visibilitychange', () => { if (document.hidden) abandono(); });

    // Origem da visita em campos ocultos: o e-mail do pedido chega dizendo de onde a pessoa veio.
    const oculto = (nome, valor) => {
      let c = form.querySelector('input[type="hidden"][name="' + nome + '"]');
      if (!c) { c = document.createElement('input'); c.type = 'hidden'; c.name = nome; form.appendChild(c); }
      c.value = valor;
    };
    const preencherOrigem = () => {
      const v = window.BSP_VISITA || {};
      const ua = navigator.userAgent || '';
      const app = /Instagram/i.test(ua) ? ' (dentro do app do Instagram)' : /FBAN|FBAV|FB_IAB/i.test(ua) ? ' (dentro do app do Facebook)' : '';
      const aparelho = (/Mobi|Android|iPhone/i.test(ua) ? 'Celular' : 'Computador') + app;
      if (v.sessao) oculto('Origem desta visita', v.sessao.fonte + (v.sessao.campanha ? ' | campanha: ' + v.sessao.campanha : '') + ' | entrou por ' + v.sessao.entrada);
      if (v.primeira) oculto('Primeira visita ao site', v.primeira.fonte + (v.primeira.campanha ? ' | campanha: ' + v.primeira.campanha : '') + ' | em ' + v.primeira.quando.split('-').reverse().join('/') + ' | entrou por ' + v.primeira.entrada);
      if (v.paginas && v.paginas.length) oculto('Páginas vistas antes de pedir', v.paginas.join(' > '));
      oculto('Aparelho', aparelho);
      oculto('Teste interno', window.BSP_INTERNO ? 'SIM' : 'não');
    };
    preencherOrigem();
    form.addEventListener('focusin', preencherOrigem, { once: true });

    const moldura = form.closest('[data-form]') || document;
    const sucesso = moldura.querySelector('[data-form-sucesso]');
    const falha = moldura.querySelector('[data-form-erro]');
    const tentar = moldura.querySelector('[data-form-tentar]');
    if (tentar && falha) {
      tentar.addEventListener('click', () => {
        falha.hidden = true;
        form.hidden = false;
        form.style.display = '';
        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.focus();
      });
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();

      // Enter numa etapa intermediária avança em vez de enviar.
      if (etapas.length && atual < etapas.length - 1) {
        if (validar(etapas[atual])) mostrar(atual + 1, true);
        return;
      }
      if (etapas.length && !validar(etapas[atual])) return;

      const btn = form.querySelector('button[type="submit"]');
      const originalHTML = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = 'Enviando...';

      try {
        const res = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' }
        });
        let data;
        try { data = await res.json(); }
        catch (_) {
          /* Resposta que não é JSON = desafio do Cloudflare na frente do
             Web3Forms (medido em 26/11/2026). O fetch não resolve o desafio,
             mas o navegador resolve num envio normal do formulário, então
             caímos para ele em vez de mostrar "Não enviado" e perder o lead. */
          const erroNav = new Error('resposta_nao_json_' + res.status);
          erroNav.reenviar = true;
          throw erroNav;
        }

        if (data.success) {
          enviado = true;
          bspConversao(BSP.conversaoFormulario, 1.0, 'formulario_orcamento', { pagina: location.pathname, fonte_visita: ((window.BSP_VISITA || {}).sessao || {}).fonte || '' });
          form.style.display = 'none';
          if (sucesso) {
            sucesso.hidden = false;
            sucesso.focus();
          } else {
            const ok = document.querySelector('.form-success');
            if (ok) ok.classList.add('show');
          }
        } else {
          throw new Error(data.message || 'Falha no envio');
        }
      } catch (err) {
        try {
          if (typeof gtag === 'function') gtag('event', 'formulario_falhou', { motivo: String(err && err.message || err).slice(0, 80) });
        } catch (_) {}
        // Falha de rede ou desafio do Cloudflare: tenta uma vez pelo envio nativo.
        if ((err && err.reenviar || err instanceof TypeError) && !form.dataset.reenviado) {
          form.dataset.reenviado = '1';
          enviado = true;
          bspConversao(BSP.conversaoFormulario, 1.0, 'formulario_orcamento_nativo');
          HTMLFormElement.prototype.submit.call(form);
          return;
        }
        btn.disabled = false;
        btn.innerHTML = originalHTML;
        if (falha) {
          form.style.display = 'none';
          falha.hidden = false;
          falha.focus();
        } else {
          alert('Não foi possível enviar agora. Tente novamente ou fale com um atendente pelo WhatsApp.');
        }
      }
    });
  });

  // ---------- Ano no rodapé ----------
  bloco('ano', () => {
    document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
  });
});
