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
    +'<p class="sx-sum num" id="sxSum" role="status"></p>';
  $("vReglages").parentNode.insertBefore(v,$("vReglages")); VIEWS.simple="vSimple";
  [10,20,30,40,50].forEach(function(p){
    var b=el("button","num",p+" %"); b.type="button"; b.dataset.p=p;
    b.addEventListener("click",function(){state.sv=snap(state.salary*p/100);haptic();draw();save()}); $("sxPre").appendChild(b);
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
    $("sxSum").textContent=!s?"Indique ton salaire pour voir ta répartition.":a>0?"En un an, tu mets "+eur0(a*12)+" de côté.":"Tout reste sur ton compte courant.";
  }
  $("sxSal").addEventListener("input",function(){state.salary=num(this.value);draw("sal");save()});
  $("sxL").addEventListener("input",function(){if(!state.salary)return;state.sv=Math.min(state.salary,num(this.value));draw("l");save()});
  ["sxSal","sxL"].forEach(function(id){$(id).addEventListener("blur",function(){draw()})});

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
  $("vReglages").insertBefore(me,$("vReglages").firstChild);
  nm.addEventListener("change",function(){var n=nice(nm.value);if(n){state.name=n;save()}nm.value=state.name;title()});
  ["designList","rateIn","apiKey","wgCopy"].forEach(function(id){card(id).classList.add("full-only")});
  function setMode(m){state.mode=m;if(m==="simple")state.design="pro"}
  function profile(){
    if(document.activeElement!==nm) nm.value=state.name;
    seg.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.m===(state.mode||"full")?"true":"false")});
    exp.textContent=simple()?"Juste ton salaire, entre compte courant et Livret A.":"Patrimoine, bourse, budget et épargne. Tes données restent gardées si tu changes.";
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
    baseShow(x); title();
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
      if(simple()){state.onb=true;save()}
      else if(fresh&&!state.onb) setTimeout(maybeOnboard,350);
    }
    function askSalary(){
      step("Salut "+state.name,"Quel est ton salaire net par mois ? Tu pourras le changer quand tu veux.",function(f){
        var i=amountInput(state.salary,"Salaire net par mois en euros"); i.placeholder="1 800"; i.style.textAlign=""; f.appendChild(i);
        var b=el("button","sav-btn","Voir ma répartition"); b.type="submit"; f.appendChild(b);
        var l=el("button","link","Plus tard"); l.type="button"; l.addEventListener("click",done); f.appendChild(l);
        f.addEventListener("submit",function(e){e.preventDefault();i.blur();state.salary=num(i.value);done()});
      });
    }
    function go(){if(simple()&&!state.salary)askSalary();else done()}
    function askMode(){
      step("Salut "+state.name,"Tu veux suivre quoi ?",function(f){
        [["simple","Mon salaire","Une répartition entre compte courant et Livret A"],["full","Tout mon argent","Budget, épargne, PEA et bourse"]].forEach(function(x){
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
  maybeOnboard=function(){if(!state.name){welcome();return}if(!simple())baseOnb()};

  applyTheme(); draw(); profile();
  if(simple()) show(location.hash.slice(1)==="reglages"?"reglages":"simple"); else title();
  if(!state.name) welcome(); // déjà en place quand l'écran de lancement s'efface
})();
