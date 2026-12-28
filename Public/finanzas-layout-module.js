// ===== MÓDULO FINANZAS LAYOUT: resumen arriba + tabla Por pagar abajo =====
(function(){
  function $(id){ return document.getElementById(id); }

  function fixResumenTop(){
    var tabs = $('finSubTabs');
    if (!tabs) return;
    var ing = $('finIng');
    if (!ing) return;
    var card = ing.closest('.card');
    if (!card) return;

    // Si ya está justo después de las solapas, no hacer nada
    if (card.previousElementSibling === tabs) {
      card.dataset.finTopFixed = '1';
      return;
    }

    // Mover justo debajo de las solapas
    tabs.parentNode.insertBefore(card, tabs.nextSibling);
    card.dataset.finTopFixed = '1';
  }

  function fixPagarLayout(){
    var pagar = $('finsub-pagar');
    if (!pagar) return;
    if (pagar.dataset.pagarLayoutFixed === '1') return;

    var grid = pagar.querySelector('.grid');
    if (!grid) return;

    var cards = Array.prototype.slice.call(grid.children).filter(function(el){
      return el.classList && el.classList.contains('card');
    });
    if (cards.length < 2) return;

    var rightCard = cards[1];
    var lista = $('pgLista');
    if (!lista) return;

    var table = lista.closest('table');
    var tableWrap = table ? table.parentElement : null;
    if (!tableWrap || !rightCard.contains(tableWrap)) return;

    // Crear tarjeta inferior full width y mover el wrapper de la tabla
    var bottomCard = document.createElement('div');
    bottomCard.className = 'card mt-3';
    bottomCard.id = 'pagarTablaCard';
    bottomCard.appendChild(tableWrap); // mueve el div con la tabla
    grid.parentNode.insertBefore(bottomCard, grid.nextSibling);

    // La tarjeta derecha queda solo con los KPIs
    rightCard.classList.add('lg:col-span-2');
    pagar.dataset.pagarLayoutFixed = '1';
  }

  function applyAll(){
    try { fixResumenTop(); } catch(e){}
    try { fixPagarLayout(); } catch(e){}
  }

  // Aplicar al inicio y cuando se cambia de solapa
  setTimeout(applyAll, 400);
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('button[data-tab="finanzas"], #finSubTabs button') : null;
    if (b) setTimeout(applyAll, 80);
  });

  // Refuerzo por si la App redibuja
  setInterval(function(){
    try { fixResumenTop(); } catch(_){}
    try { fixPagarLayout(); } catch(_){}
  }, 1500);
})();
// ===== FIN MÓDULO FINANZAS LAYOUT =====