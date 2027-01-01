"use strict";
/* ===== prénom au premier lancement + version simplifiée =====
   state.name : prénom · state.mode : "simple" ou "full" ("" = pas encore choisi, traité comme "full")
   state.sv   : part du Livret A dans la version simplifiée, en euros (null = départ à 20 %)
   La version simplifiée a sa propre valeur : elle ne modifie jamais le plan de la version complète. */
(function(){
  var KNOWN={enzo:"full",emma:"simple"}, START=0.2;
  function simple(){return state.mode==="simple"}
  function key(n){return n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim()}
  function nice(n){n=txt(n,20).replace(/\s+/g," ");return n&&(n===n.toLowerCase()||n===n.toUpperCase())?n.toLowerCase().replace(/(^|[\s-])(\S)/g,function(m,a,b){return a+b.toUpperCase()}):n}
  function card(id){return $(id).closest(".card")}

  /* ---------- écran unique ---------- */
  var v=el("div","view"); v.id="vSimple"; v.hidden=true;
  v.innerHTML='<div class="sx-hero"><label class="sx-cap" for="sxSal">Mon salaire net du mois</label>'
    +'<div class="sx-sal"><input id="sxSal" class="num" type="text" inputmode="decimal" autocomplete="off" placeholder="0"><span>€</span></div></div>'
    +'<div class="card"><h2>Ma répartition</h2>'
    +'<div class="sx-g" id="sxG"><div class="sx-bar"><i class="a" id="sxA"></i><i class="b"></i></div><button class="sx-dot" id="sxDot" type="button" role="slider" aria-label="Part du Livret A" aria-valuemin="0"></button></div>'
    +'<div class="sx-row"><i class="a"></i><div><b>Livret A</b><small class="num" id="sxPl"></small></div><div class="sx-in"><input id="sxL" class="num" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Montant pour le Livret A en euros"><span>€</span></div></div>'
    +'<div class="sx-row"><i class="b"></i><div><b>Compte courant</b><small class="num" id="sxPc"></small></div><strong class="num" id="sxC"></strong></div>'
    +'<div class="px-sub sx-pre" id="sxPre" role="group" aria-label="Part pour le Livret A"></div></div>'
    +'<p class="sx-sum num" id="sxSum" role="status"></p>'
    +'<div class="card" id="sxLiv"><h2>Mon Livret A</h2><div class="sx-row first"><div><b>J\'ai déjà</b><small>Le solde d\'aujourd\'hui</small></div><div class="sx-in"><input id="sxBal" class="num" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Solde du Livret A en euros"><span>€</span></div></div><button class="sav-btn" id="sxAdd" type="button"></button></div>'
    +'<div class="card" id="sxGoals"><div class="sx-head"><h2>Mes objectifs</h2><button class="px-link" id="sxNew" type="button">Ajouter</button></div><div id="sxGl"></div></div>'
    +'<div class="card" id="sxFut"><h2>Mon épargne dans le futur</h2><p class="sx-when" id="sxWhen"></p><p class="sx-val num" id="sxVal" aria-live="polite"></p><p class="sx-det num" id="sxDet"></p>'
    +'<div class="sx-plot" id="sxPlot"></div><div class="sx-ax num"><span>Aujourd\'hui</span><span id="sxEnd"></span></div>'
    +'<div class="px-sub sx-pre" id="sxYr" role="group" aria-label="Durée"></div><p class="hint sx-note num" id="sxNote"></p><button class="px-link sx-rate" id="sxRate" type="button">Taux et plafond</button></div>';
  $("vReglages").parentNode.insertBefore(v,$("vReglages")); VIEWS.simple="vSimple";
  [10,20,30,40,50].forEach(function(p){
    var b=el("button","num",p+" %"); b.type="button"; b.dataset.p=p;
    b.addEventListener("click",function(){state.sv=snap(state.salary*p/100);haptic();draw();save()}); $("sxPre").appendChild(b);
  });
  [1,3,5,10].forEach(function(y){
    var b=el("button","num",y+(y>1?" ans":" an")); b.type="button"; b.dataset.y=y;
    b.addEventListener("click",function(){years=y;haptic();future()}); $("sxYr").appendChild(b);
  });
  function part(){var s=state.salary;return Math.min(s,state.sv==null?snap(s*START):state.sv)}
  function draw(skip){
    var s=state.salary, a=part(), c=r2(s-a), p=s>0?a/s*100:0;
    if(skip!=="sal") $("sxSal").value=s?fmt.format(s):"";
    $("sxSal").style.width=Math.max(1.6,$("sxSal").value.length*.55+.25)+"em";
    if(skip!=="l") $("sxL").value=a?fmt.format(a):"";
    $("sxA").style.width=p+"%"; $("sxDot").style.left=p+"%";
    var d=$("sxDot"); d.setAttribute("aria-valuemax",s); d.setAttribute("aria-valuenow",a); d.setAttribute("aria-valuetext",eur(a)+" sur le Livret A");
    $("sxPl").textContent=s?fmt0.format(p)+" % du salaire":"À mettre de côté"; $("sxPc").textContent=s?fmt0.format(100-Math.round(p))+" % du salaire":"Pour le mois"; $("sxC").textContent=eur(c);
    $("sxPre").querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",s>0&&a===Math.min(s,snap(s*b.dataset.p/100))?"true":"false")});
    $("sxG").classList.toggle("off",!s);
    $("sxSum").textContent=!s?"Indique ton salaire pour voir ta répartition.":a>0?"":"Tout reste sur ton compte courant.";
    $("sxSum").hidden=!$("sxSum").textContent;
    savings(skip); goals(); future();
  }
  $("sxSal").addEventListener("input",function(){state.salary=num(this.value);draw("sal");save()});
  $("sxL").addEventListener("input",function(){if(!state.salary)return;state.sv=Math.min(state.salary,num(this.value));draw("l");save()});
  $("sxBal").addEventListener("input",function(){state.livret=num(this.value);draw("bal");save()});
  ["sxSal","sxL","sxBal"].forEach(function(id){$(id).addEventListener("blur",function(){draw()})});

  var g=$("sxG"), held=false;
  function at(x){
    var r=g.getBoundingClientRect(), n=snap(Math.min(1,Math.max(0,(x-r.left)/r.width))*state.salary);
    n=Math.min(n,state.salary); if(n!==part()||state.sv==null){state.sv=n;draw()}
  }
  g.addEventListener("pointerdown",function(e){if(!state.salary)return;held=true;try{g.setPointerCapture(e.pointerId)}catch(x){}g.classList.add("on");haptic();at(e.clientX)});
  g.addEventListener("pointermove",function(e){if(held)at(e.clientX)});
  ["pointerup","pointercancel"].forEach(function(k){g.addEventListener(k,function(){if(held){held=false;g.classList.remove("on");save()}})});
  $("sxDot").addEventListener("keydown",function(e){
    var d={ArrowRight:STEP,ArrowUp:STEP,ArrowLeft:-STEP,ArrowDown:-STEP,PageUp:50,PageDown:-50}[e.key];
    if(!d||!state.salary) return; e.preventDefault(); state.sv=Math.min(state.salary,Math.max(0,part()+d)); draw(); save();
  });

  /* ---------- Livret A : solde et versement du mois ---------- */
  function savings(skip){
    var a=part(), done=state.sm===monthKey(), b=$("sxAdd");
    if(skip!=="bal") $("sxBal").value=state.livret?fmt.format(state.livret):"";
    b.disabled=done||!a; b.hidden=!a&&!done;
    b.textContent=done?"Versement de "+monthWord(monthKey())+" ajouté":"J'ai versé "+eur(a)+" ce mois-ci";
  }
  $("sxAdd").addEventListener("click",function(){
    var a=part(); if(!a||state.sm===monthKey()) return;
    var was=plan().filter(function(g){return g.left<=0}).length;
    withUndo(eur(a)+" ajoutés au Livret A",function(){
      var o={id:uid(),k:"versement",m:monthKey(),c:"livret",a:a}; applyOp(o,1); state.ops.push(o); state.sm=monthKey();
    });
    save(); if(plan().filter(function(g){return g.left<=0}).length>was) celebrate(); else haptic();
  });

  /* ---------- le futur : solde estimé mois par mois ----------
     calcul dans futur.js : v[0] = aujourd'hui, v[i] = fin du mois mk(i) */
  var years=5;
  function off(){return state.sm===monthKey()?0:-1}
  function mk(i){return mAdd(monthKey(),i+off())}
  function sim(n){return livretSim(state.livret,part(),n,off())}
  /* L'argent remplit les objectifs dans l'ordre de la liste : un même euro ne compte que pour un objectif. */
  function plan(){
    var cum=0, v=null;
    return state.goals.filter(function(g){return g.c==="livret"}).map(function(g){
      var got=Math.min(g.t,Math.max(0,state.livret-cum)), o; cum+=g.t;
      o={g:g,got:got,left:r2(g.t-got),cum:cum,i:0};
      if(o.left>0&&part()>0){if(!v)v=sim(600).v;for(var i=1;i<v.length;i++)if(v[i]>=cum-.005){o.i=i;break}}
      return o;
    });
  }
  function goals(){
    var box=$("sxGl"), L=plan(); box.textContent="";
    if(!L.length){box.appendChild(el("p","sx-empty","Vacances, permis, projet à deux : fixe un montant et vois quand tu l'auras."));return}
    L.forEach(function(o){
      var g=o.g, b=el("button","sx-goal"), h=el("div","sx-gh"), t, late=false; b.type="button";
      h.appendChild(el("b","",g.n||"Mon objectif")); h.appendChild(el("span","num",eur0(o.got)+" sur "+eur0(g.t))); b.appendChild(h);
      var bar=el("div","sx-gb"), f=el("i"); f.style.width=Math.min(100,o.got/g.t*100)+"%"; bar.appendChild(f); b.appendChild(bar);
      if(o.left<=0){t="Objectif atteint";b.classList.add("ok")}
      else if(!part()) t="Mets une part sur ton Livret A pour avoir une date";
      else if(!o.i) t="Au-dessus du plafond de ton Livret A";
      else{
        t="Prévu en "+monthLong(mk(o.i)).toLowerCase();
        if(g.by&&mk(o.i)>g.by){
          late=true; var m=mDiff(monthKey(),g.by)-off();
          t+=m>0?" · il faudrait "+eur0(Math.ceil((o.cum-state.livret)/m))+" par mois pour "+monthLong(g.by).toLowerCase():" · date prévue dépassée";
        }else if(g.by) t+=" · dans les temps";
        if(o.cum>state.cap) t+=" · ton Livret A sera au plafond avant";
      }
      b.appendChild(el("small","num"+(late?" late":""),t)); b.addEventListener("click",function(){goalSheet(g)}); box.appendChild(b);
    });
    if(L.length>1) box.appendChild(el("p","hint sx-ord","Ton épargne remplit tes objectifs dans cet ordre."));
  }
  function goalSheet(g){
    openSheet(g?"Modifier l'objectif":"Nouvel objectif",function(body){
      var name=el("input"); name.type="text"; name.maxLength=40; name.value=g?g.n:""; name.placeholder="Ex. : vacances, permis"; name.setAttribute("aria-label","Nom de l'objectif");
      var amt=amountInput(g?g.t:0,"Montant de l'objectif en euros"); amt.placeholder="1 500";
      var by=el("input"); by.type="month"; by.min=monthKey(); by.value=g?g.by:""; by.setAttribute("aria-label","Pour quel mois");
      body.appendChild(field("Nom",name)); body.appendChild(field("Montant (€)",amt)); body.appendChild(field("Pour quand ? (facultatif)",by));
      var err=el("p","err"); err.setAttribute("role","alert"); body.appendChild(err);
      var btns=el("div","btns"), ok=el("button","sav-btn",g?"Enregistrer":"Créer"); ok.type="button"; btns.appendChild(ok);
      if(g){
        var del=el("button","sav-btn danger","Supprimer"); del.type="button"; btns.appendChild(del);
        del.addEventListener("click",function(){closeSheet();withUndo("Objectif supprimé",function(){state.goals=state.goals.filter(function(z){return z.id!==g.id})});save()});
      }else btns.style.gridTemplateColumns="1fr";
      body.appendChild(btns);
      if(g&&plan()[0].g.id!==g.id){
        var up=el("button","link","Mettre en premier"); up.type="button"; body.appendChild(up);
        up.addEventListener("click",function(){closeSheet();withUndo("Objectif passé en premier",function(){state.goals=state.goals.filter(function(z){return z.id===g.id}).concat(state.goals.filter(function(z){return z.id!==g.id}))});save()});
      }
      ok.addEventListener("click",function(){
        var t=num(amt.value); if(!t){err.textContent="Indique le montant à atteindre.";return}
        if(!g&&state.goals.length>=20){err.textContent="20 objectifs au maximum.";return}
        var v={n:txt(name.value,40),t:t,by:RE_M.test(by.value)?by.value:""}; closeSheet();
        withUndo(g?"Objectif modifié":"Objectif créé",function(){
          if(g){var z=state.goals.filter(function(q){return q.id===g.id})[0];if(z){z.n=v.n;z.t=v.t;z.by=v.by}}
          else state.goals.push({id:uid(),n:v.n,c:"livret",t:v.t,by:v.by});
        }); save();
      });
    });
  }
  $("sxNew").addEventListener("click",function(){goalSheet(null)});
  $("sxRate").addEventListener("click",function(){
    openSheet("Taux et plafond",function(body){
      body.appendChild(el("p","small-p","À changer quand l'État annonce de nouveaux chiffres pour le Livret A."));
      var r=amountInput(state.rate,"Taux du Livret A en pourcentage"), c=amountInput(state.cap,"Plafond du Livret A en euros");
      body.appendChild(field("Taux par an (%)",r)); body.appendChild(field("Plafond des versements (€)",c));
      var ok=el("button","sav-btn","Enregistrer"); ok.type="button"; ok.style.marginTop="16px"; body.appendChild(ok);
      ok.addEventListener("click",function(){state.rate=Math.min(20,num(r.value));state.cap=num(c.value)||22950;closeSheet();renderAll();save()});
    });
  });

  var S0=null, W=0, H=150;
  function pick(i){
    var n=S0.v.length-1, last=i===n;
    $("sxWhen").textContent=i===0?"Aujourd'hui":"Fin "+monthLong(mk(i)).toLowerCase();
    $("sxVal").textContent=eur0(S0.v[i]);
    $("sxDet").textContent=i===0?"Ton solde actuel":eur0(S0.put[i])+" versés, "+eur0(Math.max(0,S0.v[i]-S0.v[0]-S0.put[i]))+" d'intérêts";
    var pt=$("sxPlot").querySelector(".px-pt"), ln=$("sxPlot").querySelector(".px-ln"); if(!pt) return;
    pt.style.left=ln.style.left=i/n*W+"px"; pt.style.top=S0.y(S0.v[i])+"px"; ln.hidden=last;
  }
  function future(){
    var n=years*12-off(), box=$("sxPlot"), some=part()>0||state.livret>0;
    $("sxYr").querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",+b.dataset.y===years?"true":"false")});
    $("sxFut").classList.toggle("none",!some);
    if(!some){$("sxWhen").textContent="Indique ton salaire ou ton solde pour voir la suite.";return}
    S0=sim(n); W=box.clientWidth; $("sxEnd").textContent=monthLong(mk(n));
    var max=Math.max.apply(null,S0.v)||1; S0.y=function(x){return H-4-(x/max)*(H-34)};
    if(W){
      var d="", i, pts=""; for(i=0;i<=n;i++) d+=(i?"L":"M")+(i/n*W).toFixed(1)+" "+S0.y(S0.v[i]).toFixed(1);
      var prev=-99; box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><defs><linearGradient id="sxGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--livret)" stop-opacity=".38"/><stop offset="1" stop-color="var(--livret)" stop-opacity="0"/></linearGradient></defs><path d="'+d+"L"+W+" "+H+"L0 "+H+'Z" fill="url(#sxGr)"/><path d="'+d+'" fill="none" stroke="var(--livret)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg><i class="px-ln" hidden></i><i class="px-pt"></i>';
      plan().forEach(function(o){
        if(!o.i||o.i>n) return;
        var x=o.i/n*W, k=el("i","sx-mk"); k.style.left=x+"px"; k.style.top=S0.y(S0.v[o.i])+"px"; box.insertBefore(k,box.querySelector(".px-ln"));
        if(x-prev<96) return; prev=x; // pas de noms qui se chevauchent
        var l=el("span","sx-lb",o.g.n||"Mon objectif"); l.style.top=Math.max(0,S0.y(S0.v[o.i])-28)+"px";
        if(x>W/2) l.style.right=Math.max(0,W-x-8)+"px"; else l.style.left=Math.max(0,x-8)+"px";
        box.appendChild(l);
      });
    }
    $("sxNote").textContent="Estimation à "+fmt.format(state.rate)+" % par an, si tu verses "+eur0(part())+" chaque mois."+(S0.full?" Plafond de "+eur0(state.cap)+" atteint en "+monthLong(mk(S0.full)).toLowerCase()+" : après, seuls les intérêts s'ajoutent.":"");
    pick(n);
  }
  (function(){
    var box=$("sxPlot"), on=false;
    function mv(e){if(!S0||!W)return;var r=box.getBoundingClientRect(), n=S0.v.length-1;pick(Math.min(n,Math.max(0,Math.round((e.clientX-r.left)/r.width*n))))}
    box.addEventListener("pointerdown",function(e){on=true;try{box.setPointerCapture(e.pointerId)}catch(x){}mv(e)});
    box.addEventListener("pointermove",function(e){if(on||e.pointerType==="mouse")mv(e)});
    ["pointerup","pointercancel","pointerleave"].forEach(function(k){box.addEventListener(k,function(){on=false;if(S0)pick(S0.v.length-1)})});
    window.addEventListener("resize",function(){if(simple())future()});
  })();

  /* ---------- tuto ---------- */
  function tour(){
    show(simple()?"simple":"home");
    startTour(simple()?[
      {t:"#vSimple .sx-hero",h:"Ton salaire",p:"Touche le montant pour le changer."},
      {t:"#vSimple .card",h:"Ta répartition",p:"Glisse le rond pour choisir ce qui va sur ton Livret A. Le reste va sur ton compte courant."},
      {t:"#sxLiv",h:"Ton Livret A",p:"Indique ce que tu as déjà. Quand l'argent du mois est versé, touche le bouton : le solde se met à jour."},
      {t:"#sxGoals",h:"Tes objectifs",p:"Ajoute un projet et un montant. L'appli te dit en quel mois tu y arrives."},
      {t:"#sxPlot",h:"Ton épargne dans le futur",p:"Glisse ton doigt sur la courbe pour voir combien tu auras, mois par mois."},
      {t:".px-gear:last-child",h:"Les réglages",p:"Ton prénom, le thème, la sauvegarde, et ce tuto si tu veux le revoir."}
    ]:[
      {t:".tabs [data-view=home]",h:"Ton patrimoine",p:"Tout ton argent sur un écran : Livret A, PEA et compte-titres."},
      {t:".px-fut",h:"Ton patrimoine dans le futur",p:"Touche cette ligne pour ouvrir la courbe, puis choisis une durée et un rendement."},
      {t:".tabs [data-view=bourse]",h:"Tes placements",p:"Tes actions et tes ETF. Les cours se mettent à jour tout seuls quand la bourse est ouverte."},
      {t:".tabs [data-view=budget]",h:"Ton budget",p:"Ton salaire, tes charges, et la jauge pour répartir le reste."},
      {t:".tabs [data-view=fixes]",h:"Tes charges",p:"Ce que tu paies tous les mois, déduit de ton salaire."},
      {t:".tabs [data-view=epargne]",h:"Ton épargne",p:"Tes versements du mois, tes objectifs et la projection."},
      {t:state.design==="pro"?".px-gear:last-child":".tabs [data-view=reglages]",h:"Les réglages",p:"Ton prénom, la version, le style et la sauvegarde. Exporte tes données de temps en temps."}
    ],function(){state.tour=true;save()});
  }
  window.maybeTour=function(){if(state.name&&!state.tour&&$("sheet").hidden&&!$("welcome")&&!document.querySelector("#vReglages:not([hidden])"))tour()};

  /* ---------- réglages : prénom et version ---------- */
  var me=el("div","card"); me.id="meCard"; me.appendChild(el("h2","","Mon profil"));
  var nm=el("input"); nm.type="text"; nm.maxLength=20; nm.autocomplete="given-name"; nm.id="meName"; nm.setAttribute("aria-label","Prénom");
  me.appendChild(field("Prénom",nm));
  me.appendChild(el("div","label field-l","Utilisation"));
  var seg=el("div","seg2"); seg.setAttribute("role","group"); seg.setAttribute("aria-label","Version simplifiée ou complète");
  [["simple","Simplifiée"],["full","Complète"]].forEach(function(x){
    var b=el("button","",x[1]); b.type="button"; b.dataset.m=x[0];
    b.addEventListener("click",function(){if((state.mode||"full")===x[0])return;setMode(x[0]);renderAll();save();haptic();show(simple()?"simple":"home")}); seg.appendChild(b);
  });
  me.appendChild(seg);
  var exp=el("p","hint"); exp.style.margin="10px 0 0"; me.appendChild(exp);
  var tb=el("button","sav-btn ghost","Revoir le tuto"); tb.type="button"; tb.style.marginTop="14px"; tb.addEventListener("click",tour); me.appendChild(tb);
  $("vReglages").insertBefore(me,$("vReglages").firstChild);
  nm.addEventListener("change",function(){var n=nice(nm.value);if(n){state.name=n;save()}nm.value=state.name;title()});
  ["designList","rateIn","apiKey","wgCopy"].forEach(function(id){card(id).classList.add("full-only")});
  function setMode(m){state.mode=m;if(m==="simple")state.design="pro"}
  function profile(){
    if(document.activeElement!==nm) nm.value=state.name;
    seg.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.m===(state.mode||"full")?"true":"false")});
    exp.textContent=simple()?"Ton salaire, ton Livret A et tes objectifs.":"Patrimoine, bourse, budget et épargne. Tes données restent gardées si tu changes.";
  }

  /* ---------- branchement sur l'appli ---------- */
  var h1=document.querySelector("header h1");
  function title(){
    var main=!$("vHome").hidden||!v.hidden;
    if(main) h1.textContent=state.name?"Bonjour "+state.name:(state.design==="pro"&&!simple()?"Patrimoine":"Budget");
    else if(state.design!=="pro") h1.textContent="Budget";
  }
  var baseShow=show, baseTheme=applyTheme, baseAll=renderAll;
  show=function(x){
    if(simple()) x=x==="reglages"?x:"simple"; else if(x==="simple") x="home";
    baseShow(x); title(); if(x==="simple") future(); // la courbe a besoin de la largeur affichée
  };
  applyTheme=function(){document.documentElement.dataset.mode=simple()?"simple":"full";baseTheme();title()};
  renderAll=function(){baseAll();draw();profile();title()};

  /* ---------- bienvenue ---------- */
  function welcome(){
    if($("welcome")) return;
    var w=el("div",""); w.id="welcome"; w.setAttribute("role","dialog"); w.setAttribute("aria-modal","true"); w.setAttribute("aria-labelledby","wcT");
    document.documentElement.classList.add("wc-on"); document.body.appendChild(w);
    var LOGO='<svg class="wc-logo" viewBox="0 0 96 96" aria-hidden="true"><rect class="b1" x="14" y="51" width="19" height="31" rx="3"/><rect class="b2" x="38.5" y="34" width="19" height="48" rx="3"/><rect class="b3" x="63" y="14" width="19" height="68" rx="3"/></svg>';
    function step(t,s,build){
      w.textContent=""; var f=el("form","wc-in"); f.autocomplete="off"; f.noValidate=true; f.innerHTML=LOGO;
      var h=el("h2","",t); h.id="wcT"; f.appendChild(h); if(s)f.appendChild(el("p","",s)); build(f); w.appendChild(f);
    }
    function close(){document.documentElement.classList.remove("wc-on");w.classList.add("out");setTimeout(function(){w.remove()},260)}
    function done(){
      var fresh=isBlank()||simple();
      save(); renderAll(); show(simple()?"simple":"home"); close();
      if(simple()){state.onb=true;save();setTimeout(maybeTour,500)}
      else if(fresh&&!state.onb) setTimeout(maybeOnboard,350);
      else setTimeout(maybeTour,500);
    }
    function askSalary(){
      step("Salut "+state.name,"Quel est ton salaire net par mois ? Tu pourras le changer quand tu veux.",function(f){
        var i=amountInput(state.salary,"Salaire net par mois en euros"); i.placeholder="1 800"; i.style.textAlign=""; f.appendChild(i);
        var b=el("button","sav-btn","Continuer"); b.type="submit"; f.appendChild(b);
        var l=el("button","link","Plus tard"); l.type="button"; l.addEventListener("click",askBalance); f.appendChild(l);
        f.addEventListener("submit",function(e){e.preventDefault();i.blur();state.salary=num(i.value);askBalance()});
      });
    }
    function askBalance(){
      step("Ton Livret A","Tu as déjà combien dessus ? Mets 0 si tu commences.",function(f){
        var i=amountInput(state.livret,"Solde du Livret A en euros"); i.placeholder="0"; i.style.textAlign=""; f.appendChild(i);
        var b=el("button","sav-btn","C'est parti"); b.type="submit"; f.appendChild(b);
        f.addEventListener("submit",function(e){e.preventDefault();i.blur();state.livret=num(i.value);done()});
      });
    }
    function go(){if(simple()&&!state.salary)askSalary();else done()}
    function askMode(){
      step("Salut "+state.name,"Tu veux suivre quoi ?",function(f){
        [["simple","Mon salaire","Ma répartition, mon Livret A et mes objectifs"],["full","Tout mon argent","Budget, épargne, PEA et bourse"]].forEach(function(x){
          var b=el("button","wc-opt"); b.type="button"; b.appendChild(el("b","",x[1])); b.appendChild(el("span","",x[2]));
          b.addEventListener("click",function(){setMode(x[0]);haptic();go()}); f.appendChild(b);
        });
      });
    }
    step("Bienvenue","Comment tu t'appelles ?",function(f){
      var i=el("input"); i.type="text"; i.maxLength=20; i.placeholder="Ton prénom"; i.autocomplete="given-name"; i.autocapitalize="words"; i.spellcheck=false; i.setAttribute("aria-label","Ton prénom"); i.setAttribute("enterkeyhint","go"); f.appendChild(i);
      var b=el("button","sav-btn","Continuer"); b.type="submit"; b.disabled=true; f.appendChild(b);
      i.addEventListener("input",function(){b.disabled=!i.value.trim()});
      f.addEventListener("submit",function(e){
        e.preventDefault(); var n=nice(i.value); if(!n) return; i.blur(); state.name=n;
        // des données existent déjà : on garde la version complète, rien n'est changé
        if(!isBlank()){if(!state.mode)setMode("full");go();return}
        var m=KNOWN[key(n)]; if(m){setMode(m);go()}else askMode();
      });
    });
  }
  var baseOnb=maybeOnboard;
  maybeOnboard=function(){if(!state.name){welcome();return}if(!simple()&&!state.onb&&isBlank())baseOnb();else maybeTour()};

  applyTheme(); draw(); profile();
  if(simple()) show(location.hash.slice(1)==="reglages"?"reglages":"simple"); else title();
  if(!state.name) welcome(); // déjà en place quand l'écran de lancement s'efface
})();
