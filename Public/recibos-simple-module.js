// ===== MÓDULO RECIBOS SIMPLE: mostrar solo Período, Fecha, Neto y Archivo =====
(function(){
  function $(id){ return document.getElementById(id); }

  if (!document.getElementById('recSimpleCSS')) {
    var style = document.createElement('style');
    style.id = 'recSimpleCSS';
    style.textContent = '.rec-hidden-field { display: none !important; }';
    document.head.appendChild(style);
  }

  function hideExtraFields(){
    ['recBruto','recDesc','recCosto'].forEach(function(id){
      var el = $(id);
      if (el) {
        var parent = el.closest('div');
        if (parent) parent.classList.add('rec-hidden-field');
      }
    });
  }

  function init(){ hideExtraFields(); }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  setInterval(function(){
    try { hideExtraFields(); } catch(_){}
  }, 2000);

  console.log('✅ Módulo recibos simple cargado (Bruto/Descuentos/Costo ocultos).');
})();