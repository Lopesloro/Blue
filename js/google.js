/* ============================================================
   BlueShieldPro — Google tag (Ads + Analytics 4)
   Um arquivo so, incluido no <head> de todas as paginas.

   Antes este bloco era copiado inline em 13 paginas — e faltava
   justamente nas duas que vendem, skills.html e obrigado.html.
   O funil de venda inteiro ficava invisivel para o Google.
   ============================================================ */
(function (w, d) {
  'use strict';

  var ADS = 'AW-17972527330';
  var GA4 = 'G-RH3Y7G97J5';

  var tag = d.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ADS;
  d.head.appendChild(tag);

  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = gtag;

  /* Modo teste interno. Abra o site uma vez com ?interno=1 no fim do
     endereco (ex.: blueshieldpro.com.br/?interno=1) e este navegador passa
     a ser marcado como trafego interno: o GA4 recebe traffic_type=internal
     (filtravel em Administrador > Filtros de dados), o Google Ads e o Meta
     nao recebem conversao, e o pedido de orcamento chega com
     "Teste interno: SIM". Para desligar: ?interno=0. */
  var interno = false;
  try {
    var m = location.search.match(/[?&]interno=([01])/);
    if (m) {
      if (m[1] === '1') localStorage.setItem('bsp_interno', '1');
      else localStorage.removeItem('bsp_interno');
    }
    interno = localStorage.getItem('bsp_interno') === '1';
  } catch (e) {}

  gtag('js', new Date());
  gtag('config', ADS);
  if (GA4) gtag('config', GA4, interno ? { traffic_type: 'internal' } : {});

  // Lidos por main.js e obrigado.js.
  w.BSP_ADS_ID = ADS;
  w.BSP_GA4_ID = GA4;
  w.BSP_INTERNO = interno;
})(window, document);
