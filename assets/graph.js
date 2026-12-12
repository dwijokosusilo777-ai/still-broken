/* Still Broken — Obsidian-style graph of problems <-> solutions.
   Pure canvas, no library, no backend. Data: data/problems.json
   (or window.PROBLEMS when inlined, e.g. preview.html).
   Two sides: citizens pin/complain about problems; business (Private),
   Government and Community take the solutions. A problem with no
   solution yet pulses red — that is an open opportunity for a business. */
(function(){
'use strict';
var canvas=document.getElementById('graph'); if(!canvas)return;
var ctx=canvas.getContext('2d');
var panel=document.getElementById('panel');
var COL={ink:'#1c1710',red:'#b5341c',mustard:'#e3a81c',teal:'#14584f',blue:'#274c77',paper:'#f3ead3',card:'#fffaf0'};
var HANDLER_COL={Government:COL.blue,Private:COL.mustard,Community:COL.teal};
function esc(s){return String(s||'').replace(/[&<>\"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function trunc(s,n){s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s}

var nodes=[],edges=[],byId={},problems=[];
var view={x:0,y:0,k:1},hover=null,selected=null,alpha=1;
var show={solution:true,handler:true,country:true,category:true,city:true,subcategory:true};
var gFilter={country:'',city:'',category:'',subcategory:''};
var searchQ='';

function addNode(n){byId[n.id]=n;nodes.push(n);return n}
function addEdge(a,b,kind){edges.push({a:byId[a],b:byId[b],kind:kind})}

function build(data){
  problems=data; nodes=[];edges=[];byId={};
  var countries={},cats={},cities={},subs={};
  data.forEach(function(p){countries[p.country]=1;cats[p.category]=1;
    if(p.city)cities[p.country+'|'+p.city]=p; if(p.subcategory)subs[p.category+'|'+p.subcategory]=p});
  Object.keys(countries).sort().forEach(function(c){
    addNode({id:'country:'+c,type:'country',label:c,r:11,col:COL.blue,ring:COL.blue,fill:COL.card});
  });
  Object.keys(cats).sort().forEach(function(c){
    addNode({id:'cat:'+c,type:'category',label:c,r:10,col:COL.ink,ring:COL.ink,fill:COL.mustard});
  });
  Object.keys(cities).sort().forEach(function(k){var p=cities[k];
    addNode({id:'city:'+k,type:'city',label:p.city,country:p.country,r:8,col:COL.blue,ring:COL.blue,fill:COL.paper});
    addEdge('city:'+k,'country:'+p.country,'place');});
  Object.keys(subs).sort().forEach(function(k){var p=subs[k];
    addNode({id:'sub:'+k,type:'subcategory',label:p.subcategory,category:p.category,r:7,col:COL.ink,ring:COL.ink,fill:COL.card});
    addEdge('sub:'+k,'cat:'+p.category,'cat');});
  ['Government','Private','Community'].forEach(function(h){
    addNode({id:'handler:'+h,type:'handler',label:h==='Private'?'Private · business':h,
      handler:h,r:15,col:HANDLER_COL[h],ring:COL.ink,fill:HANDLER_COL[h]});
  });
  data.forEach(function(p){
    var nSol=(p.solutions||[]).length;
    addNode({id:'p:'+p.id,type:'problem',label:p.title,problem:p,nSol:nSol,
      r:8+Math.min(7,nSol*2.2),
      col:nSol?COL.teal:COL.red, ring:nSol?COL.ink:COL.red,
      fill:nSol?COL.teal:COL.red, needs:!nSol});
    addEdge('p:'+p.id,p.city?'city:'+p.country+'|'+p.city:'country:'+p.country,'place');
    addEdge('p:'+p.id,p.subcategory?'sub:'+p.category+'|'+p.subcategory:'cat:'+p.category,'cat');
    (p.solutions||[]).forEach(function(s,i){
      var sid='s:'+p.id+':'+i;
      addNode({id:sid,type:'solution',label:trunc(s.text,42),solution:s,problem:p,
        r:6,col:HANDLER_COL[s.handler]||COL.teal,ring:HANDLER_COL[s.handler]||COL.teal,fill:COL.card});
      addEdge('p:'+p.id,sid,'fix');
      addEdge(sid,'handler:'+s.handler,'takes');
    });
  });
  // cross-country links: related problems (dotted) + copies/adapts (red dashed, directed)
  var seenRel={};
  data.forEach(function(p){
    (p.related_problems||[]).forEach(function(rid){
      var key=[p.id,rid].sort().join('|'); if(seenRel[key]||!byId['p:'+rid])return; seenRel[key]=1;
      addEdge('p:'+p.id,'p:'+rid,'related');});
    (p.solutions||[]).forEach(function(s,i){
      if(!s.based_on)return; var parts=s.based_on.split('#');
      var target='s:'+parts[0]+':'+(parts[1]||'0');
      if(byId[target])addEdge('s:'+p.id+':'+i,target,'copies');});
  });
  // deterministic seed layout (golden angle) so it opens tidy, Obsidian-like
  nodes.forEach(function(n,i){
    var a=i*2.399963, rad=26*Math.sqrt(i+1);
    n.x=Math.cos(a)*rad; n.y=Math.sin(a)*rad; n.vx=0;n.vy=0;
    n.deg=0;
  });
  edges.forEach(function(e){e.a.deg++;e.b.deg++});
  nodes.forEach(function(n){ if(n.type==='country'||n.type==='category') n.r=8+Math.min(9,n.deg*1.4); });
  alpha=1;
}

function visible(n){
  if(n.type==='problem'){var p=n.problem;
    return (!gFilter.country||p.country===gFilter.country)&&(!gFilter.city||p.city===gFilter.city)
      &&(!gFilter.category||p.category===gFilter.category)&&(!gFilter.subcategory||p.subcategory===gFilter.subcategory);}
  if(n.type==='solution')return !!show.solution&&visible(byId['p:'+n.problem.id]);
  return !!show[n.type];
}
function neighbours(n){
  var set={}; set[n.id]=1;
  edges.forEach(function(e){
    if(e.a===n&&visible(e.b))set[e.b.id]=1;
    if(e.b===n&&visible(e.a))set[e.a.id]=1;
  });
  return set;
}
function matches(n){
  if(!searchQ)return true;
  var hay=(n.label+' '+(n.problem?JSON.stringify(n.problem):'')).toLowerCase();
  return hay.indexOf(searchQ)>-1;
}

function tick(){
  var vis=nodes.filter(visible);
  // repulsion
  for(var i=0;i<vis.length;i++)for(var j=i+1;j<vis.length;j++){
    var a=vis[i],b=vis[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy||1;
    if(d2>90000)continue;
    var f=2600/d2, d=Math.sqrt(d2); dx/=d;dy/=d;
    a.vx+=dx*f*alpha; a.vy+=dy*f*alpha; b.vx-=dx*f*alpha; b.vy-=dy*f*alpha;
  }
  // springs
  edges.forEach(function(e){
    if(!visible(e.a)||!visible(e.b))return;
    var rest=e.kind==='fix'?64:e.kind==='takes'?88:e.kind==='copies'?150:e.kind==='related'?140:118;
    var dx=e.b.x-e.a.x,dy=e.b.y-e.a.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    var f=(d-rest)/d*0.045*alpha;
    e.a.vx+=dx*f;e.a.vy+=dy*f;e.b.vx-=dx*f;e.b.vy-=dy*f;
  });
  vis.forEach(function(n){
    if(n===dragNode)return;
    n.vx+=-n.x*0.0045*alpha; n.vy+=-n.y*0.0045*alpha; // gentle centre pull
    n.vx*=0.82;n.vy*=0.82; n.x+=n.vx;n.y+=n.vy;
  });
  if(alpha>0.02)alpha*=0.985;
}

function resize(){
  var r=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  canvas.width=r.width*dpr;canvas.height=r.height*dpr;
  canvas._w=r.width;canvas._h=r.height;canvas._dpr=dpr;
}
function toScreen(n){return{x:canvas._w/2+(n.x+view.x)*view.k,y:canvas._h/2+(n.y+view.y)*view.k}}
function toWorld(px,py){return{x:(px-canvas._w/2)/view.k-view.x,y:(py-canvas._h/2)/view.k-view.y}}

function draw(t){
  var dpr=canvas._dpr||1;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,canvas._w,canvas._h);
  var focus=hover||selected, near=focus?neighbours(focus):null;
  // edges
  edges.forEach(function(e){
    if(!visible(e.a)||!visible(e.b))return;
    var A=toScreen(e.a),B=toScreen(e.b);
    var lit=!near||(near[e.a.id]&&near[e.b.id]);
    ctx.strokeStyle=e.kind==='copies'?'rgba(181,52,28,'+(lit?0.95:0.12)+')'
      :e.kind==='related'?'rgba(39,76,119,'+(lit?0.8:0.10)+')'
      :e.kind==='fix'?'rgba(20,88,79,'+(lit?0.75:0.10)+')'
      :e.kind==='takes'?'rgba(28,23,16,'+(lit?0.5:0.07)+')'
      :'rgba(90,74,47,'+(lit?0.32:0.05)+')';
    ctx.lineWidth=e.kind==='copies'?2.6:e.kind==='fix'?2:1.2;
    ctx.setLineDash(e.kind==='copies'?[7,5]:e.kind==='related'?[2,5]:[]);
    ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();ctx.setLineDash([]);
    if(e.kind==='copies'&&lit){var ang=Math.atan2(B.y-A.y,B.x-A.x);
      ctx.fillStyle=COL.red;ctx.beginPath();
      ctx.moveTo(B.x-Math.cos(ang)*10,B.y-Math.sin(ang)*10);
      ctx.lineTo(B.x-Math.cos(ang-0.45)*20,B.y-Math.sin(ang-0.45)*20);
      ctx.lineTo(B.x-Math.cos(ang+0.45)*20,B.y-Math.sin(ang+0.45)*20);
      ctx.closePath();ctx.fill();}
  });
  // nodes
  nodes.forEach(function(n){
    if(!visible(n))return;
    var P=toScreen(n), r=n.r*Math.max(0.55,Math.min(1.5,view.k));
    var dim=(near&&!near[n.id])||!matches(n);
    ctx.globalAlpha=dim?0.16:1;
    if(n.needs){ // pulsing red ring = no solution yet = open opportunity
      var pulse=r+5+3*Math.sin(t/320);
      ctx.strokeStyle=COL.red;ctx.lineWidth=2.4;
      ctx.setLineDash([5,4]);ctx.beginPath();ctx.arc(P.x,P.y,pulse,0,7);ctx.stroke();ctx.setLineDash([]);
    }
    ctx.fillStyle=n.fill;ctx.strokeStyle=n.ring;ctx.lineWidth=n===selected?3.4:2;
    ctx.beginPath();
    if(n.type==='handler'){ // diamond
      ctx.moveTo(P.x,P.y-r-3);ctx.lineTo(P.x+r+3,P.y);ctx.lineTo(P.x,P.y+r+3);ctx.lineTo(P.x-r-3,P.y);ctx.closePath();
    }else if(n.type==='country'){ // square stamp
      ctx.rect(P.x-r,P.y-r,r*2,r*2);
    }else{
      ctx.arc(P.x,P.y,r,0,7);
    }
    ctx.fill();ctx.stroke();
    if(n.needs){ctx.fillStyle='#fff';ctx.font='700 '+Math.round(r*1.25)+'px "Space Mono",monospace';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',P.x,P.y+1);}
    // labels
    var showLabel=n.type!=='solution'&&(n.type!=='problem'||view.k>0.72||n===focus||(near&&near[n.id]));
    if(showLabel&&!dim){
      ctx.font=(n.type==='handler'?'700 12px':'600 11px')+' "Space Mono",monospace';
      ctx.textAlign='center';ctx.textBaseline='top';
      var label=trunc(n.label,n.type==='problem'?30:24);
      var w=ctx.measureText(label).width;
      ctx.fillStyle='rgba(255,250,240,0.88)';
      ctx.fillRect(P.x-w/2-4,P.y+r+4,w+8,16);
      ctx.fillStyle=n.needs?COL.red:COL.ink;
      ctx.fillText(label,P.x,P.y+r+6);
    }
    ctx.globalAlpha=1;
  });
}
function loop(t){tick();draw(t||0);requestAnimationFrame(loop)}

/* ---- detail panel ---- */
function handlerBadge(h){
  var cls=h==='Government'?'gov':h==='Private'?'priv':'comm';
  var who=h==='Private'?'Private · business':h;
  return '<span class="handler '+cls+'">'+esc(who)+'</span>';
}
function noticeLink(p){
  var onBoard=!!document.getElementById('board');
  return (onBoard?'':'index.html')+'#notice-'+p.id;
}

function locText(p){return [p.area,p.city,p.country].filter(Boolean).join(', ')}
function problemCaption(p){
  var sols=p.solutions||[];
  var t='In '+locText(p)+' there is a problem: '+p.title.replace(/\?$/,'').toLowerCase()
    +' ('+p.category+(p.subcategory?' › '+p.subcategory:'')+'). It is felt by '+p.who.toLowerCase()
    +', '+p.frequency.toLowerCase()+'. ';
  if(sols.length){
    t+='It can be tackled by '+sols.map(function(s){
      return s.handler.toLowerCase()+(s.handler==='Private'?' (a business)':'')+': “'+s.text+'” ('+s.status.toLowerCase()+')';
    }).join(' Or by ')+'. ';
  }else{
    t+='No solution is pinned yet — this is an open opportunity for a business, a government desk, or a community group to solve. ';
  }
  var copies=sols.filter(function(s){return s.based_on});
  copies.forEach(function(s){var src=problems.filter(function(x){return x.id===s.based_on.split('#')[0]})[0];
    if(src)t+='One fix copies what already works in '+locText(src)+' — “'+src.title+'” — adapted to local conditions. ';});
  if(p.business_idea){var b=p.business_idea;
    t+='Business idea: the supply gap is that '+b.gap.charAt(0).toLowerCase()+b.gap.slice(1)
      +' Who would pay: '+b.customer+' How it makes money: '+b.monetisation+' ';}
  var rel=(p.related_problems||[]).map(function(id){return problems.filter(function(x){return x.id===id})[0]}).filter(Boolean);
  if(rel.length)t+='The same kind of problem is pinned in '+rel.map(function(r){return locText(r)}).join('; ')+'.';
  return t;
}
function solutionCaption(s,p){
  var t='This solution tackles “'+p.title+'” in '+locText(p)+'. ';
  t+='The fix, in plain text: “'+s.text+'” ';
  t+='It is handled by '+(s.handler==='Private'?'a private business':s.handler.toLowerCase())
    +' and its status is '+s.status.toLowerCase()
    +(s.status==='Proven'?' — it already works there':s.status==='In progress'?' — someone is building or doing it now':' — an idea waiting for someone to take it')+'. ';
  if(s.based_on){var src=problems.filter(function(x){return x.id===s.based_on.split('#')[0]})[0];
    if(src)t+='It copies / adapts a fix from '+locText(src)+' (“'+src.title+'”), so check what must change locally before copying it here.';}
  return t;
}

function problemHtml(p){
  var sols=p.solutions||[];
  var h='<span class="cat">'+esc(p.category+(p.subcategory?' › '+p.subcategory:''))+'</span> <span class="status '+(p.status==='Partially solved'?'part':'')+'">'+esc(p.status)+'</span>';
  h+='<h2>'+esc(p.title)+'</h2><div class="place">'+esc([p.country,p.city,p.area].filter(Boolean).join(' › '))+'</div>';
  h+='<p class="caption">'+esc(problemCaption(p))+'</p>';
  h+='<p class="meta"><strong>Citizens who feel it:</strong> '+esc(p.who)+'<br><strong>How often:</strong> '+esc(p.frequency)+'</p>';
  h+='<p class="gap"><strong>The gap:</strong> '+esc(p.gap)+'</p>';
  if(p.business_idea){var bb=p.business_idea;
    h+='<div class="biz"><h3 class="panel-h">Business idea — the supply gap</h3>'
      +'<p><strong>What is scarce / not built yet:</strong> '+esc(bb.gap)+'</p>'
      +'<p><strong>Who would pay:</strong> '+esc(bb.customer)+'</p>'
      +'<p><strong>How it makes money:</strong> '+esc(bb.monetisation)+'</p></div>';}
  if(!sols.length){
    h+='<p class="nosol"><strong>No solution yet — open opportunity.</strong> Citizens keep hitting this and nobody has pinned a fix. If you run a business (or a government desk, or a community group), this is yours to take: propose the fix in plain text on the notice.</p>';
  }else{
    h+='<h3 class="panel-h">Solutions pinned ('+sols.length+')</h3>'+sols.map(function(s){
      var bo=''; if(s.based_on){var src=problems.filter(function(x){return x.id===s.based_on.split('#')[0]})[0];
        if(src)bo='<p class="basedon">↪ Copies / adapts a fix from <a href="'+noticeLink(src)+'">'+esc(src.title)+'</a> ('+esc([src.country,src.city].filter(Boolean).join(' › '))+')</p>';}
      return '<div class="sol">'+handlerBadge(s.handler)+' <span class="solstatus">'+esc(s.status)+'</span><p>'+esc(s.text)+'</p>'+bo+(s.by?'<p class="solby">— '+esc(s.by)+'</p>':'')+'</div>';
    }).join('');
  }
  var rel=(p.related_problems||[]).map(function(id){return problems.filter(function(x){return x.id===id})[0]}).filter(Boolean);
  if(rel.length)h+='<h3 class="panel-h">Same problem, other places</h3>'+rel.map(function(r){
    return '<p class="panel-item"><a href="'+noticeLink(r)+'">'+esc(r.title)+'</a> <span class="solcount">'+esc([r.country,r.city].filter(Boolean).join(' › '))+'</span></p>'}).join('');
  h+='<p><a class="toggle graph-jump" href="'+noticeLink(p)+'">Open the notice · propose a solution</a></p>';
  return h;
}
function select(n){
  selected=n; alpha=Math.max(alpha,0.35);
  if(!panel)return;
  if(!n){panel.innerHTML=defaultPanel();return}
  if(n.type==='problem'){panel.innerHTML=problemHtml(n.problem);return}
  if(n.type==='solution'){
    var s=n.solution,p=n.problem;
    panel.innerHTML='<h3 class="panel-h">A pinned solution</h3><p class="caption">'+esc(solutionCaption(s,p))+'</p>'+handlerBadge(s.handler)
      +' <span class="solstatus">'+esc(s.status)+'</span><p class="panel-sol">'+esc(s.text)+'</p>'
      +(s.by?'<p class="solby">— '+esc(s.by)+'</p>':'')
      +'<p class="meta">For the problem citizens pinned: <strong>'+esc(p.title)+'</strong> ('+esc(p.place)+', '+esc(p.country)+')</p>'
      +'<p><a class="toggle graph-jump" href="'+noticeLink(p)+'">Open the notice</a></p>';
    return;
  }
  if(n.type==='handler'){
    var taken=problems.reduce(function(acc,p){return acc+(p.solutions||[]).filter(function(s){return s.handler===n.handler}).length},0);
    var open=problems.filter(function(p){return !(p.solutions||[]).length}).length;
    var who=n.handler==='Private'
      ?'Businesses that spot a daily problem citizens complain about — and sell or build the fix.'
      :n.handler==='Government'
      ?'Councils, agencies and public desks that can fix it with a rule, a sign, a schedule, or open data.'
      :'Neighbours, groups and volunteers who fix it themselves, in the open.';
    panel.innerHTML='<h3 class="panel-h">Who takes solutions</h3><h2>'+esc(n.label)+'</h2><p>'+who+'</p>'
      +'<p class="meta">'+taken+' solution'+(taken===1?'':'s')+' pinned under this handler so far · '
      +open+' problems still have no solution at all — each pulsing red dot is an open opportunity.</p>';
    return;
  }
  // country / category
  var list=problems.filter(function(p){return n.type==='country'?p.country===n.label:n.type==='city'?(p.city===n.label&&p.country===n.country):n.type==='subcategory'?(p.subcategory===n.label&&p.category===n.category):p.category===n.label});
  var open2=list.filter(function(p){return !(p.solutions||[]).length}).length;
  panel.innerHTML='<h3 class="panel-h">'+({country:'Country',city:'City',category:'Category',subcategory:'Sub-category'}[n.type]||'Group')+'</h3><h2>'+esc(n.label)+'</h2>'
    +'<p class="meta">'+list.length+' problem'+(list.length===1?'':'s')+' pinned by citizens · '+open2+' still waiting for a first solution.</p>'
    +list.map(function(p){
      var ns=(p.solutions||[]).length;
      return '<p class="panel-item"><a href="'+noticeLink(p)+'">'+esc(p.title)+'</a> '
        +(ns?'<span class="solcount">'+ns+' solution'+(ns>1?'s':'')+'</span>'
            :'<span class="needs-tag">no solution yet — opportunity</span>')+'</p>';
    }).join('');
}
function defaultPanel(){
  var open=problems.filter(function(p){return !(p.solutions||[]).length}).length;
  var sols=problems.reduce(function(a,p){return a+(p.solutions||[]).length},0);
  return '<h3 class="panel-h">How to read this board</h3>'
    +'<p><strong>Citizens</strong> pin the daily problems they keep complaining about. '
    +'<strong>Businesses, government and community</strong> take the solutions.</p>'
    +'<p class="meta">'+problems.length+' problems · '+sols+' solutions pinned · '
    +'<strong style="color:var(--red)">'+open+' problems have no solution yet</strong> — '
    +'the pulsing red dots. Each one is an open opportunity for a business to solve.</p>'
    +'<p class="meta">Drag to pan · scroll or pinch to zoom · drag a dot to move it · click any dot for its notice.</p>';
}

/* ---- interaction ---- */
var dragNode=null,panning=null,pointers={},pinchD=0,moved=0;
function pos(ev){var r=canvas.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top}}
function pick(p){
  var best=null,bd=1e9;
  nodes.forEach(function(n){
    if(!visible(n))return;
    var P=toScreen(n),d=Math.hypot(P.x-p.x,P.y-p.y);
    if(d<Math.max(14,n.r+6)&&d<bd){bd=d;best=n}
  });
  return best;
}
canvas.addEventListener('pointerdown',function(ev){
  canvas.setPointerCapture(ev.pointerId);
  pointers[ev.pointerId]=pos(ev); moved=0;
  if(Object.keys(pointers).length===2){
    var ps=Object.values(pointers);pinchD=Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y);
    dragNode=null;panning=null;return;
  }
  var n=pick(pos(ev));
  if(n){dragNode=n;alpha=Math.max(alpha,0.5)}else{panning=pos(ev)}
});
canvas.addEventListener('pointermove',function(ev){
  var p=pos(ev);
  if(pointers[ev.pointerId]){
    var prev=pointers[ev.pointerId];pointers[ev.pointerId]=p;
    moved+=Math.abs(p.x-prev.x)+Math.abs(p.y-prev.y);
    if(Object.keys(pointers).length===2){
      var ps=Object.values(pointers),d=Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y);
      if(pinchD)zoomAt({x:(ps[0].x+ps[1].x)/2,y:(ps[0].y+ps[1].y)/2},d/pinchD);
      pinchD=d;return;
    }
    if(dragNode){var w=toWorld(p.x,p.y);dragNode.x=w.x;dragNode.y=w.y;dragNode.vx=0;dragNode.vy=0;alpha=Math.max(alpha,0.4)}
    else if(panning){view.x+=(p.x-panning.x)/view.k;view.y+=(p.y-panning.y)/view.k;panning=p}
    return;
  }
  hover=pick(p);
  canvas.style.cursor=hover?'pointer':'grab';
});
function endPointer(ev){
  var wasDrag=dragNode;
  delete pointers[ev.pointerId];
  if(moved<6&&wasDrag)select(wasDrag);
  else if(moved<6&&panning&&!pick(pos(ev)))select(null);
  dragNode=null;panning=null;pinchD=0;
}
canvas.addEventListener('pointerup',endPointer);
canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('pointerleave',function(){hover=null});
function zoomAt(p,f){
  var before=toWorld(p.x,p.y);
  view.k=Math.max(0.25,Math.min(3.2,view.k*f));
  var after=toWorld(p.x,p.y);
  view.x+=after.x-before.x;view.y+=after.y-before.y;
}
canvas.addEventListener('wheel',function(ev){
  ev.preventDefault();zoomAt(pos(ev),ev.deltaY<0?1.12:0.89);
},{passive:false});

/* ---- controls ---- */
document.querySelectorAll('[data-show]').forEach(function(cb){
  cb.addEventListener('change',function(){show[cb.dataset.show]=cb.checked;alpha=Math.max(alpha,0.6)});
});
var q=document.getElementById('graph-q');
if(q)q.addEventListener('input',function(){searchQ=q.value.trim().toLowerCase()});
var needsBtn=document.getElementById('graph-needs'),needsIdx=0;
if(needsBtn)needsBtn.addEventListener('click',function(){
  var open=nodes.filter(function(n){return n.needs});
  if(!open.length)return;
  var n=open[needsIdx++%open.length];
  view.k=Math.max(view.k,1.15);view.x=-n.x;view.y=-n.y;select(n);
});
var resetBtn=document.getElementById('graph-reset');
if(resetBtn)resetBtn.addEventListener('click',function(){
  view={x:0,y:0,k:1};select(null);alpha=1;
});

function fit(){
  resize();
  var vis=nodes.filter(visible); if(!vis.length)return;
  var xs=vis.map(function(n){return n.x}),ys=vis.map(function(n){return n.y});
  var w=Math.max.apply(null,xs)-Math.min.apply(null,xs)+160;
  var h=Math.max.apply(null,ys)-Math.min.apply(null,ys)+160;
  view.k=Math.max(0.25,Math.min(1.1,canvas._w/w,canvas._h/h));
}
window.addEventListener('resize',resize);

function start(data){
  build(data);resize();
  (function(){function fillSel(id,vals,label){var el=document.getElementById(id);if(!el)return;
      var cur=el.value;el.innerHTML='<option value="">'+label+'</option>';
      vals.filter(Boolean).filter(function(v,i,a){return a.indexOf(v)===i}).sort().forEach(function(v){
        var o=document.createElement('option');o.value=v;o.textContent=v;el.appendChild(o)});
      el.value=cur;}
    function sync(){fillSel('g-city',problems.filter(function(p){return !gFilter.country||p.country===gFilter.country}).map(function(p){return p.city}),'All cities');
      fillSel('g-subcategory',problems.filter(function(p){return !gFilter.category||p.category===gFilter.category}).map(function(p){return p.subcategory}),'All sub-categories');}
    fillSel('g-country',problems.map(function(p){return p.country}),'All countries');
    fillSel('g-category',problems.map(function(p){return p.category}),'All categories');sync();
    [['g-country','country'],['g-city','city'],['g-category','category'],['g-subcategory','subcategory']].forEach(function(pair){
      var el=document.getElementById(pair[0]);if(!el)return;
      el.addEventListener('input',function(){gFilter[pair[1]]=el.value;sync();alpha=Math.max(alpha,0.7)});});
  })();
  // settle the layout a little before first paint, then fit
  for(var i=0;i<140;i++)tick();
  fit();select(null);
  requestAnimationFrame(loop);
  var counts=document.getElementById('graph-counts');
  if(counts){
    var open=problems.filter(function(p){return !(p.solutions||[]).length}).length;
    var sols=problems.reduce(function(a,p){return a+(p.solutions||[]).length},0);
    counts.textContent=problems.length+' citizen problems · '+sols+' solutions taken · '+open+' still open — pulsing red = opportunity for a business';
  }
}
if(window.PROBLEMS){start(window.PROBLEMS)}
else{
  fetch('data/problems.json').then(function(r){return r.json()})
    .then(function(d){start(d.problems)})
    .catch(function(){ if(panel)panel.innerHTML='<p>Could not load data/problems.json.</p>' });
}
})();
