"use strict";
/* ===== le futur : Livret A (les deux versions) et patrimoine complet (version Pro) =====
   Point 0 = aujourd'hui, point i = fin du mois mAdd(monthKey(), i+off).
   off = 0 si le versement de ce mois est déjà fait, -1 sinon (il compte alors dans le premier point). */
/* Livret A : un versement par mois jusqu'au plafond, intérêts calculés chaque mois et ajoutés au solde en décembre. */
function livretSim(bal,a,n,off){
  var acc=0, v=[bal], put=[0], i, d, full=0, sum=0;
  for(i=1;i<=n;i++){
    if(i+off>0) acc+=bal*state.rate/1200; // rien pour le mois déjà entamé
    d=Math.max(0,Math.min(a,state.cap-bal)); if(a>0&&d<a&&!full) full=i;
    bal+=d; sum+=d; if(mAdd(monthKey(),i+off).slice(5)==="12"){bal+=acc;acc=0}
    v.push(bal+acc); put.push(sum);
  }
  return {v:v,put:put,full:full};
}
/* Actions : versement mensuel et rendement annuel constant (hypothèse choisie dans l'appli). */
function marketSim(bal,a,n,off,pct){
  var r=Math.pow(1+pct/100,1/12)-1, v=[bal], i;
  for(i=1;i<=n;i++){if(i+off>0)bal*=1+r; bal+=a; v.push(bal)}
  return v;
}
/* Une ligne « Dans 10 ans » qui se déplie sur la courbe. */
function wealthFuture(sec){
  var years=10, S=null, W=400, H=170;
  var head=el("button","fu-h"), ht=el("span"), when=el("b"), hint=el("small","","Estimation à ce rythme"), val=el("strong","num"), chev=el("i");
  head.type="button"; head.setAttribute("aria-expanded","false"); ht.appendChild(when); ht.appendChild(hint);
  chev.innerHTML='<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7l4.5 4.5L13.5 7"/></svg>';
  [ht,val,chev].forEach(function(x){head.appendChild(x)});
  var box=el("div","fu-b"); box.id="fuBody"; box.hidden=true; head.setAttribute("aria-controls","fuBody"); sec.appendChild(head); sec.appendChild(box);
  head.addEventListener("click",function(){var o=box.hidden;box.hidden=!o;head.setAttribute("aria-expanded",o?"true":"false");haptic()});
  var det=el("p","sx-det num"), plot=el("div","sx-plot fu"), ax=el("div","sx-ax num"), end=el("span");
  ax.appendChild(el("span","","Aujourd'hui")); ax.appendChild(end);
  var yr=el("div","px-sub sx-pre"); yr.setAttribute("role","group"); yr.setAttribute("aria-label","Durée");
  [1,5,10,20,30].forEach(function(y){var b=el("button","num",y+(y>1?" ans":" an"));b.type="button";b.dataset.v=y;b.addEventListener("click",function(){years=y;haptic();draw()});yr.appendChild(b)});
  var leg=el("div","fu-leg num"), vals=[];
  [["var(--livret)","Livret A"],["var(--pea)","PEA"],["var(--cto)","Compte-titres"]].forEach(function(x){
    var c=el("div"), k=el("span"), i=el("i"); i.style.background=x[0]; k.appendChild(i); k.appendChild(document.createTextNode(x[1])); var b=el("b"); c.appendChild(k); c.appendChild(b); leg.appendChild(c); vals.push(b);
  });
  var rl=el("p","fu-l","Si les actions rapportent par an"), rt=el("div","px-sub"); rt.setAttribute("role","group"); rt.setAttribute("aria-label","Rendement des actions par an");
  [0,3,5,7].forEach(function(p){var b=el("button","num",p+" %");b.type="button";b.dataset.v=p;b.addEventListener("click",function(){state.fut=p;save();haptic();draw()});rt.appendChild(b)});
  var note=el("p","hint sx-note num");
  [det,plot,ax,yr,leg,rl,rt,note].forEach(function(x){box.appendChild(x)});
  function press(g,v){g.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",+b.dataset.v===v?"true":"false")})}
  function pick(i){
    var n=S.t.length-1, g=S.t[i]-S.t[0]-S.put[i];
    when.textContent=i===n?"Dans "+years+(years>1?" ans":" an"):i?"Fin "+monthLong(mAdd(monthKey(),i+S.off)).toLowerCase():"Aujourd'hui";
    val.textContent=eur0(S.t[i]);
    det.textContent=i?"Dont "+eur0(S.put[i])+" versés et "+eur0(Math.max(0,g))+" de gains":"Ton patrimoine actuel";
    [S.l[i],S.p[i],S.c[i]].forEach(function(x,k){vals[k].textContent=eur0(x)});
    var pt=plot.querySelector(".px-pt"), ln=plot.querySelector(".px-ln");
    pt.style.left=ln.style.left=i/n*100+"%"; pt.style.top=S.y(S.t[i])/H*100+"%"; ln.hidden=i===n;
  }
  function draw(){
    var off=currentDepot()?0:-1, n=years*12-off, L=livretSim(state.livret,state.h1,n,off), a=planPea(), b=planCto();
    S={off:off,l:L.v,p:marketSim(peaTotal(),a,n,off,state.fut),c:marketSim(ctoTotal(),b,n,off,state.fut)};
    S.t=S.l.map(function(x,i){return x+S.p[i]+S.c[i]}); S.put=L.put.map(function(x,i){return x+(a+b)*i});
    var mx=Math.max.apply(null,S.t)||1; S.y=function(x){return H-x/mx*(H-16)};
    function line(f){return S.t.map(function(_,i){return (i/n*W).toFixed(1)+" "+S.y(f(i)).toFixed(1)})}
    var z=line(function(){return 0}), l1=line(function(i){return S.l[i]}), l2=line(function(i){return S.l[i]+S.p[i]}), l3=line(function(i){return S.t[i]});
    function area(top,low,col){return '<path d="M'+top.join("L")+"L"+low.slice().reverse().join("L")+'Z" fill="'+col+'" fill-opacity=".34"/><path d="M'+top.join("L")+'" fill="none" stroke="'+col+'" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'}
    var has=function(s){return s[n]>0};
    plot.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+(has(S.l)?area(l1,z,"var(--livret)"):"")+(has(S.p)?area(l2,l1,"var(--pea)"):"")+(has(S.c)?area(l3,l2,"var(--cto)"):"")+'</svg><i class="px-ln" hidden></i><i class="px-pt"></i>';
    end.textContent=monthLong(mAdd(monthKey(),n+off)); press(yr,years); press(rt,state.fut);
    note.textContent=(state.h3>0?"Estimation avec ta jauge actuelle, avant impôts.":"Estimation sans nouveau versement, avant impôts : règle la jauge dans Budget pour en ajouter.")
      +(L.full?" Le Livret A atteint son plafond de "+eur0(state.cap)+" en "+monthLong(mAdd(monthKey(),L.full+off)).toLowerCase()+", le surplus n'est plus compté.":"")+" La bourse peut aussi baisser.";
    pick(n);
  }
  var on=false;
  function mv(e){var r=plot.getBoundingClientRect(), n=S.t.length-1; pick(Math.round(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*n))}
  plot.addEventListener("pointerdown",function(e){if(!S)return;on=true;try{plot.setPointerCapture(e.pointerId)}catch(x){}mv(e)});
  plot.addEventListener("pointermove",function(e){if(S&&(on||e.pointerType==="mouse"))mv(e)});
  ["pointerup","pointercancel","pointerleave"].forEach(function(k){plot.addEventListener(k,function(){on=false;if(S)pick(S.t.length-1)})});
  return draw;
}
