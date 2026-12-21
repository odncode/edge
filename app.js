{
'use strict';
const VERSION='0.8.4';
const C=E.C,$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mean=E.u.mean,sec=ms=>(ms/1000).toFixed(1)+'s';
const S={rounds:[],meta:{}};E.S=S;
let R=null,LS=null;

/* ---------- storage ---------- */
const store={db:null,ok:false,mem:{rounds:new Map(),meta:new Map()},
  async open(){try{this.db=await new Promise((res,rej)=>{const r=indexedDB.open('edge-qt',1);
    r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('rounds'))d.createObjectStore('rounds',{keyPath:'id'});if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta')};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('blocked'))});this.ok=true}catch(e){this.ok=false}},
  tx(n,mode,fn){return new Promise((res,rej)=>{const t=this.db.transaction(n,mode);const q=fn(t.objectStore(n));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  async rounds(){return this.ok?(await this.tx('rounds','readonly',s=>s.getAll()))||[]:[...this.mem.rounds.values()]},
  async putRound(r){if(this.ok)await this.tx('rounds','readwrite',s=>s.put(r));else this.mem.rounds.set(r.id,r)},
  async meta(){if(!this.ok)return Object.fromEntries(this.mem.meta);const k=await this.tx('meta','readonly',s=>s.getAllKeys()),v=await this.tx('meta','readonly',s=>s.getAll());const o={};(k||[]).forEach((x,i)=>o[x]=v[i]);return o},
  async setMeta(k,v){if(this.ok)await this.tx('meta','readwrite',s=>s.put(v,k));else this.mem.meta.set(k,v)},
  async clear(){if(this.ok){await this.tx('rounds','readwrite',s=>s.clear());await this.tx('meta','readwrite',s=>s.clear())}else{this.mem.rounds.clear();this.mem.meta.clear()}}};
async function saveMeta(){try{for(const[k,v]of Object.entries(S.meta))await store.setMeta(k,JSON.parse(JSON.stringify(v)))}catch(e){toast('Could not save progress')}}

/* ---------- screens ---------- */
const SCREENS=['home','round','results','lesson','stats','data','range','bet','trade','puzzle'];
var homeDay=null; // the day the home screen was last drawn for
function show(id){for(const s of SCREENS)$(s).classList.toggle('hidden',s!==id);window.scrollTo(0,0)}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2800)}
const RED=s=>s==='♥'||s==='♦';
const MODES=[['quick','♠','Quick-fire'],['range','♦','Ranges'],['bet','♣','Betting'],['trade','♥','Trading'],['puzzle','★','Puzzle']];

function withSession(notes){const m=E.M(),mins=E.todayMinutes(),d=E.dk(Date.now());
  if(mins>=14&&m.nudgeDay!==d){m.nudgeDay=d;saveMeta();return[...notes,{k:'good',t:`That's about ${mins} minutes today, a full session. A good place to stop, or keep going: the button always knows what's next.`}]}return notes}
const MODENAME=k=>(MODES.find(x=>x[0]===k)||[,,k])[2];
function renderHome(){
  homeDay=E.dk(Date.now());
  const m=E.M(),rd=E.readiness(),step=E.nextStep(),open={quick:true,range:true,bet:!!m.bOpen,trade:!!m.tOpen,puzzle:!!m.pOpen};
  let h=`<div class="top"><div class="logo glow">EDGE</div><div class="chips"><span class="chipc"><i></i>${E.streak()}d</span></div></div>
    <div class="hand">${MODES.map(([k,s,n])=>open[k]?`<div class="mc ${RED(s)?'red':''}${E.freshness(k)<1?' fade':''}"><span class="cn">${s}</span><i class="f" data-f="${(rd.modes[k]*100).toFixed(1)}"></i><span class="s">${s}</span><span class="n">${n}</span><span class="pc">${Math.round(rd.modes[k]*100)}%</span></div>`
      :`<div class="mc back"><span class="s">${s}</span><span class="n">${n}<br>locked</span></div>`).join('')}</div>
    <div class="ready"><div class="rhead"><b>${Math.round(rd.total*100)}%</b><span class="fin">JS READY ⚑</span></div><div class="rbar"><i id="rfill"></i></div>
      <div class="focus">${(()=>{const fad=MODES.filter(([k])=>open[k]&&E.freshness(k)<1).map(([k,,n])=>n);return(rd.focus?`Most room to grow: <b>${esc(MODENAME(rd.focus))}</b>`:'')+(fad.length?` · Fading from lack of play: <b>${esc(fad.join(', '))}</b>`:'')})()}</div></div>
    <button class="deal" id="go">${esc(step.label.toUpperCase())}<small>${esc(step.sub)}</small></button>
    <div class="today"><span>${E.today()} sets today · about ${E.todayMinutes()} min</span><span>${m.active.length} of ${E.CONCEPTS.length} quick-fire cards</span></div>
    ${m.active.length?`<div class="hd"><div class="t">YOUR HAND</div><div class="hc">${(()=>{const st=E.conceptStats(),wk=E.weak();return E.CONCEPTS.map(c=>m.active.includes(c.id)?`<span class="${RED(c.suit)?'r':''}"><b>${c.suit}</b>${esc(c.name)}<em class="${wk.includes(c.id)?'w':''}">${st[c.id].n>=5?Math.round(st[c.id].acc*100)+'%':'new'}</em></span>`:`<span class="fd">? ?</span>`).join('')})()}</div></div>`:''}
    <div class="links"><a href="#" data-go="stats">Stats</a> · <a href="#" data-go="data">Backup</a></div>`;
  if(!store.ok)h+=`<p class="small" style="text-align:center;color:var(--red)">Storage isn't available here, so progress lasts only until you close this page.</p>`;
  $('home').innerHTML=h;$('go').onclick=()=>go(step);show('home');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const f=$('rfill');if(f)f.style.width=(rd.total*100).toFixed(1)+'%';
    document.querySelectorAll('.mc .f').forEach(x=>x.style.height=x.dataset.f+'%')}));
}
function go(step){step=step||E.nextStep();
  if(step.kind==='lesson')return startLesson(step.q);
  if(step.kind==='rlesson')return startRangeLesson(step.id);
  if(step.kind==='range')return startRange(step.lvl);
  if(step.kind==='blesson')return startBetLesson(step.id);
  if(step.kind==='bet')return startBet();
  if(step.kind==='tlesson')return startTradeLesson(step.id);
  if(step.kind==='plesson')return startPuzzleLesson(step.id);
  if(step.kind==='puzzle')return startPZ({mode:'day'});
  if(step.kind==='trade')return step.mode==='desk'?startDesk():startTCards({mode:'int',kinds:E.interviewKinds()});
  startSet(step.kind);
}

/* ---------- keypad ---------- */
const KEYS=['7','8','9','B','4','5','6','/','1','2','3','.','-','0','OK'];
const keypad=()=>`<div class="pad" id="pad">${KEYS.map(k=>k==='OK'?`<button class="go" data-k="OK">ENTER</button>`:`<button${/[0-9]/.test(k)?'':' class="fn"'} data-k="${k}" aria-label="${k==='B'?'Backspace':k}">${k==='B'?'⌫':k==='-'?'−':k}</button>`).join('')}</div>`;
function edit(inp,k){if(k==='B')return inp.slice(0,-1);if(k==='-')return inp.startsWith('-')?inp.slice(1):'-'+inp;
  if(k==='/'&&(inp.includes('/')||inp.includes('.')||!/\d$/.test(inp)))return inp;if(k==='.'&&(inp.includes('.')||inp.includes('/')))return inp;
  if(inp.replace('-','').length>=9)return inp;return inp+k}

/* ---------- sets ---------- */
function cardHTML(p){const c=E.CON[p.c];return`<div class="qc ${RED(c.suit)?'red':''}"><span class="pip tl">${c.suit}</span><span class="pip br">${c.suit}</span><div class="cname">${esc(c.name)}</div><div class="qt">${esc(p.q)}</div></div>`}
function startSet(kind,only){
  if(kind==='facts'&&!E.pickConcept('fact'))kind='setups';
  const timed=kind==='facts';
  R={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),ts:Date.now(),type:kind,only:only||null,timed,n:timed?0:C.SET_N,problems:[],score:0,t0:performance.now(),input:'',last:''};
  $('round').innerHTML=`<div class="rtop"><button class="quit" id="quit">✕ Quit</button><span id="rt">${timed?'2:00':`1 / ${R.n}`}</span><span>${timed?'Score ':''}<b id="rs">${timed?0:''}</b></span></div>
    <div class="tbar"><i id="tb"${timed?'':' style="width:0"'}></i></div>
    <div class="stage" id="stage"></div>${keypad()}`;
  $('quit').onclick=()=>{stop();R=null;toast('Set discarded');renderHome()};
  // no clock, time bar or live score on screen during a timed set; untimed sets keep their question count
  $('round').classList.toggle('notime',timed);
  show('round');next();if(timed){R.timer=setInterval(tick,200);tick()}
}
function next(){
  if(!R.timed&&R.problems.length>=R.n)return endSet();
  let p,i=0;do{p=R.only?E.gen(R.only):(R.timed?E.problem('fact'):(E.problem('setup')||E.problem()))}while(p&&p.q===R.last&&i++<20);
  if(!p){toast('No cards to deal yet');R=null;return renderHome()}
  R.last=p.q;R.cur=p;R.input='';R.tries=0;R.wv=[];R.p0=performance.now();R.busy=false;R.reveal=false;
  $('stage').innerHTML=`${cardHTML(p)}<div class="slot" id="slot"></div><div class="fb" id="fb">${R.timed?'':R.only?'Drill: use the method from the lesson':'Fraction or decimal'}</div>`;
  if(!R.timed){$('rt').textContent=`${R.problems.length+1} / ${R.n}`;$('tb').style.width=(100*R.problems.length/R.n)+'%'}
}
function paint(){const el=$('slot');if(R&&el&&!R.reveal)el.textContent=R.input}
function record(ok){const p=R.cur;R.problems.push({q:p.q,c:p.c,tier:p.tier,ans:E.u.fs(p.ans),ok,att:R.tries+(ok?1:0),ms:Math.round(performance.now()-R.p0),wv:R.wv.slice(0,4),steps:E.steps(p)})}
function press(k){
  if(!R||R.busy)return;
  if(R.reveal){if(k==='OK'){R.reveal=false;next()}return}
  if(k!=='OK'){R.input=edit(R.input,k);$('slot').classList.remove('bad');return paint()}
  if(!E.parse(R.input))return;
  if(E.check(R.cur,R.input)){record(R.tries===0);if(R.tries===0)R.score++;
    const s=$('slot');s.classList.add('okk');if(R.timed)$('rs').textContent=R.score;R.busy=true;setTimeout(()=>{if(R){R.busy=false;next()}},R.timed?160:380);return}
  R.tries++;R.wv.push(R.input);const s=$('slot');s.classList.remove('bad');void s.offsetWidth;s.classList.add('bad');try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}
  if(R.timed){if(R.tries>=2)return showAnswer(900);R.input='';setTimeout(()=>{if(R){s.classList.remove('bad');paint()}},220);return}
  if(R.tries===1){$('fb').textContent='Not quite. One more go.';R.input='';setTimeout(()=>{if(R){s.classList.remove('bad');paint()}},240);return}
  showAnswer(0);
}
function showAnswer(autoMs){record(false);const p=R.cur,st=E.steps(p);
  if(autoMs){$('slot').textContent=E.u.fs(p.ans);$('slot').className='slot';$('fb').textContent='Answer shown';R.busy=true;setTimeout(()=>{if(R){R.busy=false;next()}},autoMs);return}
  R.reveal=true;
  $('stage').innerHTML=`${cardHTML(p)}<div class="sol"><div class="ans">= ${esc(E.u.fs(p.ans))}</div><ol>${st.map(s=>`<li>${mx(s)}</li>`).join('')}</ol></div><div class="fb">Press ENTER for the next card</div>`;
}
function tick(){if(!R)return;const left=Math.max(0,C.FACT_MS-(performance.now()-R.t0)),s=Math.ceil(left/1000);
  $('rt').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');$('tb').style.width=(100*left/C.FACT_MS)+'%';if(left<=0)endSet()}
function stop(){if(R&&R.timer)clearInterval(R.timer)}
async function endSet(){if(!R||R.ending)return;R.ending=true;stop();const x=R;R=null;
  const r={id:x.id,ts:x.ts,type:x.type,only:x.only,score:x.score,problems:x.problems.map(({steps,...p})=>p),v:1};
  S.rounds.push(r);try{await store.putRound(r)}catch(e){toast('Could not save this set')}
  const notes=E.afterSet();await saveMeta();renderResults(r,x.problems,notes);
}
function renderResults(r,full,notes){
  const ok=full.filter(p=>p.ok).length,nx=E.nextStep(),miss=full.filter(p=>!p.ok);
  let h=`<p class="kick" style="margin:8px 0 0">${r.type==='facts'?'QUICK-FIRE · TIMED':r.type==='drill'?'DRILL · '+esc(E.CON[r.only].name.toUpperCase()):'QUICK-FIRE'}</p><div class="big glow">${r.type==='facts'?r.score:`${ok}/${full.length}`}</div>
    <p style="margin:0;color:var(--mut)">${r.type==='facts'?`correct in 2 minutes · ${miss.length} miss${miss.length===1?'':'es'}`:`right first time · ${full.length?sec(mean(full.map(p=>p.ms)))+' average':''}`}</p>`;
  for(const n of withSession(notes))h+=`<div class="note ${n.k}">${esc(n.t)}</div>`;
  const list=miss.length?miss:full.slice().sort((a,b)=>b.ms-a.ms).slice(0,3);
  if(list.length)h+=`<div class="card"><b>${miss.length?'Missed':'Slowest'}</b>${list.map(p=>`<details><summary><span>${esc(p.q)}</span><span>${esc(p.ans)}</span></summary><ol>${p.steps.map(s=>`<li>${mx(s)}</li>`).join('')}</ol></details>`).join('')}</div>`;
  h+=`<button class="deal" id="again" style="margin-top:16px">${esc(nx.label.toUpperCase())}<small>${esc(nx.sub)}</small></button><div class="links"><a href="#" data-go="home">Table</a></div>`;
  $('results').innerHTML=h;$('again').onclick=()=>go(nx);show('results');
}

/* ---------- lessons ---------- */
function startLesson(q){let L;try{L=E.buildLesson(q)}catch(e){E.finishLesson(q);saveMeta();toast('Skipped a lesson that failed to load');return renderHome()}
  LS={q,L,phase:'read',ex:0,shown:1,ti:0,input:'',help:0,base:0,own:0,full:0,extra:0,used:new Set([L.ex.q,...(L.ex2?[L.ex2.q]:[]),...L.tries.map(t=>t.q)]),t0:Date.now()};renderLesson();show('lesson')}
function startTry(){const t=LS.L.tries[LS.ti];LS.base=LS.ti<2?1:0;LS.help=Math.min(LS.base,t.steps.length-1);LS.input='';LS.wrong=0}
function renderLesson(){const{L}=LS;let h=`<div class="top" style="margin-bottom:6px"><span class="kick">${L.fix?'LESSON':'NEW CARD'} · ${esc(L.suit)}</span><button class="quit" id="lq">Later</button></div><div class="lt">${esc(L.title)}</div>`;
  if(LS.phase==='read'){const ex=LS.ex===0?L.ex:L.ex2,last=LS.ex===1||!L.ex2;
    h+=`${LS.ex===0?`<div class="rule">${L.rule.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:`<p style="color:var(--mut);margin:0 0 8px">A harder type you'll also meet:</p>`}
      <div class="ex"><div style="font:600 12px Rubik;color:#6b6457">Example ${L.ex2?LS.ex+1+' of 2':''}</div><div class="q">${mx(ex.q)}</div>
      <ol>${ex.steps.slice(0,LS.shown).map((s,i)=>`<li${i===LS.shown-1?' class="new"':''}>${mx(s)}</li>`).join('')}</ol>${LS.shown<ex.steps.length?`<button class="tap" id="more">Next step</button>`:''}</div>
      ${LS.shown>=ex.steps.length?(last?`<button class="deal" id="ltry">YOUR TURN<small>${L.tries.length} guided tries · every question type · help fades</small></button>`:`<button class="deal" id="lex2">NEXT EXAMPLE<small>the hardest type on this card</small></button>`):''}`;
  }else if(LS.phase==='try'){const t=L.tries[LS.ti],n=L.tries.length;
    const note=LS.ti<2?'Step 1 is done for you.':'On your own now. Stuck? Show a step.';
    h+=`<p style="color:var(--mut);margin:0 0 8px">Try ${LS.ti+1} of ${n}${t.extra?' (one more of this type)':''} · ${note}</p>
      <div class="ex"><div class="q">${mx(t.q)}</div>${LS.help?`<ol>${t.steps.slice(0,LS.help).map((s,i)=>`<li${i>=LS.base?' class="new"':''}>${mx(s)}</li>`).join('')}</ol>`:''}
      ${LS.help<t.steps.length?`<button class="tap" id="lstep">${LS.help>=t.steps.length-1?'Show the answer':'Show a step'}</button>`:''}</div>
      <div class="slot" id="ta" style="margin:0 auto 12px">${esc(LS.input)}</div>${keypad()}`;
  }else{const n=L.tries.length;
    h+=`<div class="card"><b style="font-size:18px">${L.fix?'Lesson done.':'Card added to your hand.'}</b><p style="margin:8px 0 0">You solved <b>${LS.own} of ${n}</b> tries without seeing the answer.${LS.extra?` ${LS.extra} extra tr${LS.extra===1?'y was':'ies were'} added where you needed the full solution.`:''}</p>
      <p style="color:var(--mut);margin:6px 0 0">${L.fix?'Now a drill on just this card, then it\'s back to normal sets, where the gain has to show up.':'Now a drill on just this card. After that it mixes into your normal sets.'}</p></div><button class="deal" id="ldone">DRILL<small>8 ${esc(L.title)} questions</small></button>`;
  }
  $('lesson').innerHTML=h;$('lq').onclick=()=>{LS=null;renderHome()};
  if($('more'))$('more').onclick=()=>{LS.shown++;renderLesson()};
  if($('lex2'))$('lex2').onclick=()=>{LS.ex=1;LS.shown=1;renderLesson()};
  if($('ltry'))$('ltry').onclick=()=>{LS.phase='try';startTry();renderLesson()};
  if($('lstep'))$('lstep').onclick=()=>{LS.help++;renderLesson()};
  if($('ldone'))$('ldone').onclick=async()=>{const q=LS.q;LS=null;E.finishLesson(q);
    const r={id:Date.now().toString(36)+'L',ts:Date.now(),type:'lesson',lesson:q.c,score:0,problems:[]};S.rounds.push(r);try{await store.putRound(r)}catch(e){}
    await saveMeta();startSet('drill',q.c)};
}
function lessonPress(k){if(!LS||LS.phase!=='try'||LS.busy)return;const L=LS.L,t=L.tries[LS.ti],el=$('ta');
  if(k!=='OK'){LS.input=edit(LS.input,k);el.textContent=LS.input;el.classList.remove('bad');return}
  if(!E.parse(LS.input))return;
  if(E.check(t,LS.input)){el.classList.add('okk');LS.busy=true;const sawAll=LS.help>=t.steps.length;
    if(!sawAll)LS.own++;else if(LS.extra<3){L.tries.push(E.retryLike(LS.q.c,t.kind,LS.used));LS.used.add(L.tries[L.tries.length-1].q);LS.extra++}
    setTimeout(()=>{if(!LS)return;LS.busy=false;LS.ti++;if(LS.ti>=L.tries.length)LS.phase='done';else startTry();renderLesson()},450)}
  else{el.classList.remove('bad');void el.offsetWidth;el.classList.add('bad');LS.busy=true;LS.wrong++;
    setTimeout(()=>{if(!LS)return;LS.busy=false;LS.help=Math.min(t.steps.length,LS.help+1);LS.input='';renderLesson();if(LS.help<t.steps.length)toast('Not quite. Here\'s the next step.');else toast('Here\'s the full working. Type the answer, then you\'ll get one more like it.')},450)}
}


/* ---------- range game ---------- */
let RG=null;
const RKEYS=['7','8','9','B','4','5','6','K','1','2','3','M','.','0','B9','OK'];
const rkeypad=()=>`<div class="pad">${RKEYS.map(k=>k==='OK'?`<button class="go" data-k="OK" style="grid-column:span 1;font-size:15px;letter-spacing:.04em;line-height:1.1" id="rok">NEXT</button>`:k==='B9'?`<button class="fn" data-k="BIL">B</button>`:`<button${/[0-9]/.test(k)?'':' class="fn"'} data-k="${k}" aria-label="${k==='B'?'Backspace':k}">${k==='B'?'⌫':k}</button>`).join('')}</div>`;
const wu=(v,u)=>u==='£'?'£'+E.fmtN(v):E.fmtN(v)+(u?' '+u:'');
const words=s=>{const v=E.parseNum(s);if(!(v>0))return'';if(!/[KMB]$/.test(s)&&v<10000)return'';const u=[[1e9,'billion'],[1e6,'million'],[1e3,'thousand']];for(const[d,w]of u)if(v>=d)return'= '+(+(v/d).toPrecision(4)).toLocaleString('en-GB')+' '+w;return'= '+v.toLocaleString('en-GB')};
const showNum=s=>{const m=String(s).match(/^(\d*)(\.\d*)?([KMB]?)$/);if(!m)return s;const i=m[1]?Number(m[1]).toLocaleString('en-GB'):'';return i+(m[2]||'')+(m[3]||'')};
function startRange(lvl,lesson,drill,remind){
  RG={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),ts:Date.now(),lvl,problems:[],i:0,done:false,lesson:lesson||null,guide:lesson?E.rangeGuides[lesson]:null,n:lesson?5:E.RC.SET_N,drill:drill||null,remind:remind||null};
  $('range').innerHTML=`<div class="rtop"><button class="quit" id="rquit">✕ Quit</button><span id="rpos">${lesson?'Try 1 of 5':'1 / '+E.RC.SET_N}</span><span>${lvl}% sure</span></div>
    <div class="tbar"><i id="rtb" style="width:0"></i></div><div class="stage" id="rstage"></div>${rkeypad()}`;
  $('rquit').onclick=()=>{RG=null;toast('Set discarded');renderHome()};show('range');rnext();
}
function rnext(){if(RG.problems.length>=RG.n)return RG.lesson?endRangeLesson():endRange();
  const used=new Set(RG.problems.map(p=>p.q));let q,i=0;do{q=RG.guide?E.guideQuestion(RG.guide.src):RG.drill?E.guideQuestion(RG.drill):E.rangeQuestion(RG.lvl)}while(used.has(q.q)&&i++<40);
  RG.cur=q;RG.lo='';RG.hi='';RG.g='';RG.f=RG.guide&&RG.guide.kind==='guess'?'g':'lo';RG.rev=false;RG.p0=performance.now();rdraw(true);
  $('rpos').textContent=RG.lesson?`Try ${RG.problems.length+1} of 5`:`${RG.problems.length+1} / ${E.RC.SET_N}`;$('rtb').style.width=(100*RG.problems.length/RG.n)+'%';$('rok').textContent='NEXT'}
async function endRangeLesson(){const id=RG.lesson;RG=null;E.finishRangeLesson(id);
  const r={id:Date.now().toString(36)+'RL',ts:Date.now(),type:'rlesson',lesson:id,score:0,problems:[]};S.rounds.push(r);try{await store.putRound(r)}catch(e){}
  await saveMeta();toast('Now a drill on the same kind of question.');startRange((E.rangeGuides[id]||{}).lvl||90,null,E.rangeDrillSrc[id]||'mid',id)}
function guideText(){const G=RG.guide,q=RG.cur;if(!G)return RG.remind?'Technique: '+esc(E.remind[RG.remind]||''):'';
  if(RG.problems.length>=2){const lt=G.kind==='guess'?(RG.lesson==='l50'?'Best guess first, then a tight range around it: no numbers given this time.':E.lightGuide.guess):G.kind==='pieces'?E.lightGuide.pieces:RG.lesson==='refs'?E.lightGuide.events:E.lightGuide.ends;return esc(lt)+' <span style="opacity:.7">(less help now)</span>'}
  if(G.kind==='guess')return RG.f==='g'?'Step 1: your best single guess.':esc(G.hint(E.parseNum(RG.g),q));
  if(G.kind==='ends')return esc(RG.f==='lo'?G.lo:G.hi);
  if(G.kind==='pieces')return'Pieces: '+esc(q.how||'')+'. Build a middle estimate, then set the range around it.';return''}
function rdraw(full){const q=RG.cur;
  if(!full&&RG.f==='g'&&$('bg')){$('bg').querySelector('.v').textContent=showNum(RG.g);$('bg').querySelector('.w').textContent=words(RG.g);return}
  if(!full&&$('blo')&&!(RG.guide&&RG.guide.kind==='guess'&&(RG.f==='g')!==!!$('bg'))){$('blo').className='box'+(RG.f==='lo'?' on':'');$('bhi').className='box'+(RG.f==='hi'?' on':'');
    $('blo').querySelector('.v').textContent=showNum(RG.lo);$('bhi').querySelector('.v').textContent=showNum(RG.hi);$('blo').querySelector('.w').textContent=words(RG.lo);$('bhi').querySelector('.w').textContent=words(RG.hi);
    $('rfb').textContent=(RG.f==='lo'?'Smallest you\'d believe':'Largest you\'d believe')+' · K, M, B for thousands, millions, billions';if($('rguide'))$('rguide').innerHTML=guideText();return}
  const guessStep=RG.guide&&RG.guide.kind==='guess'&&RG.f==='g';
  $('rstage').innerHTML=`<div class="qc red"><span class="pip tl">♦</span><span class="pip br">♦</span><div class="cname">${RG.lvl}% range${q.rep?' · repeat':''}</div><div class="qt">${esc(q.q)}</div>${q.unit?`<div class="rq-unit">in ${esc(q.unit)}</div>`:''}</div>
    ${RG.guide||RG.remind?`<div class="note ${RG.guide?'level':''}" id="rguide" style="width:min(100%,400px);margin:0">${guideText()}</div>`:''}
    ${guessStep?`<div class="boxes" style="grid-template-columns:1fr"><button class="box on" id="bg"><div class="l">BEST GUESS</div><div class="v">${esc(showNum(RG.g))}</div><div class="w">${esc(words(RG.g))}</div></button></div>`:`<div class="boxes"><button class="box ${RG.f==='lo'?'on':''}" id="blo"><div class="l">LOW</div><div class="v">${esc(showNum(RG.lo))}</div><div class="w">${esc(words(RG.lo))}</div></button><button class="box ${RG.f==='hi'?'on':''}" id="bhi"><div class="l">HIGH</div><div class="v">${esc(showNum(RG.hi))}</div><div class="w">${esc(words(RG.hi))}</div></button></div>`}
    <div class="fb" id="rfb">${RG.f==='lo'?'Smallest you\'d believe':'Largest you\'d believe'} · K, M, B for thousands, millions, billions</div>`;
  if($('blo')){$('blo').onclick=()=>{RG.f='lo';rdraw()};$('bhi').onclick=()=>{RG.f='hi';rdraw()}}}
function rpress(k){if(!RG||RG.done)return;
  if(RG.rev){if(k==='OK'){RG.rev=false;rnext()}return}
  if(k==='TAB'){if(RG.f==='g')return;RG.f=RG.f==='lo'?'hi':'lo';return rdraw()}
  const f=RG.f;let v=RG[f];
  if(f==='g'&&k==='OK'){if(E.parseNum(RG.g)>0){RG.f='lo';return rdraw(true)}RG.g='';return rdraw()}
  if(k==='B')v=v.slice(0,-1);
  else if(k==='K'||k==='M'||k==='BIL'){const s=k==='BIL'?'B':k;if(/\d$/.test(v))v=v+s;else if(/[KMB]$/.test(v))v=v.slice(0,-1)+s}
  else if(k==='.'){if(!v.includes('.')&&!/[KMB]$/.test(v))v=(v||'0')+'.'}
  else if(/^[0-9]$/.test(k)){if(!/[KMB]$/.test(v)&&v.replace('.','').length<12)v=v+k}
  else if(k==='OK'){const lo=E.parseNum(RG.lo),hi=E.parseNum(RG.hi);
    if(f==='lo'){if(lo>0){RG.f='hi';if(RG.hi===''){$('rok').textContent='LOCK IN'}return rdraw()}RG.lo='';rdraw();return rbad('blo')}
    if(!(hi>0)){RG.hi='';rdraw();return rbad('bhi')}if(!(lo>0)){RG.f='lo';RG.lo='';rdraw();return rbad('blo')}
    if(hi<lo){toast('High must be at least low. Type it again.');RG.hi='';rdraw();return rbad('bhi')}
    return rlock(lo,hi)}
  RG[f]=v;rdraw()}
function rbad(id){const b=$(id);if(!b)return;b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad')}
function numberLine(lo,hi,v,lin){const W=400,H=86,a=Math.min(lo,v),b=Math.max(hi,v);let x;
  if(lin){const pad=Math.max(5,0.25*(b-a)),L=a-pad,R=b+pad;x=t=>20+(W-40)*(t-L)/(R-L)}
  else{const L=Math.log(a)-0.35*Math.max(0.2,Math.log(b/a)),R=Math.log(b)+0.35*Math.max(0.2,Math.log(b/a));x=t=>20+(W-40)*(Math.log(t)-L)/(R-L)}
  const hit=v>=lo&&v<=hi;
  return`<svg class="line" viewBox="0 0 ${W} ${H}" aria-label="Your range and the answer"><line x1="10" x2="${W-10}" y1="48" y2="48" stroke="#2c5552" stroke-width="2"/>
    <rect x="${x(lo)}" y="40" width="${Math.max(3,x(hi)-x(lo))}" height="16" rx="8" fill="${hit?'#56d39a':'#f4b73f'}" opacity=".85"/>
    <text x="${x(lo)}" y="76" fill="#8fb0a8" font-size="12" text-anchor="middle" font-family="Rubik">${esc(E.fmtN(lo))}</text><text x="${x(hi)}" y="76" fill="#8fb0a8" font-size="12" text-anchor="middle" font-family="Rubik">${esc(E.fmtN(hi))}</text>
    <line x1="${x(v)}" x2="${x(v)}" y1="22" y2="62" stroke="${hit?'#eef2e6':'#e8493f'}" stroke-width="3"/><text x="${x(v)}" y="16" fill="${hit?'#eef2e6':'#e8493f'}" font-size="13" font-weight="700" text-anchor="middle" font-family="Rubik">${esc(E.fmtN(v))}</text></svg>`}
function rlock(lo,hi){const q=RG.cur,hit=q.v>=lo&&q.v<=hi;
  RG.problems.push({id:q.id,q:q.q,v:q.v,unit:q.unit,tag:q.tag,lvl:RG.lvl,lo,hi,hit,ms:Math.round(performance.now()-RG.p0),rep:!!q.rep});RG.rev=true;
  $('rstage').innerHTML=`<div class="qc red" style="padding:18px 20px 16px;animation:none"><span class="pip tl">♦</span><div class="qt" style="font-size:17px">${esc(q.q)}</div></div>
    <div class="verdict ${hit?'ok':'no'}">${hit?'Caught it':'Missed'} · ${esc(wu(q.v,q.unit))}</div>${hit?(RG.lvl===50?`<div class="how">At 50%, aim to catch about half. If you catch nearly all, tighten.</div>`:''):`<div class="how">${E.missKind(RG.problems[RG.problems.length-1])==='close'?(RG.lvl===50?'Fine: at 50%, about half should miss. This one was close.':'Close: a slightly wider range would have caught it.'):(RG.lvl===50?'Way off: even a 50% range should be in the right ballpark.':'Way off: when you\'re unsure of the ballpark, go much wider, even 10× between low and high.')}</div>`}${numberLine(lo,hi,q.v,q.tag==='year')}${q.how?`<div class="how">How to build it: ${esc(q.how)}</div>`:''}<div class="fb">Press NEXT</div>`;
  $('rok').textContent='NEXT'}
async function endRange(){if(!RG||RG.done)return;RG.done=true;const x=RG;RG=null;
  const r={id:x.id,ts:x.ts,type:x.drill?'rdrill':'range',lvl:x.lvl,score:x.problems.filter(p=>p.hit).length,problems:x.problems,v:1};
  S.rounds.push(r);try{await store.putRound(r)}catch(e){toast('Could not save this set')}
  const notes=E.afterRange();await saveMeta();renderRangeResults(r,notes)}
function renderRangeResults(r,notes){const st=E.rangeStats()[r.lvl],nx=E.nextStep(),tgt=Math.round(E.RC.LV[r.lvl]*10);
  let h=`<p class="kick" style="margin:8px 0 0">${r.type==='rdrill'?'RANGE DRILL':'RANGES'} · ${r.lvl}%</p><div class="big glow">${r.score}/${r.problems.length}</div>
    <p style="margin:0;color:var(--mut)">caught · aim for about ${tgt} of 10</p>
    <div class="calib"><div><b>${st.n?Math.round(st.hit*100)+'%':'–'}</b><span>caught, last ${Math.min(st.n,E.RC.WIN)}</span></div><div><b>${r.lvl}%</b><span>target</span></div><div><b>${st.width?'×'+(st.width>=10?E.fmtN(Math.round(st.width)):st.width.toFixed(1)):'–'}</b><span>typical width (high ÷ low)</span></div></div>`;
  const cl=r.problems.filter(p=>E.missKind(p)==='close').length,far=r.problems.filter(p=>E.missKind(p)==='far').length;
  if(cl+far)h+=`<div class="note">${cl?`${cl} close miss${cl>1?'es':''}: a bit more width fixes these. `:''}${far?`${far} way off: on those, your whole range was in the wrong ballpark. When you're unsure, make the range much wider.`:''}</div>`;
  for(const n of withSession(notes))h+=`<div class="note ${n.k}">${esc(n.t)}</div>`;
  h+=`<div class="card"><b>This set</b>${r.problems.map(p=>`<details><summary><span>${p.hit?'✓':'✗'} ${esc(p.q)}</span><span>${esc(E.fmtN(p.v))}</span></summary><ol><li>Your range: ${esc(wu(p.lo,p.unit))} to ${esc(wu(p.hi,p.unit))}</li></ol></details>`).join('')}</div>`;
  h+=`<button class="deal" id="again" style="margin-top:16px">${esc(nx.label.toUpperCase())}<small>${esc(nx.sub)}</small></button><div class="links"><a href="#" data-go="home">Table</a></div>`;
  $('results').innerHTML=h;$('again').onclick=()=>go(nx);show('results')}
function startRangeLesson(id){const L=E.rangeLessons[id];LS={range:id,L,shown:1};
  const draw=()=>{let h=`<div class="top" style="margin-bottom:6px"><span class="kick">${id==='intro'?'NEW CARD':'LESSON'} · ♦</span><button class="quit" id="lq">Later</button></div><div class="lt">${esc(L.title)}</div>
    <div class="rule">${L.rule.map(x=>`<p>${esc(x)}</p>`).join('')}</div><div class="ex"><div style="font:600 12px Rubik;color:#6b6457">Example</div><div class="q">${esc(L.ex[0])}</div>
    <ol>${L.ex.slice(1,1+LS.shown).map((s,i)=>`<li${i===LS.shown-1?' class="new"':''}>${esc(s)}</li>`).join('')}</ol>${LS.shown<L.ex.length-1?`<button class="tap" id="more">Next step</button>`:''}</div>
    ${LS.shown>=L.ex.length-1?`<button class="deal" id="ldone">YOUR TURN<small>5 guided tries · less help each time · then a drill</small></button>`:''}`;
    $('lesson').innerHTML=h;$('lq').onclick=()=>{LS=null;renderHome()};
    if($('more'))$('more').onclick=()=>{LS.shown++;draw()};
    if($('ldone'))$('ldone').onclick=()=>{LS=null;startRange((E.rangeGuides[id]||{}).lvl||90,id)}};
  draw();show('lesson')}


/* ---------- betting game ---------- */
let BG=null;
const money=v=>'£'+(v>=1e6?(+(v/1e6).toPrecision(3))+'M':Math.round(v).toLocaleString('en-GB'));
const pct=f=>f===0?'Skip':f===1?'All in':Math.round(f*100)+'%';
function startBet(opts){opts=opts||{};
  BG={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),ts:Date.now(),n:opts.n||E.BC.N,pot:E.BC.POT,problems:[],kind:opts.kind||'bet',guide:opts.guide||null,lesson:opts.lesson||null,remind:opts.remind||null,wants:opts.wants||null,callOnly:!!opts.callOnly,done:false};
  $('bet').innerHTML=`<div class="rtop"><button class="quit" id="bquit">✕ Quit</button><span id="bpos"></span><span id="bpot"></span></div><div class="tbar"><i id="btb" style="width:0"></i></div><div class="stage" id="bstage" style="justify-content:flex-start;padding-top:14px"></div>
    <button class="deal" id="bgo" style="margin-top:10px">BET</button>`;
  $('bquit').onclick=()=>{BG=null;toast('Set discarded');renderHome()};$('bgo').onclick=bgo;show('bet');bnext()}
function bnext(){if(BG.problems.length>=BG.n||BG.pot<1)return bend();
  const i=BG.problems.length,want=BG.wants?BG.wants[i%BG.wants.length]:undefined,seen=new Set(BG.problems.map(p=>p.d));let c,k=0;do{c=E.betGen(want)}while(seen.has(c.d)&&k++<30);BG.cur=c;BG.f=null;BG.call=null;BG.rev=false;BG.step=(BG.callOnly||BG.guide)?'call':'size';BG.p0=performance.now();bdraw()}
function guideLine(){const g=BG.guide,b=BG.cur,i=BG.problems.length;if(!g)return BG.remind?'Technique: '+esc(BG.remind):'';
  const full=i<2;const [pn,pd]=b.p;
  if(BG.step==='call')return full?`Value per £1 = chance of winning × ${b.b} − chance of losing × 1. Here: ${pn}/${pd} × ${b.b} − ${pd-pn}/${pd}. Good, bad or fair?`:'Work out the value per £1 first. Good, bad or fair? <span style="opacity:.7">(less help now)</span>';
  if(g==='kelly'&&b.ev>1e-9){const e=Math.round(b.ev*1000)/1000;return full?`Edge = ${e} per £1. Kelly = edge ÷ odds = ${e} ÷ ${b.b} ≈ ${Math.round(b.kelly*100)}%. Half-Kelly ≈ ${Math.round(b.kelly*50)}%. Pick the chip nearest either.`:i<4?`Edge = ${e} per £1. Now you do the division: edge ÷ ${b.b}. Pick the nearest chip, or about half of it. <span style="opacity:.7">(less help now)</span>`:'Edge first, then edge ÷ odds (or half). <span style="opacity:.7">(on your own)</span>'}
  return'Size your bet.'}
function bdraw(){const b=BG.cur,i=BG.problems.length;
  $('bpos').textContent=BG.lesson?`Try ${i+1} of ${BG.n}`:`Bet ${i+1} / ${BG.n}`;$('bpot').textContent=money(BG.pot);$('btb').style.width=(100*i/BG.n)+'%';
  let h=`<div class="qc"><span class="pip tl">♣</span><span class="pip br">♣</span><div class="cname">${BG.kind==='bdrill'?'Drill':'Bet'} · pot ${money(BG.pot)}</div><div class="qt" style="font-size:19px">${esc(b.d)}</div></div>`;
  const gl=guideLine();if(gl)h+=`<div class="note ${BG.guide?'level':''}" style="width:min(100%,420px);margin:0">${gl}</div>`;
  if(BG.step==='call')h+=`<div class="gb">${['good','fair','bad'].map(c=>`<button data-call="${c}" class="${BG.call===c?'on':''}">${c==='good'?'Good bet':c==='bad'?'Bad bet':'Fair'}</button>`).join('')}</div>`;
  else h+=`<div class="chips3">${E.BC.CHIPS.map(f=>`<button class="chip ${f===0?'skip':''} ${BG.f===f?'on':''}" data-f="${f}">${pct(f)}<small>${f?money(BG.pot*f):'no bet'}</small></button>`).join('')}</div>`;
  $('bstage').innerHTML=h;$('bgo').textContent=BG.step==='call'?'CHECK':'BET';
  $('bstage').querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>{BG.f=+x.dataset.f;bdraw()});
  $('bstage').querySelectorAll('[data-call]').forEach(x=>x.onclick=()=>{BG.call=x.dataset.call;bdraw()})}
function bgo(){if(!BG||BG.done)return;const b=BG.cur;
  if(BG.rev){BG.rev=false;return bnext()}
  if(BG.step==='call'){if(!BG.call)return toast('Pick good, fair or bad');const truth=Math.abs(b.ev)<1e-9?'fair':b.ev>0?'good':'bad';
    const [pn,pd]=b.p,num=pn*b.b-(pd-pn);
    $('bstage').insertAdjacentHTML('beforeend',`<div class="bverdict ${BG.call===truth?'bv-good':'bv-bad'}">${BG.call===truth?'Right.':'Not quite.'} ${pn}/${pd} × ${b.b} − ${pd-pn}/${pd} = ${pn*b.b}/${pd} − ${pd-pn}/${pd} = ${num}/${pd} per £1: ${truth==='good'?'a good bet':truth==='bad'?'a bad bet':'fair, no edge'}.</div>`);
    if(BG.guide==='kelly'&&truth==='good'){BG.step='size';setTimeout(()=>{if(BG)bdraw()},1400);return}
    // ev-only lesson tries end here
    const okc=BG.call===truth;BG.problems.push({d:b.d,pf:b.pf,b:b.b,k:b.kelly,ev:b.ev,f:0,won:false,set:BG.id,call:BG.call,ok:okc,s:okc?1:0,v:okc?'good':'bad'});BG.rev=true;$('bgo').textContent='NEXT';return}
  if(BG.f==null)return toast('Pick a chip (or Skip)');
  const f=BG.f,won=Math.random()<b.pf,before=BG.pot,v=E.betVerdict(b,f);
  BG.pot=won?BG.pot*(1+b.b*f):BG.pot*(1-f);
  BG.problems.push({d:b.d,pf:b.pf,b:b.b,k:b.kelly,ev:b.ev,f,won,set:BG.id,v:v.v,s:v.s,ms:Math.round(performance.now()-BG.p0)});
  const delta=BG.pot-before;
  $('bstage').innerHTML=`<div class="qc" style="animation:none;padding:16px 18px"><span class="pip tl">♣</span><div class="qt" style="font-size:16px">${esc(b.d)}</div></div>
    <div class="out ${f===0?'':won?'w':'l'}">${f===0?'No bet':won?'WIN +'+money(delta):'LOSE −'+money(-delta)}</div><div style="color:var(--mut)">${won?'It came in.':'It didn\'t come in.'} Pot: ${money(BG.pot)}</div>
    <div class="bverdict bv-${v.v}">${esc(v.t)}</div>`;
  $('bpot').textContent=money(BG.pot);BG.rev=true;$('bgo').textContent='NEXT'}
function potPaths(ps){// your pot vs Kelly and half-Kelly on the same outcomes
  const you=[E.BC.POT],k=[E.BC.POT],h=[E.BC.POT];for(const p of ps){const step=(pot,f)=>p.won?pot*(1+p.b*f):pot*(1-f);you.push(step(you.at(-1),p.f));k.push(step(k.at(-1),p.k));h.push(step(h.at(-1),p.k/2))}return{you,k,h}}
async function bend(){if(!BG||BG.done)return;BG.done=true;const x=BG;BG=null;
  if(x.lesson){E.finishBetLesson(x.lesson);const r={id:x.id,ts:x.ts,type:'blesson',lesson:x.lesson,score:0,problems:[]};S.rounds.push(r);try{await store.putRound(r)}catch(e){}
    await saveMeta();toast('Now a short drill with the reminder on screen.');const co=!!E.betCallOnly[x.lesson];return startBet({n:10,kind:'bdrill',remind:E.betRemind[x.lesson],callOnly:co,wants:co?['pos','neg','fair','neg','pos','fair','neg','pos','neg','pos']:undefined})}
  const score=x.problems.length?Math.round(100*mean(x.problems.map(p=>p.s))):0;
  const r={id:x.id,ts:x.ts,type:x.kind,score,pot:Math.round(x.pot),problems:x.problems,v:1,callOnly:x.callOnly||undefined};
  S.rounds.push(r);try{await store.putRound(r)}catch(e){toast('Could not save this set')}
  const notes=x.kind==='bet'?E.afterBet():[{k:'good',t:'Drill done. It doesn\'t count toward your stats: normal betting sets do.'}];if(x.kind==='bdrill')E.M().lastLessonSet=E.M().sets;
  if(x.pot<1)notes.unshift({k:'warn',t:`Bust after ${x.problems.length} bets: the pot hit zero and the set ended. Kelly never bets everything, because one loss ends the game.`});
  await saveMeta();renderBetResults(r,notes)}
function renderBetResults(r,notes){if(r.callOnly){const nx=E.nextStep(),ok=r.problems.filter(p=>p.ok).length;
    let h=`<p class="kick" style="margin:8px 0 0">BETTING DRILL</p><div class="big glow">${ok}/${r.problems.length}</div><p style="margin:0;color:var(--mut)">bets called right (good, fair or bad)</p>
      <div class="card" style="font-size:14px">${r.problems.map(p=>`<div class="frow"><span>${esc(p.d)}</span><b class="${p.ok?'pl':'mi'}">${p.ok?'✓':'✗'} ${Math.abs(p.ev)<1e-9?'fair':p.ev>0?'good':'bad'}</b></div>`).join('')}</div>`;
    for(const n of withSession(notes))h+=`<div class="note ${n.k}">${esc(n.t)}</div>`;
    h+=`<button class="deal" id="again" style="margin-top:16px">${esc(nx.label.toUpperCase())}<small>${esc(nx.sub)}</small></button><div class="links"><a href="#" data-go="home">Table</a></div>`;
    $('results').innerHTML=h;$('again').onclick=()=>go(nx);show('results');return}
  const P=potPaths(r.problems),nx=E.nextStep(),cnt={};for(const p of r.problems)cnt[p.v]=(cnt[p.v]||0)+1;
  const all=[...P.you,...P.k,...P.h].filter(v=>v>0),lo=Math.log(Math.min(...all,E.BC.POT)/1.2),hi=Math.log(Math.max(...all,E.BC.POT)*1.2),W=320,H=120;
  const ln=a=>a.map((v,i)=>`${(8+(W-16)*i/Math.max(1,a.length-1)).toFixed(1)},${(H-8-(H-16)*(Math.log(Math.max(v,Math.exp(lo)))-lo)/(hi-lo)).toFixed(1)}`).join(' ');
  let h=`<p class="kick" style="margin:8px 0 0">${r.type==='bdrill'?'BETTING DRILL':'BETTING'}</p><div class="big glow">${r.score}</div><p style="margin:0;color:var(--mut)">decision score · 100 = sized like Kelly every time · luck doesn't count</p>
    <div class="calib"><div><b>${money(r.pot)}</b><span>your pot</span></div><div><b>${money(P.k.at(-1))}</b><span>Kelly, same luck</span></div><div><b>${money(P.h.at(-1))}</b><span>half-Kelly</span></div></div>
    <div class="card"><svg class="potline" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Pot over the session"><line x1="0" x2="${W}" y1="${(H-8-(H-16)*(Math.log(E.BC.POT)-lo)/(hi-lo)).toFixed(1)}" y2="${(H-8-(H-16)*(Math.log(E.BC.POT)-lo)/(hi-lo)).toFixed(1)}" stroke="#2c5552" stroke-dasharray="4 4"/>
      <polyline points="${ln(P.k)}" fill="none" stroke="#8fb0a8" stroke-width="2" vector-effect="non-scaling-stroke"/><polyline points="${ln(P.you)}" fill="none" stroke="#f4b73f" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      <div class="legend" style="display:flex;gap:14px;font-size:12px;color:var(--mut)"><span><i style="display:inline-block;width:14px;height:3px;background:#f4b73f;vertical-align:middle;margin-right:5px"></i>You</span><span><i style="display:inline-block;width:14px;height:3px;background:#8fb0a8;vertical-align:middle;margin-right:5px"></i>Kelly</span><span>dashed: £1,000 start</span></div></div>
    <div class="card" style="font-size:15px">${[['good','Well sized or right to skip'],['small','Too small'],['skip','Good bets skipped'],['big','Too big'],['huge','Far too big'],['bad','Bad or fair bets taken']].filter(([k])=>cnt[k]).map(([k,t])=>`<div style="display:flex;justify-content:space-between;padding:5px 0"><span class="bv-${k}">${t}</span><b>${cnt[k]}</b></div>`).join('')}</div>`;
  for(const n of withSession(notes))h+=`<div class="note ${n.k}">${esc(n.t)}</div>`;
  h+=`<button class="deal" id="again" style="margin-top:16px">${esc(nx.label.toUpperCase())}<small>${esc(nx.sub)}</small></button><div class="links"><a href="#" data-go="home">Table</a></div>`;
  $('results').innerHTML=h;$('again').onclick=()=>go(nx);show('results')}
function startBetLesson(id){const L=E.betLessons[id];LS={bet:id,L,shown:1};
  const draw=()=>{$('lesson').innerHTML=`<div class="top" style="margin-bottom:6px"><span class="kick">${id==='intro'?'NEW CARD':'LESSON'} · ♣</span><button class="quit" id="lq">Later</button></div><div class="lt">${esc(L.title)}</div>
    <div class="rule">${L.rule.map(x=>`<p>${esc(x)}</p>`).join('')}</div><div class="ex"><div style="font:600 12px Rubik;color:#6b6457">Example</div><div class="q">${esc(L.ex[0])}</div>
    <ol>${L.ex.slice(1,1+LS.shown).map((s,i)=>`<li${i===LS.shown-1?' class="new"':''}>${esc(s)}</li>`).join('')}</ol>${LS.shown<L.ex.length-1?`<button class="tap" id="more">Next step</button>`:''}</div>
    ${LS.shown>=L.ex.length-1?`<button class="deal" id="ldone">YOUR TURN<small>${E.betTries[id].length} guided tries · less help each time · then a drill</small></button>`:''}`;
    $('lq').onclick=()=>{LS=null;renderHome()};if($('more'))$('more').onclick=()=>{LS.shown++;draw()};
    if($('ldone'))$('ldone').onclick=()=>{LS=null;startBet({n:E.betTries[id].length,kind:'blesson',guide:E.betGuides[id],lesson:id,wants:E.betTries[id]})}};
  draw();show('lesson')}

/* ---------- trading game ---------- */
let TG=null;
const TKEYS=['7','8','9','B','4','5','6','-','1','2','3','.','0','OK'];
const tkeypad=()=>`<div class="pad" id="tpad">${TKEYS.map(k=>k==='OK'?`<button class="go" data-k="OK" id="tok" style="grid-column:span 3">ENTER</button>`:`<button${/[0-9]/.test(k)?'':' class="fn"'} data-k="${k}" aria-label="${k==='B'?'Backspace':k==='-'?'Minus':k}">${k==='B'?'⌫':k==='-'?'−':k}</button>`).join('')}</div>`;
const nf=E.nf,RANK=v=>({1:'A',11:'J',12:'Q',13:'K'})[v]||String(v),posTxt=p=>p>0?'long '+p:p<0?'short '+(-p):'flat';
const tid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function stopTClock(){if(TG&&TG.clock){clearInterval(TG.clock);TG.clock=null}}
function tShell(){$('trade').innerHTML=`<div class="rtop"><button class="quit" id="tquit">✕ Quit</button><span id="tpos"></span><span id="tinfo"></span></div><div class="tbar"><i id="ttb" style="width:0"></i></div><div class="stage" id="tstage" style="justify-content:flex-start;padding-top:10px"></div><div id="tctl"></div>`;
  $('tquit').onclick=()=>{stopTClock();TG=null;toast('Set discarded');renderHome()};show('trade')}
const numOK=v=>v!==''&&v!=='-'&&v!=='.'&&v!=='-.'&&Number.isFinite(+v);
function tBoxes(){return`<div class="boxes"><button class="box ${TG.f==='bid'?'on':''}" id="tbid"><div class="l">BID</div><div class="v">${esc(TG.bid)}</div><div class="w">you buy at</div></button><button class="box ${TG.f==='ask'?'on':''}" id="task"><div class="l">OFFER</div><div class="v">${esc(TG.ask)}</div><div class="w">you sell at</div></button></div>`}
function tWire(){if($('tbid')){$('tbid').onclick=()=>{if(TG.phase!=='rev'){TG.f='bid';tpaint()}};$('task').onclick=()=>{if(TG.phase!=='rev'){TG.f='ask';tpaint()}}}}
function tpaint(){if($('tbid')){$('tbid').className='box'+(TG.f==='bid'?' on':'');$('task').className='box'+(TG.f==='ask'?' on':'');$('tbid').querySelector('.v').textContent=TG.bid;$('task').querySelector('.v').textContent=TG.ask}
  if($('tnum'))$('tnum').querySelector('.v').textContent=TG.num}
function tCtlKeys(){$('tctl').innerHTML=tkeypad()}
function tCtlNext(label){$('tctl').innerHTML=`<button class="deal" id="tnext" style="margin-top:10px">${label}</button>`;$('tnext').onclick=()=>tpress('OK')}
function tInputKind(){if(TG.mode==='desk')return'q';const c=TG.card;return c.k==='q'?'q':c.num?'num':'mc'}
function tpress(k){if(!TG||TG.done)return;if(TG.phase==='rev'){if(k==='OK')tAdvance();return}
  const kind=tInputKind();if(kind==='mc'){if(/^[1-9]$/.test(k))tChoose(+k-1);return}
  if(k==='TAB'){if(kind==='q'){TG.f=TG.f==='bid'?'ask':'bid';tpaint()}return}
  const f=kind==='num'?'num':TG.f;let v=TG[f];
  if(k==='B')v=v.slice(0,-1);
  else if(k==='-'){if(f==='num')v=v.startsWith('-')?v.slice(1):'-'+v}
  else if(k==='.'){if(!v.includes('.'))v=(v===''||v==='-'?v+'0':v)+'.'}
  else if(/^[0-9]$/.test(k)){if(v.replace(/[-.]/g,'').length<8)v+=k}
  else if(k==='OK'){
    if(kind==='num'){if(!numOK(v))return rbad('tnum');return tSubmitNum(+v)}
    if(f==='bid'){if(!numOK(TG.bid)){TG.bid='';tpaint();return rbad('tbid')}TG.f='ask';return tpaint()}
    if(!numOK(TG.ask)){TG.ask='';tpaint();return rbad('task')}if(!numOK(TG.bid)){TG.f='bid';TG.bid='';tpaint();return rbad('tbid')}
    if(+TG.ask<=+TG.bid){toast('Your offer has to be above your bid. Type it again.');TG.ask='';tpaint();return rbad('task')}
    return TG.mode==='desk'?deskSubmit(+TG.bid,+TG.ask):tSubmitQuote(+TG.bid,+TG.ask)}
  TG[f]=v;tpaint()}

/* desk game */
function startDesk(){const g=E.deskNew(E.M().tdesk?undefined:'dice');
  TG={mode:'desk',id:tid(),ts:Date.now(),g,r:0,slot:0,hist:[],pos:0,cash:0,fills:[],log:[],problems:[],prev:null,phase:'quote',bid:'',ask:'',f:'bid',done:false};
  tShell();ddraw()}
function itemsHTML(g,shown){const G=E.GAMES[g.id],kn=G.known;
  if(g.id==='coins'){let h='';for(let b=0;b<4;b++){const k=kn.includes(b*5);h+=`<span class="grp ${k?'k':''}">${g.items.slice(b*5,b*5+5).map((v,j)=>{const i=b*5+j,hid=i>=shown;return`<span class="it c ${hid?'h':''}">${hid?'':v?'H':'T'}</span>`}).join('')}</span>`}return h}
  return g.items.map((v,i)=>{const hid=i>=shown;return`<span class="it ${hid?'h':''} ${kn.includes(i)?'k':''}">${hid?'?':g.id==='cards'?RANK(v):v}</span>`}).join('')}
function ddraw(){const T=TG,g=T.g,shown=E.deskShown(g,T.r);
  $('tpos').textContent=`Round ${T.r+1} / ${E.TC.ROUNDS}`;$('tinfo').textContent=posTxt(T.pos);$('ttb').style.width=(100*T.r/E.TC.ROUNDS)+'%';
  $('tstage').innerHTML=`<div class="qc red" style="padding:14px 14px 12px"><span class="pip tl">♥</span><span class="pip br">♥</span><div class="cname">Desk · you make the market</div><div class="qt" style="font-size:18px">${esc(g.name)}</div>
      <div class="items">${itemsHTML(g,shown)}</div><div class="peek">${esc(E.GAMES[g.id].peek)} Gold outline = what they've seen.</div></div>
    <div class="tlog">${T.log.slice(-3).map(x=>`<div>${esc(x)}</div>`).join('')}</div>
    <div class="fb">${T.slot?'You were filled. Your new market?':'Your market'} · ${E.TC.SIZE} up</div>${tBoxes()}`;
  tWire();tCtlKeys();T.p0=performance.now()}
function deskSubmit(bid,ask){const T=TG,g=T.g,a=E.deskAct(g,T.r,T.slot,bid,ask,T.hist),f=a.fair,pv=T.prev;
  const sc=E.quoteScore({bid,ask,ev:f.ev,sd:f.sd,pos:T.pos,side:pv?pv.side:0,preEV:pv?pv.ev:0,prevMid:pv?pv.mid:0});
  T.problems.push({k:'q',m:'desk',bid,ask,ev:f.ev,sd:f.sd,pos:T.pos,side:pv?pv.side:0,s:sc.s,v:sc.v,cs:sc.cs,ws:sc.ws,r:sc.r,stale:sc.stale,noskew:sc.noskew,ms:Math.round(performance.now()-T.p0)});
  T.hist.push(a.ev);let msg;
  if(a.side>0){T.pos-=a.size;T.cash+=a.size*ask;msg=`${a.size===10?'"Take \'em."':'"I buy 5."'} A trader buys ${a.size} from you at ${nf(ask)}.`}
  else if(a.side<0){T.pos+=a.size;T.cash-=a.size*bid;msg=`${a.size===10?'"Sold."':'"I sell 5."'} A trader sells you ${a.size} at ${nf(bid)}.`}
  else msg='No trade: the trader passes.';
  if(a.side)T.fills.push({r:T.r,who:a.who,side:a.side,size:a.size,px:a.side>0?ask:bid});
  T.log.push(`R${T.r+1}: you ${nf(bid)} at ${nf(ask)}. ${msg}`);T.prev=a.side?{side:a.side,ev:f.ev,mid:(bid+ask)/2}:null;T.lastSide=a.side;
  $('tinfo').textContent=posTxt(T.pos);
  $('tstage').querySelector('.tlog').innerHTML=`<div class="out ${a.side?'':'dim'}" style="font-size:20px">${esc(msg)}</div>`;
  $('tstage').querySelector('.fb').outerHTML=`<div class="bverdict tv-${sc.v}">${esc(sc.t)}</div>`;$('tstage').querySelector('.boxes').remove();
  T.phase='rev';tCtlNext(a.side&&T.slot===0?'REQUOTE':'NEXT')}
function tAdvance(){const T=TG;if(T.mode!=='desk'){T.i++;return tcnext()}
  T.phase='quote';T.bid='';T.ask='';T.f='bid';
  if(T.lastSide&&T.slot===0){T.slot=1;return ddraw()}
  const s0=E.deskShown(T.g,T.r);T.r++;T.slot=0;T.prev=null;
  if(T.r>=E.TC.ROUNDS)return deskEnd();
  const s1=E.deskShown(T.g,T.r),it=T.g.items;
  T.log.push(T.g.id==='coins'?`Coins ${s0+1}–${s1} land: ${it.slice(s0,s1).reduce((a,b)=>a+b,0)} heads.`:`${E.GAMES[T.g.id].item} ${s1} turns over: ${T.g.id==='cards'?RANK(it[s1-1]):it[s1-1]}.`);ddraw()}
async function deskEnd(){if(!TG||TG.done)return;TG.done=true;const T=TG;TG=null;const V=T.g.value,pnl=T.cash+T.pos*V,bench=E.deskBench(T.g);
  const fills=T.fills.map(f=>({...f,pl:f.side>0?f.size*(f.px-V):f.size*(V-f.px)}));
  const score=Math.round(100*mean(T.problems.map(p=>p.s)));
  const r={id:T.id,ts:T.ts,type:'trade',mode:'desk',game:T.g.id,score,pnl:Math.round(pnl*100)/100,bench:Math.round(bench*100)/100,value:V,problems:T.problems,fills,v:1};
  S.rounds.push(r);try{await store.putRound(r)}catch(e){toast('Could not save this set')}
  const notes=E.afterTrade('desk');await saveMeta();renderTradeResults(r,notes,T.g)}

/* interview, lesson tries and drills: one card at a time */
function startTCards(o){TG={mode:o.mode,id:tid(),ts:Date.now(),kinds:o.kinds,i:0,problems:[],lesson:o.lesson||null,guide:o.guide||null,remind:o.remind||null,phase:'quote',bid:'',ask:'',num:'',f:'bid',done:false,lastQ:null};tShell();tcnext()}
const KLAB={q:'Market',qpart:'Market, part revealed',requote:'After the fill',react:'After the fill',jar:'Desk words',edge:'Edge',adv:'Adverse selection',inv:'Position'};
function tcnext(){const T=TG;stopTClock();if(T.i>=T.kinds.length)return tcEnd();
  const kind=T.kinds[T.i],prevQ=T.i>0&&T.kinds[T.i-1]==='q'&&kind==='react'?T.lastQ:null;
  T.card=E.tradeCard(kind,prevQ?{bid:prevQ.bid,ask:prevQ.ask,name:prevQ.name}:{});T.phase='quote';T.bid='';T.ask='';T.num='';T.f='bid';tcdraw()}
function tGuide(){const T=TG,c=T.card;if(T.mode==='drill')return T.remind?'Technique: '+esc(T.remind):'';if(T.mode!=='lesson')return'';
  const full=T.i<2,light=' <span style="opacity:.7">(less help now)</span>';
  if(c.k==='q'&&c.sub==='requote')return full?esc(c.hint):'Given the fill: which way should fair move, and roughly how far?'+light;
  if(c.k==='q'){const[b,a]=E.suggestQuote(c.ev,c.sd,c.pos);
    if(!full)return(c.pos?'Fair first, then lean against your position.':'Fair value first, then a width of about one typical miss.')+light;
    return c.pos?`Fair ≈ ${nf(c.ev)}; typical miss ≈ ${nf(c.sd)}. You're ${posTxt(c.pos)}: shade both prices ${c.pos>0?'down':'up'} by about ${nf(0.35*c.sd)}. Something like ${nf(b)} at ${nf(a)}.`
      :`Fair: ${esc(c.how)}. A typical miss is about ${nf(c.sd)}, so a market like ${nf(b)} at ${nf(a)}.`}
  return full?esc(c.hint||''):({react:'Why are they trading with you?',jar:'Who is buying, who is selling, at what price?',adv:'Why would they trade with you?',inv:'How do you make getting flat more likely?',edge:'Size × difference from fair.'}[c.k]||'')+light}
function tcdraw(){const T=TG,c=T.card,kind=tInputKind(),n=T.kinds.length;
  $('tpos').textContent=T.mode==='lesson'?`Try ${T.i+1} of ${n}`:`${T.i+1} / ${n}`;$('tinfo').textContent=T.mode==='int'?'Interview':T.mode==='drill'?'Drill':'Lesson';$('ttb').style.width=(100*T.i/n)+'%';
  const g=tGuide();
  let h=`<div class="qc red"><span class="pip tl">♥</span><span class="pip br">♥</span><div class="cname">${KLAB[c.sub==='part'?'qpart':c.sub==='requote'?'requote':c.k]}</div><div class="qt" style="font-size:18px">${esc(c.q)}</div></div>
    ${g?`<div class="note ${T.mode==='lesson'?'level':''}" style="width:min(100%,420px);margin:0">${g}</div>`:''}`;
  if(kind==='q')h+=`${T.mode==='int'?`<div class="clk" id="tclk">0s · interview pace is under 30s</div>`:''}<div class="fb">Your market · ${E.TC.SIZE} up</div>${tBoxes()}`;
  else if(kind==='num')h+=`<div class="boxes" style="grid-template-columns:1fr"><button class="box on" id="tnum"><div class="l">YOUR ANSWER</div><div class="v"></div><div class="w">− for a loss</div></button></div>`;
  else h+=`<div class="mcopts">${c.opts.map((o,j)=>`<button data-o="${j}">${esc(o)}</button>`).join('')}</div>`;
  $('tstage').innerHTML=h;tWire();
  if(kind==='mc'){$('tctl').innerHTML='';$('tstage').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>tChoose(+b.dataset.o))}else tCtlKeys();
  T.p0=performance.now();
  if(kind==='q'&&T.mode==='int'){const t0=T.p0;T.clock=setInterval(()=>{const el=$('tclk');if(!el)return;const s=Math.floor((performance.now()-t0)/1000);el.textContent=`${s}s · interview pace is under 30s`;el.classList.toggle('slow',s>=30)},500)}}
function tRecord(p){TG.problems.push(Object.assign({ms:Math.round(performance.now()-TG.p0)},p))}
function tReveal(cls,text,extra){stopTClock();const T=TG;T.phase='rev';const ck=$('tclk');if(ck){const s=Math.round((performance.now()-T.p0)/1000);ck.textContent=`Took ${s}s${s<30?' · interview pace':' · aim for under 30s'}`}
  $('tstage').insertAdjacentHTML('beforeend',`<div class="bverdict ${cls}">${text}</div>${extra||''}`);tCtlNext('NEXT')}
function tSubmitQuote(bid,ask){const T=TG,c=T.card,sc=E.cardScore(c,{bid,ask});
  tRecord({k:'q',m:T.mode,c:c.c||c.sub,bid,ask,ev:c.ev,sd:c.sd,pos:c.pos,side:c.side||0,s:sc.s,v:sc.v,cs:sc.cs,ws:sc.ws,r:sc.r,stale:sc.stale,noskew:sc.noskew});T.lastQ={bid,ask,name:c.name};
  const[b,a]=E.suggestQuote(c.ev,c.sd,c.pos);$('tstage').querySelector('.boxes').remove();$('tstage').querySelector('.fb').textContent=`You: ${nf(bid)} at ${nf(ask)}`;
  const sh=T.mode==='lesson'&&T.i<2&&c.sub!=='requote';tReveal('tv-'+sc.v,esc(sc.t),`<div class="note" style="width:min(100%,420px);margin:0;font-size:14px">${sh?'':`Fair: ${esc(c.how)}. `}A sound market: ${nf(b)} at ${nf(a)}${c.pos?` (leaning ${c.pos>0?'down':'up'})`:''}.</div>`)}
function tSubmitNum(v){const T=TG,c=T.card,sc=E.cardScore(c,v);tRecord({k:c.k,ok:sc.ok,s:sc.s});
  tReveal(sc.ok?'tv-good':'tv-off',(sc.ok?'Right. ':`Not quite: it's ${nf(c.ans)}. `)+esc(c.why))}
function tChoose(j){const T=TG;if(!T||T.phase==='rev'||tInputKind()!=='mc'||j<0||j>=T.card.opts.length)return;const c=T.card,sc=E.cardScore(c,j);tRecord({k:c.k,ok:sc.ok,s:sc.s});
  $('tstage').querySelectorAll('[data-o]').forEach(b=>{const k=+b.dataset.o;b.disabled=true;if(k===c.ans)b.classList.add('right');else if(k===j)b.classList.add('wrong')});
  tReveal(sc.ok?'tv-good':'tv-off',(sc.ok?'Right. ':'Not quite. ')+esc(c.why))}
async function tcEnd(){if(!TG||TG.done)return;TG.done=true;stopTClock();const T=TG;TG=null;
  if(T.mode==='lesson'){E.finishTradeLesson(T.lesson);const r={id:T.id,ts:T.ts,type:'tlesson',lesson:T.lesson,score:0,problems:[]};S.rounds.push(r);try{await store.putRound(r)}catch(e){}
    await saveMeta();toast('Now a short drill with the reminder on screen.');return startTCards({mode:'drill',kinds:E.tradeDrill[T.lesson].slice(),remind:E.tradeRemind[T.lesson]})}
  const score=Math.round(100*mean(T.problems.map(p=>p.s)));const r={id:T.id,ts:T.ts,type:'trade',mode:T.mode,score,problems:T.problems,v:1};
  S.rounds.push(r);try{await store.putRound(r)}catch(e){toast('Could not save this set')}
  let notes;if(T.mode==='drill'){E.M().lastLessonSet=E.M().sets;notes=[{k:'good',t:'Drill done. It doesn\'t count toward your stats: normal trading sets do.'}]}else notes=E.afterTrade('int');
  await saveMeta();renderTradeResults(r,notes)}
function renderTradeResults(r,notes,g){const nx=E.nextStep(),qs=r.problems.filter(p=>p.k==='q'),other=r.problems.filter(p=>p.k!=='q');
  let h=`<p class="kick" style="margin:8px 0 0">TRADING · ${r.mode==='desk'?'DESK':r.mode==='drill'?'DRILL':'INTERVIEW'}</p><div class="big glow">${r.score}</div><p style="margin:0;color:var(--mut)">decision score · 100 = every market centred and sized well${r.mode==='desk'?' · luck doesn\'t count':''}</p>`;
  if(r.mode==='desk'){const sg=x=>(x>=0?'+':'−')+'£'+nf(Math.abs(x));const inf=r.fills.filter(f=>f.who==='inf'),rnd=r.fills.filter(f=>f.who!=='inf');
    h+=`<div class="calib"><div><b>${r.value}</b><span>final value</span></div><div><b>${sg(r.pnl)}</b><span>your profit</span></div><div><b>${sg(r.bench)}</b><span>steady maker, same luck</span></div></div>
      <div class="card"><div class="items" style="margin:0 0 10px">${itemsHTML(g,99)}</div>${r.fills.length?r.fills.map(f=>`<div class="frow"><span>R${f.r+1} · ${f.side>0?'sold':'bought'} ${f.size} at ${nf(f.px)} · ${f.who==='inf'?'<b class="inf">informed trader</b>':'random trader'}</span><b class="${f.pl>=0?'pl':'mi'}">${sg(f.pl)}</b></div>`).join(''):'<div style="color:var(--mut)">No trades this game: nobody wanted your prices.</div>'}
      ${r.fills.length?`<p style="font-size:14px;color:var(--mut);margin:10px 0 0">Against the informed trader: ${sg(inf.reduce((a,f)=>a+f.pl,0))} over ${inf.length} fill${inf.length===1?'':'s'}. Against random traders: ${sg(rnd.reduce((a,f)=>a+f.pl,0))}. That gap is adverse selection.</p>`:''}</div>`}
  const cnt={};for(const p of qs)cnt[p.v]=(cnt[p.v]||0)+1;
  if(qs.length)h+=`<div class="card" style="font-size:15px"><div style="color:var(--mut);font-size:13px;margin-bottom:4px">Your ${qs.length} market${qs.length===1?'':'s'}</div>${[['good','Good'],['ok','Close'],['off','Off-centre'],['stale','Didn\'t move after a fill'],['tight','Too tight'],['wide','Too wide'],['noskew','Didn\'t lean on a position']].filter(([k])=>cnt[k]).map(([k,t])=>`<div style="display:flex;justify-content:space-between;padding:5px 0"><span class="tv-${k}">${t}</span><b>${cnt[k]}</b></div>`).join('')}
    ${r.mode==='int'?`<div style="color:var(--mut);font-size:13px;margin-top:6px">Median time to a market: ${Math.round(median(qs.map(p=>p.ms))/1000)}s (interview pace: under 30s)</div>`:''}</div>`;
  if(other.length)h+=`<div class="card" style="font-size:15px">${other.filter(p=>p.ok).length} of ${other.length} questions right</div>`;
  for(const n of withSession(notes))h+=`<div class="note ${n.k}">${esc(n.t)}</div>`;
  h+=`<button class="deal" id="again" style="margin-top:16px">${esc(nx.label.toUpperCase())}<small>${esc(nx.sub)}</small></button><div class="links"><a href="#" data-go="home">Table</a></div>`;
  $('results').innerHTML=h;$('again').onclick=()=>go(nx);show('results')}
const median=E.u.median;
function startTradeLesson(id){const L=E.tradeLessons[id];LS={trade:id,L,shown:1};
  const draw=()=>{$('lesson').innerHTML=`<div class="top" style="margin-bottom:6px"><span class="kick">${id==='intro'?'NEW CARD':'LESSON'} · ♥</span><button class="quit" id="lq">Later</button></div><div class="lt">${esc(L.title)}</div>
    <div class="rule">${L.rule.map(x=>`<p>${esc(x)}</p>`).join('')}</div><div class="ex"><div style="font:600 12px Rubik;color:#6b6457">Example</div><div class="q">${esc(L.ex[0])}</div>
    <ol>${L.ex.slice(1,1+LS.shown).map((s,i)=>`<li${i===LS.shown-1?' class="new"':''}>${esc(s)}</li>`).join('')}</ol>${LS.shown<L.ex.length-1?`<button class="tap" id="more">Next step</button>`:''}</div>
    ${LS.shown>=L.ex.length-1?`<button class="deal" id="ldone">YOUR TURN<small>${E.tradeTries[id].length} guided tries · less help each time · then a drill</small></button>`:''}`;
    $('lq').onclick=()=>{LS=null;renderHome()};if($('more'))$('more').onclick=()=>{LS.shown++;draw()};
    if($('ldone'))$('ldone').onclick=()=>{LS=null;startTCards({mode:'lesson',kinds:E.tradeTries[id].slice(),lesson:id})}};
  draw();show('lesson')}

/* ---------- puzzle of the day ---------- */
let PG=null;
const mmss=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const pshuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function stopPClock(){if(PG&&PG.clock){clearInterval(PG.clock);PG.clock=null}}
function startPZ(o){const p=o.p||E.pickPuzzle({way:o.way,maxLv:o.maxLv,exclude:o.exclude});
  const others=pshuf(Object.keys(E.PZ.WAYS).filter(w=>!p.ways.includes(w))).slice(0,3);
  PG={id:tid(),ts:Date.now(),p,mode:o.mode,gl:o.gl??null,lesson:o.lesson||null,remind:o.remind||null,way:o.way||null,used:o.used||new Set(),phase:'plan',plan:null,planOK:null,
    chips:pshuf([p.ways[0],...others]),mcOrder:p.mc?pshuf(p.mc.map((_,i)=>i)):null,fOrder:p.follow.mc?pshuf(p.follow.mc.map((_,i)=>i)):null,hints:0,freeHints:0,wrong:0,revealed:false,inp:'',t0:performance.now(),planMs:0,fTries:0,fOK:false,done:false};
  PG.used.add(p.id);
  $('puzzle').innerHTML=`<div class="rtop"><button class="quit" id="pquit">✕ Quit</button><span id="ppos"></span><span id="pclk"></span></div><div class="stage" id="pstage" style="justify-content:flex-start;padding-top:10px"></div><div id="pctl"></div>`;
  $('pquit').onclick=()=>{stopPClock();PG=null;toast(o.mode==='day'?'Puzzle saved for later today':'Lesson paused');renderHome()};
  $('ppos').textContent=o.mode==='day'?'Puzzle of the day':o.mode==='drill'?'On your own':`Guided ${o.gl===0?'1':'2'} of 2`;
  show('puzzle');PG.clock=setInterval(()=>{const c=$('pclk');if(!c||!PG)return;const t=performance.now()-PG.t0;
    if(PG.phase==='plan'){c.textContent='Plan '+mmss(t);c.classList.toggle('slow',t>120000)}else if(PG.phase==='work'){c.textContent=mmss(t);c.classList.remove('slow')}},500);
  if(PG.gl===0&&!p.mc){}pdraw()}
function pCard(){const p=PG.p,still=PG.drawn;PG.drawn=true;return`<div class="qc" data-pid="${p.id}"${still?' style="animation:none"':''}><span class="pip tl">★</span><span class="pip br">★</span><div class="cname">${esc(p.t)} · ${'★'.repeat(p.lv)}</div><div class="qt" style="font-size:17px;line-height:1.35">${mx(p.q)}</div></div>`}
const WAYL=w=>E.PZ.WAYS[w]||w;const WAYS2=ws=>ws.map((w,i)=>{const t=WAYL(w);return i?t[0].toLowerCase()+t.slice(1):t}).join(' or ');
var mx=s=>esc(s).replace(/\^(\d+|\(?-?[a-z0-9]\)?)/g,'<sup>$1</sup>');
function pdraw(){const T=PG,p=T.p;let h=pCard(),ctl='';
  if(T.remind)h+=`<div class="note" style="width:min(100%,440px);margin:0">Technique: ${esc(T.remind)}</div>`;
  if(T.phase==='plan'){
    h+=`<div class="note level" style="width:min(100%,440px);margin:0">Interview habit: say your plan out loud before you calculate. Which way in?${T.gl===0?' <span style="opacity:.75">(the lesson\'s idea is one of these)</span>':''}</div>
      <div class="mcopts">${T.chips.map((w,i)=>`<button data-w="${i}">${esc(WAYL(w))}</button>`).join('')}</div><button class="tap" id="pskip" style="align-self:center">Skip the plan</button>`;
    $('pstage').innerHTML=h;$('pctl').innerHTML='';
    $('pstage').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>pPlan(T.chips[+b.dataset.w]));$('pskip').onclick=()=>pPlan(null);return}
  if(T.plan||T.planOK===false)h+=`<div class="pplan">Your plan: ${T.plan?esc(WAYL(T.plan)):'none'}${T.gl!=null&&T.plan?(T.planOK?' <b class="tv-good">✓ a good way in</b>':` <span class="tv-ok">· this one is usually done by: ${esc(WAYS2(p.ways))}</span>`):''}</div>`;
  const shownH=p.hints.slice(0,T.hints+T.freeHints);if(shownH.length)h+=shownH.map((x,i)=>`<div class="note" style="width:min(100%,440px);margin:0"><b>Hint ${i+1}.</b> ${mx(x)}</div>`).join('');
  if(T.phase==='work'){
    if(p.mc){h+=`<div class="mcopts">${T.mcOrder.map(i=>`<button data-o="${i}">${esc(p.mc[i])}</button>`).join('')}</div>`}
    else{h+=`<div class="slot" id="pslot" style="margin:6px auto 0">${esc(T.inp)}</div><div class="fb" id="pfb">${p.approx?'3 decimal places':'A fraction (like 5/12) or a decimal'}</div>`;ctl=keypad()}
    const left=p.hints.length-T.hints-T.freeHints;
    h+=`<div class="prow">${left?`<button class="tap" id="phint">Hint (${left} left)${T.gl!=null?'':' · −20'}</button>`:''}<button class="tap" id="pshow">Show answer</button></div>`;
    $('pstage').innerHTML=h;$('pctl').innerHTML=ctl;
    if($('phint'))$('phint').onclick=()=>{if(T.gl!=null)T.freeHints++;else T.hints++;pdraw()};
    $('pshow').onclick=pShow;$('pstage').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>pMain(+b.dataset.o));return}
  // solution and follow-up
  h+=`<div class="bverdict ${T.revealed?'tv-off':'tv-good'}" style="font-size:17px">${T.revealed?'Answer: ':'Solved ✓ '}${p.mc?esc(p.mc[p.ans]):p.approx?p.ans.toFixed(3):E.PZ.fs(p.ans)}${!T.revealed&&(T.hints||T.wrong)?` <span style="color:var(--mut);font-size:14px">(${T.hints} hint${T.hints===1?'':'s'}, ${T.wrong} wrong tr${T.wrong===1?'y':'ies'})</span>`:''}</div>
    <div class="card psteps"><div style="color:var(--mut);font-size:13px;margin-bottom:4px">Worked solution</div><ol>${p.steps.map(s=>`<li>${mx(s)}</li>`).join('')}</ol>
    <div style="font-size:13px;color:var(--mut);margin-top:6px">Usual way in: ${esc(WAYS2(p.ways))}${T.plan?(T.planOK?' · yours matched ✓':' · yours: '+esc(WAYL(T.plan))):''}</div></div>`;
  if(T.phase==='sol'){$('pstage').innerHTML=h;$('pctl').innerHTML=`<button class="deal" id="pnext" style="margin-top:10px">FOLLOW-UP<small>what an interviewer asks next</small></button>`;$('pnext').onclick=()=>{T.phase='follow';T.inp='';pdraw()};return}
  const f=p.follow;h+=`<div class="qc red" style="padding:14px"><span class="pip tl">★</span><div class="cname">Follow-up</div><div class="qt" style="font-size:16px">${mx(f.q)}</div></div>`;
  if(T.phase==='follow'){
    if(f.mc)h+=`<div class="mcopts">${T.fOrder.map(i=>`<button data-f="${i}">${esc(f.mc[i])}</button>`).join('')}</div>`;
    else{h+=`<div class="slot" id="pslot" style="margin:6px auto 0">${esc(T.inp)}</div><div class="fb" id="pfb">${T.fTries?'One more try':'Your answer'}</div>`;ctl=keypad()}
    $('pstage').innerHTML=h;$('pctl').innerHTML=ctl;$('pstage').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>pFollow(+b.dataset.f));
    setTimeout(()=>{const q=$('pstage').querySelectorAll('.qc');if(q.length>1)q[q.length-1].scrollIntoView({block:'start',behavior:'smooth'})},50);return}
  h+=`<div class="bverdict ${T.fOK?'tv-good':'tv-off'}">${T.fOK?'Right. ':'Answer: '+(f.mc?esc(f.mc[f.ans]):E.PZ.fs(f.ans))+'. '}${mx(f.steps.join(' '))}</div>`;
  $('pstage').innerHTML=h;$('pctl').innerHTML=`<button class="deal" id="pnext" style="margin-top:10px">${T.mode==='guided'?'NEXT':'FINISH'}</button>`;$('pnext').onclick=pEnd;
  setTimeout(()=>{const v=$('pstage').querySelector('.bverdict:last-of-type');if(v)v.scrollIntoView({block:'center',behavior:'smooth'})},50)}
function pPlan(w){const T=PG;T.plan=w;T.planOK=w?T.p.ways.includes(w):null;T.planMs=Math.round(performance.now()-T.t0);T.phase='work';if(T.gl===0)T.freeHints=1;pdraw()}
function pMain(v){const T=PG,p=T.p;const ok=p.mc?v===p.ans:E.pcheck(p.ans,p.approx,v);
  if(ok){T.phase='sol';T.ms=Math.round(performance.now()-T.t0);const c=$('pclk');if(c)c.textContent=mmss(T.ms);return pdraw()}
  T.wrong++;if(p.mc){const b=$('pstage').querySelector(`[data-o="${v}"]`);if(b){b.classList.add('wrong');b.disabled=true}}else{T.inp='';rbad('pslot');const s=$('pslot');if(s)s.textContent=''}
  toast(T.wrong>=3?'Not quite. A hint might help.':'Not quite. Try again.')}
function pShow(){const T=PG;T.revealed=true;T.phase='sol';T.ms=Math.round(performance.now()-T.t0);pdraw()}
function pFollow(v){const T=PG,f=T.p.follow;T.fTries++;const ok=f.mc?v===f.ans:E.pcheck(f.ans,false,v);
  if(ok||T.fTries>=2||f.mc){T.fOK=ok;T.phase='fsol';return pdraw()}
  T.inp='';rbad('pslot');const s=$('pslot');if(s)s.textContent='';$('pfb').textContent='Not quite. One more try';}
function ppress(k){const T=PG;if(!T||T.done)return;
  if(T.phase==='plan'){if(/^[1-4]$/.test(k)&&T.chips[+k-1])pPlan(T.chips[+k-1]);return}
  if(T.phase==='sol'||T.phase==='fsol'){if(k==='OK')$('pnext').click();return}
  const mc=T.phase==='work'?T.p.mc:T.p.follow.mc;if(mc){if(/^[1-9]$/.test(k)){const order=T.phase==='work'?T.mcOrder:T.fOrder;const i=order[+k-1];if(i!=null)(T.phase==='work'?pMain:pFollow)(i)}return}
  if(k==='OK'){if(!T.inp)return rbad('pslot');const v=T.inp;return T.phase==='work'?pMain(v):pFollow(v)}
  T.inp=edit(T.inp,k);const s=$('pslot');if(s)s.textContent=T.inp}
async function pEnd(){const T=PG;if(!T||T.done)return;T.done=true;stopPClock();PG=null;const sc=E.puzzleScore({hints:T.hints,wrong:T.wrong,revealed:T.revealed,fOK:T.fOK,fTries:T.fTries});
  const r={id:T.id,ts:T.ts,type:'puzzle',mode:T.mode==='day'?'day':'drill',pid:T.p.id,fam:T.p.fam,lv:T.p.lv,score:sc.score,main:sc.main,fol:sc.fol,hints:T.hints,wrong:T.wrong,revealed:T.revealed,planOK:T.planOK,planMs:T.planMs,ms:T.ms||0,
    problems:[{pid:T.p.id,ok:!T.revealed,hints:T.hints,wrong:T.wrong,s:sc.score/100}],v:1};
  S.rounds.push(r);try{await store.putRound(r)}catch(e){toast('Could not save this puzzle')}
  if(T.mode==='guided'){if(T.gl===0){await saveMeta();return startPZ({mode:'guided',gl:1,lesson:T.lesson,way:T.way,maxLv:2,used:T.used,exclude:T.used})}
    E.finishPuzzleLesson(T.lesson);const lr={id:tid(),ts:Date.now(),type:'plesson',lesson:T.lesson,score:0,problems:[]};S.rounds.push(lr);try{await store.putRound(lr)}catch(e){}
    await saveMeta();toast('Now one on your own, with the reminder on screen.');return startPZ({mode:'drill',way:T.way,maxLv:2,remind:E.puzzleRemind[T.lesson],exclude:T.used,used:T.used})}
  let notes;if(T.mode==='drill'){E.M().lastLessonSet=E.M().sets;notes=[{k:'good',t:'Lesson done. Drills don\'t count toward your stats: your daily puzzles do.'}]}else notes=E.afterPuzzle(r);
  await saveMeta();renderPuzzleResults(r,notes)}
function renderPuzzleResults(r,notes){const nx=E.nextStep(),p=E.PUZ[r.pid];
  let h=`<p class="kick" style="margin:8px 0 0">${r.mode==='day'?'PUZZLE OF THE DAY':'PUZZLE · ON YOUR OWN'}</p><div class="big glow">${r.score}</div><p style="margin:0;color:var(--mut)">puzzle score · 100 = solved with no hints and the follow-up first time</p>
    <div class="card" style="font-size:15px"><div style="font-weight:600;margin-bottom:6px">${esc(p.t)} ${'★'.repeat(p.lv)}</div>
    ${[['Main question',r.revealed?'answer shown':r.hints?`solved with ${r.hints} hint${r.hints===1?'':'s'}`:'solved, no hints'],['Wrong tries',String(r.wrong)],['Way in',r.planOK==null?'skipped':r.planOK?'matched ✓':'different from the usual'],['Time to a plan',r.planOK!=null&&r.planMs?mmss(r.planMs)+(r.planMs<=120000?' · interview pace':' · aim for under 2:00'):'–'],['Follow-up',r.fol===100?'right first time':r.fol===50?'right on the second try':'missed']].map(([a,b])=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0"><span style="color:var(--mut)">${a}</span><span>${b}</span></div>`).join('')}</div>`;
  for(const n of withSession(notes))h+=`<div class="note ${n.k}">${esc(n.t)}</div>`;
  h+=`<button class="deal" id="again" style="margin-top:16px">${esc(nx.label.toUpperCase())}<small>${esc(nx.sub)}</small></button><div class="links"><a href="#" data-go="home">Table</a></div>`;
  $('results').innerHTML=h;$('again').onclick=()=>go(nx);show('results')}
function startPuzzleLesson(id){const L=E.puzzleLessons[id];LS={puzzle:id,L,shown:1};
  const draw=()=>{$('lesson').innerHTML=`<div class="top" style="margin-bottom:6px"><span class="kick">${id==='attack'?'NEW CARD':'LESSON'} · ★</span><button class="quit" id="lq">Later</button></div><div class="lt">${esc(L.title)}</div>
    <div class="rule">${L.rule.map(x=>`<p>${esc(x)}</p>`).join('')}</div><div class="ex"><div style="font:600 12px Rubik;color:#6b6457">Example</div><div class="q">${esc(L.ex[0])}</div>
    <ol>${L.ex.slice(1,1+LS.shown).map((s,i)=>`<li${i===LS.shown-1?' class="new"':''}>${esc(s)}</li>`).join('')}</ol>${LS.shown<L.ex.length-1?`<button class="tap" id="more">Next step</button>`:''}</div>
    ${LS.shown>=L.ex.length-1?`<button class="deal" id="ldone">YOUR TURN<small>2 guided puzzles (free hints) · then 1 on your own</small></button>`:''}`;
    $('lq').onclick=()=>{LS=null;renderHome()};if($('more'))$('more').onclick=()=>{LS.shown++;draw()};
    if($('ldone'))$('ldone').onclick=()=>{LS=null;startPZ({mode:'guided',gl:0,lesson:id,way:id==='attack'?null:id,maxLv:id==='attack'?1:2})}};
  draw();show('lesson')}

/* ---------- stats + backup ---------- */
function renderStats(){const s=E.conceptStats(),m=E.M(),weak=E.weak();
  let h=`<div class="top"><div class="logo" style="font-size:30px">STATS</div><button class="btn" data-go="home">Done</button></div>
    ${(()=>{const rd=E.readiness();return`<h2>JS ready · ${Math.round(rd.total*100)}%</h2><p style="color:var(--mut);margin-top:0;font-size:14px">100% means interview standard on all five. Trading and puzzles count most, because that's what a Jane Street trading interview leans on. A mode fades if you leave it for more than 10 days.</p>
    <div class="rdy">${MODES.map(([k,su,n])=>`<span>${su} ${esc(n)} <span style="color:var(--mut);font-size:12px">· counts ${Math.round(E.WEIGHTS[k]*100)}%</span></span><span class="bar"><i style="width:${(rd.modes[k]*100).toFixed(1)}%"></i></span><b>${Math.round(rd.modes[k]*100)}%</b><span class="w">Full marks: ${esc(E.READY_INFO[k])}${E.freshness(k)<1?' <b style="color:var(--gold2)">Fading: play it again to restore.</b>':''}</span>`).join('')}</div>`})()}
    <p style="color:var(--mut);margin-top:0;font-size:14px">Accuracy is first-try correct over your last 20 on each card. A card turns red below ${C.WEAK_ACC*100}% once it has ${C.WEAK_N}+ tries.</p><h2>Quick-fire</h2>`;
  for(const c of E.CONCEPTS){const x=s[c.id],on=m.active.includes(c.id);
    h+=on?`<div class="cs ${weak.includes(c.id)?'weak':''}"><span>${c.suit}</span><span>${esc(c.name)}</span><span class="bar"><i style="width:${Math.round(x.acc*100)}%"></i></span><span class="n">${x.n?Math.round(x.acc*100)+'%':'–'}</span><span class="n">${x.avg?sec(x.avg):'–'}</span></div>`
      :`<div class="cs lock"><span>?</span><span>Face down</span><span class="bar"></span><span class="n"></span><span class="n"></span></div>`}
  const rs=E.rangeStats();h+=`<h2>Ranges</h2>`;
  for(const lv of[90,95,50]){const x=rs[lv],on=E.rangeLevels().includes(lv);h+=on?`<div class="cs"><span>♦</span><span>${lv}% ranges</span><span class="bar"><i style="width:${Math.round(x.hit*100)}%;background:${Math.abs(x.hit-lv/100)>0.1&&x.n>=20?'var(--red)':'var(--ok)'}"></i></span><span class="n">${x.n?Math.round(x.hit*100)+'%':'–'}</span><span class="n">${x.width?'×'+(x.width>=10?Math.round(x.width):x.width.toFixed(1)):'–'}</span></div>`:`<div class="cs lock"><span>?</span><span>Face down</span><span class="bar"></span><span class="n"></span><span class="n"></span></div>`}
  const tg=Object.entries(rs.tags).filter(([t,g])=>g.n>=5);if(tg.length)h+=`<p style="color:var(--mut);font-size:14px;margin:12px 0 4px">By topic (catch rate vs target):</p>`+tg.map(([t,g])=>`<div class="cs"><span></span><span>${esc(E.TAGNAME[t]||t)}</span><span></span><span class="n" style="color:${g.gap<-0.15?'var(--red)':'inherit'}">${g.gap>=0?'+':''}${Math.round(g.gap*100)}</span><span class="n">${g.n}</span></div>`).join('');
  if(m.bOpen){const bs=E.betStats();h+=`<h2>Betting</h2><div class="cs"><span>♣</span><span>Decision score</span><span class="bar"><i style="width:${Math.max(0,Math.min(100,bs.score))}%"></i></span><span class="n">${bs.sessions?Math.round(bs.score):'–'}</span><span class="n">${bs.sessions} set${bs.sessions===1?'':'s'}</span></div>
    <p style="color:var(--mut);font-size:14px">Typical stake vs Kelly: ${bs.med?'×'+bs.med.toFixed(2):'–'} · good bets skipped: ${Math.round(bs.skipGood*100)}% · bad bets taken: ${Math.round(bs.badTaken*100)}%</p>`}
  if(m.tOpen){const ts=E.tradeStats();h+=`<h2>Trading</h2><div class="cs"><span>♥</span><span>Decision score</span><span class="bar"><i style="width:${Math.max(0,Math.min(100,ts.score))}%"></i></span><span class="n">${ts.sets?Math.round(ts.score):'–'}</span><span class="n">${ts.sets}</span></div>
    <p style="color:var(--mut);font-size:14px">${ts.desk} Desk and ${ts.int} Interview sets · Centring: ${ts.qn?Math.round(ts.center*100)+'%':'–'} · typical width: ${ts.qn?'×'+ts.wmed.toFixed(2)+' of a typical miss':'–'} · moved after fills: ${ts.updN?Math.round((1-ts.updFail)*100)+'%':'–'} · desk words: ${ts.jarN?Math.round(ts.jarAcc*100)+'%':'–'} · reading fills: ${ts.advN?Math.round(ts.advAcc*100)+'%':'–'}</p>`}
  if(m.pOpen){const ps=E.puzzleStats();h+=`<h2>Puzzles</h2><div class="cs"><span>★</span><span>Puzzle score</span><span class="bar"><i style="width:${Math.max(0,Math.min(100,ps.score))}%"></i></span><span class="n">${ps.n?Math.round(ps.score):'–'}</span><span class="n">${ps.n}</span></div>
    <p style="color:var(--mut);font-size:14px">${ps.n} puzzles done · Solved: ${ps.n?Math.round(ps.solved*100)+'%':'–'} · no hints: ${ps.n?Math.round(ps.noHint*100)+'%':'–'} · way in matched: ${ps.planN?Math.round(ps.plan*100)+'%':'–'} · typical time to a plan: ${ps.planMs?mmss(ps.planMs):'–'}</p>`+
    Object.entries(ps.byWay).filter(([,b])=>b.n>=2).map(([w,b])=>`<div class="cs"><span></span><span>${esc(E.PZ.WAYS[w])}</span><span></span><span class="n" style="color:${b.score<50?'var(--red)':'inherit'}">${Math.round(b.score)}</span><span class="n">${b.n}</span></div>`).join('')}
  $('stats').innerHTML=h;show('stats');
}
function renderData(){const np=S.rounds.reduce((n,r)=>n+(r.problems||[]).length,0);
  $('data').innerHTML=`<div class="top"><div class="logo" style="font-size:30px">BACKUP</div><button class="btn" data-go="home">Done</button></div>
    <div class="card" style="font-size:14px">${S.rounds.length} sets · ${np} cards played<br><span style="color:var(--mut)">${store.ok?'Saved on this phone. A backup now and then is your safety net.':'Not saved: storage is unavailable here.'}</span></div>
    <h2>Save a backup</h2><div class="row"><button class="btn" id="exp">Save file</button><button class="btn" id="cpy">Copy</button></div>
    <h2>Restore</h2><p style="font-size:14px;color:var(--mut);margin:0 0 8px">Merges with what's here, so restoring twice is harmless.</p>
    <label class="btn" style="display:inline-flex;align-items:center;border-radius:12px;cursor:pointer">Choose file<input id="file" type="file" accept="application/json,.json" hidden></label>
    <textarea id="paste" placeholder="…or paste a backup here" aria-label="Paste backup" style="margin-top:10px"></textarea><button class="btn" id="imp" style="margin-top:8px">Restore pasted backup</button>
    <h2>Start over</h2><button class="btn danger" id="rst">Delete everything</button><p style="font-size:13px;color:var(--mut)">v${VERSION}</p>`;
  $('exp').onclick=exportFile;$('cpy').onclick=copyJSON;
  $('file').onchange=async e=>{const f=e.target.files[0];if(f){if(f.size>50e6)return toast('That file is too big to be a backup');importJSON(await f.text())}};
  $('imp').onclick=()=>importJSON($('paste').value);
  $('rst').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Tap again to delete everything';setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent='Delete everything'}},4000);return}
    await store.clear();S.rounds=[];S.meta={};toast('Everything deleted');renderHome()};
  show('data');
}
const dump=()=>JSON.stringify({app:'edge-qt',version:1,exportedAt:new Date().toISOString(),meta:S.meta,rounds:S.rounds});
async function exportFile(){const d=new Date(),name=`edge-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  const file=new File([dump()],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e.name==='AbortError')return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('If nothing downloaded, use Copy instead')}catch(e){toast('Saving files is blocked here: use Copy')}}
async function copyJSON(){try{await navigator.clipboard.writeText(dump());toast('Copied')}catch(e){$('paste').value=dump();$('paste').select();toast('Copy is blocked here: the backup is in the box, select it manually')}}
const TYPES=['facts','setups','lesson','range','rlesson','drill','rdrill','bet','bdrill','blesson','trade','tlesson','puzzle','plesson'];
function validRound(r){return r&&typeof r==='object'&&typeof r.id==='string'&&r.id.length<80&&Number.isFinite(r.ts)&&r.ts>1e12&&r.ts<Date.now()+864e5&&TYPES.includes(r.type)&&Number.isFinite(r.score)&&Array.isArray(r.problems)}
const validProblem=p=>p&&typeof p==='object'&&E.CON[p.c]&&typeof p.q==='string'&&p.q.length<200&&Number.isFinite(p.ms)&&p.ms>=0&&typeof p.ok==='boolean';
const validRangeP=p=>p&&typeof p==='object'&&typeof p.q==='string'&&p.q.length<200&&[90,95,50].includes(p.lvl)&&[p.lo,p.hi,p.v,p.ms].every(Number.isFinite)&&p.lo>0&&p.hi>=p.lo&&typeof p.tag==='string'&&E.TAGNAME[p.tag];
// cleans one saved set (used for backups and at start-up); null if it can't be trusted
function cleanRound(r){
    if(r.type==='bet'||r.type==='bdrill'){r.problems=r.problems.filter(p=>p&&typeof p==='object'&&[p.pf,p.b,p.k,p.ev,p.f].every(Number.isFinite)&&p.pf>=0&&p.pf<=1&&p.f>=0&&p.f<=1&&p.b>0&&typeof p.won==='boolean').map(p=>{const bet={pf:p.pf,b:p.b,kelly:E.kelly(p.pf,p.b),ev:E.evPer(p.pf,p.b)};const v=E.betVerdict(bet,p.f);return{d:String(p.d||'').slice(0,200),pf:p.pf,b:p.b,k:bet.kelly,ev:bet.ev,f:p.f,won:p.won,set:String(r.id),v:v.v,s:v.s,ms:Number.isFinite(p.ms)?p.ms:0}});r.score=Math.max(-100,Math.min(100,r.score));if(!Number.isFinite(r.pot))r.pot=0}
    else if(r.type==='puzzle'){const p=E.PUZ[r.pid];if(!p||!['day','drill'].includes(r.mode)){return null}const fin=x=>Number.isFinite(x);
      const hints=fin(r.hints)?Math.max(0,Math.min(3,Math.round(r.hints))):0,wrong=fin(r.wrong)?Math.max(0,Math.min(99,Math.round(r.wrong))):0,revealed=r.revealed===true,fol=[0,50,100].includes(r.fol)?r.fol:0;
      const sc=E.puzzleScore({hints,wrong,revealed,fOK:fol>0,fTries:fol===100?1:2});
      Object.assign(r,{fam:p.fam,lv:p.lv,score:sc.score,main:sc.main,fol,hints,wrong,revealed,planOK:r.planOK===true?true:r.planOK===false?false:null,planMs:fin(r.planMs)&&r.planMs>=0?r.planMs:0,ms:fin(r.ms)&&r.ms>=0?r.ms:0,problems:[{pid:p.id,ok:!revealed,hints,wrong,s:sc.score/100}]})}
    else if(r.type==='plesson'){if(!E.puzzleLessons[r.lesson]){return null}r.problems=[];r.score=0}
    else if(r.type==='trade'||r.type==='tlesson'){if(!['desk','int','drill'].includes(r.mode)&&r.type==='trade'){return null}
      const fin=x=>Number.isFinite(x),tb=x=>x===true||x===false?x:null;
      r.problems=r.problems.filter(p=>p&&typeof p==='object'&&['q','react','jar','edge','adv','inv'].includes(p.k)).map(p=>{
        if(p.k==='q'){if(![p.bid,p.ask,p.ev,p.sd].every(fin)||!(p.ask>p.bid)||p.sd<0)return null;const pv=fin(p.side)&&p.side?{side:Math.sign(p.side)}:null;
          const sc=E.quoteScore({bid:p.bid,ask:p.ask,ev:p.ev,sd:p.sd,pos:fin(p.pos)?p.pos:0});return{k:'q',m:r.mode,bid:p.bid,ask:p.ask,ev:p.ev,sd:p.sd,pos:fin(p.pos)?p.pos:0,side:pv?pv.side:0,s:sc.s,v:sc.v,cs:sc.cs,ws:sc.ws,r:sc.r,stale:tb(p.stale),noskew:sc.noskew,ms:fin(p.ms)&&p.ms>=0?p.ms:0}}
        return typeof p.ok==='boolean'?{k:p.k,ok:p.ok,s:p.ok?1:0,ms:fin(p.ms)&&p.ms>=0?p.ms:0}:null}).filter(Boolean);
      r.score=Math.max(0,Math.min(100,r.score));for(const k of['pnl','bench','value'])if(r[k]!==undefined&&!fin(r[k]))delete r[k];
      if(r.fills!==undefined)r.fills=Array.isArray(r.fills)?r.fills.filter(f=>f&&[f.r,f.side,f.size,f.px,f.pl].every(fin)).map(f=>({r:f.r,who:f.who==='inf'?'inf':'rnd',side:Math.sign(f.side),size:f.size,px:f.px,pl:f.pl})):[];
      if(r.game!==undefined&&!E.GAMES[r.game])delete r.game;if(r.type==='trade'&&!r.problems.length){return null}}
    else r.problems=(r.type==='range'||r.type==='rdrill')?r.problems.filter(validRangeP).map(p=>({id:Number.isInteger(p.id)&&E.RFACTS[p.id]?p.id:'g',q:String(p.q),v:p.v,unit:String(p.unit||'').slice(0,20),tag:p.tag,lvl:p.lvl,lo:p.lo,hi:p.hi,hit:p.v>=p.lo&&p.v<=p.hi,ms:p.ms,rep:!!p.rep}))
      :r.problems.filter(validProblem).map(p=>({q:String(p.q),c:p.c,tier:p.tier==='fact'?'fact':'setup',ans:String(p.ans??''),ok:p.ok,att:Number.isFinite(p.att)?p.att:1,ms:p.ms}));
    if(!['bet','bdrill','trade','tlesson','puzzle','plesson'].includes(r.type))r.score=Math.max(0,Math.min(500,r.score));return r}
async function importJSON(txt){let d;try{d=JSON.parse(txt)}catch(e){return toast('That is not a backup (could not read it)')}
  if(!d||!Array.isArray(d.rounds))return toast('No sets found in that backup');
  const have=new Set(S.rounds.map(r=>r.id));let n=0,skipped=0;
  for(const r0 of d.rounds){if(!validRound(r0)||have.has(r0.id)){skipped++;continue}let r;try{r=cleanRound(r0)}catch(e){r=null}if(!r){skipped++;continue}
    S.rounds.push(r);have.add(r.id);try{await store.putRound(r)}catch(e){};n++}
  if(d.meta&&typeof d.meta==='object'&&!Array.isArray(d.meta)){const im=d.meta;
    const act=Array.isArray(im.active)?im.active.filter(c=>E.CON[c]):[];const m=E.M();for(const c of act)if(!m.active.includes(c))m.active.push(c);
    if(Number.isFinite(im.sets))m.sets=Math.max(m.sets,Math.min(1e6,im.sets));
    if(im.rIntro===true)m.rIntro=true;for(const k of['bOpen','bIntro','bKelly','tOpen','tIntro','pOpen','pIntro'])if(im[k]===true)m[k]=true;for(const k of['bsets','tsets','tdesk','psets'])if(Number.isFinite(im[k]))m[k]=Math.max(m[k]||0,Math.min(1e6,im[k]));if(im.tfix&&typeof im.tfix==='object'){m.tfix=m.tfix||{};for(const k in E.tradeLessons)if(Number.isFinite(im.tfix[k]))m.tfix[k]=Math.max(m.tfix[k]||0,im.tfix[k])}if(im.rl&&Array.isArray(im.rl.lv)){const lv=E.rangeLevels();for(const x of im.rl.lv)if([95,50].includes(x)&&!lv.includes(x))lv.push(x)}}
  await saveMeta();toast(`Restored ${n} set${n===1?'':'s'}${skipped?`, skipped ${skipped}`:''}`);renderData();
}

/* ---------- events ---------- */
document.addEventListener('pointerdown',e=>{const k=e.target.closest('[data-k]');if(!k)return;e.preventDefault();
  if(!$('round').classList.contains('hidden'))press(k.dataset.k);else if(!$('lesson').classList.contains('hidden'))lessonPress(k.dataset.k);else if(!$('range').classList.contains('hidden'))rpress(k.dataset.k);else if(!$('trade').classList.contains('hidden'))tpress(k.dataset.k);else if(!$('puzzle').classList.contains('hidden'))ppress(k.dataset.k)});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();({home:renderHome,stats:renderStats,data:renderData})[g.dataset.go]()}});
document.addEventListener('keydown',e=>{const k=/^[0-9./]$/.test(e.key)?e.key:e.key==='-'?'-':e.key==='Backspace'?'B':e.key==='Enter'?'OK':null;
  if(RG&&!RG.done){const rk=/^[0-9.]$/.test(e.key)?e.key:/^[kmb]$/i.test(e.key)?({k:'K',m:'M',b:'BIL'})[e.key.toLowerCase()]:e.key==='Backspace'?'B':e.key==='Enter'?'OK':e.key==='Tab'?'TAB':null;if(rk){e.preventDefault();return rpress(rk)}}
  if(PG&&!PG.done&&!$('puzzle').classList.contains('hidden')){const pk=/^[0-9./\-]$/.test(e.key)?e.key:e.key==='Backspace'?'B':e.key==='Enter'?'OK':null;if(pk){e.preventDefault();return ppress(pk)}}
  if(TG&&!TG.done&&!$('trade').classList.contains('hidden')){const tk=/^[0-9.\-]$/.test(e.key)?e.key:e.key==='Backspace'?'B':e.key==='Enter'?'OK':e.key==='Tab'?'TAB':null;if(tk){e.preventDefault();return tpress(tk)}}
  if(R&&k){e.preventDefault();return press(k)}
  if(LS&&LS.phase==='try'&&k){e.preventDefault();return lessonPress(k)}
  if(R&&e.key==='Escape')return $('quit').click();
  if(!R&&e.key==='Enter'){const b=document.querySelector('main:not(.hidden) .deal');if(b){e.preventDefault();b.click()}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&R&&R.timed&&!R.ending){stop();R=null;renderHome();setTimeout(()=>toast('Timed set discarded: the app went to the background'),300)}});
window.__edgeState=()=>JSON.parse(JSON.stringify({TG:TG&&Object.assign({},TG,{g:undefined,card:TG.card&&TG.card.k}),phase:TG&&TG.phase,R:!!R,BG:!!BG,PG:!!PG}));
window.addEventListener('error',()=>{try{toast('Something went wrong. Your saved data is safe.')}catch(_){}});

(async()=>{await store.open();
  let raw=[],rawMeta={};try{raw=await store.rounds()}catch(e){}try{rawMeta=await store.meta()}catch(e){}
  S.rounds=[];const seen=new Set();for(const r0 of raw||[]){if(!validRound(r0)||seen.has(r0.id))continue;let r=null;try{r=cleanRound(JSON.parse(JSON.stringify(r0)))}catch(e){}if(r){S.rounds.push(r);seen.add(r.id)}}
  S.meta=E.cleanMeta(rawMeta);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  try{renderHome()}catch(e){S.meta=E.cleanMeta({active:E.M().active});try{renderHome()}catch(e2){S.meta={};renderHome()}setTimeout(()=>toast('Some saved settings were damaged and have been reset. Your sets are kept.'),500)}
  if(!store.ok)setTimeout(()=>toast('This browser won\'t let Edge save. You can play, but progress won\'t be kept.'),400);
  try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
})();
// a new day while the app sat in the background: redraw the home screen so today's counts start again
function refreshDay(){if(document.hidden||!homeDay)return;if(E.dk(Date.now())!==homeDay&&!$('home').classList.contains('hidden'))renderHome()}
document.addEventListener('visibilitychange',refreshDay);window.addEventListener('pageshow',refreshDay);setInterval(refreshDay,60000);
}
