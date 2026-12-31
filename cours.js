"use strict";
/* ===== cours sans clé : fichier préparé par le dépôt GitHub (voir .github/cours.mjs) =====
   L'appli télécharge toute la liste : rien n'indique quelles lignes tu détiens. */
var COURS_URL="https://raw.githubusercontent.com/7nz00/Budget/cours/cours.json";
/* i = code ISIN, m = place de cotation, a = compte habituel */
var CATALOG=[
  {k:"ESE",n:"BNP Easy S&P 500",g:"S&P 500",i:"FR0011550185",m:"XPAR",a:"pea"},
  {k:"PSP5",n:"Amundi PEA S&P 500",g:"S&P 500",i:"FR0011871128",m:"XPAR",a:"pea"},
  {k:"SPEA",n:"iShares S&P 500 Swap PEA",g:"S&P 500",i:"IE000DQLYVB9",m:"XPAR",a:"pea"},
  {k:"PE500",n:"Amundi PEA S&P 500 Screened",g:"S&P 500",i:"FR0013412285",m:"XPAR",a:"pea"},
  {k:"ETZ",n:"BNP Easy Stoxx Europe 600",g:"Stoxx 600",i:"FR0011550193",m:"XPAR",a:"pea"},
  {k:"DCAM",n:"Amundi PEA Monde",g:"Monde",i:"FR001400U5Q4",m:"XPAR",a:"pea"},
  {k:"MPEA",n:"iShares Émergents PEA",g:"Émergents",i:"IE000K49GS28",m:"XPAR",a:"pea"},
  {k:"PAEEM",n:"Amundi PEA Émergents",g:"Émergents",i:"FR0013412020",m:"XPAR",a:"pea"},
  {k:"NVDA",n:"Nvidia",g:"Nvidia",i:"US67066G1040",m:"XNGS",a:"cto"}
];
var US_MIC=["","XNGS","XNAS","XNMS","XNYS"], US_CODES=["NVDA","AAPL","MSFT","GOOGL","AMZN","TSLA","META"], FR_CODES=["ESE","PSP5","SPEA","PE500","ETZ","DCAM","WPEA","CW8","EWLD","PUST","PAEEM","MPEA"];
/* Code du fichier de cours pour une ligne, ou "". Un même code peut exister à Paris et à New York (ESE) :
   sans place de cotation connue, un code parisien n'est accepté que sur un PEA. */
function coursCode(l){
  var tk=String(l.tk||"").toUpperCase().replace(/\.PA$/,""), c=CATALOG.filter(function(x){return x.i===tk})[0];
  if(c) return c.k;
  if(US_CODES.indexOf(tk)>-1) return US_MIC.indexOf(l.mic||"")>-1?tk:"";
  if(FR_CODES.indexOf(tk)>-1) return l.mic==="XPAR"||(!l.mic&&(l.c==="pea"||/\.PA$/i.test(l.tk)))?tk:"";
  return "";
}
/* Renvoie {CODE:{eur,d}} : seulement des valeurs vérifiées. */
function loadCours(){
  return fetch(COURS_URL,{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()}).then(function(j){
    var out={}, src=j&&j.cours||{};
    Object.keys(src).forEach(function(k){var q=src[k];if(q&&typeof q.eur==="number"&&isFinite(q.eur)&&q.eur>0&&RE_D.test(q.d))out[k]={eur:q.eur,d:q.d}});
    return out;
  });
}
/* Choix rapide d'un ETF ou d'une action du catalogue */
function catalogPicker(onPick){
  var w=el("div","chips cat-pick"); w.setAttribute("role","group"); w.setAttribute("aria-label","Choix rapide, cours automatique");
  CATALOG.forEach(function(c){
    var b=el("button","chip",c.g===c.n?c.n:c.g+" · "+c.k); b.type="button"; b.setAttribute("aria-pressed","false"); b.setAttribute("aria-label",c.n+" "+c.i);
    b.addEventListener("click",function(){w.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});info.textContent=c.n+" · ISIN "+c.i+(c.a==="pea"?" · vérifie que c'est bien celui affiché chez ton courtier.":"");onPick(c)});
    w.appendChild(b);
  });
  var info=el("p","hint num"), box=el("div",""); info.style.margin="6px 0 0"; box.appendChild(w); box.appendChild(info); return box;
}

/* Code à coller dans le widget de l'iPhone (100 caractères au plus) :
   A: Livret A · P: espèces du PEA · C: espèces du compte-titres · CODE:parts@prix de revient · Z:valeur@coût des lignes sans cours */
function widgetCode(){
  var h=holdings(), n=function(v,d){return String(+(+v).toFixed(d))}, z=[0,0], L=[], by={};
  state.pf.lines.forEach(function(l){
    var x=h[l.id], k=coursCode(l); if(!(x.q>0)) return;
    if(!k){z[0]+=x.val;z[1]+=x.cost;return}
    if(!by[k]){by[k]={k:k,q:0,cost:0,val:0};L.push(by[k])}
    by[k].q+=x.q; by[k].cost+=x.cost; by[k].val+=x.val;
  });
  L.sort(function(a,b){return b.val-a.val});
  function make(){
    var p=["A:"+n(state.livret,0),"P:"+n(peaTotal()-sumVal("pea",h),0),"C:"+n(ctoTotal()-sumVal("cto",h),0)].filter(function(s){return !/:-?0$/.test(s)});
    L.forEach(function(x){p.push(x.k+":"+n(x.q,3)+"@"+n(x.cost/x.q,2))});
    if(z[0]>0) p.push("Z:"+n(z[0],0)+"@"+n(z[1],0));
    return p.join(" ");
  }
  var s=make(); while(s.length>100&&L.length){var o=L.pop();z[0]+=o.val;z[1]+=o.cost;s=make()}
  return s;
}
function sumVal(c,h){return state.pf.lines.reduce(function(s,l){return s+(l.c===c?h[l.id].val:0)},0)}
$("wgCopy").addEventListener("click",function(){
  var s=widgetCode(), m=$("wgMsg"); if(!s){m.textContent="Ajoute d'abord un solde ou une position.";return}
  var show2=function(){$("wgCode").textContent=s;$("wgCode").hidden=false};
  navigator.clipboard.writeText(s).then(function(){m.textContent="Code copié. Colle-le dans le widget.";show2()},function(){m.textContent="Copie ce code :";show2()});
});
