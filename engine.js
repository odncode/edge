/* EDGE: trading-prep engine. Phase 2: quick-fire probability.
   No DOM here, so it can be tested in Node.
   SOURCE NOTES (reference only, never shown in the app). Editions are the user's own copies:
   - JS   = Jane Street, "Probability & Markets" guide (sections: Counting, Probabilities, Independence,
            Random Variables, Expected Value, Confidence Intervals, Conditional Probability, Making Markets,
            Adverse Selection, Problem Solving Tools [Recursion, Edge cases], Interview Thoughts).
   - GB   = Zhou, A Practical Guide to Quantitative Finance Interviews, 1st ed. (2008).
            Ch.2 Brain teasers; Ch.4 Probability (4.1 definitions, 4.2 combinatorics, 4.3 conditional/Bayes,
            4.4 distributions, 4.5 expected value, 4.6 order statistics); Ch.5 (5.1 Markov, 5.2 martingales,
            5.3 dynamic programming).
   - HOTS = Crack, Heard on the Street, 15th ed. (2014). Ch.1 Quantitative & logic (answers App. A);
            Ch.4 Statistics (answers App. D), which includes dice-payoff games and two-card questions.
   Every problem below is written fresh; none is copied from these books. Every answer is checked in
   tests by a second, independent method (enumeration or simulation). */
(function(root){
'use strict';
const E={S:{rounds:[],meta:{}}};
const DAY=864e5;
E.C={FACT_MS:120000,SET_N:8,UNLOCK_N:10,UNLOCK_ACC:0.7,WEAK_N:15,WEAK_ACC:0.75,FACT_T:9000,SETUP_T:60000,DAY};
const C=E.C;

/* ---------- maths helpers ---------- */
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a};
const F=(n,d=1)=>{if(d<0){n=-n;d=-d}const g=gcd(n,d)||1;return[n/g,d/g]};
const fs=f=>f[1]===1?String(f[0]):`${f[0]}/${f[1]}`;
const fdec=f=>{const v=f[0]/f[1];return Number.isInteger(v)?String(v):(Math.round(v*1e4)/1e4).toString()};
const nCk=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r)};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
E.u={rint,pick,gcd,F,fs,fdec,nCk,mean};

/* ---------- concepts (order = the order they are introduced) ---------- */
const CONCEPTS=[
 {id:'counting',name:'Counting',suit:'♠',src:'JS: Counting; GB §4.1',
  rule:['When every outcome is equally likely: probability = (ways that work) ÷ (all possible ways).','Two dice are two separate dice, so there are 6 × 6 = 36 outcomes. A red 1 with a blue 6 is different from a red 6 with a blue 1.'],
  trap:['The classic slip: treating sums of two dice as equally likely. A sum of 7 has 6 ways; a sum of 2 has only 1.','Write the pairs out when unsure. It takes seconds and kills the mistake.']},
 {id:'complement',name:'At least one',suit:'♥',src:'JS: Probabilities (P[not A] = 1 − P[A]); GB §4.1',
  rule:['"At least one" is hard to count directly. Count the opposite instead: "none at all".','P(at least one) = 1 − P(none).'],
  trap:['Don\'t add the chances: 1/6 + 1/6 + 1/6 counts overlaps twice and can even pass 1.','Always flip to "none", multiply, then take it away from 1.']},
 {id:'ev',name:'Expected value',suit:'♦',src:'JS: Expected Value (indicator payouts); GB §4.5; HOTS Ch.4 (dice-payoff games)',
  rule:['Expected value = the long-run average: add up (each outcome × its chance).','A fair die averages 3.5. A die numbered 1 to N averages (1 + N) ÷ 2.'],
  trap:['For a bet: chance of winning × win, minus chance of losing × loss.','Check the sign: a "good-looking" bet can still be worth less than zero.']},
 {id:'indep',name:'Independence',suit:'♣',src:'JS: Independence (with/without replacement); GB §4.2',
  rule:['If two things don\'t affect each other, the chance of both = one chance × the other.','Cards put back ("with replacement") are independent. Cards kept out are not: the second draw has one fewer card.'],
  trap:['Without replacement, both the top and bottom shrink by one: 13/52 then 12/51.','Ask "does the first result change the second?" before multiplying.']},
 {id:'combos',name:'Combinations',suit:'♠',src:'GB §4.2 Combinatorial analysis, §4.4 (binomial); HOTS Ch.4 (two-card questions)',
  rule:['"n choose k" = the number of ways to pick k things from n, order not mattering.','Build it up: n × (n − 1) … over k × (k − 1) … e.g. 5 choose 2 = (5 × 4) ÷ (2 × 1) = 20 ÷ 2 = 10. Cancel before multiplying to keep numbers small.'],
  trap:['Exactly k heads in n flips = (n choose k) ÷ 2ⁿ. The "choose" counts which flips are the heads.','If order doesn\'t matter in the question, don\'t count it in the answer.']},
 {id:'linearity',name:'Linearity',suit:'♥',src:'JS: Expected Value (E[X+Y] = EX + EY even if not independent); GB §4.5 (sum of random variables)',
  rule:['The average of a total = the total of the averages. Always, even when the parts depend on each other.','Expected number of hearts in 8 cards: each card is a heart 1/4 of the time, so 8 × 1/4 = 2.'],
  trap:['Don\'t try to list every outcome. Split the total into small pieces, average each piece, add.','Dependence between pieces doesn\'t matter for the average. That\'s the magic.']},
 {id:'conditional',name:'Conditional',suit:'♦',src:'JS: Conditional Probability; GB §4.3',
  rule:['"Given that…" shrinks the world. Keep only the outcomes where the given thing is true, then count inside that smaller world.','P(A given B) = P(A and B) ÷ P(B).'],
  trap:['Divide by the chance of what you were told, not by the original total.','Example: a die is at least 4. Now only 4, 5, 6 exist, so each has chance 1/3.']},
 {id:'orderstat',name:'Max & min',suit:'♣',src:'GB §4.6 Order statistics; JS: Making Markets (max of 3 dice)',
  rule:['"The biggest is at most k" means every one is at most k. So P(max ≤ k) = (chance one is ≤ k) multiplied for each.','"The smallest is at least k" works the same way the other side round.'],
  trap:['P(max = k) = P(max ≤ k) − P(max ≤ k − 1).','Don\'t try to count "max equals k" head on. Use the ≤ trick and subtract.']},
 {id:'waiting',name:'Waiting times',suit:'♠',src:'JS: Problem Solving Tools (Recursion); GB §4.5, §5.1',
  rule:['If something happens with chance p each try, you wait 1 ÷ p tries on average. Dividing 1 by a fraction just flips it: 1 ÷ 2/6 = 6/2 = 3.','For streaks, use recursion: write the wait from where you are in terms of itself, then solve.'],
  trap:['Two heads in a row is not 2 × 2 = 4. A tail sends you back to the start, so it\'s 6.','Set up E = 1 + (chance of going back) × E, and solve for E.']},
 {id:'bayes',name:'Bayes',suit:'♥',src:'GB §4.3 Conditional probability and Bayes\' formula; JS: Conditional Probability (priors)',
  rule:['Start with your belief (the prior). Evidence updates it.','P(cause given evidence) = P(cause) × P(evidence if cause) ÷ P(evidence overall).'],
  trap:['Think in counts: imagine 100 (or 1,000) cases. How many have the cause and show the evidence? How many show it without the cause?','Rare causes stay fairly unlikely even after a positive test.']}
];
E.CONCEPTS=CONCEPTS;E.CON=Object.fromEntries(CONCEPTS.map(c=>[c.id,c]));

/* ---------- generators ----------
   Each returns {c: concept, tier: 'fact'|'setup', q, ans: [n,d], m: params, kind} and E.steps(p) explains it. */
const FACE={hearts:[13,'hearts'],aces:[4,'aces'],faces:[12,'face cards (J, Q, K)'],red:[26,'red cards'],spades:[13,'spades'],kings:[4,'kings']};
const DIE_EV={prime:[[2,3,5],'a prime (2, 3 or 5)'],even:[[2,4,6],'even'],odd:[[1,3,5],'odd'],big:[[4,5,6],'at least 4'],m3:[[3,6],'a multiple of 3']};
const sumWays=s=>Math.max(0,6-Math.abs(s-7));
const G={
 counting:[
  {tier:'fact',g(){const s=rint(2,12);return{q:`Two dice. P(sum = ${s})?`,ans:F(sumWays(s),36),m:{s},kind:'sum'}}},
  {tier:'fact',g(){const k=pick(Object.keys(DIE_EV));const[v,t]=DIE_EV[k];return{q:`One die. P(it's ${t})?`,ans:F(v.length,6),m:{k},kind:'event'}}},
  {tier:'setup',g(){const s=rint(3,11),ge=Math.random()<.5;let w=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(ge?a+b>=s:a+b<=s)w++;
    return{q:`Two dice. P(sum ${ge?'≥':'≤'} ${s})?`,ans:F(w,36),m:{s,ge,w},kind:'sumrange'}}},
  {tier:'fact',g(){return{q:`Two dice. P(doubles)?`,ans:F(1,6),m:{},kind:'doubles'}}}],
 complement:[
  {tier:'setup',g(){const n=rint(2,4);return{q:`Roll ${n} dice. P(at least one 6)?`,ans:F(6**n-5**n,6**n),m:{n},kind:'dice6'}}},
  {tier:'fact',g(){const n=rint(2,5);return{q:`Flip ${n} coins. P(at least one head)?`,ans:F(2**n-1,2**n),m:{n},kind:'coins'}}},
  {tier:'setup',g(){const n=rint(2,4);return{q:`Roll ${n} dice. P(the product is even)?`,ans:F(2**n-1,2**n),m:{n},kind:'prodeven'}}},
  {tier:'setup',g(){const n=rint(2,3);return{q:`Roll ${n} dice. P(not all the same)?`,ans:F(6**(n-1)-1,6**(n-1)),m:{n},kind:'notsame'}}}],
 ev:[
  {tier:'fact',g(){const N=pick([4,6,8,10,12,20]);return{q:`A ${N}-sided die (1 to ${N}) pays its number in £. Fair price?`,ans:F(N+1,2),m:{N},kind:'dn'}}},
  {tier:'fact',g(){const x=pick([6,12,18,24,30,60,3,9]);return{q:`Roll a die. Win £${x} on a 6, else nothing. Fair price?`,ans:F(x,6),m:{x},kind:'six'}}},
  {tier:'setup',g(){for(;;){const b=pick([2,3,4,5,6,10]),a=rint(1,b-1),W=pick([2,3,4,5,6,8,10,12,15,20]),L=pick([1,2,3,4,5,6,8,10]);
    const n=a*W-(b-a)*L;if(n===0)continue;return{q:`A bet wins £${W} with chance ${a}/${b}, else loses £${L}. Expected value?`,ans:F(n,b),m:{a,b,W,L},kind:'bet'}}}},
  {tier:'setup',g(){const Y=pick([0,12,18,24,30]);return{q:`A die pays its number in £, but a 6 pays £${Y} instead. Fair price?`,ans:F(15+Y,6),m:{Y},kind:'swap6'}}}],
 indep:[
  {tier:'setup',g(){const k=pick(Object.keys(FACE)),[c,t]=FACE[k];return{q:`Draw a card, put it back, draw again. P(both ${t})?`,ans:F(c*c,52*52),m:{c,t},kind:'with'}}},
  {tier:'setup',g(){const k=pick(Object.keys(FACE)),[c,t]=FACE[k];return{q:`Draw 2 cards (no putting back). P(both ${t})?`,ans:F(c*(c-1),52*51),m:{c,t},kind:'without'}}},
  {tier:'fact',g(){const k=rint(2,6);return{q:`Flip a coin and roll a die. P(heads and a roll ≥ ${k})?`,ans:F(7-k,12),m:{k},kind:'coindie'}}}],
 combos:[
  {tier:'fact',g(){const n=rint(4,10),k=rint(2,3);return{q:`${n} choose ${k}?`,ans:F(nCk(n,k),1),m:{n,k},kind:'nck'}}},
  {tier:'setup',g(){const n=rint(3,6),k=rint(1,n-1);return{q:`Flip ${n} coins. P(exactly ${k} head${k>1?'s':''})?`,ans:F(nCk(n,k),2**n),m:{n,k},kind:'binom'}}},
  {tier:'setup',g(){const n=rint(5,10),k=rint(2,n-2);return{q:`Pick 2 of ${n} people at random; ${k} of them are traders. P(both traders)?`,ans:F(nCk(k,2),nCk(n,2)),m:{n,k},kind:'pick2'}}},
  {tier:'setup',g(){const pair=Math.random()<.5;return pair?{q:`Deal 2 cards. P(they're a pair, same rank)?`,ans:F(3,51),m:{pair},kind:'pairsuit'}:{q:`Deal 2 cards. P(same suit)?`,ans:F(12,51),m:{pair},kind:'pairsuit'}}}],
 linearity:[
  {tier:'fact',g(){const n=rint(2,10);return{q:`Roll ${n} dice. Expected total?`,ans:F(7*n,2),m:{n},kind:'sumdice'}}},
  {tier:'fact',g(){const n=pick([6,12,18,24,30,9,15]);return{q:`Roll ${n} dice. Expected number of 6s?`,ans:F(n,6),m:{n},kind:'sixes'}}},
  {tier:'setup',g(){const k=rint(3,13),t=pick(['hearts','aces','face cards']),c=t==='hearts'?13:t==='aces'?4:12;return{q:`Deal ${k} cards (no putting back). Expected number of ${t}?`,ans:F(k*c,52),m:{k,t,c},kind:'cards'}}},
  {tier:'setup',g(){const n=rint(3,12);return{q:`${n} people drop hats in a box and each takes one at random. Expected number who get their own?`,ans:F(1,1),m:{n},kind:'hats'}}}],
 conditional:[
  {tier:'fact',g(){const k=rint(2,5),x=rint(k,6);return{q:`A die shows at least ${k}. P(it's a ${x})?`,ans:F(1,7-k),m:{k,x},kind:'geq'}}},
  {tier:'setup',g(){const k=rint(2,5);return{q:`A die shows at least ${k}. Expected value?`,ans:F(k+6,2),m:{k},kind:'geqev'}}},
  {tier:'setup',g(){const k=pick(['prime','even','odd','m3']);const[v,t]=DIE_EV[k];return{q:`A die is ${t}. Expected value?`,ans:F(v.reduce((a,b)=>a+b,0),v.length),m:{k},kind:'evgiven'}}},
  {tier:'setup',g(){const n=rint(3,4),k=rint(1,n-1);return{q:`Flip ${n} coins. Given at least one tail, P(exactly ${k} head${k>1?'s':''})?`,ans:F(nCk(n,k),2**n-1),m:{n,k},kind:'coinsgiven'}}},
  {tier:'setup',g(){const s=rint(3,11),lo=Math.max(1,s-6),hi=Math.min(6,s-1),d=rint(lo,hi);return{q:`Two dice sum to ${s}. P(the first die is ${d})?`,ans:F(1,sumWays(s)),m:{s,d},kind:'sumgiven'}}}],
 orderstat:[
  {tier:'setup',g(){const n=rint(2,3),k=rint(2,5);return{q:`Roll ${n} dice. P(the biggest is at most ${k})?`,ans:F(k**n,6**n),m:{n,k},kind:'maxle'}}},
  {tier:'setup',g(){const k=rint(1,6);return{q:`Roll 2 dice. P(the biggest is exactly ${k})?`,ans:F(2*k-1,36),m:{k},kind:'maxeq'}}},
  {tier:'setup',g(){const n=rint(2,3),k=rint(2,5);return{q:`Roll ${n} dice. P(the smallest is at least ${k})?`,ans:F((7-k)**n,6**n),m:{n,k},kind:'minge'}}}],
 waiting:[
  {tier:'fact',g(){const k=rint(2,6);return k===6?{q:`Roll a die until you get a 6. Expected rolls?`,ans:F(6,1),m:{k},kind:'until'}:{q:`Roll a die until you get ${k} or more. Expected rolls?`,ans:F(6,7-k),m:{k},kind:'until'}}},
  {tier:'fact',g(){const b=pick([2,3,4,5,10]),a=rint(1,b-1);return{q:`A coin lands heads with chance ${a}/${b}. Expected flips until the first head?`,ans:F(b,a),m:{a,b},kind:'biased'}}},
  {tier:'setup',g(){const r=rint(2,3);return{q:`Flip a fair coin until you get ${r} heads in a row. Expected flips?`,ans:F(2**(r+1)-2,1),m:{r},kind:'streak'}}}],
 bayes:[
  {tier:'setup',g(){const m=pick([2,3,5,10]),n=rint(1,4);return{q:`1 in ${m} coins in a bag has two heads; the rest are fair. You pick one and flip ${n} head${n>1?'s':''} in a row. P(it's the two-headed coin)?`,ans:F(2**n,2**n+m-1),m:{m,n},kind:'coin'}}},
  {tier:'setup',g(){const t=pick([4,5,6,10]),a=rint(1,t),b=rint(0,t-1);if(a+b===0)return G.bayes[1].g();return{q:`Bag A has ${a} red of ${t} balls; bag B has ${b} red of ${t}. Pick a bag at random, draw a red. P(it was bag A)?`,ans:F(a,a+b),m:{t,a,b},kind:'bags'}}},
  {tier:'setup',g(){const m=pick([10,20,50,100]),f=pick([2,5,10,20]);return{q:`1 in ${m} people has a condition. A test always catches it, but also flags 1 in ${f} healthy people. You test positive. P(you have it)?`,ans:F(f,f+m-1),m:{m,f},kind:'test'}}}]
};
E.G=G;
E.gen=function(c,tier){const pool=G[c].filter(g=>!tier||g.tier===tier);const g=pick(pool.length?pool:G[c]);const p=g.g();p.c=c;p.tier=g.tier;return p};
E.hasTier=(c,tier)=>G[c].some(g=>g.tier===tier);

/* ---------- worked steps (my own explanations) ---------- */
// ---- arithmetic shown in full (shared with the puzzles; written in puzzles.js) ----
const AR=(typeof PUZZLES!=='undefined'?PUZZLES:require('./puzzles.js')).ARITH;
const{fpowSteps,mulB,divB,powTxt,fpowTxt,simpTxt,asNum,tidy,oneMinus,mulTxt,prodTxt,nckTxt}=AR;
E.arith=AR;
const listWays=s=>{const w=[];for(let a=1;a<=6;a++){const b=s-a;if(b>=1&&b<=6)w.push(`${a}+${b}`)}return w};
E.steps=function(p){const m=p.m,A=fs(p.ans);
 switch(p.c+'.'+p.kind){
  case'counting.sum':{const w=listWays(m.s);return[`Two dice: 6 × 6 = 36 equally likely pairs`,`Ways to make ${m.s}: ${w.join(', ')} (${w.length})`,simpTxt(w.length,36)]}
  case'counting.event':{const[v]=DIE_EV[m.k];return[`Faces that work: ${v.join(', ')}`,simpTxt(v.length,6)]}
  case'counting.sumrange':{const want=[],other=[];for(let t=2;t<=12;t++)(m.ge?t>=m.s:t<=m.s)?want.push(t):other.push(t);
    const L=(arr)=>arr.map(t=>sumWays(t)).join(' + ');const o=36-m.w,rule=`(a sum s up to 7 has s − 1 ways; above 7 it has 13 − s)`;
    return want.length<=other.length?[`Ways for each sum ${want.join(', ')}: ${L(want)} = ${m.w} ${rule}`,`${m.w} of 36 pairs`,simpTxt(m.w,36)]:
      [`Quicker to count the sums you don't want (${other.join(', ')}): ${L(other)} = ${o} ${rule}`,`36 − ${o} = ${m.w} of 36 pairs`,simpTxt(m.w,36)]}
  case'counting.doubles':return[`6 doubles (1-1 … 6-6) out of 6 × 6 = 36 pairs`,simpTxt(6,36)];
  case'complement.dice6':return[`"At least one 6" is easier through its opposite: no 6s at all`,...fpowSteps(5,6,m.n,`Each die misses with chance 5/6, so all ${m.n} miss: `),`At least one: ${oneMinus(5**m.n,6**m.n)}`];
  case'complement.coins':return[`"At least one head" is easier through its opposite: no heads at all`,...fpowSteps(1,2,m.n,'Each coin is tails with chance 1/2: '),oneMinus(1,2**m.n)];
  case'complement.prodeven':return[`The product is odd only if every die is odd (one even number makes it even)`,...fpowSteps(1,2,m.n,'Each die is odd with chance 1/2, so P(all odd) = '),`P(even) = ${oneMinus(1,2**m.n)}`];
  case'complement.notsame':return[`All the same: the first die can be anything; the other ${m.n-1} must each match it (chance 1/6 each)`,...(m.n-1>1?fpowSteps(1,6,m.n-1,'P(all same) = '):['P(all same) = 1/6']),`Not all the same: ${oneMinus(1,6**(m.n-1))}`];
  case'ev.dn':return[`Average of 1 to ${m.N}: the middle, (first + last) ÷ 2`,`(1 + ${m.N}) ÷ 2 = ${m.N+1} ÷ 2 = ${fdec(p.ans)}`];
  case'ev.six':return[`£${m.x} one time in 6, else 0`,`${m.x} × 1/6 = ${asNum(m.x,6)}`];
  case'ev.bet':{const n=m.a*m.W-(m.b-m.a)*m.L;return[`Win: ${m.a}/${m.b} × ${m.W} = ${m.a*m.W}/${m.b}`,`Lose: ${m.b-m.a}/${m.b} × ${m.L} = ${(m.b-m.a)*m.L}/${m.b}`,`Same bottom, so subtract the tops: (${m.a*m.W} − ${(m.b-m.a)*m.L})/${m.b} = ${simpTxt(n,m.b)}${p.ans[0]<0?' (a bad bet)':''}`]}
  case'ev.swap6':{const T=15+m.Y;return[`Normal faces: 1 + 2 + 3 + 4 + 5 = 15`,`Plus the 6 face paying ${m.Y}: 15 + ${m.Y} = ${T}`,`Average over 6 faces: ${asNum(T,6)}`]}
  case'indep.with':return[`Put back, so the draws are independent: multiply`,mulTxt(m.c,52,m.c,52)];
  case'indep.without':return[`First: ${m.c}/52`,`Second, one fewer of each: ${m.c-1}/51`,mulTxt(m.c,52,m.c-1,51)];
  case'indep.coindie':return[`Heads: 1/2. Roll ≥ ${m.k}: ${7-m.k} faces of 6, so ${7-m.k}/6`,`Independent, so multiply: 1/2 × ${7-m.k}/6 = ${7-m.k}/12`+(gcd(7-m.k,12)>1?`; ${simpTxt(7-m.k,12).split('; ')[1]}`:'')];
  case'combos.nck':return[`Choose ${m.k} from ${m.n}: multiply ${m.k} numbers counting down from ${m.n}, divide by ${m.k} × … × 1`,nckTxt(m.n,m.k)];
  case'combos.binom':return[`Ways to place ${m.k} head${m.k>1?'s':''} among ${m.n} flips: ${nckTxt(m.n,m.k)}`,`Each exact sequence has chance ${fpowTxt(1,2,m.n)}`,`${nCk(m.n,m.k)} × 1/${2**m.n} = ${simpTxt(nCk(m.n,m.k),2**m.n)}`];
  case'combos.pick2':return[`Pairs of traders: ${nckTxt(m.k,2)}`,`All pairs: ${nckTxt(m.n,2)}`,`${simpTxt(nCk(m.k,2),nCk(m.n,2))}`];
  case'combos.pairsuit':return m.pair?[`First card: anything`,`Second must match its rank: 3 of that rank left among 51 cards`,simpTxt(3,51)]:[`First card: anything`,`Second must match its suit: 12 of that suit left among 51 cards`,simpTxt(12,51)];
  case'linearity.sumdice':return[`Each die averages (1 + 6) ÷ 2 = 3.5, and averages add`,`${m.n} × 3.5 = ${m.n} × 3 + ${m.n} × 0.5 = ${3*m.n} + ${m.n/2} = ${fdec(p.ans)}`];
  case'linearity.sixes':return[`Each die is a 6 with chance 1/6, and averages add`,`${m.n} × 1/6 = ${asNum(m.n,6)}`];
  case'linearity.cards':return[`Each card is one of the ${m.t} with chance ${m.c}/52`,`Dependence doesn't matter for the average`,`${m.k} × ${m.c}/52 = ${simpTxt(m.k*m.c,52)}`];
  case'linearity.hats':return[`Each person gets their own hat with chance 1/${m.n}`,`Same for any number of people:`,`${m.n} × 1/${m.n} = 1`];
  case'conditional.geq':return[`Only ${Array.from({length:7-m.k},(_,i)=>m.k+i).join(', ')} remain, all equally likely`,`1/${7-m.k}`];
  case'conditional.geqev':return[`Only ${m.k} to 6 remain, equally likely; the average of an even run is its middle`,`(${m.k} + 6) ÷ 2 = ${m.k+6} ÷ 2 = ${fdec(p.ans)}`];
  case'conditional.evgiven':{const[v]=DIE_EV[m.k],S=v.reduce((a,b)=>a+b,0);return[`Only ${v.join(', ')} remain, equally likely`,`Add them: ${v.join(' + ')} = ${S}`,`Average: ${asNum(S,v.length)}`]}
  case'conditional.coinsgiven':return[`${m.n} flips have ${powTxt(2,m.n)} outcomes; "at least one tail" removes only all-heads: ${2**m.n} − 1 = ${2**m.n-1} left`,`Exactly ${m.k} head${m.k>1?'s':''}: ${nckTxt(m.n,m.k)}`,`${simpTxt(nCk(m.n,m.k),2**m.n-1)}`];
  case'conditional.sumgiven':{const w=listWays(m.s);return[`Pairs that sum to ${m.s}: ${w.join(', ')} (${w.length}), all equally likely`,`Exactly one has the first die = ${m.d}`,`1/${w.length}`]}
  case'orderstat.maxle':return[`Biggest ≤ ${m.k} means every die ≤ ${m.k}: ${m.k}/6 each`,...fpowSteps(m.k,6,m.n),`So the chance is ${A}`];
  case'orderstat.maxeq':return m.k===1?[`Biggest is 1 only if both dice show 1`,`1 pair of 36: 1/36`]:
    [`Biggest ≤ ${m.k} means both ≤ ${m.k}: ${m.k} × ${m.k} = ${m.k*m.k} of 36 pairs`,`Biggest ≤ ${m.k-1}: ${m.k-1} × ${m.k-1} = ${(m.k-1)**2} pairs`,`Biggest exactly ${m.k} = the first minus the second: ${m.k*m.k} − ${(m.k-1)**2} = ${2*m.k-1} pairs`,simpTxt(2*m.k-1,36)];
  case'orderstat.minge':return[`Smallest ≥ ${m.k} means every die ≥ ${m.k}: ${7-m.k}/6 each`,...fpowSteps(7-m.k,6,m.n),`So the chance is ${A}`];
  case'waiting.until':{const s=7-m.k,g=gcd(s,6);return[`Success chance each roll: ${s}/6`+(g>1?` = ${s/g}/${6/g}`:''),`Wait = 1 ÷ chance, which just flips the fraction: `+(s/g>1?`${6/g}/${s/g}${tidy(6/g,s/g)}`:`${6/g}/1 = ${6/g}`)]}
  case'waiting.biased':return[`Heads chance: ${m.a}/${m.b}`,`Wait = 1 ÷ chance, which just flips the fraction: `+(m.a>1?`${simpTxt(m.b,m.a)}${tidy(m.b,m.a)}`:`${m.b}/1 = ${m.b}`)];
  case'waiting.streak':return m.r===2?[`Let E = flips needed from scratch, H = flips still needed after one head`,`After a head, flip once: heads (½) → done; tails (½) → back to scratch: H = 1 + ½E`,`From scratch, flip once: heads (½) → you need H more; tails (½) → still at scratch: E = 1 + ½H + ½E`,`Put H in: E = 1 + ½(1 + ½E) + ½E = 1 + ½ + ¼E + ½E = 1.5 + ¾E`,`Take ¾E from both sides: ¼E = 1.5, so E = 1.5 × 4 = 6`]:
    [`Two heads in a row takes 6 flips on average (the two-in-a-row card)`,`Then flip once more: heads (½) → done; tails (½) → back to scratch, needing all E again`,`E = 6 + 1 + ½E`,`Take ½E from both sides: ½E = 7, so E = 14`];
  case'bayes.coin':{const P=2**m.n;return[`Imagine ${m.m} coins: 1 two-headed, ${m.m-1} fair`,`The two-headed coin always shows ${m.n} head${m.n>1?'s':''}; a fair coin does ${m.n>1?`with chance ${fpowTxt(1,2,m.n)}`:'half the time'}`,`Run all ${m.m} coins ${P} times each, so the fair counts come out whole: two-headed gives ${P} all-heads runs; fair coins give ${m.m-1} × ${P} ÷ ${P} = ${m.m-1}`,`Two-headed share: ${P}/(${P} + ${m.m-1}) = ${simpTxt(P,P+m.m-1)}`]}
  case'bayes.bags':return[`Each bag is equally likely, and each has ${m.t} balls`,`Red from A: ${m.a} ways; red from B: ${m.b} ways`,`A's share of the reds: ${m.a}/(${m.a} + ${m.b}) = ${simpTxt(m.a,m.a+m.b)}`];
  case'bayes.test':{const N=m.m*m.f,H=N-m.f;return[`Imagine ${m.m} × ${m.f} = ${N} people (picked so every count is whole)`,`1 in ${m.m} have it: ${divB(N,m.m)}, and all test positive`,`Healthy: ${N} − ${m.f} = ${H}; 1 in ${m.f} flagged: ${divB(H,m.f)}`,`Positives: ${m.f} + ${m.m-1} = ${m.f+m.m-1}, of which ${m.f} are real: ${simpTxt(m.f,m.f+m.m-1)}`]}
 }
 return[`= ${A}`];
};

/* ---------- answer checking ----------
   Accepts any equal fraction (2/12 for 1/6), an integer, or a decimal within 0.0005 (so 0.167 for 1/6). */
E.parse=function(s){s=String(s||'').trim();if(!s)return null;
  let mm=s.match(/^(-?\d+)\/(\d+)$/);if(mm){const d=+mm[2];return d?{n:+mm[1],d}:null}
  mm=s.match(/^-?\d*\.?\d+$/);if(mm)return{x:+s};return null};
E.check=function(p,s){const v=E.parse(s);if(!v)return false;const[n,d]=p.ans;
  if('x' in v)return Math.abs(v.x-n/d)<=0.0005+1e-12;return v.n*d===n*v.d};

/* ---------- analysis ---------- */
const st=()=>E.S;
// saved settings, type-checked: anything damaged or unknown-shaped is dropped and falls back to defaults
E.cleanMeta=function(raw){const o={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return o;const own=k=>Object.prototype.hasOwnProperty.call(raw,k);
  for(const k of['sets','lastLessonSet','bsets','tsets','tdesk','rsets','qsets','psets'])if(own(k)&&Number.isFinite(raw[k])&&raw[k]>=0)o[k]=Math.min(Math.round(raw[k]),1e7);
  for(const k of['rIntro','rAnchors','bOpen','bIntro','bKelly','tOpen','tIntro','pOpen','pIntro'])if(raw[k]===true)o[k]=true;
  if(Array.isArray(raw.active))o.active=[...new Set(raw.active.filter(c=>typeof c==='string'&&Object.prototype.hasOwnProperty.call(E.CON,c)))];
  if(Array.isArray(raw.ms))o.ms=raw.ms.filter(x=>typeof x==='string'&&x.length<60).slice(0,500);
  if(Array.isArray(raw.lq))o.lq=raw.lq.filter(q=>q&&typeof q==='object'&&typeof q.c==='string'&&E.CON[q.c]).map(q=>Object.assign({c:q.c,fix:!!q.fix},q.plan==='A'||q.plan==='B'?{plan:q.plan}:{})).slice(0,4);
  const ids={rlq:E.rangeLessons,blq:E.betLessons,tlq:E.tradeLessons,plq:E.puzzleLessons};
  for(const k in ids)if(Array.isArray(raw[k]))o[k]=raw[k].filter(q=>q&&typeof q==='object'&&typeof q.id==='string'&&Object.prototype.hasOwnProperty.call(ids[k],q.id)).map(q=>({id:q.id})).slice(0,3);
  const fx={rfix:E.rangeLessons,bfix:E.betLessons,tfix:E.tradeLessons,pfix:E.puzzleLessons};
  for(const k in fx)if(raw[k]&&typeof raw[k]==='object'&&!Array.isArray(raw[k])){o[k]={};for(const id of Object.keys(fx[k]))if(Number.isFinite(raw[k][id]))o[k][id]=raw[k][id]}
  if(raw.fix&&typeof raw.fix==='object'&&!Array.isArray(raw.fix)){o.fix={};for(const c of Object.keys(E.CON)){const f=raw.fix[c];if(f&&typeof f==='object'&&Number.isFinite(f.at))o.fix[c]={at:f.at,plan:f.plan==='B'?'B':'A',before:Number.isFinite(f.before)?f.before:0}}}
  if(raw.lp&&typeof raw.lp==='object'&&!Array.isArray(raw.lp)){o.lp={};for(const k of['quick','range','bet','trade','puzzle'])if(Number.isFinite(raw.lp[k]))o.lp[k]=raw.lp[k]}
  if(raw.rl&&typeof raw.rl==='object'&&Array.isArray(raw.rl.lv)){const lv=[90,...[95,50].filter(x=>raw.rl.lv.includes(x))];o.rl={lv}}
  if(['quick','range','bet','trade','puzzle'].includes(raw.lastMode))o.lastMode=raw.lastMode;
  for(const k of['nudgeDay','pSeed'])if(typeof raw[k]==='string'&&raw[k].length<40)o[k]=raw[k];
  return o};
E.M=function(){const m=st().meta;m.active=m.active||[];m.lq=m.lq||[];m.fix=m.fix||{};m.ms=m.ms||[];m.sets=m.sets||0;return m};
// drills straight after a lesson don't count: the gain has to show up in normal mixed sets
E.attempts=function(c){const out=[];for(const r of st().rounds)if(r.type==='facts'||r.type==='setups')for(const p of r.problems||[])if(p.c===c)out.push(p);return out};
E.conceptStats=function(){const o={};for(const c of CONCEPTS){const a=E.attempts(c.id),w=a.slice(-20);
  o[c.id]={n:a.length,acc:w.length?w.filter(p=>p.ok&&!p.retry).length/w.length:0,avg:mean(w.filter(p=>p.ok).map(p=>Math.min(p.ms,180000)))}}return o};
E.weak=function(){const s=E.conceptStats(),m=E.M();return m.active.filter(c=>s[c].n>=C.WEAK_N&&s[c].acc<C.WEAK_ACC)};
const dk=ts=>{const d=new Date(ts);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};E.dk=dk;
E.streak=function(now=Date.now()){const days=new Set(st().rounds.map(r=>dk(r.ts)));const d=new Date(now);
  if(!days.has(dk(d))){d.setDate(d.getDate()-1);if(!days.has(dk(d)))return 0}let n=0;while(days.has(dk(d))){n++;d.setDate(d.getDate()-1)}return n};
E.now=()=>Date.now();
E.today=(now=E.now())=>st().rounds.filter(r=>dk(r.ts)===dk(now)&&r.type!=='lesson').length;

/* ---------- progression ---------- */
E.nextConcept=function(){const m=E.M();return CONCEPTS.find(c=>!m.active.includes(c.id))||null};
E.readyToUnlock=function(){const m=E.M(),s=E.conceptStats();if(!m.active.length)return true;
  return m.active.every(c=>s[c].n>=C.UNLOCK_N&&s[c].acc>=C.UNLOCK_ACC)};
// the one button: decides lesson / quick-fire / ranges by need
E.MODEKEYS=['quick','range'];
E.nextStep=function(){const m=E.M();m.rlq=m.rlq||[];m.lp=m.lp||{};
  if(!m.active.length){const q=m.lq.find(x=>!x.fix)||{c:CONCEPTS[0].id,fix:false};return{kind:'lesson',q,label:'New card: '+E.CON[q.c].name,sub:'~4 min'}}
  const gapOK=m.sets-(m.lastLessonSet??-99)>=2;
  if(gapOK){const qf=m.lq.find(x=>x.fix);if(qf)return{kind:'lesson',q:qf,label:'Lesson: '+E.CON[qf.c].name,sub:'~4 min'};
    if(m.rlq.length&&m.rIntro){const r=m.rlq[0];return{kind:'rlesson',id:r.id,label:'Lesson: '+E.rangeLessons[r.id].title,sub:'~3 min'}}
    const nc=m.lq.find(x=>!x.fix);if(nc)return{kind:'lesson',q:nc,label:'New card: '+E.CON[nc.c].name,sub:'~4 min'}}
  const stale=k=>Math.max(0,Math.min(4,m.sets-(m.lp[k]??-4)))/2;
  const s=E.conceptStats(),wq=m.active.length?E.weak().length/m.active.length:0;
  const rs=E.rangeStats()[90];const wr=rs.n>=20?Math.min(1,Math.abs(rs.hit-0.9)*3):0.3;
  // quick-fire is the foundation: while cards are still locked it gets up to double the pull
  const locked=CONCEPTS.length-m.active.length;const need={quick:(1+2*wq+stale('quick'))*1.15*(1+2*locked/CONCEPTS.length),range:1+2*wr+stale('range')};
  m.blq=m.blq||[];
  if(E.betUnlocked()){if(!m.bOpen)m.bOpen=true;const bs=E.betStats();need.bet=1+(bs.sessions>=2?Math.min(1,Math.max(0,(80-bs.score)/40))*2:0.5)+stale('bet');
    if(gapOK&&m.bIntro&&m.blq.length){const b=m.blq[0];return{kind:'blesson',id:b.id,label:'Lesson: '+E.betLessons[b.id].title,sub:'~3 min'}}}
  m.tlq=m.tlq||[];
  if(E.tradeUnlocked()){if(!m.tOpen)m.tOpen=true;const ts=E.tradeStats();need.trade=1+(ts.sets>=2?Math.min(1,Math.max(0,(85-ts.score)/40))*2:0.6)+stale('trade');
    if(gapOK&&m.tIntro&&m.tlq.length){const t=m.tlq[0];return{kind:'tlesson',id:t.id,label:'Lesson: '+E.tradeLessons[t.id].title,sub:'~4 min'}}}
  m.plq=m.plq||[];
  if(E.puzzleUnlocked()){if(!m.pOpen)m.pOpen=true;
    if(gapOK&&m.pIntro&&m.plq.length){const q=m.plq[0];return{kind:'plesson',id:q.id,label:'Lesson: '+E.puzzleLessons[q.id].title,sub:'~6 min · longer'}}
    if(E.puzzleDue()){if(!m.pIntro)return{kind:'plesson',id:'attack',label:'New card: Puzzles',sub:'~6 min · longer'};
      const nxp=E.pickPuzzle(),w=nxp&&nxp.ways[0];m.pfix=m.pfix||{};
      if(w&&E.TEACH_FIRST.includes(w)&&!m.pfix[w])return{kind:'plesson',id:w,label:'New technique: '+E.puzzleLessons[w].title,sub:'~6 min · today\'s puzzle · longer'};
      return{kind:'puzzle',label:'Puzzle of the day',sub:'one puzzle · ~5 min · longer'}}}
  if(m.lastMode&&need[m.lastMode]!=null)need[m.lastMode]*=0.25;
  const mode=Object.keys(need).sort((a,b)=>need[b]-need[a])[0];
  if(mode==='trade'){if(!m.tIntro)return{kind:'tlesson',id:'intro',label:'New card: Trading',sub:'~4 min'};if(!(m.tfix&&m.tfix.adverse))return{kind:'tlesson',id:'adverse',label:'Lesson: '+E.tradeLessons.adverse.title,sub:'~4 min'};
    return(m.tsets||0)%2===0?{kind:'trade',mode:'desk',label:'Trading · Desk',sub:'1 game · ~4 min · longer'}:{kind:'trade',mode:'int',label:'Trading · Interview',sub:`${TC.SETN} cards · ~3 min`}}
  if(mode==='bet'){if(!m.bIntro)return{kind:'blesson',id:'intro',label:'New card: Betting',sub:'~3 min'};if(!m.bKelly)return{kind:'blesson',id:'kelly',label:'Lesson: '+E.betLessons.kelly.title,sub:'3 min'};return{kind:'bet',label:'Betting',sub:`${BC.N} bets · ~3 min`}}
  if(mode==='range'){if(!m.rIntro)return{kind:'rlesson',id:'intro',label:'New card: Ranges',sub:'~3 min'};
    const lv=E.rangeLevels(),pickLv=lv[(m.rsets||0)%lv.length];return{kind:'range',lvl:pickLv,label:`Ranges · ${pickLv}%`,sub:`${RC.SET_N} questions · ~2 min`}}
  const facts=m.active.filter(c=>E.hasTier(c,'fact'));const timed=facts.length&&((m.qsets||0)%2===1);
  return timed?{kind:'facts',label:'Quick-fire',sub:'timed · 2 min'}:{kind:'setups',label:'Quick-fire',sub:`${C.SET_N} questions · no clock`};
};
E.finishRangeLesson=function(id,now=Date.now()){const m=E.M();m.rlq=(m.rlq||[]).filter(q=>q.id!==id);m.rfix=m.rfix||{};m.rfix[id]=now;if(id==='intro')m.rIntro=true;if(id==='anchors')m.rAnchors=true;if(id==='l95'||id==='l50'){m.rl=m.rl||{lv:[90]};const lv=id==='l95'?95:50;if(!m.rl.lv.includes(lv))m.rl.lv.push(lv)}m.lastLessonSet=m.sets};
// problems for a set, weighted toward weak and newer concepts
E.pickConcept=function(tier){const m=E.M(),s=E.conceptStats(),pool=m.active.filter(c=>!tier||E.hasTier(c,tier));if(!pool.length)return null;
  const w=pool.map(c=>{const x=s[c];let v=1;if(x.n<20)v+=3.5;if(x.n>=10&&x.acc<0.8)v+=1.5;return v});
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i]}return pool[pool.length-1]};
E.problem=function(tier){const c=E.pickConcept(tier);return c?E.gen(c,tier):null};
// Lessons cover every question type of a card, simplest first (KINDS order), with two worked examples
// (simplest and hardest type) and at least 5 guided tries. Help fades: tries 1–2 start with step 1 shown.
E.KINDS={counting:['event','sum','doubles','sumrange'],complement:['coins','dice6','notsame','prodeven'],ev:['dn','six','bet','swap6'],indep:['coindie','with','without'],
  combos:['nck','pick2','binom','pairsuit'],linearity:['sumdice','sixes','cards','hats'],conditional:['geq','evgiven','geqev','sumgiven','coinsgiven'],
  orderstat:['maxle','minge','maxeq'],waiting:['until','biased','streak'],bayes:['bags','coin','test']};
E.genKind=function(c,kind,avoid){for(let i=0;i<600;i++){const p=E.gen(c);if(p.kind===kind&&!(avoid&&avoid.has(p.q)))return p}for(let i=0;i<600;i++){const p=E.gen(c);if(!(avoid&&avoid.has(p.q)))return p}return E.gen(c)};
E.buildLesson=function(q){const c=E.CON[q.c],ks=E.KINDS[q.c]||[...new Set(Array.from({length:300},()=>E.gen(q.c).kind))];const used=new Set();
  const mk=p=>{used.add(p.q);return{q:p.q,ans:p.ans,steps:E.steps(p),kind:p.kind}};
  const ex=[mk(E.genKind(q.c,ks[0],used))];if(ks.length>1)ex.push(mk(E.genKind(q.c,ks[ks.length-1],used)));
  const order=ks.slice();for(let i=0;order.length<Math.max(5,ks.length);i++)order.push(ks[ks.length-1-(i%Math.max(1,ks.length-1))]);
  const tries=order.map(k=>mk(E.genKind(q.c,k,used)));
  return{c:q.c,fix:!!q.fix,title:c.name,suit:c.suit,rule:q.fix&&q.plan==='B'?c.trap:c.rule,ex:ex[0],ex2:ex[1]||null,tries,kinds:ks}};
// a fresh question of the same type, for when a try needed the full solution
E.retryLike=function(c,kind,avoid){const p=E.genKind(c,kind,avoid);return{q:p.q,ans:p.ans,steps:E.steps(p),kind:p.kind,extra:true}};
E.finishLesson=function(q,now=Date.now()){const m=E.M();m.lq=m.lq.filter(x=>!(x.c===q.c&&!!x.fix===!!q.fix));
  if(!q.fix&&!m.active.includes(q.c))m.active.push(q.c);
  if(q.fix){const s=E.conceptStats()[q.c];m.fix[q.c]={at:now,plan:q.plan||'A',before:s.acc}}
  m.lastLessonSet=m.sets};
E.afterSet=function(now=Date.now()){const m=E.M(),notes=[];m.sets++;m.qsets=(m.qsets||0)+1;m.lastMode='quick';m.lp=m.lp||{};m.lp.quick=m.sets;
  // unlock the next concept
  if(E.readyToUnlock()&&!m.lq.some(q=>!q.fix)){const c=E.nextConcept();if(c){m.lq.push({c:c.id,fix:false});notes.push({k:'level',t:`New card unlocked: ${c.name}. It's next.`})}}
  // fix lessons for weak concepts (plan A, then B after 3 days if no better)
  for(const c of E.weak()){const f=m.fix[c];if(m.lq.some(q=>q.c===c))continue;
    if(!f){m.lq.unshift({c,fix:true,plan:'A'});notes.push({k:'info',t:`${E.CON[c].name} is shaky, so there's a quick lesson next.`})}
    else if(now-f.at>=3*DAY&&f.plan==='A'){m.lq.unshift({c,fix:true,plan:'B'});notes.push({k:'info',t:`${E.CON[c].name} still hasn't clicked. A different angle is next.`})}}
  for(const c in m.fix){const s=E.conceptStats()[c];if(s.acc>=0.9&&s.n>=C.WEAK_N&&!m.ms.includes('fixed-'+c)){m.ms.push('fixed-'+c);notes.push({k:'good',t:`${E.CON[c].name} fixed: ${Math.round(s.acc*100)}% on your last 20.`})}}
  const sk=E.streak(now);if([7,30,50,100,200,365].includes(sk)&&!m.ms.includes('streak'+sk)){m.ms.push('streak'+sk);notes.push({k:'good',t:`${sk}-day streak.`})}
  return notes};

/* readiness: per mode 0..1. Phase 2 has quick-fire only; mastery per concept needs accuracy and pace. */
E.readiness=function(){const s=E.conceptStats();
  const per=CONCEPTS.map(c=>{const x=s[c.id];if(x.n<10)return 0;const acc=Math.max(0,Math.min(1,(x.acc-0.6)/(0.95-0.6)));
    const target=E.hasTier(c.id,'setup')?C.SETUP_T/3:C.FACT_T;const pace=x.avg?Math.max(0,Math.min(1,1.6-0.6*x.avg/target)):0;return acc*Math.min(1,pace)});
  const qf=mean(per),rg=E.rangeReadiness?E.rangeReadiness():0,bt=E.betReadiness?E.betReadiness():0,td=E.tradeReadiness?E.tradeReadiness():0,pz=E.puzzleReadiness?E.puzzleReadiness():0;return{modes:{quick:qf,range:rg,bet:bt,trade:td,puzzle:pz},total:(qf+rg+bt+td+pz)/5}};


/* =================== RANGE GAME ===================
   SOURCE: JS "Confidence Intervals" (90%/95% intervals, overconfidence, check yourself on verifiable facts,
   "don't go overboard"); GB §4.4. Building estimates from known pieces (Fermi style) and thinking in multiples are
   standard estimation technique; HOTS Ch.1 has estimation-style questions. Lessons are written in my own words. */
const RB=(typeof RANGES!=='undefined'?RANGES:(typeof require!=='undefined'?require('./ranges.js'):{FACTS:[]})).FACTS;
const RC={SET_N:10,WIN:50,TAGWIN:30,LV:{90:0.9,95:0.95,50:0.5},REPEAT_DAYS:120};
E.RC=RC;E.RFACTS=RB;
const fmtN=v=>{const a=Math.abs(v);if(a>=1e9)return(+(v/1e9).toPrecision(4))+'B';if(a>=1e6)return(+(v/1e6).toPrecision(4))+'M';if(a>=1e4)return Math.round(v).toLocaleString('en-GB');return String(+v.toPrecision(6))};
E.fmtN=fmtN;
// generated "build" questions: exact answers you can reason toward from things you know
const BUILD=[
 // only anchors taught in the "Numbers worth carrying" lesson are needed for these
 ()=>{const n=pick([1,7,365]);return{q:`Seconds in ${n===1?'a day':n===7?'a week':'a 365-day year'}`,v:86400*n,unit:'seconds',how:n===1?'60 × 60 = 3,600 an hour; × 24 = 3,600 × 20 + 3,600 × 4 = 72,000 + 14,400 = 86,400':n===7?'86,400 a day; × 7 = 80,000 × 7 + 6,400 × 7 = 560,000 + 44,800 = 604,800, about 600,000':'86,400 a day; round to 86,000: 86,000 × 365 = 86,000 × 300 + 86,000 × 65 = 25.8 million + 5.6 million ≈ 31.4 million (exactly 31,536,000)'}},
 ()=>({q:'Hours in a 365-day year',v:8760,unit:'hours',how:'24 × 365: 24 × 400 = 9,600, minus 24 × 35 = 840, so 9,600 − 840 = 8,760'}),
 ()=>({q:'Minutes in a week',v:10080,unit:'minutes',how:'60 × 24 = 1,440 a day; × 7 = 1,400 × 7 + 40 × 7 = 9,800 + 280 = 10,080'}),
 ()=>{const n=rint(11,30);const k=n%10,b=Math.floor(n/10);const base=['','about 1,000','about 1 million','about 1 billion'][b];return{q:`2 to the power ${n}`,v:2**n,unit:'',how:(b===1?'2^10 = 1,024 (double 10 times: 2, 4, 8, …, 512, 1,024), about 1,000':`2^10 ≈ 1,000, so 2^${b*10} = ${Array(b).fill('2^10').join(' × ')} is ${base}`)+(k?`; 2^${n} = 2^${b*10} × 2^${k}, and 2^${k} = ${2**k}, so ${base.replace('about ','about ')} × ${2**k}`:' (a bit more, since 1,024 is a bit more than 1,000)')}},
 ()=>{const r=pick([4,6,8,9,12]),d=72/r,k=rint(1,3),t=d*k;return{q:`£1,000 grown at ${r}% a year for ${t} years`,v:Math.round(1000*(1+r/100)**t),unit:'£',how:`Rule of 72: doubles every 72 ÷ ${r} = ${d} years. ${t} years ÷ ${d} = ${k} doubling${k>1?'s':''}: £1,000${Array.from({length:k},(_,i)=>` → £${(1000*2**(i+1)).toLocaleString('en-GB')}`).join('')}`}},
 ()=>{const n=rint(20,100);return{q:`Handshakes if ${n} people each shake hands once with everyone else`,v:n*(n-1)/2,unit:'',how:`${n} choose 2 = ${n} × ${n-1} ÷ 2: ${mulB(n,n-1)}, and ${n*(n-1)} ÷ 2 = ${n*(n-1)/2}`}}
];
E.RBUILD=BUILD;
E.rangeLevels=()=>{const m=E.M();m.rl=m.rl||{lv:[90]};return m.rl.lv};
E.rangeAnswers=function(lv){const out=[];for(const r of st().rounds)if(r.type==='range')for(const p of r.problems||[])if(!p.rep&&(lv==null||p.lvl===lv))out.push(p);return out};
const medianOf=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};
E.rangeStats=function(){const o={};
  for(const lv of[90,95,50]){const a=E.rangeAnswers(lv),w=a.slice(-RC.WIN);
    const ws=w.filter(p=>p.lo>0).map(p=>p.hi/p.lo);const miss=w.filter(p=>!p.hit);
    o[lv]={n:a.length,hit:w.length?w.filter(p=>p.hit).length/w.length:0,width:medianOf(ws),above:miss.filter(p=>p.v>p.hi).length,below:miss.filter(p=>p.v<p.lo).length}}
  const tags={};for(const p of E.rangeAnswers().slice(-300)){(tags[p.tag]||(tags[p.tag]=[])).push(p)}
  o.tags={};for(const t in tags){const w=tags[t].slice(-RC.TAGWIN);o.tags[t]={n:tags[t].length,gap:mean(w.map(p=>(p.hit?1:0)-RC.LV[p.lvl]))}}
  return o};
const TAGNAME={size:'heights and sizes',distance:'distances',year:'years',count:'counts',science:'science',money:'money and markets',geo:'areas and populations',sport:'sport',build:'numbers you build up'};
E.TAGNAME=TAGNAME;
// pick a fact not seen recently; fall back to the oldest seen (marked as a repeat)
E.rangeQuestion=function(lv,now=Date.now()){const m=E.M();
  if(m.rAnchors&&Math.random()<0.2){const b=pick(BUILD)();return{id:'g',q:b.q,v:b.v,unit:b.unit,tag:'build',how:b.how,lvl:lv}}
  const done=E.rangeAnswers().length,r=Math.random(),want=done<30?(r<0.7?1:2):done<100?(r<0.3?1:r<0.8?2:3):(r<0.25?1:r<0.65?2:3);
  const last={};for(const r of st().rounds)if(r.type==='range')for(const p of r.problems||[])if(typeof p.id==='number')last[p.id]=Math.max(last[p.id]||0,r.ts);
  const ok=i=>!last[i]||now-last[i]>RC.REPEAT_DAYS*DAY;let fresh=RB.map((f,i)=>i).filter(i=>ok(i)&&RB[i][4]===want);if(!fresh.length)fresh=RB.map((f,i)=>i).filter(ok);
  let id,rep=false;if(fresh.length)id=pick(fresh);else{id=+Object.keys(last).sort((a,b)=>last[a]-last[b])[0];rep=true}
  const f=RB[id];return{id,q:f[0],v:f[1],unit:f[2],tag:f[3],lvl:lv,rep}};
E.parseNum=function(s){s=String(s||'').trim().toUpperCase().replace(/,/g,'');const m=s.match(/^(\d*\.?\d+)([KMB]?)$/);if(!m)return null;
  return +m[1]*({'':1,K:1e3,M:1e6,B:1e9})[m[2]]};
E.rangeLessons={
 intro:{title:'Ranges you can trust',rule:['Give a low and a high number you are 90% sure the answer sits between.','Over many questions, 9 in 10 of your ranges should catch the answer: no more, no less.','Most people start far too narrow. Being right 9 times in 10 needs more width than it feels like.'],
   ex:['Height of the Eiffel Tower?','A tall building is about 3 m a floor. The tower looks like a 100-storey building: 100 × 3 = around 300 m.','How unsure am I? It could easily be 250 or 400.','90% range: 220 to 450 m. (Answer: 330 m.)']},
 widen:{title:'Widen on purpose',rule:['Your ranges are catching the answer less often than they should. That\'s overconfidence, and it\'s normal.','Take your first instinct, then stretch both ends until it feels slightly too wide.','A range that feels a bit uncomfortable is usually about right.'],
   ex:['Speed of sound in air?','Instinct: 300 to 350 m/s.','Stretch: could I be off by a third? Yes, so 250 to 450.','Answer: 343 m/s. The tight range only just caught it.']},
 anchor:{title:'Set each end separately',rule:['Your misses lean to one side, a sign of anchoring: starting from one number and nudging it.','Instead ask two separate questions: "what is the smallest it could believably be?" and "the largest?"','Answer each on its own, then put them together.'],
   ex:['Year the Bank of England was founded?','Smallest believable: London had big merchants by the 1500s, so 1550.','Largest believable: it existed before the Napoleonic Wars, so 1780.','Range 1550 to 1780. (Answer: 1694.)']},
 tighten:{title:'Don\'t go overboard',rule:['Your ranges catch the answer almost every time, but they\'re very wide. That\'s safe and useless.','A market quoted that wide never trades. Pull both ends in until you\'d expect to miss about 1 in 10.'],
   ex:['Height of Ben Nevis?','Too wide: 100 to 10,000 m. It always hits, but says nothing.','Better: the UK\'s highest mountain, well below the Alps, so 900 to 1,800 m.','Answer: 1,345 m.']},
 build:{title:'Build it from pieces',rule:['When you don\'t know a number, build it from parts you do know, and estimate each part.','Multiply the parts. Then widen, because the errors in each part stack up.'],
   ex:['Seconds in a week?','60 seconds × 60 minutes = 3,600 an hour.','× 24: 3,600 × 20 + 3,600 × 4 = 72,000 + 14,400 = 86,400 a day. × 7: 560,000 + 44,800 = 604,800, about 600,000.','Since this one is pure arithmetic, the range can be tight: 590,000 to 620,000. (Answer: 604,800.)']},
 refs:{title:'Hang it on something you know',rule:['Years are easier when you anchor them to events you\'re sure of.','Ask: before or after this? Around the same time as that?'],
   ex:['Year the Titanic sank?','Before the First World War (1914), so before 1914.','After powered flight began (1903).','Range 1903 to 1914. (Answer: 1912.)']},
 anchors:{title:'Numbers worth carrying',rule:['A few numbers let you build lots of others: 86,400 seconds in a day (60 × 60 × 24), 8,760 hours in a year (24 × 365), about 31.5 million seconds in a year (86,400 × 365).','2^10 = 1,024 (keep doubling: 2, 4, 8, …, 512, 1,024), about 1,000. So 2^20 = 2^10 × 2^10 ≈ 1,000 × 1,000 = 1 million, and 2^30 ≈ 1 billion.','Rule of 72: at r% a year, money doubles every 72 ÷ r years.','Pairs from n people: n × (n − 1) ÷ 2.'],
   ex:['2 to the power 25?','2^20 is about 1 million.','2^25 = 2^20 × 2^5, and 2^5 = 32, so about 1 million × 32 = 32 million.','Exact is 33.6 million. A tight range works here: 30 to 36 million.']},
 l95:{title:'95% ranges',rule:['Same game, stricter: now only 1 answer in 20 should fall outside your range.','Going from 90% to 95% needs noticeably more width, not a little: the last few percent live in the tails.','Start from your 90% range and push each end out by about half as much again.'],
   ex:['Length of the River Thames?','A 90% range might be 250 to 500 km.','For 95%, push each end out: 200 to 650 km.','Answer: 346 km. Both would catch it; the 95% one would also survive a bigger surprise.']},
 l50:{title:'50% ranges',rule:['Now give a range you\'re only 50% sure of: it should MISS about half the time.','That means tight. Roughly your best guess, give or take a quarter.','This is the closest thing to quoting a market: a narrow price you\'d expect the truth to land either side of.'],
   ex:['Height of Big Ben\'s tower?','Best guess: about 95 m.','Give or take a quarter: 75 to 120 m.','Answer: 96 m. A hit, but at 50% you should expect plenty of misses, and that\'s fine.']},
 multiples:{title:'Think in multiples',rule:['For big numbers, being off by 30% is easy, so think "within 3 times" rather than "plus or minus 100".','Pick a middle guess, then set low = middle ÷ 3 and high = middle × 3, and adjust from there.'],
   ex:['Area of Nigeria?','About a third the area of India, maybe 1 million km².','Within 3×: 1 million ÷ 3 ≈ 330,000 and 1 million × 3 = 3 million, so 330,000 to 3 million km².','Answer: 923,768 km².']}
};
// Guided tries after each range lesson. kind: 'guess' = best guess first, then a suggested stretch;
// 'ends' = set low and high as two separate questions; 'events' = years from events before/after; 'pieces' = build question with its pieces shown.
const yr=q=>q.tag==='year';
E.rangeGuides={
 intro:{kind:'guess',src:'easy',hint:(g,q)=>yr(q)?`Now ask how far off you could be. Something like ${Math.round(g-30)} to ${Math.round(g+30)} is a typical honest range for a year you half-know.`:`Now ask how far off you could be. Half to double (${fmtN(g/2)} to ${fmtN(g*2)}) is a typical honest range for something you half-know.`},
 widen:{kind:'guess',src:'mid',hint:(g,q)=>yr(q)?`Stretch both ends until it feels slightly too wide: try about ${Math.round(g-40)} to ${Math.round(g+40)}, then adjust.`:`Stretch both ends until it feels slightly too wide: try about ${fmtN(g/2.5)} to ${fmtN(g*2.5)}, then adjust.`},
 tighten:{kind:'guess',src:'easy',hint:(g,q)=>yr(q)?`Pull in: if you're fairly sure, ${Math.round(g-10)} to ${Math.round(g+10)} may be enough.`:`Pull in: if you're fairly sure, about ${fmtN(g/1.5)} to ${fmtN(g*1.5)} may be enough.`},
 multiples:{kind:'guess',src:'big',hint:(g)=>`Within 3×: low ${fmtN(g/3)}, high ${fmtN(g*3)}. Narrow it only where you know more.`},
 anchor:{kind:'ends',src:'mid',lo:'Forget any first guess. What is the SMALLEST it could believably be?',hi:'Now separately: the LARGEST it could believably be?'},
 refs:{kind:'ends',src:'year',lo:'Think of an event you\'re sure came BEFORE it. Type that year as your low.',hi:'Now an event you\'re sure came AFTER it. That year is your high.'},
 l95:{kind:'guess',src:'mid',lvl:95,hint:(g,q)=>yr(q)?`For 95%: something like ${Math.round(g-50)} to ${Math.round(g+50)}, then adjust for how well you know it.`:`For 95%: about ${fmtN(g/3)} to ${fmtN(g*3)}, then adjust for how well you know it.`},
 l50:{kind:'guess',src:'easy',lvl:50,hint:(g,q)=>yr(q)?`For 50%: tight, like ${Math.round(g-8)} to ${Math.round(g+8)}.`:`For 50%: tight, about ${fmtN(g/1.3)} to ${fmtN(g*1.3)}.`},
 build:{kind:'pieces',src:'build'},anchors:{kind:'pieces',src:'build'}
};
E.rangeDrillSrc={l95:'mid',l50:'mid',intro:'mid',widen:'mid',tighten:'mid',multiples:'big',anchor:'mid',refs:'year',build:'build',anchors:'build'};
E.lightGuide={guess:'Best guess first, then stretch it yourself: no numbers given this time.',ends:'Smallest believable, then largest believable, each on its own.',events:'Anchor each end to an event you know.',pieces:'Build it from pieces yourself: no pieces given this time.'};
E.remind={l95:'95% needs clearly more width than 90%: push both ends out.',l50:'50%: tight. Expect to miss about half.',intro:'Would you be shocked if it fell outside? If not, widen.',widen:'Stretch until it feels slightly too wide.',tighten:'Pull in until you\'d expect about 1 miss in 10.',multiples:'Think within 3×, not plus or minus.',anchor:'Set the low end and the high end as two separate questions.',refs:'Anchor each end to an event you\'re sure of.',build:'Build a middle estimate from pieces, then widen.',anchors:'Use the anchors: 86,400 s a day, 2^10 ≈ 1,000, Rule of 72.'};
E.guideQuestion=function(src){if(src==='build'){const b=pick(BUILD)();return{id:'g',q:b.q,v:b.v,unit:b.unit,tag:'build',how:b.how,lvl:90}}
  const ok=f=>src==='easy'?f[4]===1:src==='mid'?f[4]<=2:src==='year'?f[3]==='year'&&f[4]<=2:src==='big'?['size','distance','geo','count'].includes(f[3])&&f[1]>=1000&&f[4]<=2:true;
  const pool=RB.map((f,i)=>i).filter(i=>ok(RB[i]));const id=pick(pool.length?pool:RB.map((f,i)=>i));const f=RB[id];return{id,q:f[0],v:f[1],unit:f[2],tag:f[3],lvl:90}};
E.rangeNeeds=function(now=Date.now()){const m=E.M();m.rlq=m.rlq||[];m.rfix=m.rfix||{};
  const s=E.rangeStats();let added=0;const add=(id,why)=>{if(added||m.rlq.length>=2)return false;if(m.rlq.some(q=>q.id===id))return false;if(m.rfix[id]&&now-m.rfix[id]<7*DAY)return false;m.rlq.push({id,why});added++;return true};
  const notes=[];const tgt=RC.LV[90],x=s[90];
  if(x.n>=40){
    if(x.hit<tgt-0.12&&add('widen'))notes.push({k:'info',t:`Your 90% ranges caught ${Math.round(x.hit*100)}% of answers. Too narrow, so there's a quick lesson next.`});
    else if(x.hit>=0.97&&x.width>4&&add('tighten'))notes.push({k:'info',t:`Your ranges almost never miss, but they're very wide. A quick lesson on tightening is next.`});
    const ms=x.above+x.below;if(ms>=10&&Math.max(x.above,x.below)/ms>=0.8&&add('anchor'))notes.push({k:'info',t:`Your misses mostly land ${x.above>x.below?'above':'below'} your ranges. A lesson on that is next.`});
  }
  for(const t in s.tags){const g=s.tags[t];if(g.n<20||g.gap>-0.22)continue;
    const id=t==='build'?'build':t==='year'?'refs':(['size','distance','geo','count','money'].includes(t)?'multiples':'widen');
    if(add(id))notes.push({k:'info',t:`Your ranges on ${TAGNAME[t]||t} miss more than they should. A quick lesson is next.`})}
  return notes};
E.afterRange=function(now=Date.now()){const m=E.M(),notes=[];m.sets++;m.rsets=(m.rsets||0)+1;m.lastMode='range';m.lp=m.lp||{};m.lp.range=m.sets;m.rl=m.rl||{lv:[90]};
  const s=E.rangeStats();
  m.rlq=m.rlq||[];if(!m.rl.lv.includes(95)&&!m.rlq.some(q=>q.id==='l95')&&s[90].n>=40&&s[90].hit>=0.8){m.rlq.unshift({id:'l95'});notes.push({k:'level',t:'New level next: 95% ranges, with a short lesson first.'})}
  if(m.rl.lv.includes(95)&&!m.rl.lv.includes(50)&&!m.rlq.some(q=>q.id==='l50')&&s[90].n+s[95].n>=80){m.rlq.unshift({id:'l50'});notes.push({k:'level',t:'New level next: 50% ranges, tight ones that should miss half the time. A short lesson first.'})}
  if(!m.rAnchors&&E.rangeAnswers().length>=30&&!(m.rlq||[]).some(q=>q.id==='anchors')){m.rlq=m.rlq||[];m.rlq.push({id:'anchors'});notes.push({k:'level',t:'New card next: numbers worth carrying. After it, build-it-yourself questions join your ranges.'})}
  notes.push(...E.rangeNeeds(now));return notes};
// how a miss went wrong: close (widen a little) or way off (wrong ballpark)
E.missKind=p=>{if(p.hit)return null;
  if(p.tag==='year'){const d=p.v>p.hi?p.v-p.hi:p.lo-p.v;return d<=Math.max(0.5*(p.hi-p.lo),5)?'close':'far'}  // years: distance in years, not ratios
  return(p.v>p.hi?p.v/p.hi:p.lo/p.v)<=2?'close':'far'};
E.rangeReadiness=function(){const s=E.rangeStats();
  const lvScore=lv=>{const x=s[lv];if(x.n<20)return 0;const h=Math.max(0,1-Math.abs(x.hit-RC.LV[lv])/0.2);
    const ideal=lv===50?1.6:lv===95?3.5:2.5;const w=x.width?Math.max(0,Math.min(1,1-Math.log(x.width/ideal)/Math.log(20/ideal))):0;return 0.6*h+0.4*w};
  return(lvScore(90)+lvScore(95)+lvScore(50))/3};


/* =================== BETTING GAME ===================
   SOURCES: JS "Expected Value" (payout = y + (x − y)·P[A], law of large numbers) and "Making Markets"
   ("Can you lose a lot of money? ... you won't have as much capital" for later opportunities: why size matters);
   GB §4.3 Gambler's ruin. Kelly sizing is NOT in GB or HOTS: it comes from Kelly (1956), "A New Interpretation of
   Information Rate", and Thorp's work on it; half-Kelly is standard practice. Explanations are my own words.
   Odds language: "pays b to 1" = win b × stake (plus your stake back); lose = lose the stake. */
const BC={N:20,POT:1000,CHIPS:[0,0.02,0.05,0.1,0.15,0.2,0.3,0.5,1]};E.BC=BC;
const kelly=(p,b)=>Math.max(0,p-(1-p)/b);E.kelly=kelly;
const growth=(p,b,f)=>f>=1?(p>=1?Math.log(1+b):-Infinity):p*Math.log(1+b*f)+(1-p)*Math.log(1-f);E.growth=growth;
const evPer=(p,b)=>p*b-(1-p);E.evPer=evPer;
const SUITN=['hearts','spades','clubs','diamonds'];
// each generator returns {d: description, p: [num,den], b: payout to 1}
const BETS=[
 ()=>{const p=pick([55,60,65,70]);return{d:`A coin lands heads ${p}% of the time. Heads pays even money (1 to 1).`,p:[p,100],b:1}},
 ()=>{const k=rint(1,3),b=pick([2,3,4,5,6]);const w=k===1?'a 6':k===2?'a 5 or 6':'4, 5 or 6';return{d:`Roll a die. ${w[0].toUpperCase()+w.slice(1)} pays ${b} to 1.`,p:[k,6],b}},
 ()=>{const k=rint(1,2),b=pick([4,5,6,8,10,12]);return{d:`Roll two dice. ${k===1?'A double':'A sum of 7'} pays ${b} to 1.`,p:[1,6],b}},
 ()=>{const b=pick([2,3,4,5]);return{d:`Draw a card. A heart pays ${b} to 1.`,p:[1,4],b}},
 ()=>{const b=pick([1,2]);return{d:`A deck has 30 red and 20 black cards. Draw one: red pays ${b===1?'even money (1 to 1)':'2 to 1'}.`,p:[30,50],b}},
 ()=>{const b=pick([8,10,12,15,20]);return{d:`Draw a card. An ace pays ${b} to 1.`,p:[1,13],b}},
 ()=>{const p=pick([20,25,30,40]),b=pick([2,3,4,5]);return{d:`A ${p}% shot that pays ${b} to 1.`,p:[p,100],b}},
 ()=>{const n=rint(2,3);return{d:`Flip ${n} fair coins. ${n===2?'Two':'Three'} heads pays ${pick(n===2?[2,3,4]:[6,8,9])} to 1.`,p:[1,2**n],b:0}},
];
E.betGen=function(force){const r=Math.random(),want=force||(r<0.65?'pos':r<0.88?'neg':'fair');for(let i=0;i<400;i++){const x=pick(BETS)();if(!x.b){const m=x.d.match(/pays (\d+) to 1/);x.b=+m[1]}
  const p=x.p[0]/x.p[1],f=kelly(p,x.b),ev=evPer(p,x.b),sg=Math.abs(ev)<1e-9?'fair':ev>0?'pos':'neg';if(f>0.55||ev>0.6||sg!==want)continue;return{d:x.d,p:x.p,b:x.b,pf:p,kelly:f,ev:evPer(p,x.b)}}return E.betGen(force)};
// judge a stake fraction f against Kelly
E.betVerdict=function(bet,f){const k=bet.kelly;
  if(Math.abs(bet.ev)<1e-9)return f===0?{v:'good',s:1,t:'Right to skip: a fair bet has no edge, so the right size is zero.'}:{v:'bad',s:-Math.min(1,f/0.1),t:'A fair bet: no edge, only risk. The right size is zero.'};
  if(k<=0)return f===0?{v:'good',s:1,t:'Right to skip: this bet loses money on average.'}:{v:'bad',s:-Math.min(1,f/0.05),t:`Bad bet: it loses ${Math.round(-bet.ev*100)}p per £1 on average. Skip these.`};
  const gk=growth(bet.pf,bet.b,k),g=growth(bet.pf,bet.b,f),s=Math.max(-1,Math.min(1,g/gk)),r=f/k;
  const kp=Math.round(k*100),[pn,pd]=bet.p,num=pn*bet.b-(pd-pn),kw=` (Kelly = edge ÷ odds. Edge: ${pn}/${pd} × ${bet.b} − ${pd-pn}/${pd} = ${pn*bet.b}/${pd} − ${pd-pn}/${pd} = ${num}/${pd} per £1. ÷ ${bet.b} = ${num}/${pd*bet.b} = ${Math.round(num/(pd*bet.b)*1e4)/1e4} ≈ ${kp}%.)`;
  if(f===0)return{v:'skip',s:0,t:`Good bet skipped: it's worth +${Math.round(bet.ev*100)}p per £1. Kelly says about ${kp}%.${kw}`};
  if(r<0.25)return{v:'small',s,t:`Too small. Kelly says about ${kp}%.${kw}`};
  if(r<=1.25)return{v:'good',s,t:r<0.75?`Good: about half-Kelly.${kw}`:`Good size.${kw}`};
  if(r<=2)return{v:'big',s,t:`Too big. Kelly says about ${kp}%; this risks more than the edge pays for.${kw}`};
  return{v:'huge',s,t:`Far too big: at this size you give up most or all of the long-run growth, and risk huge swings. Kelly ≈ ${kp}%.${kw}`}};
E.betAnswers=function(){const out=[];for(const r of st().rounds)if(r.type==='bet')for(const p of r.problems||[])out.push(p);return out};
E.betStats=function(){const a=E.betAnswers(),w=a.slice(-80),pos=w.filter(p=>p.k>0),neg=w.filter(p=>p.k<=0);
  const ratios=pos.filter(p=>p.f>0).map(p=>p.f/p.k).sort((x,y)=>x-y),med=ratios.length?ratios[Math.floor(ratios.length/2)]:0;
  const afterLoss=[],afterWin=[];for(let i=1;i<w.length;i++){const p=w[i],prev=w[i-1];if(p.k>0&&p.set===prev.set)(prev.won?afterWin:afterLoss).push(p.f/p.k)}
  const sess=[];for(const r of st().rounds)if(r.type==='bet')sess.push(r.score);
  return{n:a.length,score:mean(sess.slice(-5)),sessions:sess.length,med,skipGood:pos.length?pos.filter(p=>p.f===0).length/pos.length:0,
    badTaken:neg.length?neg.filter(p=>p.f>0).length/neg.length:0,negN:neg.length,chase:afterLoss.length>=10&&afterWin.length>=10?mean(afterLoss)/Math.max(0.05,mean(afterWin)):1}};
E.betLessons={
 intro:{title:'What a bet is worth',rule:['"Pays 3 to 1" means: stake £1, win and you get £3 profit (plus your £1 back); lose and you lose the £1.','Value per £1 = chance of winning × payout − chance of losing × 1.','Positive means a good bet. Negative means skip it, however tempting.'],
   ex:['A die: a 6 pays 4 to 1. Good bet?','Win 1/6 of the time: 1/6 × 4 = 4/6.','Lose 5/6 of the time: 5/6 × 1 = 5/6.','4/6 − 5/6 = −1/6 per £1. A bad bet: skip it.']},
 kelly:{title:'How much to bet',rule:['Even a good bet can ruin you if you bet too much: a few losses in a row and your pot can\'t recover.','Kelly rule: bet the edge divided by the odds. Edge = value per £1; odds = what it pays to 1.','Many traders bet half of that. You grow almost as fast with much smaller swings.'],
   ex:['A coin lands heads 60% of the time, pays even money (1 to 1).','Value per £1: 0.6 × 1 − 0.4 × 1 = 0.2. That\'s the edge.','Kelly: edge ÷ odds = 0.2 ÷ 1 = 20% of your pot.','Half-Kelly: 10%. Betting 50% here would actually shrink your pot over time.']},
 overbet:{title:'You\'re betting too big',rule:['Your stakes are well above what the edge supports.','Around double Kelly, long-run growth falls close to zero: all that risk for almost nothing. Go further and you expect to shrink.','When unsure, half-Kelly is the safe choice.'],
   ex:['A 25% shot paying 4 to 1.','Edge: 0.25 × 4 = 1, minus 0.75 for losing: 1 − 0.75 = 0.25 per £1.','Kelly: 0.25 ÷ 4 = 0.0625, about 6%. Half-Kelly: about 3%.','A big payout doesn\'t mean a big bet: rare wins need small stakes.']},
 underbet:{title:'You\'re leaving money on the table',rule:['You\'re skipping or tiny-betting good bets.','Caution is good, but a real edge deserves real size: about half to full Kelly.'],
   ex:['A coin lands heads 65%, pays even money.','Edge: 0.65 × 1 − 0.35 × 1 = 0.3.','Kelly: 0.3 ÷ 1 = 30%. Half-Kelly 15%.','Betting 2% here wastes most of a strong edge.']},
 badbets:{title:'Check the sign first',rule:['You\'re taking bets that lose money on average.','Before sizing anything, work out the value per £1. If it\'s negative, the right size is zero.'],
   ex:['Draw a card: an ace pays 10 to 1.','Win 1/13 of the time (4 aces in 52): 1/13 × 10 = 10/13. Lose 12/13 of the time: 12/13 × 1 = 12/13.','10/13 − 12/13 = −2/13 per £1.','Looks exciting, loses money. Skip.']},
 chase:{title:'Don\'t chase losses',rule:['You bet bigger right after losing. Each bet is independent: a loss doesn\'t make the next win more likely.','Size every bet from your current pot and the edge, nothing else.'],
   ex:['You lost the last 3 coin flips.','The next flip has exactly the same chance as before.','Your pot is smaller, so the Kelly stake in £ is smaller too.','Bigger bets after losses are how pots go to zero.']}
};
E.betRemind={intro:'Value per £1 first: positive bet, negative skip.',kelly:'Edge ÷ odds, or half of that.',overbet:'Rare wins need small stakes. Half-Kelly when unsure.',underbet:'A real edge deserves real size.',badbets:'Check the sign first.',chase:'Each bet stands alone. Size from your pot now.'};
E.betGuides={intro:'ev',kelly:'kelly',overbet:'kelly',underbet:'kelly',badbets:'ev',chase:'kelly'};
// guided tries: which kind of bet each try uses (good / bad / fair), so every lesson practises the right mix
E.betTries={intro:['neg','pos','fair','pos','neg','pos'],kelly:['pos','pos','pos','pos','pos','pos'],overbet:['pos','pos','pos','pos','pos'],underbet:['pos','pos','pos','pos','pos'],badbets:['neg','pos','neg','fair','neg','pos'],chase:['pos','pos','pos','pos','pos']};
E.betCallOnly={intro:true,badbets:true};
E.afterBet=function(now=Date.now()){const m=E.M(),notes=[];m.sets++;m.bsets=(m.bsets||0)+1;m.lastMode='bet';m.lp=m.lp||{};m.lp.bet=m.sets;m.blq=m.blq||[];m.bfix=m.bfix||{};
  if(!m.bKelly&&!m.blq.some(q=>q.id==='kelly')&&m.bsets>=1){m.blq.push({id:'kelly'});notes.push({k:'level',t:'Next lesson: how much to bet.'})}
  const s=E.betStats();if(s.n<40)return notes;
  const add=(id,t)=>{if(m.blq.some(q=>q.id===id)||m.blq.length>=2||(m.bfix[id]&&now-m.bfix[id]<7*DAY))return false;m.blq.push({id});notes.push({k:'info',t});return true};
  if(s.badTaken>0.2&&s.negN>=6)add('badbets','You\'re taking bets that lose money on average. A lesson on that is next.');
  else if(s.chase>1.4)add('chase','You bet bigger right after losses. A lesson on that is next.');
  else if(s.med>1.6)add('overbet','Your bets are well above what the edge supports. A lesson on sizing is next.');
  else if(s.med<0.35||s.skipGood>0.3)add('underbet','You\'re under-betting good opportunities. A quick lesson is next.');
  return notes};
E.finishBetLesson=function(id,now=Date.now()){const m=E.M();m.blq=(m.blq||[]).filter(q=>q.id!==id);m.bfix=m.bfix||{};m.bfix[id]=now;if(id==='intro')m.bIntro=true;if(id==='kelly')m.bKelly=true;m.lastLessonSet=m.sets};
E.betUnlocked=function(){const s=E.conceptStats().ev;return E.M().bOpen||(s&&s.n>=20&&s.acc>=0.8)};
E.betReadiness=function(){const s=E.betStats();if(s.sessions<3)return 0;return Math.max(0,Math.min(1,(s.score-40)/(90-40)))};


/* =================== TRADING GAME ===================
   SOURCE: JS guide "Making Markets": bid / offer / size; "I'm 2 bid for 10", "I have 10 at 4", "2 at 4, 10 up";
   an order stands until it trades or you say "I'm out"; "sold" hits the bid, "take 'em" lifts the offer, both for
   the full size; "I buy 5" / "I sell 5" are partial fills and the rest stays up; buy below fair value, sell above;
   a wider market trades less often but earns more per trade; think about how bad a big loss would be.
   JS guide "Adverse Selection": the people who choose to trade with you may know more; ask why they are trading
   (price-blind traders tell you little); "Conditional on my order being filled, what is it worth?"; after you buy,
   fair is probably a bit lower. Practice contracts in the JS guide include a d20, the max of 3 dice and a die with
   one re-roll. HOTS Q1.50 (a bid accepted only when the seller is happy: winner's curse) and Q3.1 (quote a spread
   on a game, fast). GB §4.3 / §4.5: conditional probability and expectation behind the update after a fill.
   Leaning a quote against your position (inventory skew) is standard desk practice; it is NOT in these sources.
   All contracts, scenarios and wording are my own. */
const TC={ROUNDS:4,PI:0.5,SETN:8,SIZE:10};E.TC=TC;
const sum=a=>a.reduce((x,y)=>x+y,0);
const median=a=>{if(!a.length)return 0;const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};E.u.median=median;
const distOf=(fn,n)=>{const m=new Map();const rec=a=>{if(a.length===n){const v=fn(a);m.set(v,(m.get(v)||0)+1/6**n);return}for(let f=1;f<=6;f++)rec([...a,f])};rec([]);return[...m]};
const binom=(n,p)=>{const o=[];for(let k=0;k<=n;k++)o.push([k,nCk(n,k)*p**k*(1-p)**(n-k)]);return o};
const hyper=(N,K,n)=>{const o=[];for(let k=0;k<=Math.min(K,n);k++)o.push([k,nCk(K,k)*nCk(N-K,n-k)/nCk(N,n)]);return o};
const moments=d=>{const ev=sum(d.map(([v,p])=>v*p));return{ev,sd:Math.sqrt(Math.max(0,sum(d.map(([v,p])=>p*(v-ev)**2))))}};
E.tdist={distOf,binom,hyper,moments};
// one-off contracts for interview-style quotes
const CONTRACTS=[
 {id:'d1',lv:1,name:'One die roll',how:'(1 + 2 + 3 + 4 + 5 + 6) ÷ 6 = 21 ÷ 6 = 3.5',dist:()=>distOf(a=>a[0],1)},
 {id:'d2',lv:1,name:'The sum of two dice',how:'3.5 + 3.5 = 7',dist:()=>distOf(a=>a[0]+a[1],2)},
 {id:'d3',lv:1,name:'The sum of three dice',how:'3 × 3.5 = 10.5',dist:()=>distOf(a=>a[0]+a[1]+a[2],3)},
 {id:'c10',lv:1,name:'Heads in 10 coin flips',how:'10 × ½ = 5',dist:()=>binom(10,0.5)},
 {id:'d20',lv:1,name:'One roll of a 20-sided die',how:'(1 + 20) ÷ 2 = 10.5',dist:()=>Array.from({length:20},(_,i)=>[i+1,1/20])},
 {id:'x10',lv:2,name:'10 times one die roll',how:'10 × 3.5 = 35',dist:()=>distOf(a=>10*a[0],1)},
 {id:'c40',lv:2,name:'Heads in 40 coin flips',how:'40 × ½ = 20',dist:()=>binom(40,0.5)},
 {id:'mx3',lv:2,name:'The largest of three dice',how:'average = P(max ≥ 1) + P(max ≥ 2) + … + P(max ≥ 6). P(max ≥ k) = 1 − ((k − 1)/6)³: 216/216, 215/216, 208/216, 189/216, 152/216, 91/216 (cubes 1, 8, 27, 64, 125 taken from 216). Tops add to 1071: 1071 ÷ 216 ≈ 4.96',dist:()=>distOf(a=>Math.max(...a),3)},
 {id:'mn2',lv:2,name:'The smaller of two dice',how:'average = P(min ≥ 1) + … + P(min ≥ 6), and P(min ≥ k) = ((7 − k)/6)²: 36/36, 25/36, 16/36, 9/36, 4/36, 1/36. Tops add to 91: 91 ÷ 36 ≈ 2.53',dist:()=>distOf(a=>Math.min(...a),2)},
 {id:'pr2',lv:2,name:'The product of two dice',how:'independent, so 3.5 × 3.5 = 3 × 3.5 + 0.5 × 3.5 = 10.5 + 1.75 = 12.25',dist:()=>distOf(a=>a[0]*a[1],2)},
 {id:'h4',lv:2,name:'Hearts in a 4-card hand',how:'4 cards × ¼ = 1',dist:()=>hyper(52,13,4)},
 {id:'rr',lv:3,name:'One die, and the holder may re-roll it once',how:'the holder keeps 4–6 (average 5) and re-rolls 1–3 (worth 3.5): ½ × 5 + ½ × 3.5 = 2.5 + 1.75 = 4.25',dist:()=>distOf(a=>a[0]>=4?a[0]:a[1],2)},
 {id:'w6',lv:3,name:'Rolls of a die until the first 6',how:'1 ÷ (1/6) = 6',dist:()=>{const o=[];for(let k=1;k<=600;k++)o.push([k,(5/6)**(k-1)/6]);return o}},
 {id:'df3',lv:3,name:'Different faces showing when you roll 3 dice',how:'each face is missed by all 3 dice with chance (5/6)³ = 125/216 ≈ 0.58, so it shows with chance about 1 − 0.58 = 0.42; add over 6 faces: 6 × 0.42 ≈ 2.53',dist:()=>distOf(a=>new Set(a).size,3)},
 {id:'a5',lv:3,name:'Aces in a 5-card hand',how:'each card is an ace with chance 4/52 = 1/13; 5 × 1/13 = 5/13 ≈ 0.38',dist:()=>hyper(52,4,5)}];
for(const c of CONTRACTS){const m=moments(c.dist());c.ev=m.ev;c.sd=m.sd}
E.CONTRACTS=CONTRACTS;

/* ---- desk game: a hidden total, revealed bit by bit; an informed trader and a random trader ---- */
const DECK=[];for(let v=1;v<=13;v++)for(let s=0;s<4;s++)DECK.push(v);
const GAMES={
 dice:{name:'Sum of 4 dice',n:4,draw:()=>Array.from({length:4},()=>rint(1,6)),shown:r=>r,known:[3],peek:'One trader at the table has peeked at die 4.',item:'Die'},
 coins:{name:'Heads in 20 coin flips',n:20,draw:()=>Array.from({length:20},()=>Math.random()<0.5?1:0),shown:r=>5*r,known:[15,16,17,18,19],peek:'One trader has seen the last 5 coins.',item:'Coins'},
 cards:{name:'Sum of 5 cards (A = 1 … K = 13)',n:5,draw:()=>{const d=DECK.slice(),o=[];for(let i=0;i<5;i++)o.push(d.splice(Math.floor(Math.random()*d.length),1)[0]);return o},shown:r=>r,known:[4],peek:'One trader has peeked at card 5.',item:'Card'}};
E.GAMES=GAMES;E.DECK=DECK;
// What the informed trader might know, given the first s items are public: [{x, w, rEV, rVar}]
// x = sum of the trader's items, rEV/rVar = mean/variance of the other hidden items given public info and x.
function kSupport(gid,items,s){
  if(gid==='dice'){const h=3-s;return[1,2,3,4,5,6].map(x=>({x,w:1/6,rEV:3.5*h,rVar:35/12*h}))}
  if(gid==='coins'){const h=15-s;return binom(5,0.5).map(([x,w])=>({x,w,rEV:0.5*h,rVar:0.25*h}))}
  const D=DECK.slice();for(let i=0;i<s;i++)D.splice(D.indexOf(items[i]),1);const h=4-s,out=[];
  for(let v=1;v<=13;v++){const c=D.filter(y=>y===v).length;if(!c)continue;const D2=D.slice();D2.splice(D2.indexOf(v),1);
    const N=D2.length,mu=mean(D2),s2=mean(D2.map(y=>(y-mu)**2));out.push({x:v,w:c/D.length,rEV:h*mu,rVar:h?h*s2*(N-h)/(N-1):0})}
  return out}
E.kSupport=kSupport;
const noiseP=r=>r<=1?0.7:r>=3?0:0.7*(3-r)/2;E.noiseP=noiseP;
function infAct(est,bid,ask){if(est>ask+1e-9)return{side:1,size:est-ask>=1?10:5};if(est<bid-1e-9)return{side:-1,size:bid-est>=1?10:5};return{side:0,size:0}}
E.infAct=infAct;
function lik(g,ev,x){const e=kSupport(g.id,g.items,ev.s).find(o=>o.x===x);if(!e)return 0;
  const est=sum(g.items.slice(0,ev.s))+x+e.rEV,a=infAct(est,ev.bid,ev.ask),o=ev.obs;
  const pInf=a.side===o.side&&(o.side===0||a.size===o.size)?1:0,pN=o.side===0?1-ev.pt:ev.pt/4;
  return TC.PI*pInf+(1-TC.PI)*pN}
// exact fair value and spread of the total, given public items and every trade / pass so far
E.deskFair=function(g,s,hist){const sup=kSupport(g.id,g.items,s),ps=sum(g.items.slice(0,s));let W=0,M=0,Q=0;
  for(const o of sup){let w=o.w;for(const ev of hist)w*=lik(g,ev,o.x);const t=ps+o.x+o.rEV;W+=w;M+=w*t;Q+=w*(o.rVar+t*t)}
  if(!(W>0))return E.deskFair(g,s,[]);const ev=M/W;return{ev,sd:Math.sqrt(Math.max(0,Q/W-ev*ev))}};
E.deskNew=function(gid){gid=gid||pick(['dice','dice','coins','cards']);const G=GAMES[gid];
  const g={id:gid,name:G.name,items:G.draw(),luck:[]};for(let r=0;r<TC.ROUNDS;r++)g.luck.push([0,1].map(()=>({a:Math.random(),n:Math.random(),z:Math.random()})));
  g.x=sum(G.known.map(i=>g.items[i]));g.value=sum(g.items);return g};
E.deskShown=(g,r)=>GAMES[g.id].shown(r);
// one arrival at your market: the informed trader or a random one (luck is pre-rolled, so a benchmark can replay it)
E.deskAct=function(g,r,slot,bid,ask,hist){const s=E.deskShown(g,r),f=E.deskFair(g,s,hist),L=g.luck[r][slot];
  const pt=noiseP((ask-bid)/Math.max(f.sd,0.5));const e=kSupport(g.id,g.items,s).find(o=>o.x===g.x);
  const est=sum(g.items.slice(0,s))+g.x+e.rEV;let who,act;
  if(L.a<TC.PI){who='inf';act=infAct(est,bid,ask)}
  else{who='rnd';const size=L.z<0.5?10:5;act=L.n<pt/2?{side:1,size}:L.n<pt?{side:-1,size}:{side:0,size:0}}
  return{who,side:act.side,size:act.size,fair:f,ev:{s,bid,ask,pt,obs:{side:act.side,size:act.size}}}};
// a steady market maker on the same luck: exact fair value, width ≈ 1.2 typical misses, updates after fills
E.deskBench=function(g){let pos=0,cash=0;const hist=[];
  for(let r=0;r<TC.ROUNDS;r++)for(let slot=0;slot<2;slot++){const f=E.deskFair(g,E.deskShown(g,r),hist),w=Math.max(1,1.2*f.sd);
    const a=E.deskAct(g,r,slot,f.ev-w/2,f.ev+w/2,hist);hist.push(a.ev);
    if(a.side>0){pos-=a.size;cash+=a.size*(f.ev+w/2)}else if(a.side<0){pos+=a.size;cash-=a.size*(f.ev-w/2)}
    if(!a.side)break}
  return cash+pos*g.value};

/* ---- grading one market ----
   q: {bid, ask, ev, sd, pos, side (the fill just before this quote, 0 if none), preEV, prevMid} */
const nf=x=>{const v=Math.abs(x)<2?Math.round(x*100)/100:Math.round(x*10)/10;return String(Object.is(v,-0)?0:v)};E.nf=nf;
E.quoteScore=function(q){const sd=Math.max(q.sd,0.5),w=q.ask-q.bid,r=w/sd,mid=(q.bid+q.ask)/2,d=(mid-q.ev)/sd;
  const ws=r<0.5?Math.max(0,(r-0.1)/0.4):r<=2.2?1:Math.max(0,(4-r)/1.8);
  const pos=q.pos||0,p=Math.abs(pos)>=15?Math.sign(pos):0,lo=p>0?-0.7:-0.35,hi=p<0?0.7:0.35;
  const cs=d<lo?Math.max(0,1-(lo-d)/0.85):d>hi?Math.max(0,1-(d-hi)/0.85):1;
  const s=Math.round((0.6*cs+0.4*ws)*1000)/1000;
  const shift=q.side?q.ev-q.preEV:0,stale=q.side?(Math.abs(shift)>=0.2*sd?(mid-q.prevMid)*Math.sign(shift)<=0:null):null;
  const noskew=p?d*p>-0.05:null;let v,t;
  if(cs<0.6){v='off';t=`Off-centre: fair is about ${nf(q.ev)}, the middle of your market is ${nf(mid)}.`}
  else if(stale){v='stale';t=`After that fill, fair moved ${shift>0?'up':'down'} to about ${nf(q.ev)}, but your market didn't follow. Fills are information.`}
  else if(ws<0.6&&r<0.5){v='tight';t=`Too tight: ${nf(w)} wide when a typical miss is about ${nf(q.sd)}. Better-informed traders will pick you off.`}
  else if(ws<0.6){v='wide';t=`Too wide: ${nf(w)} wide against a typical miss of about ${nf(q.sd)}. Few people will trade with you.`}
  else if(noskew){v='noskew';t=`Fine market, but you're ${pos>0?'long':'short'} ${Math.abs(pos)}: leaning both prices ${pos>0?'down':'up'} a little would help you get flat.`}
  else if(s>=0.85){v='good';t=`Good market: fair ≈ ${nf(q.ev)}, and the width suits a typical miss of about ${nf(q.sd)}.`}
  else{v='ok';t=`Close: fair ≈ ${nf(q.ev)}, typical miss ≈ ${nf(q.sd)}.`}
  return{s,v,t,cs,ws,r,stale,noskew}};

/* ---- interview-style cards ---- */
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const lcf=t=>/^(One|The|Heads|Hearts|Aces|Rolls|Different)\b/.test(t)?t[0].toLowerCase()+t.slice(1):t;
const nice=(x,sd)=>sd>=1?Math.round(x*2)/2:Math.round(x*10)/10;
E.suggestQuote=function(ev,sd,pos){const w=Math.max(sd>=1?1:0.2,sd),lean=pos?-Math.sign(pos)*0.35*sd:0;let b=nice(ev+lean-w/2,sd),a=nice(ev+lean+w/2,sd);if(a<=b)a=b+(sd>=1?0.5:0.1);return[b,a]};
const REACT=[
 {side:1,say:"Take 'em. I had a look at part of the outcome first.",ans:'up',why:'They chose to buy, and they know something you don\'t. Conditional on that fill, fair is higher than you thought, so move your market up.'},
 {side:-1,say:"Sold. I've seen some of how this turns out.",ans:'down',why:'They chose to sell to you, and they know something. Conditional on that fill, fair is lower, so move your market down.'},
 {side:1,say:"Take 'em. I have to buy today for a client, whatever the price.",ans:'same',why:'They\'re buying for a reason that has nothing to do with your price, so the fill tells you very little. Keep your market about where it is.'},
 {side:-1,say:"Sold. I'm emptying my book before the weekend, price doesn't matter.",ans:'same',why:'A price-blind seller tells you almost nothing about value. Keep your market about where it is.'},
 {side:1,say:"Take 'em, and I'd happily buy more at that price.",ans:'up',why:'Someone keen to buy more at your offer thinks it\'s cheap. Treat that as information: move up.'},
 {side:-1,say:"Sold, and I'll sell you more there if you want.",ans:'down',why:'Someone keen to sell more at your bid thinks it\'s too high. Move down.'}];
const RCH=[['up','Higher'],['same','About the same'],['down','Lower']];
const ADV=[
 {q:'A trader who has been right all week hits your bid the moment you say it. Your idea of fair value should…',o:['Go down','Stay the same','Go up'],a:0,why:'They chose to sell to you, and they\'re usually right. Conditional on that fill, it\'s probably worth less than you thought.'},
 {q:'A pension fund has to sell today whatever the price, and hits your bid. How much should you change your view?',o:['Hardly at all','A lot, downwards','A lot, upwards'],a:0,why:'They didn\'t pick your price; they had to sell. Price-blind trades carry little information.'},
 {q:'Before you quote, the most useful question to ask yourself is…',o:['"If this fills, what does that say about the value?"','"How tight can I go?"','"What did I quote last time?"'],a:0,why:'Think about the world where your order gets filled. That\'s the only world where the price matters to you.'},
 {q:'You quote around fair, but after almost every trade the price moves against you. Most likely…',o:['Better-informed traders are picking you off','It\'s just bad luck','Your market is too wide'],a:0,why:'Losing on trade after trade, in the direction of the trade, is the sign of adverse selection. Widen, or lean toward where the trades point.'},
 {q:'Which trade should worry you most?',o:['Buying a used car from the mechanic who serviced it','Buying a die roll at 3 from a stranger','Selling a coin flip at 0.55 to a friend'],a:0,why:'The mechanic knows far more than you about that car. The die and the coin have values everyone can work out.'},
 {q:'Why go wider when the people trading with you might know more than you?',o:['You lose to them, so you need more edge from everyone else','A wide market looks more confident','So you trade more often'],a:0,why:'Width is what pays for the trades you lose to better-informed people.'},
 {q:'Nobody has traded with your market all game. Most likely it\'s…',o:['Too wide','Too tight','Exactly right'],a:0,why:'If no one ever trades, you earn nothing. Tighten towards one typical miss.'},
 {q:'You bid 3 for a die roll and someone says "sold". Should you be upset?',o:['No: a die is worth 3.5 to anyone','Yes: they must know the roll','Yes: you should never buy'],a:0,why:'When everyone can work out the value, there\'s little to be adversely selected on.'}];
const INV=[
 {q:'You\'re long 30 and want to get flat. Best tweak to your market?',o:['Lower both bid and offer a little','Raise both a little','Make it much wider'],a:0,why:'Lower prices make buyers more likely to take your offer, and sellers less likely to hit your bid, so you sell down.'},
 {q:'You\'re short 20. Someone offers to sell you 20 at fair value. Take it?',o:['Yes: it gets you flat at no expected cost','No: never trade at fair','No: you should get shorter'],a:0,why:'Zero expected cost, and your risk drops to nothing. Usually a good deal.'},
 {q:'You\'re long 20 and quote "11 at 13" on something worth 12. Which lean makes sense?',o:['"10.5 at 12.5"','"11.5 at 13.5"','"9 at 15"'],a:0,why:'Shade both prices down a bit. Fair still sits inside your market.'},
 {q:'Why lean your market at all when you have a position?',o:['A big position is risk, even at fair value','It makes the width bigger','It\'s required by the exchange'],a:0,why:'Getting flat cuts the chance of a big loss, as the JS guide warns about large losses.'}];
const mc=(k,q,opts,a,why,hint,extra)=>{const o=opts.map((t,i)=>({t,ok:i===a}));const s=shuf(o);return Object.assign({k,q,opts:s.map(x=>x.t),ans:s.findIndex(x=>x.ok),why,hint},extra||{})};
function jargon(){const n=pick([10,20,50]);let b;do{b=rint(2,19)}while(b===n||b+1===n||b+2===n||b+3===n||b===5);const a=b+pick([1,1,2,2,3]),p=pick([5,10].filter(x=>x<n)),t=rint(0,8);
  const mk=`"${b} at ${a}, ${n} up"`;
  if(t===0)return mc('jar',`You say ${mk}. The reply is "sold". What happened?`,[`You bought ${n} at ${b}`,`You sold ${n} at ${a}`,`You bought ${n} at ${a}`,`You sold ${n} at ${b}`],0,'"Sold" means they sold to you at your bid, for the full size.','"Sold" is said by the person selling.');
  if(t===1)return mc('jar',`You say ${mk}. The reply is "take 'em". What happened?`,[`You sold ${n} at ${a}`,`You bought ${n} at ${b}`,`You bought ${n} at ${a}`,`You sold ${n} at ${b}`],0,'"Take \'em" means they bought your offer, the full size.','"Take \'em" is said by the person buying.');
  if(t===2)return mc('jar',`You say ${mk}. The reply is "I buy ${p}". What's left?`,[`You sold ${p} at ${a}; ${n-p} still offered`,`You sold ${n} at ${a}; nothing left`,`You bought ${p} at ${b}; ${n-p} still bid`,`Your whole order is cancelled`],0,'A partial fill: the rest of your offer stays up unless you pull it.','"I buy" with a number is part of your offer.');
  if(t===3)return mc('jar',`What does "${b} bid for ${n}" mean?`,[`Willing to buy ${n} at ${b}`,`Willing to sell ${n} at ${b}`,`Willing to buy ${b} at ${n}`,`Willing to sell ${b} at ${n}`],0,'Bid = buy. Price first, then the size.','"Bid" is the buying side.');
  if(t===4)return mc('jar',`What does "I have ${n} at ${a}" mean?`,[`Willing to sell ${n} at ${a}`,`Willing to buy ${n} at ${a}`,`Owns ${n} worth ${a}`,`Willing to sell ${a} at ${n}`],0,'"I have N at P" is an offer to sell N at P.','Having something to sell…');
  if(t===5)return mc('jar','Your order is up and you want to cancel it. You say…',['"I\'m out"','"Sold"','"Take \'em"','"I pass"'],0,'"I\'m out" pulls your order.','Sold and take \'em are trades.');
  if(t===6)return mc('jar',`Someone buys ${p} of your ${n} offered. What happens to the other ${n-p}?`,['Still offered, until it trades or you pull it','Cancelled automatically','They must buy those too','It becomes a bid'],0,'Partial fill: the rest stays up.','Nothing cancels it but you.');
  if(t===7){const hit=Math.random()<0.5;return mc('jar',hit?'Someone hits your bid. Did you buy or sell?':'Someone lifts your offer. Did you buy or sell?',hit?['You bought','You sold']:['You sold','You bought'],0,hit?'Hitting the bid = selling to you, so you bought.':'Lifting the offer = buying from you, so you sold.','Bid is your buying side; offer is your selling side.')}
  const w=a-b,ds=[w];for(const c of[w+1,a+b,n,2*w,w+2])if(!ds.includes(c)&&ds.length<4)ds.push(c);return mc('jar',`You're ${mk}. How wide is your market?`,ds.map(String),0,'Width = offer − bid.','Offer minus bid.')}
function edge(){const t=rint(0,2),c=pick(CONTRACTS.filter(x=>x.lv===1)),fv=c.ev,n=pick([5,10,20]);
  if(t===0){const a=nice(fv+pick([0.5,1,1.5,2]),1);return{k:'edge',num:true,q:`${c.name} is worth ${nf(fv)} on average. You sell ${n} at ${a}. Your expected profit?`,ans:Math.round(n*(a-fv)*100)/100,p:{t,n,a,fv},why:`You sold above fair: ${n} × (${a} − ${nf(fv)}) = ${nf(n*(a-fv))}.`,hint:'Selling above fair makes money: size × (price − fair).'}}
  if(t===1){const b=nice(fv+pick([-2,-1,-0.5,0.5,1]),1);return{k:'edge',num:true,q:`${c.name} is worth ${nf(fv)} on average. You buy ${n} at ${b}. Your expected profit?`,ans:Math.round(n*(fv-b)*100)/100,p:{t,n,b,fv},why:`Buying: ${n} × (${nf(fv)} − ${b}) = ${nf(n*(fv-b))}.${fv-b<0?' Negative: you paid more than it\'s worth.':''}`,hint:'Buying makes money when you pay below fair: size × (fair − price).'}}
  const b=rint(2,20),a=b+pick([1,2,3]);return{k:'edge',num:true,q:`You're "${b} at ${a}, ${n} up". One trader sells you ${n} and another buys ${n} from you. Profit, whatever the outcome?`,ans:n*(a-b),p:{t,n,a,b},why:`You bought ${n} at ${b} and sold ${n} at ${a}: you're flat, and locked in ${n} × ${a-b} = ${n*(a-b)}.`,hint:'You\'re flat afterwards; count the difference.'}}
function curse(){const m=pick([1.5,1.2]),B=pick([40,60,80]);
  return{k:'adv',num:true,q:`A box holds £V, anywhere from 0 to 100, equally likely. The seller knows V and accepts your bid only if it's at least V. To you, the box is worth ${m} × V. You bid ${B}. Your expected profit, given the seller accepts?`,ans:Math.round((m*B/2-B)*100)/100,p:{m,B},
    why:`Accepted means V ≤ ${B}, so V averages ${B/2}. It's worth ${m} × ${B/2} = ${nf(m*B/2)} to you, and you paid ${B}: ${nf(m*B/2-B)}. Being accepted is bad news.`,hint:'Work out what V must be, given the seller says yes.'}}
const RANKT=v=>({1:'A',11:'J',12:'Q',13:'K'})[v]||String(v);
// a partly revealed total, like the desk game: fair = seen + expected unseen
function partCard(){const t=pick(['dice','dice','coins','cards']);
  if(t==='dice'){const n=pick([3,4,5]),k=rint(1,n-1),v=Array.from({length:k},()=>rint(1,6)),h=n-k,S=sum(v);
    return{k:'q',sub:'part',name:`the sum of ${n} dice`,ev:S+3.5*h,sd:Math.sqrt(h*35/12),pos:0,p:{t,n,v},how:`seen ${v.length>1?`${v.join(' + ')} = ${S}`:S}, plus ${h} hidden × 3.5 = ${nf(3.5*h)}: ${S} + ${nf(3.5*h)} = ${nf(S+3.5*h)}`,
      q:`${n} dice are rolled. Showing: ${v.join(', ')}. ${h} still hidden. Make a market on the total.`}}
  if(t==='coins'){const n=pick([10,20]),k=pick([4,6,8].filter(x=>x<n)),H=Array.from({length:k},()=>Math.random()<0.5?1:0).reduce((a,b)=>a+b,0),h=n-k;
    return{k:'q',sub:'part',name:`heads in ${n} flips`,ev:H+h/2,sd:Math.sqrt(h)/2,pos:0,p:{t,n,k,H},how:`${H} head${H===1?'':'s'} so far, plus ${h} flips left × ½ = ${nf(h/2)}: ${H} + ${nf(h/2)} = ${nf(H+h/2)}`,
      q:`${n} coins are flipped. ${k} have been revealed: ${H} head${H===1?'':'s'}. ${h} still hidden. Make a market on the total number of heads.`}}
  const n=pick([3,4]),k=rint(1,n-1),D=DECK.slice(),v=[];for(let i=0;i<k;i++)v.push(D.splice(Math.floor(Math.random()*D.length),1)[0]);
  const h=n-k,mu=mean(D),s2=mean(D.map(y=>(y-mu)**2)),N=D.length,S=sum(v);
  return{k:'q',sub:'part',name:`the sum of ${n} cards`,ev:S+h*mu,sd:Math.sqrt(h*s2*(N-h)/(N-1)),pos:0,p:{t,n,v},how:`seen ${S}. The ${N} cards left add to 364 − ${S} = ${364-S} (a full deck adds to 4 × 91 = 364), so they average ${364-S} ÷ ${N} ≈ ${Math.round(mu*100)/100}. Hidden: ${h} × ${Math.round(mu*100)/100} ≈ ${nf(h*mu)}. Total: ${S} + ${nf(h*mu)} ≈ ${nf(S+h*mu)}`,
    q:`${n} cards are dealt from a deck (A = 1 … K = 13). Showing: ${v.map(RANKT).join(', ')}. ${h} still face down. Make a market on the total.`}}
// a requote after a fill at the desk: exact fair value given the fill, from the same model as the desk game
function requoteCard(){for(let tries=0;tries<200;tries++){const s=pick([1,2]),items=Array.from({length:4},()=>rint(1,6)),g={id:'dice',items,x:items[3],value:sum(items)};
    const pre=E.deskFair(g,s,[]),[b,a]=E.suggestQuote(pre.ev,pre.sd),side=pick([1,-1]),size=pick([10,10,5]);
    const ev={s,bid:b,ask:a,pt:noiseP((a-b)/Math.max(pre.sd,0.5)),obs:{side,size}},post=E.deskFair(g,s,[ev]);if(Math.abs(post.ev-pre.ev)<0.3*pre.sd)continue;
    const say=side>0?(size===10?'"Take \'em."':'"I buy 5."'):(size===10?'"Sold."':'"I sell 5."');
    return{k:'q',sub:'requote',name:'the sum of 4 dice',ev:post.ev,sd:post.sd,pos:0,side,preEV:pre.ev,prevMid:(a+b)/2,p:{items,s,b,a,side,size},
      how:`before the fill fair was ${nf(pre.ev)}; given that fill it's about ${nf(post.ev)}`,
      hint:`Before: fair ${nf(pre.ev)}. The peeker only ${side>0?'buys at '+a:'sells at '+b} if die 4 looks ${side>0?'high':'low'}${size===5?' (a small edge, so only a bit '+(side>0?'high':'low')+')':''}, but it might be a random trader. So move ${side>0?'up':'down'} by about ${Math.max(0.5,Math.round(Math.abs(post.ev-pre.ev)*2)/2)}.`,
      q:`Sum of 4 dice. Showing: ${items.slice(0,s).join(', ')}. One trader here peeked at die 4; the others know nothing. You're "${nf(b)} at ${nf(a)}, 10 up". Someone says ${say} Your new market?`}}
  return partCard()}
E.partCard=partCard;E.requoteCard=requoteCard;
E.tradeCard=function(kind,opt){opt=opt||{};if(kind==='qpart')return partCard();if(kind==='requote')return requoteCard();const m=E.M(),ts=m.tsets||0,lv=ts<4?1:ts<10?2:3;
  if(kind==='q'||kind==='skew'){const c=pick(CONTRACTS.filter(x=>x.lv<=(opt.lv||lv)));const pos=kind==='skew'?pick([-30,-20,-15,15,20,30]):0;
    return{k:'q',c:c.id,name:c.name,how:c.how,ev:c.ev,sd:c.sd,pos,q:(pos?`You're ${pos>0?'long':'short'} ${Math.abs(pos)}. `:'')+`Make a market on ${lcf(c.name)}.`}}
  if(kind==='react'){const R=opt.side?pick(REACT.filter(x=>x.side===opt.side)):pick(REACT);const c=opt.name?null:pick(CONTRACTS.filter(x=>x.lv===1));
    let b=opt.bid,a=opt.ask;if(b==null){[b,a]=E.suggestQuote(c.ev,c.sd)}
    return mc('react',`You're "${nf(b)} at ${nf(a)}" on ${lcf(opt.name||c.name)}. The reply: "${R.say}" Your next market should be…`,RCH.map(x=>x[1]),RCH.findIndex(x=>x[0]===R.ans),R.why,'Why are they trading: the price, or some other reason?',{rid:R.ans})}
  if(kind==='jar')return jargon();
  if(kind==='edge')return edge();
  if(kind==='adv'){if(Math.random()<0.35)return curse();const x=pick(ADV);return mc('adv',x.q,x.o,x.a,x.why,'Ask why they want to trade with you.')}
  if(kind==='inv'){const x=pick(INV);return mc('inv',x.q,x.o,x.a,x.why,'A position is risk. How do you make getting flat more likely?')}
  throw new Error('card kind '+kind)};
E.interviewKinds=()=>['q','react','qpart','requote','jar','edge','adv','jar'];
E.cardScore=function(card,ans){if(card.k==='q')return E.quoteScore({bid:ans.bid,ask:ans.ask,ev:card.ev,sd:card.sd,pos:card.pos,side:card.side||0,preEV:card.preEV,prevMid:card.prevMid});
  if(card.num){const ok=Math.abs(ans-card.ans)<0.011;return{s:ok?1:0,ok}}const ok=ans===card.ans;return{s:ok?1:0,ok}};

/* ---- lessons ---- */
E.tradeLessons={
 intro:{title:'What a market is',rule:['A market is two prices. The bid is what you\'ll pay; the offer is what you\'ll sell at. "6 at 8, 10 up" means you\'ll buy 10 at 6 or sell 10 at 8.','Put fair value between them: buy below what it\'s worth, sell above it.','"Sold" means someone sold to your bid. "Take \'em" means someone bought your offer.','How wide? Quick rule: about a quarter of the full possible range (two dice run 2 to 12, so about 2.5 wide). For many coins use ½ × √n.','Profit from a trade = size × how far your price was from fair.'],
   ex:['Make a market on one die roll.','Fair value: (1 + 2 + 3 + 4 + 5 + 6) ÷ 6 = 21 ÷ 6 = 3.5.','A roll usually lands about 1.7 away from 3.5, so a width of 1 to 2 is sensible.','"3 at 4, 10 up": you buy at 3 and sell at 4, either side of 3.5.','Part revealed? Fair = what you can see + what you expect from the rest. Two dice, one shows 5: 5 + 3.5 = 8.5, so "8 at 9".','If someone buys 10 from you at 4 and fair is 3.5, you expect to make 10 × (4 − 3.5) = 5.']},
 center:{title:'Centre on fair value',rule:['Fair value of a total = what you can see + what you expect from what you can\'t.','Each hidden die adds 3.5, each hidden coin ½, each hidden card about 7.','Put the middle of your market right on that number.'],
   ex:['Four dice: two show 5 and 2, two are hidden.','Seen: 5 + 2 = 7.','Hidden: 2 × 3.5 = 7.','Fair ≈ 14, so something like "13 at 15".']},
 width:{title:'How wide',rule:['Width should match how far the answer usually lands from fair (one "typical miss").','Too tight, and anyone who knows more picks you off. Too wide, and nobody trades, so you earn nothing.','Typical miss: one die ≈ 1.7; n dice ≈ 1.7 × √n; n coins ≈ ½ × √n.'],
   ex:['Three hidden dice. Make a market.','Fair: 3 × 3.5 = 10.5.','Typical miss: 1.7 × √3, and √3 ≈ 1.7 (since 1.7 × 1.7 ≈ 2.9), so 1.7 × 1.7 ≈ 2.9, about 3.','About 3 wide: "9 at 12".']},
 adverse:{title:'Fills are information',rule:['Ask: "Conditional on my order being filled, what is it worth?"','If someone who might know more buys from you, fair is probably higher: move your market up. If they sell to you, move it down.','If they\'re trading for reasons that have nothing to do with price, the fill tells you little.','The same goes for a bid being accepted: if the seller knows the value and says yes, it\'s probably worth less than you hoped (the winner\'s curse).'],
   ex:['Four dice, two showing 5 and 2. You\'re "13 at 15".','A trader who peeked at a hidden die says "take \'em".','They\'d only buy at 15 if their die looks high.','So fair is now above 14: try "14 at 16".']},
 inventory:{title:'Lean to lose a position',rule:['A big position is risk, even when you traded at good prices.','Long? Shade both prices down a little, so buyers come to you and sellers don\'t.','Short? Shade both up. Keep fair value inside your market.'],
   ex:['Fair is 12, you\'d normally say "11 at 13".','You\'re long 20.','Shade down about a third of a typical miss (one wide market here is 2, so shade about 0.5).','"10.5 at 12.5": still around fair, but leaning to sell.']},
 jargon:{title:'Desk words',rule:['"4 bid for 10": you\'ll buy 10 at 4. "I have 10 at 6": you\'ll sell 10 at 6. "4 at 6, 10 up": both.','"Sold" hits your bid (they sell to you). "Take \'em" lifts your offer (they buy from you). Both trade the full size.','"I buy 5" or "I sell 5" is a partial fill: the rest stays up until it trades or you say "I\'m out".'],
   ex:['You\'re "4 at 6, 20 up".','Reply: "I buy 5".','They bought 5 from you at 6.','15 are still offered at 6 until you say "I\'m out".']}};
E.tradeGuides={intro:'q',center:'q',width:'q',adverse:'react',inventory:'skew',jargon:'jar'};
// guided tries and drills per lesson: card kinds in order (q = one-off market, qpart = part-revealed total, requote = new market after a fill)
E.tradeTries={intro:['q','qpart','q','qpart','edge','jar'],center:['qpart','qpart','qpart','qpart','qpart'],width:['q','qpart','q','qpart','q','qpart'],
  adverse:['react','requote','react','requote','adv','requote'],inventory:['skew','inv','skew','skew','inv'],jargon:['jar','jar','jar','jar','edge','jar']};
E.tradeDrill={intro:['qpart','q','edge','jar','qpart','q'],center:['qpart','qpart','qpart','qpart','qpart','qpart'],width:['q','qpart','q','qpart','q','qpart'],
  adverse:['requote','react','requote','adv','requote','react'],inventory:['skew','inv','skew','skew','inv','skew'],jargon:['jar','jar','edge','jar','jar','edge']};
E.tradeRemind={intro:'Fair value in the middle, a width of about one typical miss.',center:'Seen + expected unseen = fair. Centre on it.',width:'Width ≈ one typical miss.',adverse:'Conditional on the fill: what is it worth now?',inventory:'Long: lean down. Short: lean up.',jargon:'"Sold" hits your bid; "take \'em" lifts your offer.'};

/* ---- stats, lessons queue, unlock, readiness ---- */
E.tradeRounds=()=>st().rounds.filter(r=>r.type==='trade'&&r.mode!=='drill');
E.tradeStats=function(){const rs=E.tradeRounds(),ps=rs.flatMap(r=>r.problems||[]),q=ps.filter(p=>p.k==='q').slice(-60);
  const up=q.filter(p=>p.stale===true||p.stale===false).slice(-20),sk=q.filter(p=>p.noskew===true||p.noskew===false).slice(-20);
  const jar=ps.filter(p=>p.k==='jar').slice(-20),adv=ps.filter(p=>p.k==='adv'||p.k==='react').slice(-20);
  return{sets:rs.length,desk:rs.filter(r=>r.mode==='desk').length,int:rs.filter(r=>r.mode==='int').length,score:mean(rs.slice(-6).map(r=>r.score)),
    qn:q.length,center:mean(q.map(p=>p.cs)),wmed:median(q.map(p=>p.r)),updN:up.length,updFail:up.length?up.filter(p=>p.stale).length/up.length:0,
    skN:sk.length,noskew:sk.length?sk.filter(p=>p.noskew).length/sk.length:0,jarN:jar.length,jarAcc:jar.length?jar.filter(p=>p.ok).length/jar.length:0,
    advN:adv.length,advAcc:adv.length?adv.filter(p=>p.ok).length/adv.length:0}};
E.afterTrade=function(mode,now=Date.now()){const m=E.M(),notes=[];m.sets++;m.tsets=(m.tsets||0)+1;m.lastMode='trade';m.lp=m.lp||{};m.lp.trade=m.sets;m.tlq=m.tlq||[];m.tfix=m.tfix||{};
  const add=(id,t)=>{if(m.tlq.some(q=>q.id===id)||m.tlq.length>=2||(m.tfix[id]&&now-m.tfix[id]<7*DAY))return false;m.tlq.push({id});notes.push({k:'info',t});return true};
  m.tdesk=(m.tdesk||0)+(mode==='desk'?1:0);
  if(mode==='desk'&&!m.tfix.adverse&&!m.tlq.some(q=>q.id==='adverse')){m.tlq.push({id:'adverse'});notes.push({k:'level',t:'Next lesson: what a fill tells you.'})}
  else if(m.tdesk>=3&&!m.tfix.inventory&&!m.tlq.some(q=>q.id==='inventory')){m.tlq.push({id:'inventory'});notes.push({k:'level',t:'Next lesson: handling a position.'})}
  const s=E.tradeStats();
  if(s.jarN>=6&&s.jarAcc<0.7)add('jargon','Desk words are tripping you up. A quick lesson is next.');
  if(s.qn>=12){if(s.center<0.6)add('center','Your markets are often off-centre. A lesson on fair value is next.');
    else if(s.wmed<0.45||s.wmed>2.3)add('width',s.wmed<0.45?'Your markets are too tight for the uncertainty. A lesson on width is next.':'Your markets are wider than they need to be. A lesson on width is next.')}
  if(s.updN>=5&&s.updFail>0.4&&m.tfix.adverse)add('adverse','After fills, your market often stays put. A refresher on fills is next.');
  if(s.skN>=5&&s.noskew>0.6&&m.tfix.inventory)add('inventory','You hold positions without leaning. A refresher is next.');
  return notes};
E.finishTradeLesson=function(id,now=Date.now()){const m=E.M();m.tlq=(m.tlq||[]).filter(q=>q.id!==id);m.tfix=m.tfix||{};m.tfix[id]=now;if(id==='intro')m.tIntro=true;m.lastLessonSet=m.sets};
E.tradeUnlocked=function(){const m=E.M();return !!m.tOpen||(m.bsets||0)>=2};
E.tradeReadiness=function(){const s=E.tradeStats();if(s.desk<2||s.int<2)return 0;return Math.max(0,Math.min(1,(s.score-45)/(85-45)))*Math.min(1,s.sets/8)};


/* =================== PUZZLE OF THE DAY ===================
   SOURCE: puzzles.js (my own puzzles; each family notes the GB / HOTS / JS section teaching the idea).
   Habits taught: JS "Interview Thoughts" (talk through your thinking, hints are normal, it's fine to be wrong on the
   way) and JS "Problem Solving Tools" (recursion = condition on the first step; try edge cases / small cases);
   GB Ch.1 (speak your mind; simplify, look for patterns, work backwards). Soft clock: time to a plan, not to an answer. */
const PZ=(typeof PUZZLES!=='undefined'?PUZZLES:(typeof require!=='undefined'?require('./puzzles.js'):{LIST:[],WAYS:{}}));
E.PZ=PZ;E.PUZ=Object.fromEntries(PZ.LIST.map(p=>[p.id,p]));
E.pcheck=function(ans,approx,s){const v=E.parse(s);if(!v)return false;const want=approx?ans:ans[0]/ans[1];
  if(approx){const x='x' in v?v.x:v.n/v.d;return Math.abs(x-want)<=0.01*Math.abs(want)}
  if('x' in v)return Math.abs(v.x-want)<=Math.max(0.0005*Math.min(1,Math.abs(want)*20),Math.abs(want)*0.002)+1e-12;return v.n*ans[1]===ans[0]*v.d};
E.puzzleUnlocked=function(){const m=E.M();return !!m.pOpen||m.active.length>=3};
E.pRounds=()=>st().rounds.filter(r=>r.type==='puzzle'&&r.mode!=='drill');
E.puzzleStats=function(){const rs=E.pRounds(),w=rs.slice(-20),by={};
  for(const r of rs.slice(-40)){const p=E.PUZ[r.pid];if(!p)continue;for(const k of p.ways){by[k]=by[k]||{n:0,s:0};by[k].n++;by[k].s+=r.score}}
  for(const k in by)by[k].score=by[k].s/by[k].n;
  return{n:rs.length,score:mean(w.map(r=>r.score)),solved:w.length?w.filter(r=>!r.revealed).length/w.length:0,noHint:w.length?w.filter(r=>!r.revealed&&!r.hints).length/w.length:0,
    planN:w.filter(r=>r.planOK!=null).length,plan:w.filter(r=>r.planOK!=null).length?w.filter(r=>r.planOK).length/w.filter(r=>r.planOK!=null).length:0,planMs:median(w.filter(r=>r.planOK!=null).map(r=>r.planMs).filter(x=>x>0)),byWay:by}};
E.puzzleDoneToday=(now=E.now())=>E.pRounds().some(r=>dk(r.ts)===dk(now))||st().rounds.some(r=>r.type==='plesson'&&dk(r.ts)===dk(now));
// techniques taught before the first daily puzzle that needs them (counting and complements are taught on the quick-fire cards)
E.TEACH_FIRST=['first','linear','symmetry','bayes','small','geometry'];
E.puzzleDue=(now=E.now())=>E.puzzleUnlocked()&&!E.puzzleDoneToday(now)&&E.today(now)>=2;
const phash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
E.pickPuzzle=function(o){o=o||{};const m=E.M(),rs=st().rounds.filter(r=>r.type==='puzzle');const last=new Map();for(const r of rs)last.set(r.pid,r);
  const recentF=rs.slice(-3).map(r=>(E.PUZ[r.pid]||{}).fam),n=E.pRounds().length;
  let pool=PZ.LIST.filter(p=>(!o.way||p.ways.includes(o.way))&&!(o.exclude&&o.exclude.has(p.id)));
  const fits=pool.filter(p=>p.need.every(c=>m.active.includes(c)));if(fits.length)pool=fits;
  const cap=o.maxLv||(n<10?1:n<30?2:3);
  const vi=p=>+p.id.split('-').pop();const order=a=>a.slice().sort((x,y)=>x.lv-y.lv||vi(x)-vi(y)||phash(x.id+(m.pSeed||''))-phash(y.id+(m.pSeed||'')));
  for(let lv=cap;lv<=3;lv++){const un=order(pool.filter(p=>!last.has(p.id)&&p.lv<=lv)),fresh=un.filter(p=>!recentF.includes(p.fam));if(fresh.length)return fresh[0];if(un.length)return un[0]}
  const now=o.now||Date.now(),redo=pool.filter(p=>{const r=last.get(p.id);return r.score<60&&now-r.ts>30*DAY}).sort((a,b)=>last.get(a.id).ts-last.get(b.id).ts);if(redo.length)return redo[0];
  return pool.slice().sort((a,b)=>last.get(a.id).ts-last.get(b.id).ts)[0]};
// main: 100 with no hints, −20 a hint, −10 a wrong try (floor 20 if solved); revealed = 0. Follow-up: 100 first try, 50 second.
E.puzzleScore=function(x){const main=x.revealed?0:Math.max(20,100-20*x.hints-10*x.wrong),fol=x.fOK?(x.fTries<=1?100:50):0;return{main,fol,score:Math.round(0.75*main+0.25*fol)}};
E.puzzleLessons={
 attack:{title:'How to attack a puzzle',rule:['Say the question back in your own words, and say your plan out loud before you calculate. Interviewers grade the thinking, not just the number.','Name a way in: count outcomes, work out the opposite, condition on the first step, add up indicators, use symmetry, draw the tree, or try small cases.','Check your answer against an extreme: does it give the right result when a number is 0, 1 or huge?'],
   ex:['Roll a die 3 times. Chance of at least one six?','Plan out loud: "At least one" is messy, so I\'ll work out the opposite.','Opposite: no sixes, (5/6)³ = 125/216.','Answer: 1 − 125/216 = 91/216. Check: with 0 rolls the formula gives 0. Good.']},
 count:{title:'Count it cleanly',rule:['When every outcome is equally likely, chance = good outcomes ÷ all outcomes.','Make outcomes distinguishable (colour the dice, number the cards) so they really are equally likely.','Build big counts in stages and multiply; divide when you\'ve counted the same thing several times.'],
   ex:['Chance two dice total 9?','Colour them: 36 equally likely pairs.','Total 9: (3,6), (4,5), (5,4), (6,3).','4/36 = 1/9.']},
 complement:{title:'Work out the opposite',rule:['"At least one" is almost always easier through "none".','P(event) = 1 − P(opposite).','Check the opposite really is the exact opposite: "at least one" ↔ "zero".'],
   ex:['Flip 5 coins. Chance of at least one head?','Opposite: no heads at all.','That\'s (1/2)⁵ = 1/32.','So 1 − 1/32 = 31/32.']},
 first:{title:'Condition on the first step',rule:['Call the unknown answer x, then look at what the first move does.','Often the first move either finishes things or puts you back where you started (or in a state you can name).','That gives an equation in x. Solve it.'],
   ex:['Average flips until the first head?','Call it E. Flip once: heads (½) and you\'re done.','Tails (½): you\'ve used 1 flip and you\'re back at the start.','E = 1 + ½E, so E = 2.']},
 linear:{title:'Add up indicators',rule:['To find an average count, give each item a 0/1 indicator: did it happen?','The average count = the sum of each item\'s chance. This works even when the items depend on each other.','You never need the full distribution.'],
   ex:['10 people get random hats. Average number with their own?','Person i gets theirs with chance 1/10.','Add over 10 people.','10 × 1/10 = 1.']},
 symmetry:{title:'Use symmetry',rule:['If two outcomes are interchangeable, they have the same chance.','Split what\'s left evenly once you remove the special cases (like ties).','Gaps between random points all have the same average size.'],
   ex:['Two dice: chance the first is higher?','Ties: 6/36.','The rest split evenly between "first higher" and "second higher".','(1 − 1/6) ÷ 2 = 5/12.']},
 bayes:{title:'Bayes: draw the tree',rule:['Branch first on the hidden thing (which urn, sick or not), then on what you see.','Multiply along each branch.','Answer = the branch you care about ÷ all branches that match what you saw.'],
   ex:['1% are sick. The test is right 90% of the time either way. Positive: chance sick?','Sick and positive: 0.01 × 0.9 = 0.009.','Well and positive: 0.99 × 0.1 = 0.099.','0.009 ÷ 0.108 = 1/12. Small, because healthy people are so many.']},
 small:{title:'Try small cases',rule:['If the numbers are big, shrink them: 2 people, 3 lockers, 1 step.','Write the first few answers down and look for the pattern.','Then explain why the pattern holds before you trust it.'],
   ex:['Ways to climb 10 stairs in 1s and 2s?','1 stair: 1 way. 2: 2 ways. 3: 3. 4: 5.','Each is the sum of the two before (last move is a 1 or a 2).','1, 2, 3, 5, 8, 13, 21, 34, 55, 89: 89 ways.']},
 geometry:{title:'Draw it as an area',rule:['With uniform random numbers, chances are areas (or volumes).','Two numbers: a unit square. Three: a unit cube.','Shade the region where the event happens and measure it.'],
   ex:['X and Y uniform on [0, 1]. Chance X + Y < ½?','Draw the unit square.','The region below the line x + y = ½ is a triangle with legs ½.','Area: ½ × ½ × ½ = 1/8.']}};
E.puzzleRemind={attack:'Plan out loud first. Name your way in.',count:'Make outcomes equally likely, then count.',complement:'"At least one" → 1 − "none".',first:'Call it x. What does the first step do?',linear:'Average count = sum of each item\'s chance.',symmetry:'Interchangeable outcomes, equal chances.',bayes:'Branch on the hidden thing, then divide.',small:'Shrink the numbers, spot the pattern.',geometry:'Uniform numbers: chance = area.'};
E.afterPuzzle=function(rec,now=Date.now()){const m=E.M(),notes=[];m.sets++;m.psets=(m.psets||0)+1;m.lastMode='puzzle';m.lp=m.lp||{};m.lp.puzzle=m.sets;m.plq=m.plq||[];m.pfix=m.pfix||{};
  const s=E.puzzleStats();const add=(id,t)=>{if(m.plq.some(q=>q.id===id)||m.plq.length>=2||(m.pfix[id]&&now-m.pfix[id]<7*DAY))return false;m.plq.push({id});notes.push({k:'info',t});return true};
  const p=E.PUZ[rec.pid];if(p)for(const w of p.ways){const b=s.byWay[w];if(b&&b.n>=4&&b.score<50&&E.puzzleLessons[w])add(w,`Puzzles that need "${PZ.WAYS[w]}" keep tripping you up. A lesson on that is next.`)}
  if(rec.score>=90)notes.push({k:'good',t:'Clean solve. That\'s interview standard.'});
  return notes};
E.finishPuzzleLesson=function(id,now=Date.now()){const m=E.M();m.plq=(m.plq||[]).filter(q=>q.id!==id);m.pfix=m.pfix||{};m.pfix[id]=now;if(id==='attack')m.pIntro=true;m.lastLessonSet=m.sets};
E.puzzleReadiness=function(){const s=E.puzzleStats();if(s.n<5)return 0;return Math.min(1,s.n/30)*Math.max(0,Math.min(1,(s.score-35)/(80-35)))};


/* =================== JS-READY BAR (Phase 7) ===================
   Each mode 0..1 at interview standard, times "freshness" (it fades if a mode goes unplayed for weeks),
   weighted toward what a Jane Street trading interview leans on most: markets and probability puzzles. */
E.WEIGHTS={quick:0.20,range:0.15,bet:0.15,trade:0.25,puzzle:0.25};
const c01=x=>Math.max(0,Math.min(1,x));
E.lastPlayed=function(mode){const ok={quick:r=>r.type==='facts'||r.type==='setups',range:r=>r.type==='range',bet:r=>r.type==='bet',trade:r=>r.type==='trade'&&r.mode!=='drill',puzzle:r=>r.type==='puzzle'&&r.mode==='day'}[mode];
  let t=0;for(const r of st().rounds)if(ok(r)&&r.ts>t)t=r.ts;return t};
E.freshness=function(mode,now=E.now()){const t=E.lastPlayed(mode);if(!t)return 1;const d=(now-t)/DAY;return d<=10?1:Math.max(0.5,1-(d-10)/120)};
E.quickReadiness=function(){const s=E.conceptStats();return mean(CONCEPTS.map(c=>{const x=s[c.id];if(x.n<20)return 0;const acc=c01((x.acc-0.6)/(0.95-0.6));
  const target=E.hasTier(c.id,'setup')?30000:C.FACT_T;const pace=x.avg?c01(1.6-0.6*x.avg/target):0;return acc*pace}))};
E.rangeReadiness=function(){const s=E.rangeStats();
  const lvScore=lv=>{const x=s[lv];if(x.n<30)return 0;const h=Math.max(0,1-Math.abs(x.hit-RC.LV[lv])/0.15);
    const ideal=lv===50?1.6:lv===95?3.5:2.5;const w=x.width?c01(1-Math.log(x.width/ideal)/Math.log(20/ideal)):0;return 0.65*h+0.35*w};
  return(lvScore(90)+lvScore(95)+lvScore(50))/3};
E.betReadiness=function(){const s=E.betStats();if(!s.sessions)return 0;
  return c01((s.score-50)/(95-50))*Math.min(1,s.sessions/10)*(1-Math.min(0.5,Math.max(0,s.badTaken-0.1)*2))};
E.tradeReadiness=function(){const s=E.tradeStats();if(!s.sets)return 0;
  const iq=E.tradeRounds().filter(r=>r.mode==='int').flatMap(r=>r.problems||[]).filter(p=>p.k==='q'&&p.ms>0).slice(-20).map(p=>p.ms);
  const pace=iq.length>=5?c01(1-(median(iq)-30000)/150000):1,upd=s.updN>=5?c01(1-(s.updFail-0.2)/0.6):1,both=s.desk&&s.int?1:0.5;
  return c01((s.score-55)/(92-55))*Math.min(1,s.sets/16)*both*upd*pace};
E.puzzleReadiness=function(){const s=E.puzzleStats();if(!s.n)return 0;return c01((s.score-35)/(85-35))*Math.min(1,s.n/40)};
// rough minutes per finished set, for "today" and the end-of-session nudge
E.MIN={lesson:3.5,rlesson:1.5,blesson:3,tlesson:4,plesson:6,facts:2,setups:2.5,drill:2,rdrill:2,range:2,bet:3,bdrill:2,trade:3.5,puzzle:5};
E.todayMinutes=(now=E.now())=>Math.round(st().rounds.filter(r=>dk(r.ts)===dk(now)).reduce((a,r)=>a+(E.MIN[r.type]||2),0));
E.READY_INFO={quick:'All 10 cards at 95% accuracy, at interview pace (setups in about 30 s).',range:'Ranges that catch the answer as often as they claim (90%, 95% and 50%), without being silly-wide.',
  bet:'Sizing close to Kelly on nearly every bet, and never taking bad bets, over 10+ sets.',trade:'Markets centred and sized well, moved after fills, quoted in about 30 s, over 16+ sets of both Desk and Interview.',
  puzzle:'Puzzle score 85+ (mostly no hints, follow-ups right) across 40+ daily puzzles, including the hard ones.'};
E.readiness=function(now=E.now()){const raw={quick:E.quickReadiness(),range:E.rangeReadiness(),bet:E.betReadiness(),trade:E.tradeReadiness(),puzzle:E.puzzleReadiness()};
  const modes={};let total=0;for(const k in raw){modes[k]=raw[k]*E.freshness(k,now);total+=E.WEIGHTS[k]*modes[k]}
  // where the next gain is most likely: the biggest weighted gap among open modes
  const m=E.M(),open={quick:true,range:true,bet:!!m.bOpen,trade:!!m.tOpen,puzzle:!!m.pOpen};
  const gap=Object.keys(modes).filter(k=>open[k]).sort((a,b)=>E.WEIGHTS[b]*(1-modes[b])-E.WEIGHTS[a]*(1-modes[a]))[0];
  return{modes,raw,total,focus:gap}};

if(typeof module!=='undefined')module.exports=E;else root.E=E;
})(typeof window!=='undefined'?window:globalThis);
