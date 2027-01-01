"use strict";
/* ===== tuto guidé : un élément de l'écran est éclairé à la fois =====
   startTour([{t:sélecteur, h:titre, p:texte}], fin) ; les étapes dont l'élément n'est pas visible sont sautées. */
function startTour(steps,end){
  if($("tour")) return;
  function seen(s){var n=document.querySelector(s.t);return n&&n.getClientRects().length>0}
  steps=steps.filter(seen); if(!steps.length){end();return}
  var w=el("div"); w.id="tour";
  var hole=el("div","tr-hole"), box=el("div","tr-box"), i=0;
  box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true"); box.setAttribute("aria-labelledby","trT"); box.setAttribute("aria-describedby","trP");
  var h=el("h3"); h.id="trT"; var p=el("p"); p.id="trP";
  var foot=el("div","tr-foot"), n=el("span","num"), skip=el("button","tr-skip","Passer"), next=el("button","tr-next"); skip.type=next.type="button";
  foot.appendChild(n); foot.appendChild(skip); foot.appendChild(next);
  box.appendChild(h); box.appendChild(p); box.appendChild(foot); w.appendChild(hole); w.appendChild(box); document.body.appendChild(w);
  function fixed(x){for(;x&&x!==document.body;x=x.parentElement)if(getComputedStyle(x).position==="fixed")return true;return false}
  function place(scroll){
    var t=document.querySelector(steps[i].t), vh=window.innerHeight, r=t.getBoundingClientRect(), bh=box.offsetHeight;
    if(scroll&&!fixed(t)){window.scrollTo(0,Math.max(0,window.scrollY+r.top-Math.max(70,(vh-r.height-bh)/2)));r=t.getBoundingClientRect()}
    var top=r.top-8, ht=r.height+16;
    hole.style.cssText="top:"+top+"px;left:"+(r.left-8)+"px;width:"+(r.width+16)+"px;height:"+ht+"px";
    var y=top+ht+12; if(y+bh>vh-16) y=top-bh-12;
    if(y<12) y=vh-bh-24; // élément plus haut que l'écran : la bulle passe devant
    box.style.top=y+"px";
  }
  function draw(){h.textContent=steps[i].h;p.textContent=steps[i].p;n.textContent=(i+1)+" sur "+steps.length;
    var last=i===steps.length-1; next.textContent=last?"C'est compris":"Suivant"; skip.hidden=last; place(true); next.focus({preventScroll:true})}
  function re(){place(false)}
  function key(e){if(e.key==="Escape")close();else if(e.key==="Tab"){e.preventDefault();(document.activeElement===next&&!skip.hidden?skip:next).focus()}}
  function close(){window.removeEventListener("resize",re);document.removeEventListener("keydown",key,true);w.remove();window.scrollTo(0,0);end()}
  next.addEventListener("click",function(){haptic();if(i<steps.length-1){i++;draw()}else close()});
  skip.addEventListener("click",close);
  w.addEventListener("touchmove",function(e){if(e.cancelable)e.preventDefault()},{passive:false});
  w.addEventListener("wheel",function(e){e.preventDefault()},{passive:false});
  window.addEventListener("resize",re); document.addEventListener("keydown",key,true);
  draw();
}
