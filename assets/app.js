const $=s=>document.querySelector(s);
/* Maintainer: set this to the public GitHub repo once it exists.
   The "Propose a solution" form builds a prefilled GitHub Issue link from it.
   Until then the copy-text button still works with no backend at all. */
const REPO='https://github.com/dwijokosusilo777-ai/still-broken';
let DATA=window.PROBLEMS||null;
const HANDLERS=['Government','Private','Community'];
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fill(id,vals){const el=$(id);[...new Set(vals)].sort().forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;el.appendChild(o)})}
function solCount(p){return (p.solutions||[]).length}
function handlerClass(h){return h==='Government'?'gov':h==='Private'?'priv':'comm'}
function locPath(p){return [p.country,p.city,p.area].filter(Boolean).join(' › ')}
function catPath(p){return p.category+(p.subcategory?' › '+p.subcategory:'')}
function byId(id){return DATA.find(x=>x.id===id)}
function basedOnHtml(sol){
 if(!sol.based_on)return '';
 const [pid,idx]=sol.based_on.split('#');const src=byId(pid);if(!src)return '';
 return `<p class="basedon">↪ Copies / adapts a fix from <a href="#notice-${src.id}">${esc(src.title)}</a> (${esc(locPath(src))}) — check what must change locally.</p>`;
}
function relatedHtml(p){
 const rel=(p.related_problems||[]).map(byId).filter(Boolean);if(!rel.length)return '';
 return `<h3>Same problem, other places</h3><p class="related">`+rel.map(r=>`<a href="#notice-${r.id}">${esc(r.title)}</a> <span>(${esc(locPath(r))} · ${esc(catPath(r))})</span>`).join('<br>')+'</p>';
}

function businessHtml(p){
 const b=p.business_idea;if(!b)return '';
 return `<div class="biz"><h3>Business idea — the supply gap</h3>
 <p><strong>What is scarce / not built yet:</strong> ${esc(b.gap)}</p>
 <p><strong>Who would pay:</strong> ${esc(b.customer)}</p>
 <p><strong>How it makes money:</strong> ${esc(b.monetisation)}</p></div>`;
}
function solutionsHtml(p){
 if(!solCount(p))return `<h3>Solutions pinned so far</h3><p class="nosol">None yet. This notice is waiting for its first fix — yours could be it, in plain text.</p>`;
 return `<h3>Solutions pinned so far (${solCount(p)})</h3>`+p.solutions.map(s=>`
  <div class="sol"><span class="handler ${handlerClass(s.handler)}">${esc(s.handler)}</span>
  <span class="solstatus">${esc(s.status)}</span>
  <p>${esc(s.text)}</p>${basedOnHtml(s)}${s.by?`<p class="solby">— ${esc(s.by)}</p>`:''}</div>`).join('');
}
function formHtml(p){
 return `<div class="propose"><h3>Propose a solution — text only</h3>
 <p class="howto">No account, no uploads, no photos. Write the fix in plain words, say who should handle it, then copy the text or send it as a GitHub issue. A maintainer pins accepted solutions onto this notice.</p>
 <label>Your solution<textarea id="sol-${p.id}" rows="3" placeholder="e.g. Council posts the fee table at every market gate…"></textarea></label>
 <div class="propose-row">
  <label>Who should handle it?<select id="han-${p.id}">${HANDLERS.map(h=>`<option>${h}</option>`).join('')}</select></label>
  <label>Your name or alias (optional)<input id="by-${p.id}" type="text" placeholder="Anonymous is fine"></label>
 </div>
 <div class="propose-btns">
  <button type="button" class="toggle" onclick="copySolution('${p.id}')">Copy ready text</button>
  <a class="toggle ghost" id="gh-${p.id}" href="#" target="_blank" rel="noopener" onclick="return openIssue('${p.id}')">Send via GitHub issue</a>
 </div>
 <p class="copied" id="ok-${p.id}"></p></div>`;
}
function solutionText(id){
 const p=DATA.find(x=>x.id===id);
 const text=$('#sol-'+id).value.trim(),handler=$('#han-'+id).value,by=$('#by-'+id).value.trim();
 return {p,text,handler,by,
  body:`Solution for: ${p.title} (${locPath(p)}) [${p.id}]\nCategory: ${catPath(p)}\nCopies/adapts (based_on, e.g. p38#0, optional): \nHandler: ${handler}\nStatus: Proposed\nBy: ${by||'Anonymous'}\n\n${text}`};
}
function copySolution(id){
 const s=solutionText(id),ok=$('#ok-'+id);
 if(!s.text){ok.textContent='Write the solution first — one or two plain sentences is enough.';return}
 const done=()=>{ok.textContent='Copied. Paste it into a GitHub issue, a message to the maintainer, or anywhere text goes.'};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s.body).then(done,()=>fallbackCopy(s.body,done))}
 else fallbackCopy(s.body,done);
}
function fallbackCopy(text,done){
 const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);
 ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done();
}
function openIssue(id){
 const s=solutionText(id),ok=$('#ok-'+id);
 if(!s.text){ok.textContent='Write the solution first — one or two plain sentences is enough.';return false}
 const url=REPO+'/issues/new?title='+encodeURIComponent('Solution: '+s.p.title)+'&body='+encodeURIComponent(s.body);
 window.open(url,'_blank','noopener');return false;
}
function render(){
 const q=$('#q').value.toLowerCase(),c=$('#country').value,city=$('#city')?$('#city').value:'',cat=$('#category').value,sub=$('#subcategory')?$('#subcategory').value:'',st=$('#status').value,han=$('#handler').value;
 const list=DATA.filter(p=>(!c||p.country===c)&&(!city||p.city===city)&&(!cat||p.category===cat)&&(!sub||p.subcategory===sub)&&(!st||p.status===st)
  &&(!han||(han==='__none'?!solCount(p):(p.solutions||[]).some(s=>s.handler===han)))
  &&(!q||JSON.stringify(p).toLowerCase().includes(q)));
 const totalSol=DATA.reduce((n,p)=>n+solCount(p),0);
 $('#count').textContent=list.length+' of '+DATA.length+' problems pinned · '+totalSol+' text solutions proposed so far';
 $('#empty').style.display=list.length?'none':'block';
 $('#board').innerHTML=list.map(p=>`<article class="card" id="notice-${p.id}">
  <span class="cat">${esc(catPath(p))}</span><span class="status ${p.status==='Partially solved'?'part':''}">${esc(p.status)}</span>
  <h2>${esc(p.title)}</h2><div class="place">${esc(locPath(p))}</div>
  <p class="meta"><strong>Who:</strong> ${esc(p.who)}<br><strong>How often:</strong> ${esc(p.frequency)}</p>
  <p class="gap"><strong>The gap:</strong> ${esc(p.gap)}</p>
  <p class="idea"><strong>A fix a local could build:</strong> ${esc(p.idea)}</p>
  <p class="solcount">${solCount(p)?solCount(p)+' solution'+(solCount(p)>1?'s':'')+' pinned — '+[...new Set(p.solutions.map(s=>s.handler))].join(' · '):'No solution pinned yet'}</p>
  <button class="toggle" onclick="this.nextElementSibling.classList.toggle('open')">Read the notice · solutions</button>
  <div class="detail"><h3>Evidence</h3><p>${esc(p.evidence)}</p><h3>What exists now</h3><p>${esc(p.existing)}</p>
  ${p.source?`<p><a href="${esc(p.source)}" target="_blank" rel="noopener">Source / working example</a></p>`:''}
  ${businessHtml(p)}${relatedHtml(p)}${solutionsHtml(p)}${formHtml(p)}</div></article>`).join('');
}
async function init(){
 if(!DATA){const r=await fetch('data/problems.json');DATA=(await r.json()).problems}
 fill('#country',DATA.map(p=>p.country));fill('#category',DATA.map(p=>p.category));fill('#status',DATA.map(p=>p.status));
 const refill=(id,vals,label)=>{const el=$(id);if(!el)return;const cur=el.value;el.innerHTML='<option value="">'+label+'</option>';[...new Set(vals.filter(Boolean))].sort().forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;el.appendChild(o)});el.value=[...el.options].some(o=>o.value===cur)?cur:''};
 const syncCity=()=>refill('#city',DATA.filter(p=>!$('#country').value||p.country===$('#country').value).map(p=>p.city),'All cities');
 const syncSub=()=>refill('#subcategory',DATA.filter(p=>!$('#category').value||p.category===$('#category').value).map(p=>p.subcategory),'All sub-categories');
 syncCity();syncSub();
 $('#country').addEventListener('input',()=>{syncCity();render()});
 $('#category').addEventListener('input',()=>{syncSub();render()});
 ['#q','#city','#subcategory','#status','#handler'].forEach(s=>{const el=$(s);if(el)el.addEventListener('input',render)});render();openFromHash();
}
init();

function openFromHash(){
 const m=location.hash.match(/^#notice-(.+)$/); if(!m)return;
 const card=document.getElementById('notice-'+m[1]); if(!card)return;
 const d=card.querySelector('.detail'); if(d)d.classList.add('open');
 setTimeout(()=>card.scrollIntoView({behavior:'smooth',block:'start'}),60);
}
window.addEventListener('hashchange',openFromHash);
