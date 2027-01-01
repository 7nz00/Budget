"use strict";
/* ===== version « Pro » : autre mise en page des écrans =====
   Ce fichier ne fait qu'afficher et déplacer des blocs. Aucun montant, compte ou mouvement n'est modifié ici.
   Quand on repasse sur une autre version, tout revient à sa place. */
(function(){
  var fmt2=new Intl.NumberFormat("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2});
  var fmt1=new Intl.NumberFormat("fr-FR",{minimumFractionDigits:1,maximumFractionDigits:1});
  function e2(v){return fmt2.format(v)+" €"}
  function sg2(v){return (v>=0?"+":"−")+e2(Math.abs(v))}
  function pc1(v){return (v>=0?"+":"−")+fmt1.format(Math.abs(v))+" %"}
  function cardOf(id){return $(id).closest(".card")}
  function svg(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'}
  var CHEV=svg('<path d="M9 6l6 6-6 6"/>');

  var on=false, view="home", range=12;
  var home=$("vHome"), nav=document.querySelector(".tabs"), h1=document.querySelector("header h1"), themeBtn=$("theme");
  var TITLES={home:"Patrimoine",bourse:"Portefeuille",budget:"Budget",epargne:"Épargne",fixes:"Charges fixes",reglages:"Réglages"};

  /* ---------- écran Budget (reprend deux cartes de l'accueil) ---------- */
  var budget=el("div","view"); budget.id="vBudget"; budget.hidden=true;
  home.parentNode.insertBefore(budget,$("vFixes")); VIEWS.budget="vBudget";
  var moved=[cardOf("salary"),cardOf("gauge")];
  moved[0].classList.add("px-income"); moved[1].classList.add("px-plan");
  var marks=moved.map(function(n){var m=document.createComment("pro");n.parentNode.insertBefore(m,n);return m});

  /* ---------- écran Patrimoine ---------- */
  var px=el("div","px"); px.id="pxHome";
  var hero=el("section","px-hero");
  var cap0=el("div","px-cap","Patrimoine total"), tot=el("div","px-tot num"), dl=el("div","px-delta num");
  var plot=el("div","px-plot"), rg=el("div","px-range"); rg.setAttribute("role","group"); rg.setAttribute("aria-label","Période");
  [cap0,tot,dl,plot,rg].forEach(function(n){hero.appendChild(n)}); px.appendChild(hero);
  var kpi=el("section","px-kpi"); px.appendChild(kpi);
  function section(title,link,fn){
    var s=el("section","px-sec"), h=el("div","px-h"); h.appendChild(el("h2","",title));
    if(link){var b=el("button","px-link",link);b.type="button";b.addEventListener("click",fn);h.appendChild(b)}
    var c=el("div",""); s.appendChild(h); s.appendChild(c); px.appendChild(s); return {s:s,b:c};
  }
  var sFut=section("Mon patrimoine dans le futur"); sFut.s.classList.add("px-fut"); var drawFut=wealthFuture(sFut.b);
  var sAcc=section("Comptes","Gérer",function(){show("epargne")});
  var sPos=section("Positions","Tout voir",function(){show("bourse")});
  var sGoal=section("Objectifs","Gérer",function(){sub.epargne("goals");show("epargne")});
  var sMonth=section("À suivre");

  function row(o){
    var r=el("button","px-row"); r.type="button";
    if(o.mark){var m=el("span","px-mark",o.mark);m.setAttribute("aria-hidden","true");r.appendChild(m)}
    else if(o.color){var i=el("i","px-key");i.style.background=o.color;r.appendChild(i)}
    var a=el("span","px-a"); a.appendChild(el("b","",o.t)); if(o.s)a.appendChild(el("small","num",o.s)); r.appendChild(a);
    var z=el("span","px-z num"); if(o.v)z.appendChild(el("b","",o.v)); if(o.w)z.appendChild(el("small",o.c||"",o.w)); r.appendChild(z);
    var ch=el("span","px-chev"); ch.innerHTML=CHEV; r.appendChild(ch);
    r.addEventListener("click",o.go); return r;
  }

  /* courbe : un seul trait (total), points mensuels */
  function curve(P){
    // interpolation cubique monotone : la courbe passe par chaque mois sans inventer de creux ni de bosse
    var n=P.length,k=[],t=[],i,a,b,d="M"+P[0][0].toFixed(1)+" "+P[0][1].toFixed(1);
    for(i=0;i<n-1;i++) k[i]=(P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]);
    for(i=0;i<n;i++) t[i]=i===0?k[0]:i===n-1?k[n-2]:k[i-1]*k[i]<=0?0:2*k[i-1]*k[i]/(k[i-1]+k[i]);
    for(i=0;i<n-1;i++){a=P[i];b=P[i+1];var h=(b[0]-a[0])/3;d+=" C"+[a[0]+h,a[1]+t[i]*h,b[0]-h,b[1]-t[i+1]*h,b[0],b[1]].map(function(q){return q.toFixed(1)}).join(" ")}
    return d;
  }
  function sum(p){return p.l+p.p+p.c}
  var shown=[], total=0, END=.95; // la courbe s'arrête un peu avant le bord droit
  function setDelta(v,label){
    dl.textContent="";
    dl.appendChild(el("span",Math.abs(v)<0.5?"flat":v>=0?"up":"down",sg2(v)));
    dl.appendChild(el("span","px-when",label));
  }
  function resetHero(){
    if(tot._scrub){tot._scrub=false;tot.textContent=e2(total)}
    cap0.textContent="Patrimoine total";
    if(shown.length>1) setDelta(total-sum(shown[0]),"sur "+(shown.length-1)+" mois, versements compris");
    else{dl.textContent="";dl.appendChild(el("span","px-when","La courbe apparaît après deux mois de suivi."))}
  }
  function drawHero(){
    var all=series(); total=balanceOf("total");
    tot._scrub=false; countTo(tot,total,e2);
    var opts=[3,6,12].filter(function(n){return all.length-1>n}).concat([0]);
    if(opts.indexOf(range)<0) range=0;
    rg.textContent=""; rg.hidden=opts.length<2;
    opts.forEach(function(n){
      var b=el("button","",n===0?"Tout":n===12?"1 an":n+" mois"); b.type="button"; b.setAttribute("aria-pressed",n===range?"true":"false");
      b.addEventListener("click",function(){range=n;haptic();drawHero()}); rg.appendChild(b);
    });
    shown=range?all.slice(-range-1):all;
    plot.textContent=""; plot.hidden=shown.length<2;
    if(shown.length>1){
      var W=400,H=170,v=shown.map(sum),mx=Math.max.apply(null,v),mn=Math.min.apply(null,v),sp=(mx-mn)||mx||1;
      var P=v.map(function(q,i){return [i/(v.length-1)*W*END,H-22-(q-mn)/sp*(H-44)]}), d=curve(P);
      if(mx===mn) P.forEach(function(q){q[1]=H/2}), d=curve(P);
      plot.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Évolution du patrimoine">'
        +'<defs><linearGradient id="pxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".34"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>'
        +'<path d="'+d+' L'+(W*END)+' '+H+' L0 '+H+' Z" fill="url(#pxg)"/><path d="'+d+'" fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
      var ln=el("i","px-ln"), pt=el("i","px-pt"); plot.appendChild(ln); plot.appendChild(pt); ln.hidden=true;
      plot._place=function(i){pt.style.left=P[i][0]/W*100+"%";pt.style.top=P[i][1]/H*100+"%";ln.style.left=pt.style.left};
      plot._ln=ln; plot._place(v.length-1);
    }
    resetHero();
  }
  /* on glisse sur la courbe : le grand chiffre prend la valeur du mois touché */
  var last=-1;
  function scr(x){
    var r=plot.getBoundingClientRect(), n=shown.length, i=Math.round(Math.min(1,Math.max(0,(x-r.left)/r.width/END))*(n-1));
    if(i===last) return; last=i; haptic();
    plot._ln.hidden=false; plot._place(i); tot._scrub=true;
    if(tot._raf){cancelAnimationFrame(tot._raf);tot._raf=0}
    tot.textContent=e2(sum(shown[i])); cap0.textContent=i===n-1?"Aujourd'hui":"Fin "+monthLong(shown[i].m).toLowerCase();
    if(i) setDelta(sum(shown[i])-sum(shown[0]),"depuis fin "+monthLong(shown[0].m).toLowerCase());
    else{dl.textContent="";dl.appendChild(el("span","px-when","Début de la période"))}
  }
  function off(){if(last<0)return;last=-1;if(plot._ln){plot._ln.hidden=true;plot._place(shown.length-1)}resetHero()}
  plot.addEventListener("pointerdown",function(e){if(shown.length>1)scr(e.clientX)});
  plot.addEventListener("pointermove",function(e){if(shown.length>1&&(e.pointerType==="mouse"||e.buttons))scr(e.clientX)});
  ["pointerup","pointercancel","pointerleave"].forEach(function(k){plot.addEventListener(k,off)});

  function fill(){
    if(!on) return;
    drawHero();
    var h=holdings(), val=0, cost=0; state.pf.lines.forEach(function(l){val+=h[l.id].val;cost+=h[l.id].cost});
    var gain=val-cost, inc=income();
    kpi.textContent="";
    [["Plus-value latente",cost?sg2(gain):"—",cost?(gain>=0?"up":"down"):"",cost?pc1(gain/cost*100):"Aucune position"],
     ["Épargne prévue",eur0(state.h3),"",inc?fmt0.format(state.h3/inc*100)+" % des revenus":"par mois"]].forEach(function(k){
      var c=el("div",""); c.appendChild(el("span","px-k",k[0])); c.appendChild(el("b","num "+k[2],k[1])); c.appendChild(el("small","num",k[3])); kpi.appendChild(c);
    });

    sFut.s.hidden=!(total>0||state.h3>0); if(!sFut.s.hidden) drawFut();

    /* comptes : une barre de répartition puis un tableau */
    var A=[["Livret A",state.livret,"var(--livret)",null],["PEA",peaTotal(),"var(--pea)","pea"],["Compte-titres",ctoTotal(),"var(--cto)","cto"]];
    sAcc.b.textContent="";
    if(total>0){var bar=el("div","px-alloc");bar.setAttribute("aria-hidden","true");
      A.forEach(function(a){if(a[1]>0){var i=el("i");i.style.flexGrow=a[1]/total*100;i.style.background=a[2];bar.appendChild(i)}});sAcc.b.appendChild(bar)}
    A.forEach(function(a){
      var g=0,c=0; if(a[3]) state.pf.lines.forEach(function(l){if(l.c===a[3]){g+=h[l.id].gain;c+=h[l.id].cost}});
      sAcc.b.appendChild(row({color:a[2],t:a[0],s:total>0?fmt1.format(a[1]/total*100)+" % du total":"",v:e2(a[1]),
        w:a[3]?(c?pc1(g/c*100):""):"Taux "+fmt.format(state.rate)+" %",c:c?(g>=0?"up":"down"):"",
        go:function(){if(a[3])show("bourse");else{sub.epargne("accounts");show("epargne")}}}));
    });

    sPos.b.textContent="";
    var list=state.pf.lines.filter(function(l){return h[l.id].q>0}).sort(function(a,b){return h[b.id].val-h[a.id].val});
    list.slice(0,4).forEach(function(l){sPos.b.appendChild(posRow(l,h[l.id]))});
    if(!list.length) sPos.b.appendChild(el("p","empty","Aucune position. Ajoute ton premier achat dans Portefeuille."));

    sGoal.s.hidden=!state.goals.length; sGoal.b.textContent="";
    state.goals.slice(0,3).forEach(function(g){
      var cur=balanceOf(g.c), p=Math.min(100,cur/g.t*100), r=row({t:goalName(g),s:eur0(cur)+" sur "+eur0(g.t),v:fmt0.format(p)+" %",go:function(){openGoalSheet(g)}});
      var tr=el("span","px-prog"), f=el("i"); f.style.width=p+"%"; tr.appendChild(f); r.appendChild(tr); r.classList.add("px-g"); sGoal.b.appendChild(r);
    });

    sMonth.b.textContent="";
    var dep=currentDepot();
    if(state.h3>0||dep) sMonth.b.appendChild(row({t:"Versement de "+monthWord(monthKey()),s:dep?"Ajouté au suivi":"Pas encore ajouté au suivi",v:eur0(dep?dep.l+dep.p+dep.t:state.h3),go:function(){show("budget")}}));
    if(!$("hRecap").hidden) sMonth.b.appendChild(row({t:"Bilan "+$("hRecap").dataset.y,s:$("hRecapS").textContent,go:function(){openRecap(+$("hRecap").dataset.y)}}));
    if(!$("migrate").hidden) sMonth.b.appendChild(row({t:"Données de la V1",s:"Présentes sur cet appareil",v:"Reprendre",go:function(){$("migrateGo").click()}}));
    sMonth.s.hidden=!sMonth.b.childNodes.length;
  }
  function posRow(l,x){
    var code=(l.tk||l.n).replace(/[^A-Za-z0-9À-ÿ]/g,"").slice(0,4).toUpperCase();
    return row({mark:code,t:l.n,s:(l.c==="pea"?"PEA":"CTO")+" · "+fmtQ.format(x.q)+" × "+eur(x.px),v:e2(x.val),w:x.cost?pc1(x.gain/x.cost*100):"",c:x.gain>=0?"up":"down",go:function(){openLineSheet(l)}});
  }

  /* ---------- sous-onglets : moins de défilement, un sujet à la fois ---------- */
  var sub={};
  function subnav(root,key,groups,before){
    var bar=el("div","px-sub"); bar.setAttribute("role","group"); bar.hidden=true;
    root.insertBefore(bar,before);
    var cur=groups[0][0];
    function apply(){
      groups.forEach(function(g){g[2].forEach(function(c){c.classList.toggle("px-off",on&&g[0]!==cur)})});
      bar.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.k===cur?"true":"false")});
      bar.hidden=!on;
    }
    groups.forEach(function(g){var b=el("button","",g[1]);b.type="button";b.dataset.k=g[0];b.addEventListener("click",function(){cur=g[0];apply()});bar.appendChild(b)});
    sub[key]=function(k){if(k)cur=k;apply()};
  }
  var ep=$("vEpargne"), bx=$("vBourse");
  subnav(ep,"epargne",[["accounts","Comptes",[cardOf("patri"),cardOf("chart")]],["goals","Objectifs",[cardOf("goals"),cardOf("marks")]],["proj","Projection",[cardOf("proj"),cardOf("simInit")]],["ops","Mouvements",[cardOf("opForm")]]],ep.firstElementChild);
  subnav(bx,"bourse",[["pos","Positions",[cardOf("bxPos"),cardOf("bxDonut")]],["tx","Opérations",[cardOf("bxTx"),cardOf("bxMonth")]],["an","Analyse",[cardOf("bxChart"),cardOf("bxTax")]]],cardOf("bxTot").nextElementSibling);

  /* ---------- navigation ---------- */
  var tab=function(v){return nav.querySelector('[data-view="'+v+'"]')};
  var bBtn=el("button"); bBtn.type="button"; bBtn.dataset.view="budget";
  bBtn.innerHTML=svg('<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18M15 15h2.5"/>')+"<span>Budget</span>";
  bBtn.addEventListener("click",function(){show("budget")});
  var gear=el("button","px-gear"); gear.type="button"; gear.setAttribute("aria-label","Réglages");
  gear.innerHTML=svg('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>');
  gear.addEventListener("click",function(){show(view==="reglages"?"home":"reglages")});
  var lum=el("button","px-gear"); lum.type="button"; lum.setAttribute("aria-label","Passer du thème clair au thème sombre");
  lum.innerHTML='<span class="px-ico-moon">'+svg('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>')+'</span><span class="px-ico-sun">'+svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>')+'</span>';
  lum.addEventListener("click",function(){themeBtn.click()});
  var acts=el("div","px-acts"); acts.appendChild(lum); acts.appendChild(gear);
  var setTab=tab("reglages");

  var baseShow=show;
  show=function(v){
    if(!VIEWS[v]||(v==="budget"&&!on)) v="home";
    baseShow(v); view=v; mark();
  };
  function mark(){
    if(!on) return;
    h1.textContent=TITLES[view]||"Budget";
    bBtn.setAttribute("aria-current",view==="budget"||view==="fixes"?"page":"false");
    gear.setAttribute("aria-pressed",view==="reglages"?"true":"false");
  }

  /* couleurs des anneaux, montants à deux décimales et titres propres à cette version */
  var basePal=PALETTE, proPal=["#4d8dff","#8fd3e8","#8b7cf6","#5a78c9","#c3cfe8","#3f7fa6","#b3a9ee","#6f7b92"], baseEur=eur;
  var names=[[cardOf("bxTot").querySelector("h2"),"Valeur totale"],[cardOf("patri").querySelector("h2"),"Total des comptes"],[moved[0].querySelector("h2"),"Revenus et charges"],[moved[1].querySelector("h2"),"Répartition du mois"]];
  names.forEach(function(n){n.push(n[0].textContent)});
  cardOf("goals").classList.add("px-first"); cardOf("themeSeg").classList.add("px-noapp");
  function layout(){
    var pro=state.design==="pro"; if(pro===on) return; on=pro;
    var label=function(v,t){tab(v).querySelector("span").textContent=t};
    if(pro){
      moved.forEach(function(n){budget.appendChild(n)});
      home.insertBefore(px,home.firstChild);
      nav.insertBefore(tab("bourse"),tab("epargne")); nav.insertBefore(bBtn,tab("epargne")); setTab.remove();
      label("home","Patrimoine"); label("bourse","Portefeuille");
      themeBtn.parentNode.insertBefore(acts,themeBtn);
      mark(); fill();
    }else{
      if(!budget.hidden) baseShow("home");
      moved.slice().forEach(function(n){var m=marks[moved.indexOf(n)];m.parentNode.insertBefore(n,m.nextSibling)});
      px.remove(); bBtn.remove(); acts.remove(); nav.insertBefore(tab("epargne"),tab("bourse")); nav.appendChild(setTab);
      label("home","Accueil"); label("bourse","Bourse"); h1.textContent="Budget";
    }
    PALETTE=pro?proPal:basePal;
    eur=pro?function(v){return Math.abs(v-Math.round(v))<0.005?baseEur(v):e2(v)}:baseEur;
    names.forEach(function(n){n[0].textContent=pro?n[1]:n[2]});
    sub.epargne(); sub.bourse();
    renderRows(); updateTotals();
  }

  var baseTheme=applyTheme, baseHome=renderHome;
  applyTheme=function(){baseTheme();layout()};
  renderHome=function(){baseHome();fill()};
  $("fixBack").addEventListener("click",function(){if(on)show("budget")});
  $("goGoals").addEventListener("click",function(){if(on)sub.epargne("goals")});
  Object.keys(VIEWS).forEach(function(k){if(!$(VIEWS[k]).hidden)view=k});
  var want=location.hash.slice(1);
  if($("splash")){plot.classList.add("draw");setTimeout(function(){plot.classList.remove("draw")},3200)}
  layout(); if(on){mark(); if(want==="budget")show("budget")}
})();
