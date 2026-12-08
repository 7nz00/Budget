"use strict";
/* ===== état d'interface (non sauvegardé) ===== */
var ui={vm:curP(),cur:curP(),cat:null,filter:"",showAllOps:false,opKind:"versement"};

function rich(parent,parts){
  parts.forEach(function(p){
    if(typeof p==="string") parent.appendChild(document.createTextNode(p));
    else parent.appendChild(el("b","",p.b));
  });
  return parent;
}

/* ===== accueil : jauge ===== */
function renderGauge(){
  var t=T(), h1=state.h1, h2=state.h2, h3=state.h3;
  var p1=t?h1/t*100:0, p2=t?h2/t*100:0, p3=t?h3/t*100:0;
  $("sl").style.width=p1+"%"; $("sp").style.width=(p2-p1)+"%"; $("sc").style.width=(p3-p2)+"%"; $("sd").style.width=(t?100-p3:0)+"%";
  $("dot1").style.left=p1+"%"; $("dot2").style.left=p2+"%"; $("dot3").style.left=p3+"%";
  var d1=$("dot1"),d2=$("dot2"),d3=$("dot3");
  d1.setAttribute("aria-valuemax",h2); d1.setAttribute("aria-valuenow",h1); d1.setAttribute("aria-valuetext",eur(h1));
  d2.setAttribute("aria-valuemin",h1); d2.setAttribute("aria-valuemax",h3); d2.setAttribute("aria-valuenow",h2); d2.setAttribute("aria-valuetext",eur(h2));
  d3.setAttribute("aria-valuemin",h2); d3.setAttribute("aria-valuemax",t); d3.setAttribute("aria-valuenow",h3); d3.setAttribute("aria-valuetext",eur(h3));
  var pea=h2-h1, cto=h3-h2, dep=t-h3;
  $("vl").textContent=eur(h1); $("vp").textContent=eur(pea); $("vc").textContent=eur(cto); $("vd").textContent=eur(dep);
  var pc=function(v){return t?fmt0.format(v/t*100)+"\u00a0%":"0\u00a0%"};
  $("pl").textContent=pc(h1); $("pp").textContent=pc(pea); $("pc").textContent=pc(cto); $("pd").textContent=pc(dep);
  $("wk").textContent=eur(dep/4.33)+" par semaine";
  var al=$("alert");
  if(income()-fixed()<=0){al.textContent="Tes dépenses fixes atteignent ou dépassent tes revenus"+(fixed()>income()?" de "+eur(fixed()-income()):"")+". Rien à répartir.";al.classList.add("on")}
  else al.classList.remove("on");
  var sr=$("saveRate"); sr.textContent="";
  if(income()>0&&h3>0) rich(sr,["Tu mets de côté ",{b:eur0(h3)+" par mois"},", soit ",{b:fmt0.format(h3/income()*100)+" %"}," de tes revenus."]);
}
function drag(dot,which){
  var gauge=$("gauge");
  function set(v,k){
    k=k||which;
    var t=T(); v=Math.min(Math.max(snap(v),0),t);
    var key="h"+k, before=state[key];
    // chaque point reste entre son voisin de gauche et celui de droite
    var lo=k===1?0:state["h"+(k-1)], hi=k===3?t:state["h"+(k+1)];
    state[key]=Math.min(Math.max(v,lo),hi);
    if(state[key]!==before) haptic();
    refresh(); save();
  }
  function fromX(x){var r=gauge.getBoundingClientRect();return (x-r.left)/r.width*T()}
  function px(k){var r=gauge.getBoundingClientRect(),t=T();return t?state["h"+k]/t*r.width:0}
  dot.addEventListener("pointerdown",function(e){
    e.preventDefault(); dot.setPointerCapture(e.pointerId); dot.focus();
    // Points qui se chevauchent : le sens du premier glissement choisit lequel bouge
    // (vers la droite le plus à droite, vers la gauche le plus à gauche), sinon ils resteraient bloqués.
    var group=[1,2,3].filter(function(k){return Math.abs(px(k)-px(which))<28}), x0=e.clientX, active=group.length>1?0:which;
    function mv(ev){
      if(!active){var dx=ev.clientX-x0;if(Math.abs(dx)<3)return;active=dx>0?Math.max.apply(null,group):Math.min.apply(null,group)}
      set(fromX(ev.clientX),active);
    }
    function up(){dot.removeEventListener("pointermove",mv);dot.removeEventListener("pointerup",up);dot.removeEventListener("pointercancel",up)}
    dot.addEventListener("pointermove",mv);dot.addEventListener("pointerup",up);dot.addEventListener("pointercancel",up);
  });
  dot.addEventListener("keydown",function(e){
    var cur=state["h"+which], k=e.key, nv=null;
    if(k==="ArrowLeft"||k==="ArrowDown")nv=cur-STEP;
    else if(k==="ArrowRight"||k==="ArrowUp")nv=cur+STEP;
    else if(k==="Home")nv=0; else if(k==="End")nv=T();
    if(nv!==null){e.preventDefault();set(nv)}
  });
}

/* ===== fixes ===== */
var subs={};
function renderRows(){
  var box=$("groups"); box.textContent=""; subs={};
  state.cats.forEach(function(cat){
    var g=el("section","group card"); g.dataset.cat=cat;
    var h=el("div","ghead"), gl=el("div","gl"), dot=el("i","catdot"); dot.style.background=fcol(cat);
    var t=el("h3",""); t.appendChild(dot); t.appendChild(document.createTextNode(cat)); gl.appendChild(t);
    var pen=el("button","icon-btn"); pen.type="button"; pen.setAttribute("aria-label","Renommer la catégorie "+cat);
    pen.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
    pen.addEventListener("click",function(){openRenameSheet(cat)});
    gl.appendChild(pen); h.appendChild(gl);
    var s=el("span","num"); subs[cat]=s; h.appendChild(s); g.appendChild(h);
    var has=false;
    state.rows.forEach(function(r,i){
      if(r.c!==cat) return; has=true;
      var d=el("div","row");
      var n=el("input","n"); n.value=r.n; n.placeholder="Nom"; n.setAttribute("aria-label","Nom de la dépense "+(i+1));
      n.addEventListener("input",function(){r.n=n.value;updateTotals()});
      var a=el("input","a num"); a.value=r.a?fmt.format(r.a):""; a.placeholder="0"; a.inputMode="decimal"; a.setAttribute("aria-label","Montant en euros de "+(r.n||"la dépense "+(i+1)));
      a.addEventListener("input",function(){r.a=num(a.value);updateTotals()});
      var c=el("select","c"); c.setAttribute("aria-label","Changer de catégorie");
      state.cats.forEach(function(k){var o=el("option","",k);o.value=k;if(k===r.c)o.selected=true;c.appendChild(o)});
      c.addEventListener("change",function(){r.c=c.value;renderRows();updateTotals()});
      var x=xbtn("Supprimer "+(r.n||"cette dépense"),function(){withUndo("Dépense supprimée",function(){state.rows.splice(state.rows.indexOf(r),1)})});
      d.appendChild(n);d.appendChild(a);d.appendChild(x);d.appendChild(c);
      g.appendChild(d);
    });
    if(!has){
      g.appendChild(el("p","empty","Rien dans cette catégorie."));
      if(state.cats.length>1){
        var del=el("button","link","Supprimer cette catégorie"); del.type="button";
        del.addEventListener("click",function(){withUndo("Catégorie supprimée",function(){state.cats.splice(state.cats.indexOf(cat),1)})});
        g.appendChild(del);
      }
    }
    var add=el("button","add","Ajouter une dépense"); add.type="button"; add.setAttribute("aria-label","Ajouter une dépense en "+cat);
    add.addEventListener("click",function(){
      state.rows.push({id:uid(),n:"",a:0,c:cat}); renderRows(); updateTotals();
      var ins=$("groups").querySelectorAll('[data-cat="'+cat.replace(/(["\\])/g,"\\$1")+'"] .n'); if(ins.length)ins[ins.length-1].focus();
    });
    g.appendChild(add);
    box.appendChild(g);
  });
}
function openRenameSheet(cat){
  openSheet("Renommer la catégorie",function(body){
    var inp=el("input"); inp.type="text"; inp.maxLength=30; inp.value=cat; inp.setAttribute("aria-label","Nouveau nom");
    body.appendChild(field("Nom",inp));
    var err=el("p","err"); err.setAttribute("role","alert"); body.appendChild(err);
    var ok=el("button","sav-btn","Enregistrer"); ok.type="button"; ok.style.marginTop="16px"; body.appendChild(ok);
    var cancel=el("button","link","Annuler"); cancel.type="button"; cancel.addEventListener("click",closeSheet); body.appendChild(cancel);
    function go(){
      var name=txt(inp.value,30);
      if(!name){err.textContent="Indique un nom.";return}
      if(state.cats.some(function(k){return k!==cat&&k.toLowerCase()===name.toLowerCase()})){err.textContent="Cette catégorie existe déjà.";return}
      state.cats[state.cats.indexOf(cat)]=name;
      state.rows.forEach(function(r){if(r.c===cat)r.c=name});
      closeSheet(); renderRows(); updateTotals();
    }
    ok.addEventListener("click",go);
    inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();go()}});
    inp.select();
  });
}
function openExtrasSheet(){
  openSheet("Autres revenus",function(body){
    body.appendChild(el("p","small-p","Prime, petit boulot, aide… ce que tu touches en plus du salaire. Mets les montants à jour chaque mois."));
    var list=el("div","list"); body.appendChild(list);
    function draw(){
      list.textContent="";
      state.extras.forEach(function(e,i){
        var d=el("div","xrow");
        var n=el("input","n"); n.value=e.n; n.placeholder="Ex. : prime"; n.setAttribute("aria-label","Nom du revenu "+(i+1));
        n.addEventListener("input",function(){e.n=txt(n.value,40);save()});
        var a=el("input","a num"); a.value=e.a?fmt.format(e.a):""; a.placeholder="0"; a.inputMode="decimal"; a.setAttribute("aria-label","Montant du revenu "+(i+1));
        a.addEventListener("input",function(){e.a=num(a.value);updateTotals()});
        d.appendChild(n); d.appendChild(a);
        d.appendChild(xbtn("Supprimer ce revenu",function(){state.extras.splice(i,1);draw();updateTotals()}));
        list.appendChild(d);
      });
      if(!state.extras.length) list.appendChild(el("p","empty","Aucun autre revenu pour le moment."));
    }
    draw();
    var add=el("button","add","Ajouter un revenu"); add.type="button";
    add.addEventListener("click",function(){
      state.extras.push({n:"",a:0}); draw(); updateTotals();
      var ins=list.querySelectorAll(".n"); if(ins.length)ins[ins.length-1].focus();
    });
    body.appendChild(add);
    var done=el("button","sav-btn","Terminer"); done.type="button"; done.style.marginTop="14px";
    done.addEventListener("click",function(){state.extras=state.extras.filter(function(e){return e.a>0||e.n});closeSheet();updateTotals()});
    body.appendChild(done);
  });
}

/* ===== totaux ===== */
function updateTotals(){
  clamp();
  var f=fixed(), inc=income();
  state.cats.forEach(function(c){
    var sum=state.rows.reduce(function(t,r){return r.c===c?t+r.a:t},0);
    if(subs[c]) subs[c].textContent=eur(sum);
  });
  $("expTotal").textContent=eur(f);
  $("expPct").textContent=inc?fmt0.format(f/inc*100)+" % de tes revenus":"";
  $("expRest").textContent=eur(T());
  $("eqFixed").textContent=eur(f);
  $("reste").textContent=eur(T());
  var xs=inc-state.salary;
  $("extrasBtn").textContent=xs>0?"+ "+eur(xs)+" d'autres revenus · total "+eur(inc):"+ Ajouter un autre revenu";
  var pf=inc?Math.min(100,f/inc*100):0;
  $("splitF").style.width=pf+"%"; $("splitR").style.width=(inc?100-pf:0)+"%";
  var items=[]; state.cats.forEach(function(c){
    var v=state.rows.reduce(function(t,r){return r.c===c?t+r.a:t},0); if(v>0)items.push({n:c,v:v,color:fcol(c)});
  });
  breakdown($("fixDonut"),items,{label:"par mois",empty:"Aucune dépense fixe pour le moment.",size:132});
  refresh(); save();
}
function refresh(){
  renderGauge(); renderSavings(); renderHome(); renderBourse();
}

/* ===== accueil : épargne et plan du mois ===== */
function renderHome(){
  var tot=balanceOf("total"), pts=series(), g=$("hGain"); g.textContent=""; g.className="hgain num";
  if(pts.length>=2){
    var pr=pts[pts.length-2], d=tot-(pr.l+pr.p+pr.c);
    if(Math.abs(d)>=0.5){g.textContent=sg(d)+" depuis fin "+monthWord(pr.m);g.classList.add(d>=0?"up":"down")}
  }
  var e=currentDepot(), l=state.h1, p=planPea(), c=planCto(), same=e&&e.l===l&&e.p===p&&e.t===c, b=$("hAdd");
  b.disabled=!!same||(!e&&!(l+p+c));
  b.textContent=same?"Ce mois est déjà ajouté au suivi":(e?"Mettre à jour ce mois":"Ajouter ce mois au suivi · +"+eur0(l+p+c));
  renderRecapCard();
}
