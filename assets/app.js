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
let TAXONOMY=window.TAXONOMY||null;
function myVotes(){try{return JSON.parse(localStorage.getItem('sb-votes-v1')||'{}')}catch(e){return{}}}
function voteCount(p){return (p.votes||0)+(myVotes()[p.id]?1:0)}
function voteHtml(p){const mine=!!myVotes()[p.id];
 return `<div class="vote-row"><button type="button" class="vote-btn${mine?' voted':''}" id="vote-${p.id}" onclick="toggleVote('${p.id}')">${mine?'✓ You feel this too':'✋ I feel this too'} · ${voteCount(p)}</button><a class="vote-note" href="#" onclick="return openVoteIssue('${p.id}')">Record vote on GitHub</a></div>`}
function toggleVote(id){const v=myVotes();if(v[id])delete v[id];else v[id]=1;
 try{localStorage.setItem('sb-votes-v1',JSON.stringify(v))}catch(e){}
 const sortEl=$('#sort');
 if(sortEl&&sortEl.value==='votes'){const open=[...document.querySelectorAll('.card .detail.open')].map(d=>d.closest('.card').id);render();
  open.forEach(cid=>{const c=document.getElementById(cid);if(c)c.querySelector('.detail').classList.add('open')});}
 else{const btn=$('#vote-'+id),prob=byId(id);if(btn&&prob){const mine=!!v[id];
  btn.className='vote-btn'+(mine?' voted':'');
  btn.textContent=(mine?'✓ You feel this too':'✋ I feel this too')+' · '+voteCount(prob);}}}
function openVoteIssue(id){const prob=byId(id);
 const body=`Vote: I feel this problem too.\n\nProblem: ${prob.title} (${locPath(prob)}) [${prob.id}]\nCategory: ${catPath(prob)}\n\nMaintainer: add +1 to "votes" for ${prob.id} in data/problems.json when counting public votes. One vote per person per problem — please check for duplicates.`;
 window.open(REPO+'/issues/new?title='+encodeURIComponent('Vote: '+prob.title)+'&body='+encodeURIComponent(body),'_blank','noopener');return false}
function sourceLabel(p){const m=p.source_media;
 if(m&&m.url)return `<span class="src-label">✓ Verified news (Tier ${esc(m.tier||2)}) · according to ${esc(m.outlet)}, ${esc(m.date)}</span>`;
 return `<span class="src-label unverified">Belum terverifikasi berita · not yet news-verified</span>`}
function sourceDetail(p){const m=p.source_media;
 if(m&&m.url)return `<h3>News source</h3><p>According to <strong>${esc(m.outlet)}</strong>, ${esc(m.date)}: <a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.title)}</a>. This board states only what that report said, with attribution; it adds no accusation of its own. Anyone mentioned may pin a reply or solution on this notice.</p>`;
 return `<h3>News source</h3><p><strong>Belum terverifikasi berita</strong> — this pilot entry came from observation, not verified news. It is kept honestly and must not contain accusations against any named party. Found a verified news report about it? Propose it with the link so it can be verified.</p>`}
function handlerClass(h){return h==='Government'?'gov':h==='Private'?'priv':'comm'}
function existingList(p){return p.existing_solutions||[]}
function existingLine(p){const e=existingList(p);
 if(!e.length)return `<p class="existing-line none">No existing service mapped yet — nobody verified is solving this. That empty space is the gap.</p>`;
 return `<p class="existing-line">Already solving this: `+e.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a> <span>(${esc(x.handler)}, ${esc(x.country)})</span>`).join(' · ')+`</p>`}
function existingHtml(p){const e=existingList(p);
 if(!e.length)return `<h3>Already solving this</h3><p class="nosol">No SaaS, government website, or community service is mapped for this problem yet. Know one that already works? Add its official link in the form below — it joins the monthly queue.</p>`;
 return `<h3>Already solving this (${e.length})</h3>`+e.map(x=>`
  <div class="sol existing"><span class="handler ${handlerClass(x.handler)}">${esc(x.handler)}</span>
  <span class="solstatus">${esc(x.status||'Proven')} · ${esc(x.country)}</span>
  <p><a href="${esc(x.url)}" target="_blank" rel="noopener"><strong>${esc(x.name)}</strong></a> — ${esc(x.note)}</p>
  <p class="solby">Official link checked ${esc(x.checked||'')}</p></div>`).join('')}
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
 return `<div class="propose"><h3>Submit a solution — text only</h3>
 <p class="howto">No account, no uploads, no photos. Write the fix in plain words, say who should handle it, then copy the text or send it as a GitHub issue. It joins the monthly queue — at most 100 submissions reviewed per month, moderation on the 1st, extras wait for next month. The moderator pins accepted solutions onto this notice.</p>
 <div class="propose-row">
  <label>Your name or alias (optional)<input id="by-${p.id}" type="text" placeholder="Anonymous is fine"></label>
  <label>Who should handle it?<select id="han-${p.id}">${HANDLERS.map(h=>`<option>${h}</option>`).join('')}</select></label>
 </div>
 <label>Your solution<textarea id="sol-${p.id}" rows="3" placeholder="e.g. Council posts the fee table at every market gate…"></textarea></label>
 <div class="propose-row">
  <label>Already solving this? Service / website name (optional)<input id="svc-name-${p.id}" type="text" placeholder="e.g. FixMyStreet"></label>
  <label>Who runs it?<select id="svc-han-${p.id}"><option value="">—</option>${HANDLERS.map(h=>`<option>${h}</option>`).join('')}</select></label>
 </div>
 <label>Official link to that service (optional)<input id="svc-url-${p.id}" type="url" placeholder="https://… official SaaS / government / community page"></label>
 <div class="propose-btns">
  <button type="button" class="toggle" onclick="copySolution('${p.id}')">Copy ready text</button>
  <a class="toggle ghost" id="gh-${p.id}" href="#" target="_blank" rel="noopener" onclick="return openIssue('${p.id}')">Send via GitHub issue</a>
 </div>
 <p class="copied" id="ok-${p.id}"></p></div>`;
}
function solutionText(id){
 const p=DATA.find(x=>x.id===id);
 const text=$('#sol-'+id).value.trim(),handler=$('#han-'+id).value,by=$('#by-'+id).value.trim();
 const svcName=($('#svc-name-'+id)||{}).value?$('#svc-name-'+id).value.trim():'',svcUrl=($('#svc-url-'+id)||{}).value?$('#svc-url-'+id).value.trim():'',svcHan=($('#svc-han-'+id)||{}).value||'';
 return {p,text,handler,by,svcName,svcUrl,svcHan,
  body:`Solution for: ${p.title} (${locPath(p)}) [${p.id}]\nCategory: ${catPath(p)}\nCopies/adapts (based_on, e.g. p38#0, optional): \nHandler: ${handler}\nStatus: Proposed\nBy: ${by||'Anonymous'}\nAlready solving this (existing service, optional): ${svcName||'-'}\nOfficial link: ${svcUrl||'-'}\nRun by: ${svcHan||'-'}\n\n${text}`};
}
function copySolution(id){
 const s=solutionText(id),ok=$('#ok-'+id);
 if(!s.text&&!(s.svcName&&s.svcUrl)){ok.textContent='Write the solution first — or add the name and official link of a service that already solves this.';return}
 const done=()=>{ok.textContent='Copied. Paste it into a GitHub issue or send it to the maintainer — it joins the monthly queue (100 reviewed per month, moderation on the 1st).'};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s.body).then(done,()=>fallbackCopy(s.body,done))}
 else fallbackCopy(s.body,done);
}
function fallbackCopy(text,done){
 const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);
 ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done();
}
function openIssue(id){
 const s=solutionText(id),ok=$('#ok-'+id);
 if(!s.text&&!(s.svcName&&s.svcUrl)){ok.textContent='Write the solution first — or add the name and official link of a service that already solves this.';return false}
 const url=REPO+'/issues/new?title='+encodeURIComponent('Solution: '+s.p.title)+'&body='+encodeURIComponent(s.body);
 window.open(url,'_blank','noopener');return false;
}
function reportText(){
 const v=id=>{const el=$(id);return el?el.value.trim():''};
 const title=v('#rp-title'),country=v('#rp-country'),place=v('#rp-place'),
  category=v('#rp-category'),who=v('#rp-who'),newsUrl=v('#rp-news-url'),newsOutlet=v('#rp-news-outlet'),newsTitle=v('#rp-news-title'),newsDate=v('#rp-news-date'),
  frequency=v('#rp-frequency'),by=v('#rp-by'),gap=v('#rp-gap'),svcName=v('#rp-svc-name'),svcUrl=v('#rp-svc-url'),svcHan=v('#rp-svc-han');
 const body=`New problem report (verified news required)\n\nNews outlet: ${newsOutlet}\nArticle title: ${newsTitle}\nArticle date: ${newsDate}\nNews link: ${newsUrl}\n\nTitle: ${title}\nCountry: ${country}\nCity / area (detail for the description): ${place}\nCategory: ${category}\nWho feels it: ${who}\nHow often: ${frequency}\nReported by: ${by||'Anonymous'}\nAlready solving this (existing service, optional): ${svcName||'-'}\nOfficial link: ${svcUrl||'-'}\nRun by: ${svcHan||'-'}\n\nWhat is missing / tried so far:\n${gap}\n\nMaintainer: monthly queue — at most 100 submissions reviewed per month, moderation on the 1st, extras queue for next month. Check the news link first (verified-news rule: state only what the outlet reported, with attribution; no campaigning, no candidate/party names, right of reply). Country is the main filter; city/area detail goes in the description. Votes starts at 0.`;
 return {title,country,who,newsUrl,newsOutlet,newsTitle,newsDate,body};
}
function copyReport(){const r=reportText(),ok=$('#rp-ok');
 if(!r.title||!r.country||!r.who){ok.textContent='Fill the problem, country, and who feels it first — the rest can be short.';return}
 if(!r.newsUrl||!r.newsOutlet||!r.newsTitle||!r.newsDate){ok.textContent='A verified news link is required: outlet, article title, date, and link. A complaint without a news source cannot be pinned.';return}
 const done=()=>{ok.textContent='Copied. Paste it into a GitHub issue or send it to the maintainer — no GitHub account needed to copy.'};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(r.body).then(done,()=>fallbackCopy(r.body,done))}
 else fallbackCopy(r.body,done);}
function openReportIssue(){const r=reportText(),ok=$('#rp-ok');
 if(!r.title||!r.country||!r.who){ok.textContent='Fill the problem, country, and who feels it first — the rest can be short.';return false}
 if(!r.newsUrl||!r.newsOutlet||!r.newsTitle||!r.newsDate){ok.textContent='A verified news link is required: outlet, article title, date, and link. A complaint without a news source cannot be pinned.';return false}
 window.open(REPO+'/issues/new?title='+encodeURIComponent('Problem: '+r.title)+'&body='+encodeURIComponent(r.body),'_blank','noopener');return false}
function setupReportForm(){
 const catEl=$('#rp-category');if(!catEl)return;
 const cats=TAXONOMY&&TAXONOMY.categories?TAXONOMY.categories:{};
 DATA.forEach(prob=>{if(!cats[prob.category])cats[prob.category]=[]});
 catEl.innerHTML=Object.keys(cats).sort().map(c=>`<option>${esc(c)}</option>`).join('');
 const dl=$('#rp-countries');
 if(dl){const countries=new Set(DATA.map(prob=>prob.country));
  if(TAXONOMY&&TAXONOMY.locations&&TAXONOMY.locations.countries)Object.keys(TAXONOMY.locations.countries).forEach(c=>countries.add(c));
  dl.innerHTML=[...countries].sort().map(c=>`<option value="${esc(c)}">`).join('');}
}
function render(){
 const q=$('#q').value.toLowerCase(),c=$('#country').value,cat=$('#category').value,st=$('#status').value,han=$('#handler').value,ver=$('#verified')?$('#verified').value:'';
 let list=DATA.filter(p=>(!c||p.country===c)&&(!cat||p.category===cat)&&(!st||p.status===st)
  &&(!han||(han==='__none'?!solCount(p):(p.solutions||[]).some(s=>s.handler===han)))
  &&(ver===''||String(p.news_verified?1:0)===ver)
  &&(!q||JSON.stringify(p).toLowerCase().includes(q)));
 const sortMode=$('#sort')?$('#sort').value:'';
 if(sortMode==='votes')list=[...list].sort((a,b)=>voteCount(b)-voteCount(a)||solCount(a)-solCount(b));
 else if(sortMode==='solutions')list=[...list].sort((a,b)=>solCount(b)-solCount(a));
 else if(sortMode==='open')list=[...list].sort((a,b)=>(solCount(a)?1:0)-(solCount(b)?1:0)||voteCount(b)-voteCount(a));
 const totalSol=DATA.reduce((n,p)=>n+solCount(p),0);
 const totalVotes=DATA.reduce((n,prob)=>n+voteCount(prob),0);
 const verCount=DATA.filter(p=>p.news_verified).length;
 const mappedCount=DATA.filter(p=>existingList(p).length).length;
 $('#count').textContent=list.length+' of '+DATA.length+' problems pinned · '+verCount+' verified by news · '+mappedCount+' with an existing service mapped · '+totalSol+' text solutions · '+totalVotes+' “I feel this too” votes (public count + your browser)';
 $('#empty').style.display=list.length?'none':'block';
 $('#board').innerHTML=list.map(p=>`<article class="card" id="notice-${p.id}">
  <span class="cat">${esc(catPath(p))}</span><span class="status ${p.status==='Partially solved'?'part':''}">${esc(p.status)}</span>
  <h2>${esc(p.title)}</h2><div class="place">${esc(locPath(p))}</div>${sourceLabel(p)}
  <p class="meta"><strong>Who:</strong> ${esc(p.who)}<br><strong>How often:</strong> ${esc(p.frequency)}</p>
  <p class="gap"><strong>The gap:</strong> ${esc(p.gap)}</p>
  <p class="idea"><strong>A fix a local could build:</strong> ${esc(p.idea)}</p>
  <p class="solcount">${solCount(p)?solCount(p)+' solution'+(solCount(p)>1?'s':'')+' pinned — '+[...new Set(p.solutions.map(s=>s.handler))].join(' · '):'No solution pinned yet'}</p>
  ${existingLine(p)}
  ${voteHtml(p)}
  <button class="toggle" onclick="this.nextElementSibling.classList.toggle('open')">Read the notice · solutions</button>
  <div class="detail">${sourceDetail(p)}<h3>Evidence</h3><p>${esc(p.evidence)}</p><h3>What exists now</h3><p>${esc(p.existing)}</p>
  ${p.source?`<p><a href="${esc(p.source)}" target="_blank" rel="noopener">Source / working example</a></p>`:''}
  ${existingHtml(p)}${businessHtml(p)}${relatedHtml(p)}${solutionsHtml(p)}${formHtml(p)}</div></article>`).join('');
}
async function init(){
 if(!DATA){const r=await fetch('data/problems.json');DATA=(await r.json()).problems}
 if(!TAXONOMY){try{const tr=await fetch('data/taxonomy.json');TAXONOMY=await tr.json()}catch(e){}}
 fill('#country',DATA.map(p=>p.country));fill('#category',DATA.map(p=>p.category));fill('#status',DATA.map(p=>p.status));
 setupReportForm();
 ['#q','#country','#category','#status','#handler','#sort','#verified'].forEach(s=>{const el=$(s);if(el)el.addEventListener('input',render)});render();openFromHash();
}
init();

function openFromHash(){
 const m=location.hash.match(/^#notice-(.+)$/); if(!m)return;
 const card=document.getElementById('notice-'+m[1]); if(!card)return;
 const d=card.querySelector('.detail'); if(d)d.classList.add('open');
 setTimeout(()=>card.scrollIntoView({behavior:'smooth',block:'start'}),60);
}
window.addEventListener('hashchange',openFromHash);
