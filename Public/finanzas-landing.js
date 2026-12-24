// ===== MÓDULO FINANZAS LANDING: al entrar, mostrar solo KPIs y solapas =====
(function(){
  function hideAllFinSubs(){
    var tabFin = document.getElementById('tab-finanzas');
    if (!tabFin) return;
    tabFin.querySelectorAll('.fin-sub').forEach(function(el){ el.style.display = 'none'; });
    var tabs = document.getElementById('finSubTabs');
    if (tabs) tabs.querySelectorAll('button').forEach(function(b){ b.classList.remove('active'); });
  }

  function isFinanzasActive(){
    var sec = document.getElementById('tab-finanzas');
    return sec && sec.classList.contains('active');
  }

  // Envolver switchTab para interceptar cuando se entra a finanzas
  var origSwitch = window.switchTab;
  if (typeof origSwitch === 'function' && !origSwitch.__finLandingWrapped) {
    window.switchTab = function(name){
      var r = origSwitch.apply(this, arguments);
      if (name === 'finanzas') {
        setTimeout(hideAllFinSubs, 30);
      }
      return r;
    };
    window.switchTab.__finLandingWrapped = true;
  }

  // Si la app arranca ya en finanzas (poco común), ocultar paneles
  setTimeout(function(){ if (isFinanzasActive()) hideAllFinSubs(); }, 800);

  // Refuerzo: al hacer clic en la solapa principal "Finanzas"
  document.addEventListener('click', function(e){
    var tab = e.target && e.target.closest ? e.target.closest('button.tab[data-tab="finanzas"]') : null;
    if (tab) setTimeout(hideAllFinSubs, 60);
  });
})();
// ===== FIN MÓDULO FINANZAS LANDING =====