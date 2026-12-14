/* Still Broken — one problem, its solutions.
   Deliberately NOT a spider web. One question per view: "this problem —
   what are its solutions?" The chosen problem sits in the middle, its
   solutions circle it, and the same problem in other countries sits on
   the outer ring. At most two kinds of node are ever on screen (problems
   and solutions); country, category and handler live in the words on the
   cards and in the story panel, never as extra dots. Red has exactly one
   meaning: no solution yet. Everything else is ink on paper.
   Pure canvas, no library, no backend. Data: data/problems.json
   (or window.PROBLEMS when inlined, e.g. preview.html). */
(function(){
'use strict';
var canvas=document.getElementById('graph'); if(!canvas)return;
var ctx=canvas.getContext('2d');
var panel=document.getElementById('panel');
var listEl=document.getElementById('problem-list');
var COL={ink:'#f2f4f7',red:'#f4c542',paper:'#070707',card:'#15171c',soft:'#c9ced6'};
var HANDLER_WORD={Government:'Government',Private:'A business',Community:'Community'};
function esc(s){return String(s||'').replace(/[&<>\"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function trunc(s,n){s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s}
function solCount(p){return (p.solutions||[]).length}
function isOpportunity(p){return !solCount(p)&&!!(p.business_idea&&p.business_idea.gap)}

var problems=[],byId={};
var currentId=null;          // the problem in the middle
var pickedSolution=-1;       // index into current problem's solutions, or -1
var showRelated=true;
var listMode='all';          // 'all' | 'opp'
var listCountry='',listQ='';
var cards=[];                // clickable cards on the canvas, rebuilt per view
var hoverCard=null;

function relatedOf(p){
  var seen={},out=[];
  (p.related_problems||[]).forEach(function(id){if(byId[id]&&!seen[id]){seen[id]=1;out.push(byId[id])}});
  (p.solutions||[]).forEach(function(s){
    if(!s.based_on)return;var id=s.based_on.split('#')[0];
    if(byId[id]&&!seen[id]){seen[id]=1;out.push(byId[id])}});
  return out;
}
function locText(p){return [p.area,p.city,p.country].filter(Boolean).join(', ')}

/* ---------- the mind-map layout: centre, inner ring, outer ring ---------- */
function layout(){
  var p=byId[currentId]; if(!p)return;
  var W=canvas._w||800,H=canvas._h||600;
  var cx=W/2,cy=H/2;
  var cardW=W<520?132:168;
  var rIn=Math.max(W<520?96:120,Math.min(W,H)*0.27);
  var rOut=Math.max(rIn+95,Math.min(W,H)*0.44);
  cards=[];
  cards.push({kind:'centre',problem:p,x:cx,y:cy,w:Math.min(230,W*(W<520?0.52:0.42)),h:96});
  var sols=p.solutions||[];
  sols.forEach(function(s,i){
    var a=-Math.PI/2+(sols.length===1?0.6:i*(2*Math.PI/sols.length));
    cards.push({kind:'solution',problem:p,solution:s,index:i,
      x:cx+Math.cos(a)*rIn,y:cy+Math.sin(a)*rIn*0.92,w:cardW,h:62});
  });
  if(showRelated){
    var rel=relatedOf(p);
    rel.forEach(function(r,i){
      var a=-Math.PI/2+0.55+(rel.length===1?0:i*(2*Math.PI/rel.length));
      cards.push({kind:'related',problem:r,
        x:cx+Math.cos(a)*rOut,y:cy+Math.sin(a)*rOut*0.92,w:cardW,h:58});
    });
  }
  // keep every card fully on the paper
  cards.forEach(function(c){
    c.x=Math.max(c.w/2+6,Math.min(W-c.w/2-6,c.x));
    c.y=Math.max(c.h/2+6,Math.min(H-c.h/2-6,c.y));
  });
}
function copiesTarget(solCard){
  var s=solCard.solution; if(!s.based_on)return null;
  var id=s.based_on.split('#')[0];
  for(var i=0;i<cards.length;i++)
    if(cards[i].kind==='related'&&cards[i].problem.id===id)return cards[i];
  return null;
}

function wrap(text,maxChars,maxLines){
  var words=String(text||'').split(/\s+/),lines=[],line='';
  words.forEach(function(w){
    if((line+' '+w).trim().length>maxChars&&line){lines.push(line);line=w}
    else line=(line+' '+w).trim();
  });
  if(line)lines.push(line);
  if(lines.length>maxLines){lines=lines.slice(0,maxLines);
    lines[maxLines-1]=trunc(lines[maxLines-1],maxChars)}
  return lines;
}
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function drawCard(c,t){
  var p=c.problem,needs=!solCount(p);
  var hover=c===hoverCard;
  var lift=hover?3:0, grow=hover?1.045:1;
  var w=c.w*grow,h=c.h*grow,x=c.x-w/2,y=c.y-h/2-lift;
  // paper shadow, like a notice pinned on the board
  ctx.fillStyle='rgba(0,0,0,0.85)';
  roundRect(x+4,y+5,w,h,7);ctx.fill();
  var isCentre=c.kind==='centre';
  ctx.fillStyle=needs?COL.red:(isCentre?COL.ink:COL.card);
  ctx.strokeStyle=COL.ink;ctx.lineWidth=hover?3.2:2.2;
  roundRect(x,y,w,h,7);ctx.fill();ctx.stroke();
  if(needs&&isCentre){ // pulsing dashed ring: no solution yet
    ctx.strokeStyle=COL.red;ctx.lineWidth=2.6;ctx.setLineDash([7,6]);
    roundRect(x-7-2*Math.sin(t/320),y-7-2*Math.sin(t/320),
      w+14+4*Math.sin(t/320),h+14+4*Math.sin(t/320),11);
    ctx.stroke();ctx.setLineDash([]);
  }
  var onDark=needs||isCentre;
  ctx.textAlign='center';ctx.textBaseline='top';
  if(c.kind==='solution'){
    var s=c.solution;
    ctx.fillStyle=COL.ink;
    ctx.font='700 9.5px "IBM Plex Mono",ui-monospace,monospace';
    ctx.fillText((HANDLER_WORD[s.handler]||s.handler).toUpperCase()+' · '+s.status.toUpperCase(),c.x,y+8);
    ctx.font='600 11px "IBM Plex Mono",ui-monospace,monospace';
    wrap(s.text,Math.max(14,Math.floor(w/6.6)),2).forEach(function(line,i){ctx.fillText(line,c.x,y+25+i*15)});
    if(c.index===pickedSolution){
      ctx.strokeStyle=COL.ink;ctx.lineWidth=2;ctx.setLineDash([4,4]);
      roundRect(x-5,y-5,w+10,h+10,10);ctx.stroke();ctx.setLineDash([]);
    }
    return;
  }
  // problem cards: centre and outer ring share one look
  ctx.fillStyle=onDark?'#171717':COL.ink;
  ctx.font=(isCentre?'700 13.5px':'700 10px')+' "IBM Plex Mono",ui-monospace,monospace';
  var titleLines=wrap(p.title,Math.max(14,Math.floor(w/(isCentre?8.4:6.2))),isCentre?3:2);
  var ty=c.y-(titleLines.length*(isCentre?18:15))/2-(needs?9:0);
  titleLines.forEach(function(line,i){ctx.fillText(line,c.x,ty+i*(isCentre?18:15))});
  ctx.font='700 9.5px "IBM Plex Mono",ui-monospace,monospace';
  if(needs){
    ctx.fillStyle='#46350d';
    ctx.fillText('NO SOLUTION YET',c.x,ty+titleLines.length*(isCentre?18:15)+3);
  }else if(!isCentre){
    ctx.fillStyle=COL.soft;
    ctx.fillText(p.country.toUpperCase(),c.x,ty+titleLines.length*15+2);
  }
}
function draw(t){
  var dpr=canvas._dpr||1;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,canvas._w,canvas._h);
  var centre=cards[0]; if(!centre)return;
  // ring guides, faint, so the two rings read at a glance
  ctx.strokeStyle='rgba(201,206,214,0.35)';ctx.lineWidth=1.4;ctx.setLineDash([3,7]);
  cards.slice(1).forEach(function(c){
    ctx.beginPath();
    ctx.ellipse(centre.x,centre.y,Math.abs(c.x-centre.x)||1,Math.abs(c.y-centre.y)||1,0,0,7);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  // spokes: centre -> each solution / related problem
  cards.slice(1).forEach(function(c){
    ctx.strokeStyle=c.kind==='solution'?'rgba(242,244,247,0.75)':'rgba(201,206,214,0.55)';
    ctx.lineWidth=c.kind==='solution'?2.2:1.5;
    ctx.setLineDash(c.kind==='related'?[2,5]:[]);
    ctx.beginPath();ctx.moveTo(centre.x,centre.y);ctx.lineTo(c.x,c.y);ctx.stroke();
    ctx.setLineDash([]);
  });
  // the one red line: a solution copying a fix from another country
  cards.forEach(function(c){
    if(c.kind!=='solution')return;
    var target=copiesTarget(c); if(!target)return;
    var ang=Math.atan2(target.y-c.y,target.x-c.x);
    ctx.strokeStyle=COL.red;ctx.lineWidth=2.6;ctx.setLineDash([7,5]);
    ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(target.x,target.y);ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle=COL.red;ctx.beginPath();
    var bx=target.x-Math.cos(ang)*(target.w/2+4),by=target.y-Math.sin(ang)*(target.h/2+4);
    ctx.moveTo(bx,by);
    ctx.lineTo(bx-Math.cos(ang-0.45)*15,by-Math.sin(ang-0.45)*15);
    ctx.lineTo(bx-Math.cos(ang+0.45)*15,by-Math.sin(ang+0.45)*15);
    ctx.closePath();ctx.fill();
  });
  // ring captions, in plain words, always on the paper
  var p=centre.problem;
  ctx.font='700 10px "IBM Plex Mono",ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='top';
  if(!solCount(p)){
    ctx.fillStyle=COL.red;
    ctx.fillText('No solution pinned yet — this space is waiting for one.',
      centre.x,Math.min(canvas._h-24,centre.y+centre.h/2+26));
  }
  if(showRelated&&relatedOf(p).length){
    ctx.fillStyle=COL.soft;
    ctx.fillText(canvas._w<520?'Outer ring: same problem, other countries.':'Outer ring: the same problem in other countries — click one to move it to the middle.',
      centre.x,8);
  }
  cards.slice(1).forEach(function(c){drawCard(c,t)});
  drawCard(centre,t);
}
function loop(t){draw(t||0);requestAnimationFrame(loop)}
function resize(){
  var r=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  canvas.width=r.width*dpr;canvas.height=r.height*dpr;
  canvas._w=r.width;canvas._h=r.height;canvas._dpr=dpr;
  layout();
}

/* ---------- story panel: the caption, in sentences ---------- */
function noticeLink(p){
  var onBoard=!!document.getElementById('board');
  return (onBoard?'':'index.html')+'#notice-'+p.id;
}
function problemCaption(p){
  var sols=p.solutions||[];
  var t='In '+locText(p)+' there is a problem: '+p.title.replace(/\?$/,'').toLowerCase()
    +'. It is felt by '+p.who.toLowerCase()+', '+p.frequency.toLowerCase()+'. ';
  if(sols.length){
    t+='Around it on the board are '+sols.length+' pinned solution'+(sols.length>1?'s':'')+': '
      +sols.map(function(s){
        return (HANDLER_WORD[s.handler]||s.handler).toLowerCase()+' — “'+s.text+'” ('+s.status.toLowerCase()+')';
      }).join(' ')+' ';
  }else{
    t+='No solution is pinned yet, so the ring around it is empty. That is the opportunity: '
      +'a business, a government desk, or a community group can be the first to fix it. ';
  }
  var ex=p.existing_solutions||[];
  if(ex.length)t+=(p.status||'Open gap')+' — services mapped: '+ex.map(function(x){return x.name+' ('+x.handler+', '+x.country+')'}).join('; ')+'. A mapped service is not proof the problem fell nationwide, so it is not labelled solved. ';
  else t+='Open gap — no existing SaaS, government website, or community service is mapped for it yet; that empty space is the supply gap. ';
  sols.forEach(function(s){
    if(!s.based_on)return;
    var src=byId[s.based_on.split('#')[0]];
    if(src)t+='One fix copies what already works in '+locText(src)+' — follow the red dashed line. ';
  });
  if(p.business_idea){var b=p.business_idea;
    t+='Business idea: '+b.gap+' Who would pay: '+b.customer+' How it makes money: '+b.monetisation+' ';}
  var rel=relatedOf(p);
  if(rel.length)t+='The same kind of problem is pinned in '
    +rel.map(function(r){return locText(r)}).join('; ')
    +' — they sit on the outer ring. Click one to put it in the middle.';
  return t;
}
function solutionCaption(s,p){
  var t='This solution tackles “'+p.title+'” in '+locText(p)+'. ';
  t+='The fix, in plain text: “'+s.text+'” ';
  t+='It is handled by '+(HANDLER_WORD[s.handler]||s.handler).toLowerCase()
    +' and its status is '+s.status.toLowerCase()
    +(s.status==='Proven'?' — it already works there'
      :s.status==='In progress'?' — someone is building or doing it now'
      :' — an idea waiting for someone to take it')+'. ';
  if(s.based_on){var src=byId[s.based_on.split('#')[0]];
    if(src)t+='It copies a fix from '+locText(src)+' (“'+src.title
      +'”) — the red dashed line points there. Check what must change locally before copying it here.';}
  return t;
}
function showProblemPanel(p){
  if(!panel)return;
  var sols=p.solutions||[];
  var h='<h3 class="panel-h">'+esc(p.country)+' · '+esc(p.category)+'</h3>'
    +'<h2>'+esc(p.title)+'</h2>'
    +'<div class="place">'+esc(locText(p))+'</div>'
    +'<p class="caption">'+esc(problemCaption(p))+'</p>';
  if(!sols.length){
    h+='<p class="nosol"><strong>No solution yet — open opportunity.</strong> '
      +'Citizens keep hitting this and nobody has pinned a fix. '
      +'Propose one in plain text on the notice.</p>';
  }
  var ex=p.existing_solutions||[];
  if(ex.length)h+='<div class="biz"><h3 class="panel-h">'+(p.status||'Open gap')+' — services mapped</h3>'+ex.map(function(x){
    return '<p><a href="'+esc(x.url)+'" target="_blank" rel="noopener"><strong>'+esc(x.name)+'</strong></a> ('+esc(x.handler)+', '+esc(x.country)+') — '+esc(x.note)+'</p>'}).join('')+'</div>';
  if(p.business_idea){var b=p.business_idea;
    h+='<div class="biz"><h3 class="panel-h">Business idea — the supply gap</h3>'
      +'<p><strong>What is scarce / not built yet:</strong> '+esc(b.gap)+'</p>'
      +'<p><strong>Who would pay:</strong> '+esc(b.customer)+'</p>'
      +'<p><strong>How it makes money:</strong> '+esc(b.monetisation)+'</p></div>';
  }
  h+='<p><a class="toggle graph-jump" href="'+noticeLink(p)+'">Open the notice · propose a solution</a></p>';
  panel.innerHTML=h;
}
function showSolutionPanel(s,p){
  if(!panel)return;
  panel.innerHTML='<h3 class="panel-h">A pinned solution</h3>'
    +'<p class="caption">'+esc(solutionCaption(s,p))+'</p>'
    +'<p class="panel-sol">'+esc(s.text)+'</p>'
    +(s.by?'<p class="solby">— '+esc(s.by)+'</p>':'')
    +'<p class="meta">For the problem in the middle: <strong>'+esc(p.title)+'</strong> ('+esc(locText(p))+')</p>'
    +'<p><a class="toggle graph-jump" href="'+noticeLink(p)+'">Open the notice</a></p>';
}

/* ---------- choosing the middle problem ---------- */
function setCentre(id){
  if(!byId[id])return;
  currentId=id;pickedSolution=-1;hoverCard=null;
  layout();showProblemPanel(byId[id]);renderList();
}
function visibleProblems(){
  return problems.filter(function(p){
    if(listMode==='opp'&&!isOpportunity(p))return false;
    if(listCountry&&p.country!==listCountry)return false;
    if(listQ&&(p.title+' '+p.country+' '+p.category+' '+(p.city||'')).toLowerCase().indexOf(listQ)<0)return false;
    return true;
  });
}
function renderList(){
  if(!listEl)return;
  var vis=visibleProblems();
  var count=document.getElementById('pick-count');
  if(count)count.textContent=listMode==='opp'
    ?vis.length+' problems with no solution yet, each with a business idea. Pick one.'
    :vis.length+' problems. Pick one to put it in the middle.';
  listEl.innerHTML=vis.map(function(p){
    var needs=!solCount(p);
    return '<button type="button" class="problem-item'+(p.id===currentId?' on':'')
      +(needs?' needs':'')+'" data-id="'+p.id+'">'
      +'<span class="pi-title">'+esc(p.title)+'</span>'
      +'<span class="pi-meta">'+esc(p.country)
      +(needs?' · <strong>no solution yet</strong>':' · '+solCount(p)+' solution'+(solCount(p)>1?'s':''))+'</span></button>';
  }).join('')||'<p class="picker-count">Nothing matches. Try another country or word.</p>';
  listEl.querySelectorAll('.problem-item').forEach(function(btn){
    btn.addEventListener('click',function(){setCentre(btn.dataset.id)});
  });
  var on=listEl.querySelector('.problem-item.on');
  if(on)on.scrollIntoView({block:'nearest'});
}

/* ---------- pointer: obvious things to click, predictable results ---------- */
function pos(ev){var r=canvas.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top}}
function pick(pt){
  // centre last drawn, so test it first
  var order=[cards[0]].concat(cards.slice(1).reverse());
  for(var i=0;i<order.length;i++){
    var c=order[i]; if(!c)continue;
    if(Math.abs(pt.x-c.x)<=c.w/2+4&&Math.abs(pt.y-c.y)<=c.h/2+4)return c;
  }
  return null;
}
canvas.addEventListener('pointermove',function(ev){
  hoverCard=pick(pos(ev));
  canvas.style.cursor=hoverCard?'pointer':'default';
});
canvas.addEventListener('pointerleave',function(){hoverCard=null});
canvas.addEventListener('click',function(ev){
  var c=pick(pos(ev)); if(!c)return;
  if(c.kind==='related'){setCentre(c.problem.id);return}      // click a problem -> it moves to the middle, its solutions appear
  if(c.kind==='solution'){pickedSolution=c.index;showSolutionPanel(c.solution,c.problem);return}
  pickedSolution=-1;showProblemPanel(c.problem);               // click the middle -> its story
});

/* ---------- controls, in everyday words ---------- */
function wireControls(){
  var all=document.getElementById('pick-all'),opp=document.getElementById('pick-opp');
  function setMode(m){
    listMode=m;
    if(all)all.classList.toggle('on',m==='all');
    if(opp)opp.classList.toggle('on',m==='opp');
    renderList();
    if(m==='opp'){
      var vis=visibleProblems();
      if(vis.length&&!isOpportunity(byId[currentId]))setCentre(vis[0].id);
    }
  }
  if(all)all.addEventListener('click',function(){setMode('all')});
  if(opp)opp.addEventListener('click',function(){setMode('opp')});
  var sel=document.getElementById('pick-country');
  if(sel){
    problems.map(function(p){return p.country})
      .filter(function(v,i,a){return a.indexOf(v)===i}).sort()
      .forEach(function(c){var o=document.createElement('option');o.value=c;o.textContent=c;sel.appendChild(o)});
    sel.addEventListener('change',function(){listCountry=sel.value;renderList()});
  }
  var q=document.getElementById('pick-q');
  if(q)q.addEventListener('input',function(){listQ=q.value.trim().toLowerCase();renderList()});
  var rel=document.getElementById('show-related');
  if(rel)rel.addEventListener('change',function(){showRelated=rel.checked;layout()});
}
window.addEventListener('resize',resize);

function start(data){
  problems=data;byId={};
  problems.forEach(function(p){byId[p.id]=p});
  wireControls();
  resize();
  // Open on Jakarta traffic: it shows every part of the picture at once —
  // solutions around it, and fixes copied from London, Singapore, Bogotá.
  setCentre(byId.p37?'p37':problems[0].id);
  requestAnimationFrame(loop);
}
if(window.PROBLEMS){start(window.PROBLEMS)}
else{
  fetch('data/problems.json').then(function(r){return r.json()})
    .then(function(d){start(d.problems)})
    .catch(function(){if(panel)panel.innerHTML='<p>Could not load data/problems.json.</p>'});
}
})();
