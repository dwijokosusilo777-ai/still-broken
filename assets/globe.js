/* StillProblem globe atlas — opening interface.
   Data comes from the same data/problems.json as the board. Nothing invented. */
(function(){
"use strict";
var home=document.getElementById('globe-home');if(!home)return;
var stage=document.getElementById('globe-stage'),preview=document.getElementById('globe-preview');
var DATA=[],cards=[],rotY=.4,rotX=-.18,zoom=1,filter='all',drag=null,selectedId=null;
function hidePreview(){preview.classList.remove('show');selectedId=null;cards.forEach(function(c){c.el.classList.remove('selected')})}
var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var paused=reduced;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function voteLine(d){
 var mine=null;
 try{var v=JSON.parse(localStorage.getItem('sb-votes-v2')||'null');
  if(v&&typeof v==='object')mine=v[d.id];
  else{var old=JSON.parse(localStorage.getItem('sb-votes-v1')||'{}');if(old[d.id])mine='agree'}
 }catch(e){}
 var agree=d.votesAgree+(mine==='agree'?1:0),disagree=d.votesDisagree+(mine==='disagree'?1:0),total=agree+disagree;
 var pct=total?Math.round(agree/total*100):0;
 return '<div class="vote-mini"><span class="va">'+pct+'% agree</span><span class="vd">'+(total?100-pct:0)+'% disagree</span></div>'+
  '<div class="vote-mini-bar" aria-hidden="true"><span style="width:'+pct+'%"></span><i style="width:'+(total?100-pct:0)+'%"></i></div>'+
  '<div class="vote-mini-meta">'+(total?agree+' agree · '+disagree+' disagree · '+total+' voter'+(total===1?'':'s')+' shown':'No votes yet · 0 voters shown')+' (public recorded + your browser)</div>';
}
function show(d,e,pin){
  selectedId=d.id;
  cards.forEach(function(c){c.el.classList.toggle('selected',c.d.id===d.id)});
  preview.innerHTML='<button type="button" class="close" aria-label="Close preview">×</button><div class="num">N° '+String(d.n).padStart(2,'0')+' · '+esc(d.country.toUpperCase())+' · '+d.count+' PROBLEM'+(d.count>1?'S':'')+'</div>'+
   '<h2>'+esc(d.title)+'</h2><p>'+esc(d.who)+'</p>'+
   '<span class="badge '+(d.has?'has':'open')+'">'+(d.has?'✓ Already solving this'+(d.service?': '+esc(d.service):''):'● Open gap — nobody mapped yet')+'</span>'+voteLine(d)+
   '<a class="open-board" href="#notice-'+esc(d.id)+'">Open on the board ↓</a>'+
   (window.SEO_LINKS&&SEO_LINKS[d.id]?'<a class="open-board" href="'+SEO_LINKS[d.id]+'">Problem page →</a>':'');
  preview.classList.add('show');
  var r=home.getBoundingClientRect();
  if(r.width>760){
    var pw=preview.offsetWidth||340,ph=preview.offsetHeight||260;
    var x=Math.min(r.width-pw-16,Math.max(16,((e&&e.clientX?e.clientX:r.left+r.width/2)-r.left)+18));
    var y=Math.min(r.height-ph-16,Math.max(76,((e&&e.clientY?e.clientY:r.top+r.height/2)-r.top)-30));
    preview.style.left=x+'px';preview.style.top=y+'px';
  }
  if(pin){clearTimeout(show.t);show.t=setTimeout(hidePreview,9000)}
}
function frame(){
  if(!paused&&!drag)rotY+=.0016;
  var w=home.clientWidth,h=home.clientHeight,cx=w/2,cy=h/2+8,R=Math.min(w,h)*.36*zoom;
  var sy=Math.sin(rotY),cyaw=Math.cos(rotY),sx=Math.sin(rotX),cxr=Math.cos(rotX);
  for(var i=0;i<cards.length;i++){var c=cards[i];
    var x=c.x*cyaw+c.z*sy,z=-c.x*sy+c.z*cyaw,y=c.y;
    var y2=y*cxr-z*sx,z2=y*sx+z*cxr;
    var s=.72+z2*.38,px=cx+x*R,py=cy+y2*R*.92;
    c.el.style.transform='translate('+(px-59)+'px,'+(py-37)+'px) scale('+s+') rotate('+(x*-7)+'deg)';
    var sel=c.d.id===selectedId;
    c.el.style.opacity=sel?1:(z2<-.55?0:(.28+(z2+1)*.36));
    c.el.style.zIndex=sel?500:Math.round((z2+1)*100);
    c.el.style.pointerEvents=z2>-.15?'auto':'none';
    c.el.classList.toggle('dim',filter!=='all'&&((filter==='has')!==c.d.has));
  }
  requestAnimationFrame(frame);
}
function build(problems){
  var counts={};problems.forEach(function(p){counts[p.country]=(counts[p.country]||0)+1});
  DATA=problems.map(function(p,i){
    var svc=(p.existing_solutions&&p.existing_solutions[0])?p.existing_solutions[0].name:'';
    return{n:i+1,id:p.id,title:p.title,country:p.country,count:counts[p.country],category:p.category,who:p.who,has:!!svc,service:svc,votesAgree:Math.max(0,typeof p.votes_agree==='number'?p.votes_agree:(p.votes||0)),votesDisagree:Math.max(0,typeof p.votes_disagree==='number'?p.votes_disagree:0)};
  });
  cards=DATA.map(function(d,i){
    var el=document.createElement('button');el.type='button';el.className='globe-card'+(d.has?' has':'');
    el.setAttribute('aria-label',d.country+': '+d.title);
    el.innerHTML='<b>'+esc(d.country)+'</b><span>'+d.count+' problem'+(d.count>1?'s':'')+' · '+esc(d.category)+'</span><i></i>';
    el.addEventListener('mouseenter',function(e){show(d,e)});
    el.addEventListener('click',function(e){show(d,e,true)});
    stage.appendChild(el);
    var phi=Math.acos(1-2*(i+.5)/DATA.length),theta=Math.PI*(1+Math.sqrt(5))*i;
    return{d:d,el:el,x:Math.sin(phi)*Math.cos(theta),y:Math.cos(phi),z:Math.sin(phi)*Math.sin(theta)};
  });
  frame();
}
fetch('data/problems.json').then(function(r){return r.json()}).then(function(j){build(j.problems||[])})
 .catch(function(){var f=document.getElementById('globe-fallback');if(f)f.style.display='block';frame()});

stage.addEventListener('pointerdown',function(e){if(e.target.closest('.globe-card'))return;drag={x:e.clientX,y:e.clientY};try{stage.setPointerCapture(e.pointerId)}catch(err){}});
stage.addEventListener('pointermove',function(e){if(!drag)return;rotY+=(e.clientX-drag.x)*.006;rotX=Math.max(-1.1,Math.min(1.1,rotX+(e.clientY-drag.y)*.004));drag={x:e.clientX,y:e.clientY}});
stage.addEventListener('pointerup',function(){drag=null});
stage.addEventListener('pointercancel',function(){drag=null});
home.addEventListener('wheel',function(e){e.preventDefault();zoom=Math.max(.55,Math.min(1.8,zoom-e.deltaY*.001))},{passive:false});
var pinch=0;
stage.addEventListener('touchmove',function(e){if(e.touches.length===2){var d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinch)zoom=Math.max(.55,Math.min(1.8,zoom+(d-pinch)*.004));pinch=d}},{passive:true});
stage.addEventListener('touchend',function(){pinch=0});

document.querySelectorAll('#globe-toggle button').forEach(function(b){b.addEventListener('click',function(){
  document.querySelectorAll('#globe-toggle button').forEach(function(x){x.classList.remove('on')});
  b.classList.add('on');filter=b.dataset.f;})});
document.getElementById('globe-shuffle').addEventListener('click',function(){
  if(!DATA.length)return;var d=DATA[Math.floor(Math.random()*DATA.length)];rotY+=2.4;
  var r=home.getBoundingClientRect();show(d,{clientX:r.left+r.width/2-170,clientY:r.top+r.height/2},true);});
var pauseBtn=document.getElementById('globe-pause');
if(reduced)pauseBtn.textContent='▶';
pauseBtn.addEventListener('click',function(){paused=!paused;pauseBtn.textContent=paused?'▶':'Ⅱ'});
document.getElementById('globe-full').addEventListener('click',function(){
  if(document.fullscreenElement)document.exitFullscreen();else if(home.requestFullscreen)home.requestFullscreen();});
document.getElementById('globe-zin').addEventListener('click',function(){zoom=Math.min(1.8,zoom+.15)});
document.getElementById('globe-zout').addEventListener('click',function(){zoom=Math.max(.55,zoom-.15)});
var sb=document.getElementById('globe-searchbox'),q=document.getElementById('globe-q');
document.getElementById('globe-search-btn').addEventListener('click',function(){
  sb.style.display=sb.style.display==='block'?'none':'block';if(sb.style.display==='block')q.focus();});
document.getElementById('globe-filter-btn').addEventListener('click',function(){
  var t=document.getElementById('globe-toggle');
  if(getComputedStyle(t).display==='none'){filter=filter==='all'?'open':(filter==='open'?'has':'all');
    document.querySelectorAll('#globe-toggle button').forEach(function(x){x.classList.toggle('on',x.dataset.f===filter)});}
});
q.addEventListener('input',function(){var v=q.value.toLowerCase();if(!v)return;
  var d=DATA.find(function(x){return (x.country+' '+x.title+' '+x.category).toLowerCase().indexOf(v)>-1});
  if(d){var r=home.getBoundingClientRect();show(d,{clientX:r.left+r.width/2-170,clientY:r.top+120},true)}});
document.getElementById('globe-board-btn').addEventListener('click',function(){
  var b=document.getElementById('noticeboard');if(b)b.scrollIntoView({behavior:reduced?'auto':'smooth'});});
document.getElementById('globe-globe-btn').addEventListener('click',function(){
  home.scrollIntoView({behavior:reduced?'auto':'smooth'});});
preview.addEventListener('click',function(e){if(e.target.closest('.close')||e.target.closest('.open-board')){clearTimeout(show.t);hidePreview()}});
document.addEventListener('keydown',function(e){if(e.key==='Escape')hidePreview()});
})();
