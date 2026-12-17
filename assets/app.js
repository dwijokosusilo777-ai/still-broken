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
function myVotes(){
 try{
  const saved=localStorage.getItem('sb-votes-v2');
  if(saved!==null){const v=JSON.parse(saved);return v&&typeof v==='object'?v:{}}
  const old=JSON.parse(localStorage.getItem('sb-votes-v1')||'{}'),v={};
  Object.keys(old||{}).forEach(id=>{if(old[id])v[id]='agree'});
  localStorage.setItem('sb-votes-v2',JSON.stringify(v));return v;
 }catch(e){return{}}
}
function publicVotes(p){
 const live=window.SPVote&&SPVote.totalsFor(p.id);
 if(live)return{agree:live.agree||0,disagree:live.disagree||0,live:true};
 const agree=Number.isFinite(p.votes_agree)?p.votes_agree:(p.votes||0);
 const disagree=Number.isFinite(p.votes_disagree)?p.votes_disagree:0;
 return{agree:Math.max(0,agree),disagree:Math.max(0,disagree)};
}
function voteStats(p){
 const pub=publicVotes(p);
 const recorded=window.SPVote?SPVote.mineFor(p.id):undefined;
 const mine=recorded!==undefined?recorded:myVotes()[p.id];
 const extra=recorded!==undefined?0:1; /* recorded vote already in live total */
 const agree=pub.agree+(extra&&mine==='agree'?1:0),disagree=pub.disagree+(extra&&mine==='disagree'?1:0);
 const total=agree+disagree;
 const agreePct=total?Math.round(agree/total*100):0;
 return{agree,disagree,total,agreePct,disagreePct:total?100-agreePct:0,mine};
}
function voteCount(p){return voteStats(p).agree}
function voteHtml(p){const s=voteStats(p);
 const voterLabel=s.total===1?'1 voter':s.total+' voters';
 return `<div class="vote-box" id="votebox-${p.id}">
  <div class="vote-question">Do you feel this problem too?</div>
  <div class="vote-row" role="group" aria-label="Vote on this problem">
   <button type="button" class="vote-btn agree${s.mine==='agree'?' voted':''}" id="vote-agree-${p.id}" aria-pressed="${s.mine==='agree'}" onclick="setVote('${p.id}','agree')">${s.mine==='agree'?'✓ ':''}I feel this too</button>
   <button type="button" class="vote-btn disagree${s.mine==='disagree'?' voted':''}" id="vote-disagree-${p.id}" aria-pressed="${s.mine==='disagree'}" onclick="setVote('${p.id}','disagree')">${s.mine==='disagree'?'✓ ':''}I don't feel this</button>
  </div>
  <div class="vote-result" aria-label="${s.total?s.agreePct+' percent agree, '+s.disagreePct+' percent disagree, '+s.total+' voters':'No votes yet'}">
   <div class="vote-pcts"><span class="agree-pct">${s.agreePct}% agree</span><span class="disagree-pct">${s.disagreePct}% disagree</span></div>
   <div class="vote-bar" aria-hidden="true"><span class="agree-bar" style="width:${s.agreePct}%"></span><span class="disagree-bar" style="width:${s.disagreePct}%"></span></div>
   <div class="vote-meta">${s.total?`${s.agree} agree · ${s.disagree} disagree · ${voterLabel}`:'No votes yet'}</div>
  </div>
  <div class="vote-actions">${window.SPVote&&SPVote.configured?(s.mine?`<span class="vote-change">Counted live${SPVote.state.login?' · signed in as @'+esc(SPVote.state.login):''}. Tap again to undo.</span>`:'<span class="vote-change">Tap one — GitHub sign-in pops up, vote counted automatically.</span>'):(s.mine?`<a class="vote-note" href="#" onclick="return openVoteIssue('${p.id}')">Make my vote count →</a><span class="vote-change">Nothing to fill in: sign in to GitHub and press submit — counted automatically. Tap again to undo.</span>`:'<span class="vote-change">Tap one — that\'s your vote.</span>')}</div>
 </div>`}
function setVote(id,choice){
 const v=myVotes();
 const desired=v[id]===choice?null:choice;
 if(desired)v[id]=desired;else delete v[id];
 try{localStorage.setItem('sb-votes-v2',JSON.stringify(v))}catch(e){}
 if(window.SPVote&&SPVote.configured){
  SPVote.cast(id,desired).then(()=>{const box=document.getElementById('votebox-'+id),prob=byId(id);
   if(box&&prob)box.outerHTML=voteHtml(prob);updateVoteSummary()}).catch(()=>{});
 }
 const sortEl=$('#sort');
 if(sortEl&&(sortEl.value==='votes'||sortEl.value==='open')){
  const open=[...document.querySelectorAll('.card .detail.open')].map(d=>d.closest('.card').id);render();
  open.forEach(cid=>{const c=document.getElementById(cid);if(c)c.querySelector('.detail').classList.add('open')});
 }else{
  const box=document.getElementById('votebox-'+id),prob=byId(id);
  if(box&&prob)box.outerHTML=voteHtml(prob);
  updateVoteSummary();
 }
 const btn=document.getElementById('vote-'+choice+'-'+id);if(btn)btn.focus({preventScroll:true});
}
function updateVoteSummary(){
 const el=$('#count');if(!el||!DATA)return;
 const totals=DATA.reduce((a,p)=>{const s=voteStats(p);a.agree+=s.agree;a.disagree+=s.disagree;a.total+=s.total;return a},{agree:0,disagree:0,total:0});
 el.dataset.voteSummary=totals.total+' voters across the board ('+totals.agree+' agree · '+totals.disagree+' disagree)';
 const base=el.textContent.split(' · ')[0];
 /* render() writes the full summary; this only refreshes it after an in-place vote. */
 if(el.dataset.baseSummary)el.textContent=el.dataset.baseSummary+' · '+el.dataset.voteSummary;
 else if(base)el.textContent=el.textContent.replace(/\d+ voters( shown)? across the board.*$/,el.dataset.voteSummary);
}
function openVoteIssue(id){const prob=byId(id),choice=myVotes()[id];
 if(!choice){const btn=document.getElementById('vote-agree-'+id);if(btn)btn.focus();return false}
 const agree=choice==='agree';
 const body=`${agree?'I feel this problem too.':'I do not feel this problem.'}\n\nstillproblem-vote: ${prob.id} ${choice}`;
 window.open(REPO+'/issues/new?title='+encodeURIComponent('Vote ('+choice+'): '+prob.title)+'&body='+encodeURIComponent(body),'_blank','noopener');return false}
function sourceLabel(p){const m=p.source_media;
 if(m&&m.url)return `<a class="src-label news-link" href="${esc(m.url)}" target="_blank" rel="noopener" title="${esc(m.title)}" aria-label="Read the verified news: ${esc(m.title)}">✓ Verified news (Tier ${esc(m.tier||2)}) · ${esc(m.outlet)}, ${esc(m.date)} · <strong>Read the news ↗</strong></a>`;
 return `<span class="src-label unverified">Not yet news-verified</span>`}
function sourceDetail(p){const m=p.source_media;
 if(m&&m.url)return `<h3>News source</h3><p>According to <strong>${esc(m.outlet)}</strong>, ${esc(m.date)}: <a class="news-source-link" href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.title)} ↗</a>. This board states only what that report said, with attribution; it adds no accusation of its own. Anyone mentioned may pin a reply or solution on this notice.</p>`;
 return `<h3>News source</h3><p><strong>Not yet news-verified</strong> — this pilot entry came from observation, not verified news. It is kept honestly and must not contain accusations against any named party. Found a verified news report about it? Propose it with the link so it can be verified.</p>`}
function handlerClass(h){return h==='Government'?'gov':h==='Private'?'priv':'comm'}
function existingList(p){return p.existing_solutions||[]}
/* Label rule: Solved only with nationwide coverage AND verified proof the
   problem fell (solved_proof). Partially solved needs a mapped service
   operating in this country (or Global); a foreign example alone stays
   Open gap. */
function localService(p){return existingList(p).some(x=>{const c=String(x.country||'');
 return c===p.country||c.startsWith(p.country+' ')||c==='Global'||c.startsWith('Global')})}
function labelOf(p){const pr=p.solved_proof||{};
 if(localService(p)&&pr.url&&pr.text)return 'Solved';
 return localService(p)?'Partially solved':'Open gap'}
function labelClass(p){const l=labelOf(p);return l==='Solved'?'solved':l==='Partially solved'?'part':'gap'}
function existingLine(p){const e=existingList(p);
 if(!e.length)return `<p class="existing-line none"><strong>Open gap</strong> — no service mapped yet. That empty space is the gap.</p>`;
 return `<p class="existing-line"><strong>${labelOf(p)}</strong> — ${labelOf(p)==='Open gap'?'no service operating here yet; foreign examples mapped':'services mapped'}: `+e.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a> <span>(${esc(x.handler)}, ${esc(x.country)})</span>`).join(' · ')+`</p>`}
function existingHtml(p){const e=existingList(p);
 if(!e.length)return `<h3>Open gap — no service mapped yet</h3><p class="nosol">No SaaS, government website, or community service is mapped for this problem yet. Know one that already works? Add its official link in the form below.</p>`;
 return `<h3>${labelOf(p)} — services mapped (${e.length})</h3><p class="nosol">A mapped service does not mean the problem is solved: <strong>Solved</strong> needs nationwide coverage and verified proof the problem itself fell. A foreign example alone does not make it partially solved.</p>`+e.map(x=>`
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

function robotHtml(ai){
 const r=ai.robot;if(!r)return '';
 if(!r.relevant)return `<p><strong>The robot:</strong> ${esc(r.note)}</p>`;
 return `<p><strong>The robot:</strong> ${esc(r.name)}. ${esc(r.role)}</p>
 <p><strong>Robot limits:</strong> ${esc(r.limits)}</p>
 <p><strong>Estimated total cost to get one:</strong> ${esc(r.cost_total_usd)} <span>${esc(r.cost_basis)}</span></p>
 <p>Robot cost is our assessment — a range from published prices of similar robots, covering the unit, shipping, installation, operator training and first-year maintenance. Not a quote.</p>`;
}
function aiHtml(p){
 const ai=p.ai_solution;if(!ai)return '';
 return `<div class="ai-panel"><h3>How AI could solve this</h3>
 <p class="ai-challenge">${esc(ai.challenge||'Can AI solve this problem?')}</p>
 <p><span class="ai-readiness">${esc(ai.readiness)}</span> <span>AI readiness — our assessment</span></p>
 <p><strong>AI's role:</strong> ${esc(ai.role)}</p>
 <p><strong>Data it needs:</strong> ${esc(ai.data)}</p>
 <p><strong>Honest limits:</strong> ${esc(ai.limits)}</p>
 ${robotHtml(ai)}
 <p>Readiness is our assessment — not a promise AI will succeed, and not a claim the problem is solved.</p></div>`;
}
function businessHtml(p){
 const b=p.business_idea;if(!b)return aiHtml(p);
 return `<div class="biz"><h3>Business idea — the supply gap</h3>
 <p><strong>What is scarce / not built yet:</strong> ${esc(b.gap)}</p>
 <p><strong>Who would pay:</strong> ${esc(b.customer)}</p>
 <p><strong>How it makes money:</strong> ${esc(b.monetisation)}</p>${aiHtml(p)}</div>`;
}
function solutionsHtml(p){
 if(!solCount(p))return `<h3>Solutions pinned so far</h3><p class="nosol">None yet. This notice is waiting for its first fix — yours could be it, in plain text.</p>`;
 return `<h3>Solutions pinned so far (${solCount(p)})</h3>`+p.solutions.map(s=>`
  <div class="sol"><span class="handler ${handlerClass(s.handler)}">${esc(s.handler)}</span>
  <span class="solstatus">${esc(s.status)}</span>
  <p>${esc(s.text)}</p>${basedOnHtml(s)}${s.by?`<p class="solby">— ${esc(s.by)}</p>`:''}</div>`).join('');
}
/* Searchable dropdown over the official country list: the 195
   UN-recognised countries plus Hong Kong as a territory, from
   data/taxonomy.json. Typing filters by name, ISO code or alias
   (USA, Holland, Ivory Coast…); choosing always writes the official
   spelling, so no invented country can be submitted. Service-country
   fields also offer Global coverage — a service may cover many
   countries, a problem is always filed under one country/territory. */
let _places=null;
function normSearch(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
function officialPlaces(){
 if(_places)return _places;
 const loc=(TAXONOMY&&TAXONOMY.locations)||{};
 const codes=loc.country_codes||{},aliases=loc.country_aliases||{};
 const names=[...Object.keys(loc.countries||{}),...Object.keys(loc.territories||{})];
 const list=(names.length?names:[...new Set((DATA||[]).map(p=>p.country))])
  .map(name=>({name,code:codes[name]||'',
   aliases:Object.keys(aliases).filter(a=>aliases[a]===name)}))
  .sort((a,b)=>normSearch(a.name).localeCompare(normSearch(b.name)));
 _places={list,aliases};
 return _places;
}
function canonicalCountry(value,allowGlobal){
 const q=normSearch(value);if(!q)return '';
 if(allowGlobal&&q==='global')return 'Global';
 const {list,aliases}=officialPlaces();
 const hit=list.find(p=>normSearch(p.name)===q||normSearch(p.code)===q);
 if(hit)return hit.name;
 const alias=Object.keys(aliases).find(a=>normSearch(a)===q);
 return alias?aliases[alias]:'';
}
function enhanceCountryPickers(root){
 (root||document).querySelectorAll('.country-search:not([data-picker-ready])').forEach(input=>{
  input.dataset.pickerReady='1';
  const allowGlobal=input.dataset.allowGlobal==='1';
  const wrap=document.createElement('span');wrap.className='country-picker';
  input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
  const list=document.createElement('span');list.className='country-list';
  list.setAttribute('role','listbox');list.hidden=true;wrap.appendChild(list);
  input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-expanded','false');
  let active=-1,shown=[];
  function close(){list.hidden=true;input.setAttribute('aria-expanded','false');active=-1}
  function choose(name){input.value=name;close();input.dispatchEvent(new Event('change',{bubbles:true}))}
  function paint(){
   [...list.querySelectorAll('.country-option')].forEach((el,i)=>{
    el.classList.toggle('active',i===active);
    el.setAttribute('aria-selected',String(i===active));
    if(i===active)el.scrollIntoView({block:'nearest'});
   });
  }
  function show(){
   const q=normSearch(input.value);
   const {list:places}=officialPlaces();
   shown=places.filter(p=>!q||normSearch(p.name).includes(q)
     ||normSearch(p.code)===q||p.aliases.some(a=>normSearch(a).includes(q)));
   if(allowGlobal&&(!q||'global'.includes(q)))
    shown=[{name:'Global',code:'coverage',aliases:[]},...shown];
   list.innerHTML=shown.length?shown.map(p=>
    `<button type="button" class="country-option" role="option" aria-selected="false" data-name="${esc(p.name)}"><span>${esc(p.name)}${p.name==='Global'?' (coverage, not a country)':''}</span><small>${esc(p.code)}</small></button>`).join('')
    :'<span class="country-empty">No official country matches — check the spelling, or pick from the list.</span>';
   list.querySelectorAll('.country-option').forEach(el=>{
    el.addEventListener('pointerdown',e=>{e.preventDefault();choose(el.dataset.name)});
   });
   list.hidden=false;input.setAttribute('aria-expanded','true');active=-1;
  }
  input.addEventListener('focus',show);
  input.addEventListener('input',show);
  input.addEventListener('blur',()=>{
   const canon=canonicalCountry(input.value,allowGlobal);
   if(canon)input.value=canon;
   setTimeout(close,160);
  });
  input.addEventListener('keydown',e=>{
   if(e.key==='Escape'){close();return}
   if(list.hidden&&(e.key==='ArrowDown'||e.key==='ArrowUp')){show();return}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();
    active=e.key==='ArrowDown'?Math.min(active+1,shown.length-1):Math.max(active-1,0);
    paint();
   }else if(e.key==='Enter'&&active>=0&&shown[active]){
    e.preventDefault();choose(shown[active].name);
   }
  });
 });
}
function formHtml(p){
 return `<div class="propose"><h3>Submit a solution — text only</h3>
 <p class="howto">Write the fix in plain words and say who should handle it, then tap Send my submission — that's it. It opens a prefilled form with everything you wrote. Submissions are screened strictly, and what passes is published gradually. No uploads, no photos.</p>
 <div class="propose-row">
  <label>Your name or alias (optional)<input id="by-${p.id}" type="text" placeholder="Anonymous is fine"></label>
  <label>Who should handle it?<select id="han-${p.id}">${HANDLERS.map(h=>`<option>${h}</option>`).join('')}</select></label>
 </div>
 <label>Your solution<textarea id="sol-${p.id}" rows="3" placeholder="e.g. Council posts the fee table at every market gate…"></textarea></label>
 <div class="propose-row">
  <label>A service already exists? Service / website name (optional)<input id="svc-name-${p.id}" type="text" placeholder="e.g. FixMyStreet"></label>
  <label>Who runs it?<select id="svc-han-${p.id}"><option value="">—</option>${HANDLERS.map(h=>`<option>${h}</option>`).join('')}</select></label>
 </div>
 <label>Service country / coverage (optional)<input id="svc-country-${p.id}" class="country-search" data-allow-global="1" type="text" autocomplete="off" placeholder="Type to search countries… or Global"></label>
 <label>Official link to that service (optional)<input id="svc-url-${p.id}" type="url" placeholder="https://… official SaaS / government / community page"></label>
 <div class="propose-btns">
  <a class="toggle" id="gh-${p.id}" href="#" target="_blank" rel="noopener" onclick="return openIssue('${p.id}')">Send my submission →</a>
  <button type="button" class="toggle ghost" onclick="copySolution('${p.id}')">Copy instead</button>
 </div>
 <p class="copied" id="ok-${p.id}"></p></div>`;
}
function solutionText(id){
 const p=DATA.find(x=>x.id===id);
 const text=$('#sol-'+id).value.trim(),handler=$('#han-'+id).value,by=$('#by-'+id).value.trim();
 const svcName=($('#svc-name-'+id)||{}).value?$('#svc-name-'+id).value.trim():'',svcUrl=($('#svc-url-'+id)||{}).value?$('#svc-url-'+id).value.trim():'',svcHan=($('#svc-han-'+id)||{}).value||'';
 const svcCountryRaw=($('#svc-country-'+id)||{}).value?$('#svc-country-'+id).value.trim():'';
 const svcCountry=canonicalCountry(svcCountryRaw,true)||svcCountryRaw;
 return {p,text,handler,by,svcName,svcUrl,svcHan,svcCountry,
  svcCountryValid:!svcCountryRaw||!!canonicalCountry(svcCountryRaw,true),
  body:`Solution for: ${p.title} (${locPath(p)}) [${p.id}]\nCategory: ${catPath(p)}\nCopies/adapts (based_on, e.g. p38#0, optional): \nHandler: ${handler}\nStatus: Proposed\nBy: ${by||'Anonymous'}\nExisting service, if any (optional): ${svcName||'-'}\nOfficial link: ${svcUrl||'-'}\nRun by: ${svcHan||'-'}\nService country / coverage: ${svcCountry||'-'}\n\n${text}`};
}
function copySolution(id){
 const s=solutionText(id),ok=$('#ok-'+id);
 if(!s.svcCountryValid){ok.textContent='Pick the service country from the searchable list — type to search the country list, or choose Global coverage.';return}
 if(!s.text&&!(s.svcName&&s.svcUrl)){ok.textContent='Write the solution first — or add the name and official link of a service that already solves this.';return}
 const done=()=>{ok.textContent='Copied. Paste it anywhere to send it in — it will be screened strictly, and what passes is published gradually.'};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s.body).then(done,()=>fallbackCopy(s.body,done))}
 else fallbackCopy(s.body,done);
}
function fallbackCopy(text,done){
 const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);
 ta.select();try{document.execCommand('copy')}catch(e){}ta.remove();done();
}
function openIssue(id){
 const s=solutionText(id),ok=$('#ok-'+id);
 if(!s.svcCountryValid){ok.textContent='Pick the service country from the searchable list — type to search the country list, or choose Global coverage.';return false}
 if(!s.text&&!(s.svcName&&s.svcUrl)){ok.textContent='Write the solution first — or add the name and official link of a service that already solves this.';return false}
 const url=REPO+'/issues/new?title='+encodeURIComponent('Solution: '+s.p.title)+'&body='+encodeURIComponent(s.body);
 window.open(url,'_blank','noopener');return false;
}
function reportText(){
 const v=id=>{const el=$(id);return el?el.value.trim():''};
 const title=v('#rp-title'),countryRaw=v('#rp-country'),place=v('#rp-place'),
  category=v('#rp-category'),who=v('#rp-who'),newsUrl=v('#rp-news-url'),newsOutlet=v('#rp-news-outlet'),newsTitle=v('#rp-news-title'),newsDate=v('#rp-news-date'),
  frequency=v('#rp-frequency'),by=v('#rp-by'),gap=v('#rp-gap'),svcName=v('#rp-svc-name'),svcUrl=v('#rp-svc-url'),svcHan=v('#rp-svc-han'),
  svcCountryRaw=v('#rp-svc-country');
 const country=canonicalCountry(countryRaw,false)||countryRaw;
 const svcCountry=canonicalCountry(svcCountryRaw,true)||svcCountryRaw;
 const body=`New problem report (verified news required)\n\nNews outlet: ${newsOutlet}\nArticle title: ${newsTitle}\nArticle date: ${newsDate}\nNews link: ${newsUrl}\n\nTitle: ${title}\nCountry: ${country}\nCity / area (detail for the description): ${place}\nCategory: ${category}\nWho feels it: ${who}\nHow often: ${frequency}\nReported by: ${by||'Anonymous'}\nExisting service, if any (optional): ${svcName||'-'}\nOfficial link: ${svcUrl||'-'}\nRun by: ${svcHan||'-'}\nService country / coverage: ${svcCountry||'-'}\n\nWhat is missing / tried so far:\n${gap}\n\nMaintainer: screen strictly and publish gradually what passes; rejected entries keep their written reason. Check the news link first (verified-news rule: state only what the outlet reported, with attribution; no campaigning, no candidate/party names, right of reply). Country is the main filter; city/area detail goes in the description. votes_agree and votes_disagree start at 0.`;
 return {title,country,who,newsUrl,newsOutlet,newsTitle,newsDate,body,
  countryValid:!!canonicalCountry(countryRaw,false),
  svcCountryValid:!svcCountryRaw||!!canonicalCountry(svcCountryRaw,true)};
}
function copyReport(){const r=reportText(),ok=$('#rp-ok');
 if(!r.title||!r.country||!r.who){ok.textContent='Fill the problem, country, and who feels it first — the rest can be short.';return}
 if(!r.countryValid){ok.textContent='Pick the country from the searchable list — type to search the country list, so the spelling is always the official one.';return}
 if(!r.svcCountryValid){ok.textContent='Pick the service country from the searchable list, or choose Global coverage.';return}
 if(!r.newsUrl||!r.newsOutlet||!r.newsTitle||!r.newsDate){ok.textContent='A verified news link is required: outlet, article title, date, and link. A complaint without a news source cannot be pinned.';return}
 const done=()=>{ok.textContent='Copied. Paste it anywhere to send it in — it will be screened strictly, and what passes is published gradually.'};
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(r.body).then(done,()=>fallbackCopy(r.body,done))}
 else fallbackCopy(r.body,done);}
function openReportIssue(){const r=reportText(),ok=$('#rp-ok');
 if(!r.title||!r.country||!r.who){ok.textContent='Fill the problem, country, and who feels it first — the rest can be short.';return false}
 if(!r.countryValid){ok.textContent='Pick the country from the searchable list — type to search the country list, so the spelling is always the official one.';return false}
 if(!r.svcCountryValid){ok.textContent='Pick the service country from the searchable list, or choose Global coverage.';return false}
 if(!r.newsUrl||!r.newsOutlet||!r.newsTitle||!r.newsDate){ok.textContent='A verified news link is required: outlet, article title, date, and link. A complaint without a news source cannot be pinned.';return false}
 window.open(REPO+'/issues/new?title='+encodeURIComponent('Problem: '+r.title)+'&body='+encodeURIComponent(r.body),'_blank','noopener');return false}
function setupReportForm(){
 const catEl=$('#rp-category');if(!catEl)return;
 const cats=TAXONOMY&&TAXONOMY.categories?TAXONOMY.categories:{};
 DATA.forEach(prob=>{if(!cats[prob.category])cats[prob.category]=[]});
 catEl.innerHTML=Object.keys(cats).sort().map(c=>`<option>${esc(c)}</option>`).join('');
 enhanceCountryPickers(document);
}
function render(){
 const q=$('#q').value.toLowerCase(),c=$('#country').value,cat=$('#category').value,st=$('#status').value,han=$('#handler').value,ver=$('#verified')?$('#verified').value:'';
 let list=DATA.filter(p=>(!c||p.country===c)&&(!cat||p.category===cat)&&(!st||labelOf(p)===st)
  &&(!han||(han==='__none'?!solCount(p):(p.solutions||[]).some(s=>s.handler===han)))
  &&(ver===''||String(p.news_verified?1:0)===ver)
  &&(!q||JSON.stringify(p).toLowerCase().includes(q)));
 const sortMode=$('#sort')?$('#sort').value:'';
 const byMostFelt=(a,b)=>{const x=voteStats(a),y=voteStats(b);return y.agreePct-x.agreePct||y.total-x.total||y.agree-x.agree};
 if(sortMode==='votes')list=[...list].sort(byMostFelt);
 else if(sortMode==='solutions')list=[...list].sort((a,b)=>solCount(b)-solCount(a));
 else if(sortMode==='open')list=[...list].sort((a,b)=>(solCount(a)?1:0)-(solCount(b)?1:0)||byMostFelt(a,b));
 const totalSol=DATA.reduce((n,p)=>n+solCount(p),0);
 const voteTotals=DATA.reduce((a,p)=>{const s=voteStats(p);a.agree+=s.agree;a.disagree+=s.disagree;a.total+=s.total;return a},{agree:0,disagree:0,total:0});
 const verCount=DATA.filter(p=>p.news_verified).length;
 const mappedCount=DATA.filter(p=>existingList(p).length).length;
 const countEl=$('#count');
 const solvedCount=DATA.filter(p=>labelOf(p)==='Solved').length;
 countEl.dataset.baseSummary='Everyday problems, challenged to AI · verified news where available · solved only when nationwide and proven · partially solved where a service is mapped · open gaps where none is yet · can AI solve it?';
 countEl.dataset.voteSummary=voteTotals.total+' voters across the board ('+voteTotals.agree+' agree · '+voteTotals.disagree+' disagree)';
 countEl.textContent=countEl.dataset.baseSummary+' · '+countEl.dataset.voteSummary;
 $('#empty').style.display=list.length?'none':'block';
 $('#board').innerHTML=list.map(p=>`<article class="card" id="notice-${p.id}">
  <span class="cat">${esc(catPath(p))}</span><span class="status ${labelClass(p)}">${esc(labelOf(p))}</span>
  <h2>${window.SEO_LINKS&&SEO_LINKS[p.id]?`<a href="${SEO_LINKS[p.id]}" style="color:inherit;text-decoration:none">${esc(p.title)}</a>`:esc(p.title)}</h2><div class="place">${esc(locPath(p))}</div>${sourceLabel(p)}
  <p class="meta"><strong>Who:</strong> ${esc(p.who)}<br><strong>How often:</strong> ${esc(p.frequency)}</p>
  <p class="gap"><strong>The gap:</strong> ${esc(p.gap)}</p>
  <p class="idea"><strong>A fix a local could build:</strong> ${esc(p.idea)}</p>
  <p class="solcount">${solCount(p)?solCount(p)+' solution'+(solCount(p)>1?'s':'')+' pinned — '+[...new Set(p.solutions.map(s=>s.handler))].join(' · '):'No solution pinned yet'}</p>
  ${existingLine(p)}
  ${voteHtml(p)}
  <button class="toggle" onclick="this.nextElementSibling.classList.toggle('open')">Read the notice · solutions</button>
  ${window.SEO_LINKS&&SEO_LINKS[p.id]?`<a class="toggle ghost" style="text-decoration:none;display:inline-block" href="${SEO_LINKS[p.id]}">Problem page →</a>`:''}
  <div class="detail">${sourceDetail(p)}<h3>Evidence</h3><p>${esc(p.evidence)}</p><h3>What exists now</h3><p>${esc(p.existing)}</p>
  ${p.source?`<p><a href="${esc(p.source)}" target="_blank" rel="noopener">Source / working example</a></p>`:''}
  ${existingHtml(p)}${businessHtml(p)}${relatedHtml(p)}${solutionsHtml(p)}${formHtml(p)}</div></article>`).join('');
 enhanceCountryPickers($('#board'));
}
/* Floating, foldable board filters: folded by default (only the Filters
   pill shows), panel floats above the board when opened. */
function setupBoardFilters(){
 const dock=$('#filter-dock'),toggle=$('#board-filter-toggle'),panel=$('#board-filters'),close=$('#board-filter-close'),badge=$('#filter-active');
 if(!dock||!toggle||!panel)return;
 const fields=['#q','#country','#category','#status','#handler','#sort','#verified'].map(s=>$(s)).filter(Boolean);
 function updateBadge(){
  const n=fields.filter(el=>el.value).length;
  if(badge){badge.hidden=!n;badge.textContent=n?n+' active':''}
 }
 function setOpen(open,focusToggle){
  panel.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  if(!open&&focusToggle)toggle.focus({preventScroll:true});
 }
 toggle.addEventListener('click',()=>setOpen(panel.hidden));
 if(close)close.addEventListener('click',()=>setOpen(false,true));
 document.addEventListener('click',e=>{if(!panel.hidden&&!dock.contains(e.target))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)setOpen(false,true)});
 fields.forEach(el=>{el.addEventListener('input',updateBadge);el.addEventListener('change',updateBadge)});
 updateBadge();
}
async function init(){
 if(!DATA){const r=await fetch('data/problems.json');DATA=(await r.json()).problems}
 if(!TAXONOMY){try{const tr=await fetch('data/taxonomy.json');TAXONOMY=await tr.json()}catch(e){}}
 fill('#country',DATA.map(p=>p.country));fill('#category',DATA.map(p=>p.category));fill('#status',['Solved','Partially solved','Open gap'].filter(s=>DATA.some(p=>labelOf(p)===s)));
 setupReportForm();
 setupBoardFilters();
 ['#q','#country','#category','#status','#handler','#sort','#verified'].forEach(s=>{const el=$(s);if(el)el.addEventListener('input',render)});render();openFromHash();
}
init();
if(window.SPVote)SPVote.onReady(()=>{if(DATA)render()});

function openFromHash(){
 const m=location.hash.match(/^#notice-(.+)$/); if(!m)return;
 const card=document.getElementById('notice-'+m[1]); if(!card)return;
 const d=card.querySelector('.detail'); if(d)d.classList.add('open');
 setTimeout(()=>card.scrollIntoView({behavior:'smooth',block:'start'}),60);
}
window.addEventListener('hashchange',openFromHash);
