"use strict";
/* ===== comportement d'appli : zoom, clavier, feuilles, onglets, mises à jour ===== */
(function(){
  var root=document.documentElement, sheet=$("sheet"), panel=sheet.querySelector(".panel");
  var TOUCH=!!(window.matchMedia&&matchMedia("(pointer: coarse)").matches);

  /* zoom : pincement et double toucher */
  ["gesturestart","gesturechange","gestureend"].forEach(function(k){document.addEventListener(k,function(e){e.preventDefault()},{passive:false})});
  document.addEventListener("touchmove",function(e){if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
  document.addEventListener("dblclick",function(e){e.preventDefault()},{passive:false});
  document.addEventListener("touchstart",function(){},{passive:true}); // active l'état « pressé » des boutons sur iPhone

  /* clavier */
  var kbT=0;
  function typing(n){return n&&(n.tagName==="TEXTAREA"||(n.tagName==="INPUT"&&!/^(checkbox|radio|file|date|month|button)$/.test(n.type)))}
  document.addEventListener("focusin",function(e){if(TOUCH&&typing(e.target)){clearTimeout(kbT);root.classList.add("kb")}});
  document.addEventListener("focusout",function(){clearTimeout(kbT);kbT=setTimeout(function(){
    if(typing(document.activeElement)) return;
    root.classList.remove("kb");
    if(TOUCH) window.scrollTo(0,window.scrollY); // remet la page d'aplomb après la fermeture du clavier
  },80)});
  document.addEventListener("keydown",function(e){var t=e.target;if(e.key==="Enter"&&t.tagName==="INPUT"&&!t.form&&!e.defaultPrevented)t.blur()});
  // toucher à côté d'un champ ferme le clavier
  document.addEventListener("touchend",function(e){var a=document.activeElement;if(typing(a)&&!e.target.closest("input,select,textarea,button,label,a"))a.blur()},{passive:true});

  /* feuilles du bas */
  var outT=0, baseOpen=openSheet;
  function finish(){clearTimeout(outT);outT=0;sheet.classList.remove("out","fade");panel.style.transform="";panel.style.transition="";sheet.hidden=true;root.classList.remove("sheet-on")}
  openSheet=function(title,build){
    var was=!sheet.hidden&&!outT;
    if(outT) finish();
    baseOpen(title,build);
    root.classList.add("sheet-on"); panel.scrollTop=0; panel.style.transform="";
    if(!was) sheet.classList.add("fade");
    // le clavier ne s'ouvre pas tout seul
    if(TOUCH&&document.activeElement&&sheet.contains(document.activeElement)) document.activeElement.blur();
  };
  closeSheet=function(){
    if(sheet.hidden||outT) return;
    if(document.activeElement&&sheet.contains(document.activeElement)) document.activeElement.blur();
    sheet.classList.remove("fade"); sheet.classList.add("out");
    outT=setTimeout(finish,REDUCE?0:200);
  };
  var y0=0,x0=0,t0=0,dy=0,mode=0; // 0 : indécis, 1 : on tire la feuille, 2 : défilement normal
  panel.addEventListener("touchstart",function(e){
    mode=e.touches.length>1||e.target.closest("input,textarea,select,.scrub,.gauge")?2:0;
    y0=e.touches[0].clientY; x0=e.touches[0].clientX; t0=Date.now(); dy=0;
  },{passive:true});
  panel.addEventListener("touchmove",function(e){
    if(mode===2) return;
    var d=e.touches[0].clientY-y0, dx=Math.abs(e.touches[0].clientX-x0);
    if(!mode&&d>0&&d>dx&&panel.scrollTop<=0&&e.cancelable) e.preventDefault(); // sinon l'iPhone prend la main pour défiler
    if(!mode){if(Math.abs(d)<6&&dx<6)return;mode=d>0&&d>dx&&panel.scrollTop<=0?1:2;if(mode===2)return;y0+=6;panel.style.transition="none";panel.style.animation="none"}
    dy=Math.max(0,e.touches[0].clientY-y0); if(e.cancelable)e.preventDefault();
    panel.style.transform="translateY("+dy+"px)";
  },{passive:false});
  function drop(){
    if(mode!==1) return; mode=0;
    var fast=dy/Math.max(1,Date.now()-t0)>.55;
    if(dy>120||(fast&&dy>30)){closeSheet();return}
    panel.style.transition="transform .22s cubic-bezier(.2,.8,.2,1)"; panel.style.transform="";
  }
  panel.addEventListener("touchend",drop); panel.addEventListener("touchcancel",drop);

  /* onglets : chaque écran garde sa position, et retoucher l'onglet actif remonte en haut */
  var pos={}, nav=document.querySelector(".tabs"), baseShow=show;
  function current(){var k;for(k in VIEWS)if(!$(VIEWS[k]).hidden)return k;return "home"}
  show=function(v){pos[current()]=window.scrollY;baseShow(v)};
  var from="",wasY=0;
  nav.addEventListener("click",function(){from=current();wasY=window.scrollY},true);
  nav.addEventListener("click",function(e){
    var b=e.target.closest("button"); if(!b) return;
    var v=b.dataset.view;
    if(v===from){window.scrollTo(0,wasY);window.scrollTo({top:0,behavior:REDUCE?"auto":"smooth"})}
    else window.scrollTo(0,pos[v]||0);
  });

  /* mises à jour : la nouvelle version s'installe seule, sans devoir fermer l'appli deux fois */
  if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0){
    var had=!!navigator.serviceWorker.controller, ready=false, started=Date.now();
    var idle=function(){return sheet.hidden&&!typing(document.activeElement)};
    navigator.serviceWorker.addEventListener("controllerchange",function(){
      if(!had){had=true;return}
      ready=true;
      if(document.hidden||(Date.now()-started<8000&&idle())) location.reload();
    });
    document.addEventListener("visibilitychange",function(){
      if(document.hidden){if(ready&&idle())location.reload();return}
      navigator.serviceWorker.getRegistration().then(function(r){if(r)r.update().catch(function(){})}).catch(function(){});
    });
  }
})();

/* question posée dans l'appli, à la place de la fenêtre du navigateur */
function askConfirm(title,text,okLabel,danger,fn){
  openSheet(title,function(body){
    body.appendChild(el("p","ask",text));
    var w=el("div","btns"), no=el("button","sav-btn ghost","Annuler"), ok=el("button","sav-btn"+(danger?" danger":""),okLabel);
    no.type=ok.type="button"; w.appendChild(no); w.appendChild(ok); body.appendChild(w);
    no.addEventListener("click",function(){closeSheet()}); ok.addEventListener("click",function(){closeSheet();fn()});
  });
}
