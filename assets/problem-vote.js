/* Vote box on generated problem pages. Same browser storage and honest
   stage as the board: public recorded votes + this browser's choice. */
(function(){
  var box=document.querySelector('[data-vote-problem]');
  if(!box)return;
  var id=box.getAttribute('data-vote-problem');
  var pubAgree=parseInt(box.getAttribute('data-votes-agree')||'0',10)||0;
  var pubDisagree=parseInt(box.getAttribute('data-votes-disagree')||'0',10)||0;
  function myVotes(){
    try{
      var saved=localStorage.getItem('sb-votes-v2');
      if(saved!==null){var v=JSON.parse(saved);return v&&typeof v==='object'?v:{}}
      var old=JSON.parse(localStorage.getItem('sb-votes-v1')||'{}'),out={};
      Object.keys(old||{}).forEach(function(k){if(old[k])out[k]='agree'});
      localStorage.setItem('sb-votes-v2',JSON.stringify(out));return out;
    }catch(e){return{}}
  }
  function render(){
    var live=window.SPVote&&SPVote.totalsFor(id);
    var recorded=window.SPVote?SPVote.mineFor(id):undefined;
    var mine=recorded!==undefined?recorded:myVotes()[id];
    var extra=recorded!==undefined?0:1;
    var agree=(live?live.agree||0:pubAgree)+(extra&&mine==='agree'?1:0);
    var disagree=(live?live.disagree||0:pubDisagree)+(extra&&mine==='disagree'?1:0);
    var total=agree+disagree;
    var agreePct=total?Math.round(agree/total*100):0;
    var disagreePct=total?100-agreePct:0;
    box.querySelector('.agree-pct').textContent=agreePct+'% agree';
    box.querySelector('.disagree-pct').textContent=disagreePct+'% disagree';
    box.querySelector('.agree-bar').style.width=agreePct+'%';
    box.querySelector('.disagree-bar').style.width=disagreePct+'%';
    box.querySelector('.vote-meta').textContent=total?
      agree+' agree · '+disagree+' disagree · '+total+' voter'+(total===1?'':'s'):
      'No votes yet';
    ['agree','disagree'].forEach(function(choice){
      var btn=box.querySelector('[data-vote-choice="'+choice+'"]');
      var on=mine===choice;
      btn.classList.toggle('voted',on);
      btn.setAttribute('aria-pressed',String(on));
      btn.textContent=(on?'✓ ':'')+(choice==='agree'?'I feel this too':"I don't feel this");
    });
    var actions=box.querySelector('[data-vote-actions]');
    if(actions&&window.SPVote&&SPVote.configured)actions.innerHTML=mine?
      '<span class="vote-change">Counted live'+(SPVote.state.login?' · signed in as @'+SPVote.state.login:'')+'. Tap again to undo.</span>':
      '<span class="vote-change">Tap one — GitHub sign-in pops up, vote counted automatically.</span>';
    else if(actions)actions.innerHTML=mine?
      '<a class="vote-note" href="#" data-vote-record>Make my vote count →</a>'+
      '<span class="vote-change">Nothing to fill in: sign in to GitHub and press submit — counted automatically. Tap again to undo.</span>':
      '<span class="vote-change">Tap one — that\'s your vote.</span>';
  }
  box.addEventListener('click',function(e){
    var btn=e.target.closest('[data-vote-choice]');
    if(btn){
      var choice=btn.getAttribute('data-vote-choice'),v=myVotes();
      var desired=v[id]===choice?null:choice;
      if(desired)v[id]=desired;else delete v[id];
      try{localStorage.setItem('sb-votes-v2',JSON.stringify(v))}catch(err){}
      render();
      if(window.SPVote&&SPVote.configured)
        SPVote.cast(id,desired).then(render).catch(function(){});
      return;
    }
    if(e.target.closest('[data-vote-record]')){
      e.preventDefault();
      var mine=myVotes()[id];
      if(!mine){box.querySelector('[data-vote-choice="agree"]').focus();return}
      var agree=mine==='agree';
      var body=(agree?'I feel this problem too.':'I do not feel this problem.')+
        '\n\nstillproblem-vote: '+id+' '+mine;
      window.open('https://github.com/dwijokosusilo777-ai/still-broken/issues/new?title='+
        encodeURIComponent('Vote ('+mine+'): '+box.getAttribute('data-problem-title'))+
        '&body='+encodeURIComponent(body),'_blank','noopener');
    }
  });
  if(window.SPVote)SPVote.onReady(render);
  render();
})();
