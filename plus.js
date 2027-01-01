"use strict";
/* ===== repères, bilan, animations, graphiques touchables, premier lancement ===== */
var REDUCE=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);

/* ---------- montant qui défile jusqu'à sa valeur ---------- */
function countTo(e,v,f){
  f=f||eur;
  var from=typeof e._v==="number"?e._v:0; e._v=v;
  if(e._raf){cancelAnimationFrame(e._raf);e._raf=0}
  if(e._tm){clearTimeout(e._tm);e._tm=0}
  if(REDUCE||document.hidden||Math.abs(v-from)<1||!e.offsetParent){e.textContent=f(v);return}
  var dur=Math.min(900,350+Math.abs(v-from)/40), t0=0;
  function step(t){
    if(!t0)t0=t;
    var k=Math.min(1,(t-t0)/dur), ease=1-Math.pow(1-k,3);
    e.textContent=k<1?eur0(from+(v-from)*ease):f(v);
    if(k<1)e._raf=requestAnimationFrame(step);else e._raf=0;
  }
  e.textContent=eur0(from);
  // au lancement, on attend que l'écran d'accueil animé ait disparu
  var s=$("splash"), wait=s?Math.max(0,1650-(performance.now?performance.now():0)):0;
  if(wait>30)e._tm=setTimeout(function(){e._tm=0;e._raf=requestAnimationFrame(step)},wait);
  else e._raf=requestAnimationFrame(step);
}

/* ---------- confettis ---------- */
function celebrate(){
  haptic();
  if(REDUCE)return;
  var w=el("div","confetti"), cols=["var(--livret)","var(--pea)","var(--cto)","var(--accent)","var(--good)"], i;
  w.setAttribute("aria-hidden","true");
  for(i=0;i<42;i++){
    var s=el("i");
    s.style.left=(4+Math.random()*92)+"%";
    s.style.background=cols[i%cols.length];
    s.style.animationDelay=(Math.random()*.3).toFixed(2)+"s";
    s.style.animationDuration=(1.2+Math.random()*.8).toFixed(2)+"s";
    s.style.setProperty("--dx",Math.round(Math.random()*140-70)+"px");
    s.style.setProperty("--r",Math.round(Math.random()*900-450)+"deg");
    if(i%3===0){s.style.width="7px";s.style.height="7px";s.style.borderRadius="50%"}
    w.appendChild(s);
  }
  document.body.appendChild(w);
  setTimeout(function(){w.remove()},2400);
}

/* ---------- épargne nette par mois ---------- */
function savedByMonth(){
  var s={};
  state.ops.forEach(function(o){
    var k=opP(o).slice(0,7);
    s[k]=(s[k]||0)+(o.k==="depot"?o.l+o.p+o.t:o.k==="versement"?o.a:-o.a);
  });
  return s;
}
/* mois d'affilée avec de l'épargne (le mois en cours compte s'il est déjà rempli) */
function streak(){
  var s=savedByMonth(), cur=monthKey(), m=s[cur]>0?cur:mAdd(cur,-1), n=0;
  while(s[m]>0&&n<600){n++;m=mAdd(m,-1)}
  var best=0, run=0, keys=Object.keys(s).sort(), prev="";
  keys.forEach(function(k){
    if(s[k]>0){run=prev&&mAdd(prev,1)===k?run+1:1;prev=k;if(run>best)best=run}
    else{run=0;prev=""}
  });
  return {n:n,best:Math.max(best,n),curDone:s[cur]>0,map:s};
}
function moisTxt(n){return n+" mois"}

/* ---------- carte « Mes repères » (Épargne) ---------- */
function renderMarks(){
  var box=$("marks"); if(!box)return; box.textContent="";
  // série
  var st=streak(), cur=monthKey();
  var r1=el("div","mk");
  r1.appendChild(el("div","mk-k","Régularité"));
  var big=el("div","mk-v num",st.n?moisTxt(st.n)+" d'affilée":"Pas encore de série");
  r1.appendChild(big);
  var dots=el("div","mk-dots"); dots.setAttribute("aria-hidden","true");
  for(var i=11;i>=0;i--){
    var m=mAdd(cur,-i), d=el("span",(st.map[m]>0?"on":"")+(m===cur?" now":""));
    d.appendChild(el("i")); d.appendChild(el("small","",cap(monthWord(m)).charAt(0)));
    dots.appendChild(d);
  }
  r1.appendChild(dots);
  var sub=st.curDone?"Ce mois est rempli."+(st.best>st.n?" Record : "+moisTxt(st.best)+".":" C'est ton record !")
    :"Ajoute "+monthWord(cur)+" au suivi pour "+(st.n?"passer à "+moisTxt(st.n+1):"lancer ta série")+"."+(st.best>st.n?" Record : "+moisTxt(st.best)+".":"");
  r1.appendChild(el("p","mk-s",st.n||st.curDone?sub:"Chaque mois ajouté au suivi allonge ta série."));
  box.appendChild(r1);

  // intérêts du Livret A
  var rate=state.rate, yr=state.livret*rate/100, p12=project(12).interest;
  var r2=el("div","mk");
  r2.appendChild(el("div","mk-k","Intérêts du Livret A"));
  r2.appendChild(el("div","mk-v num","≈ "+eur0(yr)+" par an"));
  r2.appendChild(el("p","mk-s num","Au solde actuel et au taux de "+fmt.format(rate)+" %, soit environ "+eur(yr/12)+" par mois. Avec ton plan, ≈ "+eur0(p12)+" sur les 12 prochains mois. Versés chaque année au 1er janvier."));
  var rl=el("button","link mk-l","Modifier le taux"); rl.type="button";
  rl.addEventListener("click",function(){show("reglages");setTimeout(function(){var r=$("rateIn");r.scrollIntoView({block:"center"});r.focus()},60)});
  r2.appendChild(rl);
  box.appendChild(r2);

  // 5 ans du PEA
  var open=state.pf.peaOpen, r3=el("div","mk");
  r3.appendChild(el("div","mk-k","5 ans du PEA"));
  if(open){
    var age=mDiff(open,cur), target=mAdd(open,60);
    if(age>=60){
      r3.appendChild(el("div","mk-v num","Cap passé"));
      r3.appendChild(el("p","mk-s","Depuis "+monthLong(target).toLowerCase()+", tes gains ne paient plus d'impôt sur le revenu. Seuls les prélèvements sociaux (18,6 %) restent."));
    }else{
      var left=60-age, y=Math.floor(left/12), mo=left%12;
      r3.appendChild(el("div","mk-v num","Dans "+(y?y+(y>1?" ans":" an"):"")+(y&&mo?" et ":"")+(mo?mo+" mois":"")));
      var tr=el("div","track"), f=el("span","fill"); f.style.width=Math.max(2,Math.min(100,age/60*100))+"%"; f.style.background="var(--pea)"; tr.appendChild(f); r3.appendChild(tr);
      r3.appendChild(el("p","mk-s","En "+monthLong(target).toLowerCase()+". Avant, un retrait ferme le PEA et les gains sont taxés à 31,4 %."));
    }
  }else r3.appendChild(el("p","mk-s","Indique quand tu as ouvert ton PEA pour savoir quand ses gains deviennent exonérés d'impôt sur le revenu."));
  var row=el("div","row2 mk-in"), lb=el("label","","PEA ouvert en"), inp=el("input"); inp.type="month"; inp.value=open; inp.id="mkPeaOpen"; lb.htmlFor="mkPeaOpen"; inp.style.width="auto";
  inp.addEventListener("change",function(){state.pf.peaOpen=RE_M.test(this.value)?this.value:"";save();refresh()});
  row.appendChild(lb); row.appendChild(inp); r3.appendChild(row);
  box.appendChild(r3);

  var bb=el("button","sav-btn ghost mk-bilan","Voir mon bilan "+cur.slice(0,4)); bb.type="button";
  bb.addEventListener("click",function(){openRecap(+cur.slice(0,4))});
  box.appendChild(bb);
}

/* ---------- bilan de l'année ---------- */
function yearRecap(Y){
  var s=savedByMonth(), cur=monthKey(), last=Y+"-12"<cur?Y+"-12":cur, months=[], m, total=0, filled=0, best=null;
  for(m=Y+"-01";m<=last;m=mAdd(m,1)){
    var v=s[m]||0; months.push({m:m,v:v}); total+=v;
    if(v>0){filled++;if(!best||v>best.v)best={m:m,v:v}}
  }
  // soldes au 1er janvier et en fin d'année (ou aujourd'hui), en retirant les mouvements postérieurs
  function at(k){
    var l=state.livret,p=peaTotal(),c=ctoTotal();
    state.ops.forEach(function(o){if(o.m>k){var d=opDelta(o);l-=d[0];p-=d[1];c-=d[2]}});
    return {l:Math.max(0,l),p:Math.max(0,p),c:Math.max(0,c)};
  }
  var a=at((Y-1)+"-12"), z=at(last);
  return {Y:Y,months:months,total:total,filled:filled,best:best,elapsed:months.length,start:a,end:z,done:last===Y+"-12"&&Y+"-12"<cur};
}
function recapYears(){
  var ys={}, s=savedByMonth(); Object.keys(s).forEach(function(k){if(s[k])ys[k.slice(0,4)]=1});
  ys[monthKey().slice(0,4)]=1;
  return Object.keys(ys).map(Number).sort();
}
function openRecap(Y){
  var R=yearRecap(Y);
  openSheet("Bilan "+Y,function(body){
    var ys=recapYears();
    if(ys.length>1){
      var ch=el("div","chips");
      ys.slice(-4).forEach(function(y){var b=el("button","chip",String(y));b.type="button";b.setAttribute("aria-pressed",y===Y?"true":"false");b.addEventListener("click",function(){openRecap(y)});ch.appendChild(b)});
      body.appendChild(ch);
    }
    var hero=el("div","rc-hero");
    hero.appendChild(el("div","label",R.done?"Mis de côté en "+Y:"Mis de côté depuis janvier"));
    hero.appendChild(el("b","num",eur0(R.total)));
    body.appendChild(hero);
    if(!R.filled){body.appendChild(el("p","empty","Aucun mois ajouté au suivi pour "+Y+"."));return}
    // barres des mois
    var mx=Math.max.apply(null,R.months.map(function(x){return Math.max(0,x.v)}))||1, bars=el("div","rc-bars");
    bars.setAttribute("role","img"); bars.setAttribute("aria-label","Épargne mois par mois en "+Y);
    for(var i=0;i<12;i++){
      var x=R.months[i], c=el("div","rc-col"+(x&&R.best&&x.m===R.best.m?" best":"")), bw=el("div","bw"), bi=el("i");
      bi.style.height=(x&&x.v>0?Math.max(6,x.v/mx*100):0)+"%"; if(!x)c.classList.add("fut");
      bw.appendChild(bi); c.appendChild(bw); c.appendChild(el("span","",cap(monthWord(Y+"-"+pad(i+1))).charAt(0)));
      bars.appendChild(c);
    }
    body.appendChild(bars);
    var st=el("div","rc-grid"), sk=streak();
    [["Mois remplis",R.filled+" sur "+R.elapsed],
     ["Moyenne",eur0(R.total/R.filled)+" / mois"],
     [R.best?"Meilleur mois : "+monthWord(R.best.m):"Meilleur mois",R.best?eur0(R.best.v):"—"],
     ["Plus longue série",moisTxt(sk.best)]].forEach(function(z){
      var s=el("div","stat"); s.appendChild(el("div","k",z[0])); s.appendChild(el("div","v num",z[1])); st.appendChild(s);
    });
    body.appendChild(st);
    var a=R.start, b=R.end, ta=a.l+a.p+a.c, tb=b.l+b.p+b.c, lst=el("div","rc-list");
    function line(n,col,va,vb){
      var r=el("div","rc-l"), dot=el("i","dotc"); dot.style.background=col; r.appendChild(dot);
      r.appendChild(el("span","n",n)); r.appendChild(el("span","num",eur0(va)+" → "+eur0(vb)));
      r.appendChild(el("span","num "+(vb-va>=0?"up":"down"),sg(vb-va).replace(/,\d+/,"")));
      lst.appendChild(r);
    }
    lst.appendChild(el("div","label",(R.done?"Du 1er janvier au 31 décembre":"Du 1er janvier à aujourd'hui")));
    line("Livret A","var(--livret)",a.l,b.l); line("PEA","var(--pea)",a.p,b.p); line("Compte-titres","var(--cto)",a.c,b.c);
    line("Total","var(--accent)",ta,tb);
    body.appendChild(lst);
    body.appendChild(el("p","hint","Les actions sont comptées à leur cours actuel."));
    var ok=el("button","sav-btn","Fermer"); ok.type="button"; ok.style.marginTop="14px"; ok.addEventListener("click",closeSheet); body.appendChild(ok);
  });
}
/* carte saisonnière sur l'accueil : en décembre pour l'année en cours, en janvier pour l'année passée */
function renderRecapCard(){
  var c=$("hRecap"); if(!c)return;
  var cur=monthKey(), mo=+cur.slice(5), Y=mo===12?+cur.slice(0,4):mo===1?+cur.slice(0,4)-1:0;
  var R=Y?yearRecap(Y):null;
  c.hidden=!(R&&R.filled);
  if(c.hidden)return;
  $("hRecapT").textContent="Ton bilan "+Y+" est prêt";
  $("hRecapS").textContent=eur0(R.total)+" mis de côté · "+R.filled+" mois remplis";
  c.dataset.y=Y;
}

/* ---------- graphiques touchables ---------- */
function scrub(box,n,info){
  if(n<2)return;
  box.classList.add("scrub");
  var ln=el("div","sc-line"), tip=el("div","sc-tip"), last=-1, hideT=0;
  ln.hidden=tip.hidden=true; box.appendChild(ln); box.appendChild(tip);
  function at(x){
    var r=box.getBoundingClientRect(), f=Math.min(1,Math.max(0,(x-r.left)/r.width)), i=Math.round(f*(n-1)), px=i/(n-1)*r.width;
    ln.style.left=px+"px"; ln.hidden=false;
    if(i!==last){
      var d=info(i); tip.textContent=""; tip.appendChild(el("b","",d.t));
      d.rows.forEach(function(z){var rr=el("div","sc-r"),dot=el("i","dotc");dot.style.background=z[0];rr.appendChild(dot);rr.appendChild(el("span","",z[1]));rr.appendChild(el("span","num",z[2]));tip.appendChild(rr)});
      if(last>=0)haptic(); last=i;
    }
    tip.hidden=false;
    var tw=tip.offsetWidth; tip.style.left=Math.min(r.width-tw,Math.max(0,px-tw/2))+"px";
  }
  function hide(){ln.hidden=tip.hidden=true;last=-1}
  box.addEventListener("pointerdown",function(e){clearTimeout(hideT);at(e.clientX);e.stopPropagation()});
  box.addEventListener("pointermove",function(e){if(e.pointerType==="mouse"||e.buttons||e.pressure)at(e.clientX)});
  box.addEventListener("pointerup",function(e){if(e.pointerType!=="mouse"){clearTimeout(hideT);hideT=setTimeout(hide,2500)}});
  box.addEventListener("pointerleave",function(e){if(e.pointerType==="mouse")hide()});
  box.addEventListener("pointercancel",hide);
  box.addEventListener("click",function(e){e.stopPropagation()});
}
function scrubSavings(box,pts){
  scrub(box,pts.length,function(i){
    var q=pts[i];
    return {t:monthLong(q.m),rows:[["var(--livret)","Livret A",eur0(q.l)],["var(--pea)","PEA",eur0(q.p)],["var(--cto)","CTO",eur0(q.c)],["var(--ink)","Total",eur0(q.l+q.p+q.c)]]};
  });
}
function scrubPf(box,pts){
  scrub(box,pts.length,function(i){
    var q=pts[i], g=q.v-q.c;
    return {t:monthLong(q.m),rows:[["var(--cto)","Valeur",eur0(q.v)],["var(--muted)","Investi",eur0(q.c)],[g>=0?"var(--up)":"var(--down)","Plus-value",(g>=0?"+":"−")+eur0(Math.abs(g))]]};
  });
}

/* ---------- premier lancement ---------- */
function isBlank(){
  return !state.salary&&!state.ops.length&&!state.livret&&!state.pea&&!state.cto&&!state.rows.length&&!state.goals.length&&!state.pf.lines.length;
}
function maybeOnboard(){if(!state.onb&&isBlank())onboard(1,{})}
function onboard(step,v){
  var titles=["Ton salaire","Ce que tu as déjà de côté","Ton premier objectif"];
  openSheet(titles[step-1],function(body){
    var dots=el("div","ob-dots"); for(var i=1;i<=3;i++)dots.appendChild(el("i",i<=step?"on":"")); body.insertBefore(dots,body.firstChild);
    var err=el("p","err"); err.setAttribute("role","alert");
    var fields={};
    if(step===1){
      body.appendChild(el("p","small-p","Trois questions pour démarrer. Tu pourras tout modifier ensuite."));
      fields.sal=amountInput(v.sal,"Salaire net mensuel"); fields.sal.placeholder="1 800";
      body.appendChild(field("Salaire net mensuel (€)",fields.sal));
    }else if(step===2){
      body.appendChild(el("p","small-p","Tes soldes d'aujourd'hui. Laisse vide ce que tu n'as pas."));
      fields.l=amountInput(v.l,"Solde du Livret A"); fields.p=amountInput(v.p,"Espèces sur le PEA"); fields.c=amountInput(v.c,"Espèces sur le compte-titres");
      body.appendChild(field("Livret A (€)",fields.l)); body.appendChild(field("PEA, espèces (€)",fields.p)); body.appendChild(field("Compte-titres, espèces (€)",fields.c));
      body.appendChild(el("p","hint","Tes actions s'ajoutent ensuite dans l'onglet Bourse."));
    }else{
      body.appendChild(el("p","small-p","Un montant à atteindre te motive et donne une date d'arrivée. Facultatif."));
      fields.n=el("input"); fields.n.type="text"; fields.n.maxLength=40; fields.n.placeholder="Ex. : voyage, apport, permis…"; fields.n.value=v.n||""; fields.n.setAttribute("aria-label","Nom de l'objectif");
      fields.t=amountInput(v.t,"Montant de l'objectif"); fields.t.placeholder="5 000";
      fields.c=el("select"); [["total","Épargne totale"],["livret","Livret A"],["pea","PEA"],["cto","Compte-titres"]].forEach(function(z){var o=el("option","",z[1]);o.value=z[0];fields.c.appendChild(o)});
      body.appendChild(field("Nom",fields.n)); body.appendChild(field("Montant à atteindre (€)",fields.t)); body.appendChild(field("Compte",fields.c));
    }
    body.appendChild(err);
    var go=el("button","sav-btn",step<3?"Suivant":"C'est parti"); go.type="button"; go.style.marginTop="16px"; body.appendChild(go);
    var skip=el("button","link",step===1?"Passer l'introduction":step<3?"Passer cette étape":"Terminer sans objectif"); skip.type="button"; body.appendChild(skip);
    function collect(){
      if(step===1)v.sal=num(fields.sal.value);
      else if(step===2){v.l=num(fields.l.value);v.p=num(fields.p.value);v.c=num(fields.c.value)}
      else{v.n=txt(fields.n.value,40);v.t=num(fields.t.value);v.gc=fields.c.value}
    }
    function finish(){
      state.onb=true;
      if(v.sal)state.salary=v.sal;
      if(v.l)state.livret=v.l; if(v.p)state.pea=v.p; if(v.c)state.cto=v.c;
      if(v.t)state.goals.push({id:uid(),n:v.n||"",c:v.gc||"total",t:v.t,by:""});
      closeSheet(); renderAll(); show("home"); setTimeout(maybeTour,1500);
      if(v.sal||v.l||v.p||v.c||v.t){celebrate();showToast("C'est parti ! Règle maintenant ton plan du mois.",null)}
    }
    go.addEventListener("click",function(){
      collect();
      if(step===3&&fields.n.value.trim()&&!v.t){err.textContent="Indique le montant à atteindre.";return}
      if(step<3)onboard(step+1,v);else finish();
    });
    skip.addEventListener("click",function(){
      if(step===1){state.onb=true;save();closeSheet();setTimeout(maybeTour,400);return}
      if(step===3){v.t=0;finish();return}
      onboard(step+1,v);
    });
  });
}
