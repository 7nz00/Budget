"use strict";
/* ===== objectifs ===== */
function goalName(g){return g.n||(acctLabel(g.c)+" à "+eur0(g.t))}
function goalEstimate(g,cur){
  if(cur>=g.t) return {done:true,t:"Objectif atteint",short:"atteint",st:"done"};
  var rate=monthlyRate(g.c), left=g.t-cur, skip=currentDepot()?0:1, out={st:""};
  if(rate<=0){out.t="Règle la jauge sur l'accueil pour estimer la date";out.short="pas de rythme défini"}
  else{
    var n=Math.ceil(left/rate), pre="À "+eur0(rate)+" par mois : ";
    if(n>240){out.t=pre+"plus de 20 ans";out.short="dans plus de 20 ans"}
    else{
      var d=new Date(); d.setDate(1); d.setMonth(d.getMonth()+n-skip);
      var when=d.toLocaleDateString("fr-FR",{month:"long",year:"numeric"});
      out.t=pre+when+" ("+n+" mois)"; out.short=when;
    }
  }
  if(g.by){
    var months=mDiff(monthKey(),g.by)+skip;
    if(months<=0){out.t2="Date limite dépassée";out.st="late"}
    else{
      var need=left/months;
      out.t2="Pour y arriver avant "+monthLong(g.by).toLowerCase()+" : "+eur0(need)+" par mois";
      out.st=rate>=need?"ok":"late";
    }
  }
  return out;
}
function renderGoals(){
  var box=$("goals"); box.textContent=""; $("hGoals").textContent="";
  var first=!ui.gDone; if(first)ui.gDone={};
  state.goals.forEach(function(g){
    var done=balanceOf(g.c)>=g.t;
    if(done&&!ui.gDone[g.id]&&!first){ui.goalHit=(ui.goalHit||0)+1;celebrate();showToast("Objectif atteint : "+goalName(g)+" !",null)}
    ui.gDone[g.id]=done;
  });
  state.goals.forEach(function(g){
    var cur=balanceOf(g.c), pct=Math.min(100,cur/g.t*100), est=goalEstimate(g,cur);
    var w=el("button","goal"); w.type="button"; w.setAttribute("aria-label","Modifier l'objectif "+goalName(g));
    var rg=el("div","ring"); rg.innerHTML=miniRing(pct,acctColor(g.c)); rg.appendChild(el("span","num",fmt0.format(pct)+" %")); w.appendChild(rg);
    var body=el("div","gbody");
    body.appendChild(el("div","gt",goalName(g)));
    body.appendChild(el("div","gs num",eur0(cur)+" sur "+eur0(g.t)));
    if(!est.done) body.appendChild(el("div","gs num","Il reste "+eur0(g.t-cur)));
    body.appendChild(el("div","gchip"+(est.done?" done":""),est.t));
    if(est.t2){body.appendChild(document.createElement("br"));body.appendChild(el("div","gchip "+est.st,est.t2))}
    w.appendChild(body);
    w.addEventListener("click",function(){openGoalSheet(g)});
    box.appendChild(w);
  });
  if(!state.goals.length) $("hGoals").appendChild(el("p","empty","Aucun objectif pour le moment. Ajoute-en un dans Épargne."));
  if(!state.goals.length) box.appendChild(el("p","empty","Aucun objectif pour le moment. Fixe-toi un montant à atteindre sur le Livret A, le PEA ou l'ensemble."));
  var hb=$("hGoals"); if(state.goals.length) hb.textContent="";
  state.goals.slice(0,2).forEach(function(g){
    var cur=balanceOf(g.c), pct=Math.min(100,cur/g.t*100);
    var w=el("div","hgoal"), h=el("div","head");
    h.appendChild(el("span","",goalName(g))); h.appendChild(el("span","num",fmt0.format(pct)+" %")); w.appendChild(h);
    var tr=el("div","track"), f=el("span","fill"); f.style.width=pct+"%"; f.style.background=acctColor(g.c); tr.appendChild(f); w.appendChild(tr);
    hb.appendChild(w);
  });
}
function openGoalSheet(g){
  openSheet(g?"Modifier l'objectif":"Nouvel objectif",function(body){
    var acct=el("select"); [["livret","Livret A"],["pea","PEA"],["cto","Compte-titres"],["total","Épargne totale"]].forEach(function(z){var o=el("option","",z[1]);o.value=z[0];if(g&&g.c===z[0])o.selected=true;acct.appendChild(o)});
    var amt=amountInput(g?g.t:0,"Montant de l'objectif en euros"); amt.placeholder="5 000";
    var name=el("input"); name.type="text"; name.maxLength=40; name.value=g?g.n:""; name.placeholder="Ex. : voyage, permis…"; name.setAttribute("aria-label","Nom de l'objectif");
    var by=el("input"); by.type="month"; by.value=g?g.by:""; by.setAttribute("aria-label","Date limite");
    body.appendChild(field("Compte concerné",acct)); body.appendChild(field("Montant à atteindre (€)",amt));
    body.appendChild(field("Nom (facultatif)",name)); body.appendChild(field("Avant le mois de (facultatif)",by));
    var err=el("p","err"); err.setAttribute("role","alert"); body.appendChild(err);
    var btns=el("div","btns"), ok=el("button","sav-btn",g?"Enregistrer":"Créer"); ok.type="button"; btns.appendChild(ok);
    if(g){var del=el("button","sav-btn danger","Supprimer");del.type="button";btns.appendChild(del);
      del.addEventListener("click",function(){closeSheet();withUndo("Objectif supprimé",function(){state.goals=state.goals.filter(function(z){return z.id!==g.id})})})}
    else btns.style.gridTemplateColumns="1fr";
    body.appendChild(btns);
    var cancel=el("button","link","Annuler"); cancel.type="button"; cancel.addEventListener("click",closeSheet); body.appendChild(cancel);
    ok.addEventListener("click",function(){
      var t=num(amt.value);
      if(!t){err.textContent="Indique le montant à atteindre.";return}
      if(!g&&state.goals.length>=20){err.textContent="20 objectifs au maximum.";return}
      var v={n:txt(name.value,40),c:acct.value,t:t,by:RE_M.test(by.value)?by.value:""};
      closeSheet();
      withUndo(g?"Objectif modifié":"Objectif créé",function(){
        if(g){var z=state.goals.filter(function(q){return q.id===g.id})[0];if(z){z.n=v.n;z.c=v.c;z.t=v.t;z.by=v.by}}
        else state.goals.push({id:uid(),n:v.n,c:v.c,t:v.t,by:v.by});
      });
    });
  });
}
$("newGoal").addEventListener("click",function(){openGoalSheet(null)});

/* ===== épargne ===== */
function setBalances(){
  $("balL").value=state.livret?fmt.format(state.livret):"";
  $("balP").value=state.pea?fmt.format(state.pea):"";
  $("balC").value=state.cto?fmt.format(state.cto):"";
}
function renderSavings(){
  var tot=balanceOf("total");
  countTo($("patri"),tot); countTo($("hSav"),tot);
  $("hL").textContent=eur0(state.livret); $("hP").textContent=eur0(peaTotal()); $("hC").textContent=eur0(ctoTotal());
  // PEA / compte-titres : total en grand, espèces modifiables + actions en dessous,
  // et le montant prévu par la jauge tant que le mois n'est pas ajouté au suivi.
  var dep=currentDepot();
  [["pea","P",planPea()],["cto","C",planCto()]].forEach(function(x){
    var t=titres(x[0]);
    $("tot"+x[1]).textContent=eur(balanceOf(x[0]));
    $("act"+x[1]).textContent=t?"+ "+eur(t)+" en actions":"";
    $("plan"+x[1]).textContent=!dep&&x[2]>0?"+"+eur0(x[2])+" prévus ce mois":"";
  });
  var pts=series(), sp=$("hSpark"); sp.textContent="";
  if(pts.length>=2){sp.innerHTML=areaChart(pts,true);scrubSavings(sp,pts)}
  var l=state.h1, p=planPea(), c=planCto(), e=currentDepot();
  $("preview").textContent="Ce mois : +"+eur(l)+" sur le Livret A, +"+eur(p)+" sur le PEA"+(c?", +"+eur(c)+" sur le compte-titres":"");
  var btn=$("addSav"), same=e&&e.l===l&&e.p===p&&e.t===c;
  btn.disabled=!!same;
  btn.textContent=same?"Ce mois est déjà ajouté":(e?"Mettre à jour ce mois":"Ajouter ce mois au suivi · +"+eur0(l+p+c));
  $("undoSav").hidden=!e;
  $("migrate").hidden=!(state.mig&&v1Raw);
  renderGoals(); renderChart(); renderProj(); renderMarks();
}
function renderChart(){
  var box=$("chart"); box.textContent="";
  var pts=series();
  if(pts.length<2){box.appendChild(el("p","empty","La courbe apparaît dès que tu as au moins deux mois de suivi. Ajoute les mois passés dans les mouvements."));return}
  var wrap=el("div",""); wrap.innerHTML=areaChart(pts,false); box.appendChild(wrap); scrubSavings(wrap,pts);
  var a=pts[0], z=pts[pts.length-1], cap2=el("div","chart-cap");
  var s1=el("span","num"); s1.appendChild(document.createTextNode(monthShort(a.m)+" : ")); s1.appendChild(el("b","",eur0(a.l+a.p+a.c)));
  var s2=el("span","num"); s2.appendChild(document.createTextNode(monthShort(z.m)+" : ")); s2.appendChild(el("b","",eur0(z.l+z.p+z.c)));
  cap2.appendChild(s1); cap2.appendChild(s2); box.appendChild(cap2);
  var lg=el("div","lg");
  [["var(--livret)","Livret A"],["var(--pea)","PEA"],["var(--cto)","Compte-titres"],["var(--muted)","empilés, échelle zoomée"]].forEach(function(x){
    var s=el("span",""),i=el("i","dotc");i.style.background=x[0];s.appendChild(i);s.appendChild(document.createTextNode(x[1]));lg.appendChild(s);
  });
  box.appendChild(lg);
  box.appendChild(el("p","hint sc-hint","Touche ou glisse sur la courbe pour voir chaque mois."));
}
function renderProj(){
  var box=$("proj"); box.textContent="";
  var st=el("div","stats3");
  [6,12,24].forEach(function(n){
    var s=el("div","stat"+(n===12?" good":"")); s.appendChild(el("div","k","Dans "+n+" mois")); s.appendChild(el("div","v num",eur0(project(n).total))); st.appendChild(s);
  });
  box.appendChild(st);
  var p12=project(12), n=el("p","small-p");
  n.style.margin="12px 0 0";
  n.textContent="Si tu gardes ta répartition actuelle ("+eur0(state.h1)+" sur le Livret A, "+eur0(planPea())+" sur le PEA, "+eur0(planCto())+" sur le compte-titres par mois). Intérêts du Livret A à "+fmt.format(state.rate)+" % : environ "+eur0(p12.interest)+" sur 12 mois. Actions comptées sans hausse ni baisse.";
  box.appendChild(n);
}
$("balL").addEventListener("input",function(){state.livret=num(this.value);renderSavings();save()});
$("balP").addEventListener("input",function(){state.pea=num(this.value);renderSavings();renderBourse();save()});
$("balC").addEventListener("input",function(){state.cto=num(this.value);renderSavings();renderBourse();save()});
$("addSav").addEventListener("click",function(){
  var e=currentDepot(), isNew=!e; if(e){applyOp(e,-1);state.ops=state.ops.filter(function(o){return o!==e})}
  var P=curP(), o={id:uid(),k:"depot",m:pStart(P).slice(0,7),l:state.h1,p:planPea(),t:planCto()};
  if(isPay(P)) o.pk=P;
  state.ops.push(o); applyOp(o,1); setBalances(); renderOps(); refresh(); save(); haptic();
  if(isNew&&o.l+o.p+o.t>0) celebrate();
});
$("undoSav").addEventListener("click",function(){
  var e=currentDepot(); if(!e)return;
  withUndo("Ajout du mois annulé",function(){applyOp(e,-1);state.ops=state.ops.filter(function(o){return o!==e})});
});
$("hAdd").addEventListener("click",function(){
  var had=!!currentDepot(), hit=ui.goalHit; $("addSav").click();
  if(ui.goalHit!==hit) return; // le toast « objectif atteint » a la priorité
  var n=streak().n;
  showToast(had?"Mois mis à jour":"Mois ajouté"+(n>1?" · "+n+" mois d'affilée":" à ton épargne"),null);
});
$("hRecapGo").addEventListener("click",function(){openRecap(+$("hRecap").dataset.y)});

document.querySelectorAll("#opKind button").forEach(function(b){
  b.addEventListener("click",function(){
    ui.opKind=b.dataset.k;
    document.querySelectorAll("#opKind button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});
  });
});
$("opMonth").value=monthKey();
$("opForm").addEventListener("submit",function(e){
  e.preventDefault();
  var a=num($("opAmt").value), m=$("opMonth").value||monthKey(), err=$("opErr");
  if(!a){err.textContent="Indique un montant.";return}
  if(!RE_M.test(m)){err.textContent="Mois invalide.";return}
  err.textContent="";
  var o={id:uid(),k:ui.opKind,m:m,c:$("opAcct").value,a:a};
  if(m===monthKey()&&isPay(curP())) o.pk=curP();
  if(ui.opKind==="retrait"){var bal=cashOf(o.c);if(a>bal){err.textContent="Retrait supérieur aux espèces disponibles ("+eur(bal)+").";return}}
  state.ops.push(o); applyOp(o,1); $("opAmt").value=""; setBalances(); renderOps(); refresh(); save();
  haptic(); showToast(ui.opKind==="retrait"?"Retrait enregistré":"Versement enregistré",null);
});
function opInfo(o){
  if(o.k==="depot") return {t:"Versement du mois",s:"Livret A "+sg(o.l)+" · PEA "+sg(o.p)+(o.t?" · CTO "+sg(o.t):""),v:o.l+o.p+o.t};
  var nm=acctLabel(o.c);
  return o.k==="versement"?{t:"Versement",s:nm,v:o.a}:{t:"Retrait",s:nm,v:-o.a};
}
function renderOps(){
  var box=$("opsList"); box.textContent="";
  var list=state.ops.map(function(o,i){return {o:o,i:i}}).sort(function(a,b){return a.o.m<b.o.m?1:a.o.m>b.o.m?-1:b.i-a.i});
  var shown=ui.showAllOps?list:list.slice(0,6);
  shown.forEach(function(x){
    var o=x.o, inf=opInfo(o);
    var when=o.pk?dShort(o.pk):monthShort(o.m);
    var b=el("button","opr"); b.type="button"; b.setAttribute("aria-label","Modifier : "+inf.t+" "+when);
    b.appendChild(el("span","m",when));
    var mid=el("span",""); mid.appendChild(el("div","t",inf.t)); mid.appendChild(el("div","s num",inf.s)); b.appendChild(mid);
    b.appendChild(el("span","v num "+(inf.v>=0?"pos":"neg"),sg(inf.v)));
    b.addEventListener("click",function(){openOpSheet(o)});
    box.appendChild(b);
  });
  if(!list.length) box.appendChild(el("p","empty","Aucun mouvement pour le moment."));
  var more=$("opsMore"); more.hidden=list.length<=6; more.textContent=ui.showAllOps?"Voir moins":"Voir tout ("+list.length+")";
}
$("opsMore").addEventListener("click",function(){ui.showAllOps=!ui.showAllOps;renderOps()});
function openOpSheet(o){
  openSheet(opInfo(o).t,function(body){
    var month=el("input"); month.type="month"; month.value=o.m;
    body.appendChild(field("Mois",month));
    var l,p,t,a,c;
    if(o.k==="depot"){
      l=amountInput(o.l,"Montant Livret A"); p=amountInput(o.p,"Montant PEA"); t=amountInput(o.t,"Montant compte-titres");
      body.appendChild(field("Livret A (€)",l)); body.appendChild(field("PEA (€)",p)); body.appendChild(field("Compte-titres (€)",t));
    }else{
      c=el("select"); [["livret","Livret A"],["pea","PEA"],["cto","Compte-titres"]].forEach(function(z){var op=el("option","",z[1]);op.value=z[0];if(o.c===z[0])op.selected=true;c.appendChild(op)});
      a=amountInput(o.a,"Montant");
      body.appendChild(field("Compte",c)); body.appendChild(field("Montant (€)",a));
    }
    var err=el("p","err"); err.setAttribute("role","alert"); body.appendChild(err);
    var btns=el("div","btns"), save1=el("button","sav-btn","Enregistrer"), del=el("button","sav-btn danger","Supprimer");
    save1.type="button"; del.type="button"; btns.appendChild(save1); btns.appendChild(del); body.appendChild(btns);
    var cancel=el("button","link","Fermer"); cancel.type="button"; cancel.addEventListener("click",closeSheet); body.appendChild(cancel);
    save1.addEventListener("click",function(){
      if(!RE_M.test(month.value)){err.textContent="Mois invalide.";return}
      var n;
      if(o.k==="depot")n={id:o.id,k:"depot",m:month.value,l:num(l.value),p:num(p.value),t:num(t.value)};
      else{n={id:o.id,k:o.k,m:month.value,c:c.value,a:num(a.value)};if(!n.a){err.textContent="Indique un montant.";return}}
      if(o.pk&&month.value===o.m) n.pk=o.pk;
      if(o.k==="depot"&&state.ops.some(function(z){return z!==o&&z.k==="depot"&&opP(z)===opP(n)})){err.textContent="Un versement du mois existe déjà pour ce mois.";return}
      applyOp(o,-1); applyOp(n,1);
      state.ops[state.ops.indexOf(o)]=n;
      closeSheet(); setBalances(); renderOps(); refresh(); save();
    });
    del.addEventListener("click",function(){
      closeSheet();
      withUndo("Mouvement supprimé",function(){applyOp(o,-1);state.ops=state.ops.filter(function(z){return z!==o})});
    });
  });
}

/* simulateur PEA */
function simulate(init,monthly,years,rate){
  var months=years*12, r=Math.pow(1+rate,1/12)-1, bal=init, i;
  for(i=0;i<months;i++) bal=bal*(1+r)+monthly;
  var verse=init+monthly*months, gains=bal-verse;
  return {brut:bal,verse:verse,gains:gains,net:years>=5?bal-Math.max(0,gains)*PS:null};
}
function renderSim(){
  var init=num($("simInit").value), monthly=num($("simMonth").value), years=Math.min(40,Math.max(1,Math.round(num($("simYears").value))||0));
  var pct=Math.min(30,num($("simRate").value));
  var out=$("simOut"); out.textContent="";
  document.querySelectorAll("#simPresets .chip").forEach(function(b){b.setAttribute("aria-pressed",+b.dataset.r===pct?"true":"false")});
  var r=simulate(init,monthly,years,pct/100);
  var st=el("div","stat good");
  st.appendChild(el("div","k",fmt.format(pct)+" % par an · "+years+(years>1?" ans":" an")));
  st.appendChild(el("div","v num",eur(r.net!==null?r.net:r.brut)));
  st.appendChild(el("div","n num",(r.net!==null?"Net après prélèvements sociaux · ":"Brut · ")+"versé "+eur(r.verse)+" · gains "+eur(r.net!==null?r.net-r.verse:r.gains)));
  out.appendChild(st);
}
["simInit","simMonth","simYears"].forEach(function(id){$(id).addEventListener("input",renderSim)});
$("simRate").addEventListener("input",function(){state.simRate=Math.min(30,num(this.value));save();renderSim()});
[3,5,7,10].forEach(function(p){
  var b=el("button","chip",p+" %"); b.type="button"; b.dataset.r=p; b.setAttribute("aria-pressed","false");
  b.addEventListener("click",function(){$("simRate").value=fmt.format(p);state.simRate=p;save();renderSim()});
  $("simPresets").appendChild(b);
});

/* ===== réglages ===== */
function renderSettings(){
  document.querySelectorAll("#themeSeg button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.t===state.theme?"true":"false")});
  renderDesigns();
  var row=$("accentRow"); row.textContent="";
  var names={green:"Vert",blue:"Bleu",orange:"Orange",rose:"Rose",slate:"Ardoise"};
  ACCENTS.forEach(function(a){
    var b=el("button"); b.type="button"; b.style.background=ACCENT_HEX[a]; b.setAttribute("aria-label",names[a]); b.setAttribute("aria-pressed",a===state.accent?"true":"false");
    b.addEventListener("click",function(){state.accent=a;applyTheme();save();renderSettings();refresh()});
    row.appendChild(b);
  });
}
/* Version de l'appli : une carte par version de DESIGNS, avec un petit aperçu */
function renderDesigns(){
  var box=$("designList"); box.textContent="";
  DESIGNS.forEach(function(d){
    var on=d.id===state.design, b=el("button","dsg"); b.type="button";
    b.setAttribute("role","radio"); b.setAttribute("aria-checked",on?"true":"false"); b.setAttribute("aria-label","Version "+d.n+" : "+d.d);
    var pv=el("span","pv"); pv.style.background=d.bg;
    var l1=el("i","l1"); l1.style.background=d.fg; var l2=el("i","l2"); l2.style.background=d.fg; var l3=el("i","l3"); l3.style.background=d.ac;
    pv.appendChild(l1); pv.appendChild(l2); pv.appendChild(l3); b.appendChild(pv);
    var tx=el("span","tx"); tx.appendChild(el("b","",d.n)); tx.appendChild(el("span","",d.d)); b.appendChild(tx);
    b.appendChild(el("span","ck",on?"Active":"Choisir"));
    b.addEventListener("click",function(){
      if(state.design===d.id) return;
      state.design=d.id; applyTheme(); save(); renderSettings(); refresh(); haptic();
      showToast("Version « "+d.n+" » activée",null);
    });
    box.appendChild(b);
  });
}
document.querySelectorAll("#themeSeg button").forEach(function(b){
  b.addEventListener("click",function(){state.theme=b.dataset.t;applyTheme();save();renderSettings()});
});
$("theme").addEventListener("click",function(){state.theme=effTheme()==="dark"?"light":"dark";applyTheme();save();renderSettings()});
$("rateIn").addEventListener("input",function(){state.rate=Math.min(20,num(this.value));save();renderProj()});

/* sauvegarde */
function exportText(){return JSON.stringify({app:"budget-mensuel",v:2,date:todayISO(),data:state},null,2)}
function backMsg(ok,m){$("backMsg").textContent=ok?m:"";$("backErr").textContent=ok?"":m}
$("expCopy").addEventListener("click",function(){
  var t=exportText(), box=$("expBox"); box.value=t; box.hidden=false;
  var done=function(){backMsg(true,"Données copiées. Colle-les dans une note ou un message à toi-même.")};
  var fail=function(){box.focus();box.select();backMsg(true,"Sélectionne le texte ci-dessous et copie-le.")};
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,fail)} else fail() }catch(e){fail()}
});
$("expFile").addEventListener("click",function(){
  try{
    // sur iPhone : menu de partage (Enregistrer dans Fichiers, AirDrop…)
    var file=null; try{file=new File([exportText()],"budget-"+todayISO()+".json",{type:"application/json"})}catch(e2){}
    if(file&&matchMedia("(pointer: coarse)").matches&&navigator.canShare&&navigator.canShare({files:[file]})){
      navigator.share({files:[file]}).then(function(){backMsg(true,"Sauvegarde partagée.")},function(e3){if(e3&&e3.name!=="AbortError")backMsg(false,"Partage impossible. Utilise « Copier ».")});
      return;
    }
    var blob=new Blob([exportText()],{type:"application/json"}), url=URL.createObjectURL(blob);
    var a=document.createElement("a"); a.href=url; a.download="budget-"+todayISO()+".json"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(url)},2000);
    backMsg(true,"Fichier créé.");
  }catch(e){backMsg(false,"Impossible de créer le fichier. Utilise « Copier ».")}
});
$("impFile").addEventListener("change",function(){
  var f=this.files&&this.files[0]; if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){$("impBox").value=String(rd.result||"");backMsg(true,"Fichier chargé. Appuie sur « Importer ».")};
  rd.onerror=function(){backMsg(false,"Fichier illisible.")};
  rd.readAsText(f); this.value="";
});
$("impGo").addEventListener("click",function(){
  var ns;
  try{var p=JSON.parse($("impBox").value); ns=sanitize((p&&p.data)||p)}catch(e){backMsg(false,"Ces données sont illisibles ou incomplètes.");return}
  askConfirm("Restaurer cette sauvegarde ?","Elle remplace toutes les données actuelles de l'appli.","Restaurer",false,function(){
    ns.mig=false; if(!ns.name)ns.name=state.name; if(!ns.mode)ns.mode=state.mode; ns.tour=ns.tour||state.tour;
    state=ns; renderAll(); save(); if(state.mode==="simple")show("reglages"); $("impBox").value=""; backMsg(true,"Données importées.");
  });
});
$("wipe").addEventListener("click",function(){
  askConfirm("Tout effacer ?","Cette action est définitive. Pense à exporter une sauvegarde avant.","Tout effacer",true,function(){
    try{localStorage.removeItem(KEY)}catch(e){}
    state=sanitize(makeDefault()); renderAll(); show("home"); setTimeout(maybeOnboard,250);
  });
});
$("migrateGo").addEventListener("click",function(){
  try{
    var ns=sanitize(JSON.parse(v1Raw)); ns.mig=false; ns.theme=state.theme; ns.accent=state.accent; ns.name=state.name; ns.mode=state.mode;
    state=ns; renderAll(); showToast("Données de la V1 reprises",null);
  }catch(e){showToast("Impossible de lire les données de la V1",null)}
});
(function(){
  var b=xbtn("Ignorer",function(){state.mig=false;save();$("migrate").hidden=true});
  b.style.color="var(--accent)"; $("migrate").appendChild(b);
})();

/* ===== catégories fixes ===== */
$("newCat").addEventListener("submit",function(e){
  e.preventDefault();
  var name=$("catName").value.trim().slice(0,30), err=$("catErr");
  if(!name) return;
  if(state.cats.some(function(k){return k.toLowerCase()===name.toLowerCase()})){err.textContent="Cette catégorie existe déjà.";return}
  if(state.cats.length>=20){err.textContent="20 catégories au maximum.";return}
  err.textContent=""; state.cats.push(name); $("catName").value="";
  renderRows(); updateTotals();
  var g=$("groups").querySelector('[data-cat="'+name.replace(/(["\\])/g,"\\$1")+'"]');
  if(g){g.scrollIntoView({block:"center",behavior:"smooth"});var b=g.querySelector(".add");if(b)b.focus({preventScroll:true})}
});
$("catName").addEventListener("input",function(){$("catErr").textContent=""});

/* ===== navigation ===== */
var VIEWS={home:"vHome",fixes:"vFixes",epargne:"vEpargne",bourse:"vBourse",reglages:"vReglages"};
function show(v){
  if(!VIEWS[v])v="home";
  Object.keys(VIEWS).forEach(function(k){
    var n=$(VIEWS[k]), on=k===v;
    if(on&&n.hidden){n.hidden=false;n.style.animation="none";void n.offsetWidth;n.style.animation=""}
    else n.hidden=!on;
  });
  document.querySelectorAll(".tabs button").forEach(function(b){b.setAttribute("aria-current",b.dataset.view===v?"page":"false")});
  try{history.replaceState(null,"",v==="home"?location.pathname+location.search:"#"+v)}catch(e){}
  window.scrollTo(0,0);
}
document.querySelectorAll(".tabs button").forEach(function(b){b.addEventListener("click",function(){show(b.dataset.view)})});
$("goExp").addEventListener("click",function(){show("fixes")});
$("goSav").addEventListener("click",function(){show("epargne")});
$("fixBack").addEventListener("click",function(){show("home")});
$("goGoals").addEventListener("click",function(){show("epargne");setTimeout(function(){$("goals").scrollIntoView({behavior:"smooth",block:"center"})},50)});
$("extrasBtn").addEventListener("click",openExtrasSheet);

/* ===== salaire ===== */
var sal=$("salary");
function fit(){sal.style.width=Math.max(2,sal.value.replace(/\s/g,"").length*0.92+0.6)+"ch"}
sal.addEventListener("input",function(){state.salary=num(sal.value);fit();updateTotals()});

/* ===== rendu global ===== */
function renderAll(){
  applyTheme();
  sal.value=state.salary?fmt.format(state.salary):""; fit();
  $("rateIn").value=fmt.format(state.rate);
  renderRows(); renderOps(); renderSettings(); setBalances();
  updateTotals(); renderSim();
}

/* ===== démarrage ===== */
drag($("dot1"),1); drag($("dot2"),2); drag($("dot3"),3);
document.addEventListener("visibilitychange",function(){
  if(!document.hidden) refresh();
});
$("simInit").value=fmt.format(r2(peaTotal()));
$("simMonth").value=fmt.format(Math.max(0,planPea())); $("simYears").value="10"; $("simRate").value=fmt.format(state.simRate);
renderAll();
show(location.hash.slice(1));
setTimeout(function(){maybeOnboard()},$("splash")?2100:0);
setTimeout(function(){var s=$("splash");if(s)s.remove()},2300);
if("serviceWorker" in navigator && location.protocol.indexOf("http")===0){
  navigator.serviceWorker.register("sw.js").catch(function(){});
}
