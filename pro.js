"use strict";
/* ===== style « Pro » : autre organisation des écrans.
   On ne fait que déplacer et afficher des blocs : aucune donnée n'est modifiée. ===== */
(function(){
  var home=$("vHome"), nav=document.querySelector(".tabs");
  var moved=[$("gauge").closest(".card"), $("salary").closest(".card")];
  var marks=moved.map(function(n){var m=document.createComment("pro");n.parentNode.insertBefore(m,n);return m});

  var budget=el("div","view"); budget.id="vBudget"; budget.hidden=true;
  home.parentNode.insertBefore(budget,$("vFixes"));
  VIEWS.budget="vBudget";

  var alloc=el("div","card"); alloc.appendChild(el("h2","","Répartition"));
  var allocBox=el("div",""); alloc.appendChild(allocBox);
  var pos=el("div","card"), head=el("div","cardhead");
  head.appendChild(el("h2","","Investissements"));
  var more=el("button","more","Voir"); more.type="button"; more.addEventListener("click",function(){show("bourse")});
  head.appendChild(more); pos.appendChild(head);
  var posBox=el("div",""); pos.appendChild(posBox);

  var tab=function(v){return nav.querySelector('[data-view="'+v+'"]')};
  var bBtn=el("button"); bBtn.type="button"; bBtn.dataset.view="budget";
  bBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M15 15h2"/></svg><span>Budget</span>';
  bBtn.addEventListener("click",function(){show("budget")});

  var on=false;
  function layout(){
    var pro=state.design==="pro"; if(pro===on) return; on=pro;
    var label=function(v,t){tab(v).querySelector("span").textContent=t};
    if(pro){
      moved.forEach(function(n){budget.appendChild(n)});
      var hero=home.querySelector(".savhero");
      home.insertBefore(alloc,hero.nextSibling); home.insertBefore(pos,alloc.nextSibling);
      nav.insertBefore(tab("bourse"),tab("epargne")); nav.insertBefore(bBtn,tab("epargne"));
      label("home","Patrimoine"); label("bourse","Investir");
    }else{
      if(!budget.hidden) show("home");
      moved.forEach(function(n,i){marks[i].parentNode.insertBefore(n,marks[i].nextSibling)});
      alloc.remove(); pos.remove(); bBtn.remove();
      nav.insertBefore(tab("epargne"),tab("bourse"));
      label("home","Accueil"); label("bourse","Bourse");
    }
    home.querySelector(".savhero .label").textContent=pro?"Patrimoine total":"Mon épargne";
  }

  function fill(){
    if(state.design!=="pro") return;
    breakdown(allocBox,[
      {n:"Livret A",v:state.livret,color:"var(--livret)"},
      {n:"PEA",v:peaTotal(),color:"var(--pea)"},
      {n:"Compte-titres",v:ctoTotal(),color:"var(--cto)"}
    ].filter(function(x){return x.v>0}),{label:"au total",empty:"Ajoute tes soldes dans Épargne.",size:132});
    var h=holdings(); posBox.textContent="";
    var list=state.pf.lines.filter(function(l){return h[l.id].q>0}).sort(function(a,b){return h[b.id].val-h[a.id].val});
    list.slice(0,5).forEach(function(l){
      var x=h[l.id], r=el("button","pos"); r.type="button";
      var t=el("span","t"); t.appendChild(el("span","nm",l.n)); t.appendChild(el("span","tag "+l.c,l.c==="pea"?"PEA":"CTO")); r.appendChild(t);
      r.appendChild(el("span","v num",eur(x.val)));
      r.appendChild(el("span","s num",fmtQ.format(x.q)+" × "+eur(x.px)));
      r.appendChild(gainEl("span","g num",x.gain,x.cost));
      r.addEventListener("click",function(){openLineSheet(l)});
      posBox.appendChild(r);
    });
    if(!list.length) posBox.appendChild(el("p","empty","Aucune action pour le moment."));
  }

  var baseTheme=applyTheme, baseHome=renderHome;
  applyTheme=function(){baseTheme();layout()};
  renderHome=function(){baseHome();fill()};
  $("fixBack").addEventListener("click",function(){if(on) show("budget")});
  layout(); fill();
  if(on&&location.hash==="#budget") show("budget");
})();
