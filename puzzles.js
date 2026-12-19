/* Puzzle bank for Edge: Puzzle of the day.
   Every puzzle, hint, step and follow-up is my own wording and my own numbers. Each family notes the source section
   that teaches the same idea (src). GB = Zhou, A Practical Guide to Quantitative Finance Interviews (2008);
   HOTS = Crack, Heard on the Street (15th ed.); JS = Jane Street "Probability & Markets" guide.
   Answers are computed here from formulas; tests/puzzles.js re-checks every one by brute force or simulation. */
(function(root){
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a};
const fr=(n,d=1)=>{if(d<0){n=-n;d=-d}const g=gcd(n,d)||1;return[n/g,d/g]};
const mul=(...f)=>f.reduce((a,b)=>fr(a[0]*b[0],a[1]*b[1]),[1,1]);
const add=(...f)=>f.reduce((a,b)=>fr(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),[0,1]);
const sub=(a,b)=>add(a,[-b[0],b[1]]);
const div=(a,b)=>fr(a[0]*b[1],a[1]*b[0]);
const pw=(f,k)=>{let r=[1,1];for(let i=0;i<k;i++)r=mul(r,f);return r};
const fs=f=>f[1]===1?String(f[0]):`${f[0]}/${f[1]}`;
const C=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r)};
const fact=n=>n<=1?1:n*fact(n-1);
const dice2=fn=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(fn(a,b))c++;return c};
const dice3=fn=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let x=1;x<=6;x++)if(fn(a,b,x))c++;return c};
const ord=n=>n+(['th','st','nd','rd'][(n%100>10&&n%100<14)?0:n%10]||'th');
// small searches used by a few brain teasers
function bridge(times,cap){const n=times.length,full=(1<<n)-1;const dist=new Map(),key=(m,s)=>m*2+s;dist.set(key(0,0),0);const q=[[0,0,0]];
  while(q.length){q.sort((a,b)=>a[0]-b[0]);const[d,m,s]=q.shift();if(d>dist.get(key(m,s)))continue;if(m===full&&s===1)return d;
    const here=[];for(let i=0;i<n;i++)if(((m>>i)&1)===s)here.push(i);
    const subs=[];const rec=(i,cur)=>{if(cur.length&&cur.length<=cap)subs.push(cur.slice());if(i>=here.length||cur.length>=cap)return;for(let j=i;j<here.length;j++){cur.push(here[j]);rec(j+1,cur);cur.pop()}};rec(0,[]);
    for(const g of subs){let m2=m;for(const i of g)m2^=1<<i;const nd=d+Math.max(...g.map(i=>times[i])),k=key(m2,1-s);if(!dist.has(k)||nd<dist.get(k)){dist.set(k,nd);q.push([nd,m2,1-s])}}}return null}
function jugs(a,b,t){const seen=new Set(['0,0']);let fr0=[[0,0]],d=0;while(fr0.length){for(const[x,y]of fr0)if(x===t||y===t)return d;const nx=[];
  for(const[x,y]of fr0){const p1=Math.min(x,b-y),p2=Math.min(y,a-x);for(const s of[[a,y],[x,b],[0,y],[x,0],[x-p1,y+p1],[x+p2,y-p2]]){const k=s.join();if(!seen.has(k)){seen.add(k);nx.push(s)}}}fr0=nx;d++}return null}

const FAM=[];const F=(id,o)=>FAM.push(Object.assign({id},o));
const WAYS={count:'List or count the outcomes',complement:'Work out the opposite',first:'Condition on the first step',linear:'Add up indicators (linearity)',symmetry:'Use symmetry',bayes:'Bayes: draw the tree',small:'Try small cases, spot the pattern',geometry:'Draw it as an area',logic:'Reason it through step by step'};

/* ---------------- level 1 ---------------- */
F('dsum',{lv:1,need:['counting'],ways:['count'],src:'GB §4.2; JS "Counting"',vars:[[5],[8],[10]],make:([k])=>{
  const c=dice2((a,b)=>a+b===k),ge=dice2((a,b)=>a+b>=k),pairs=[];for(let a=1;a<=6;a++){const b=k-a;if(b>=1&&b<=6)pairs.push(`${a}+${b}`)}
  return{t:'Two dice',q:`Roll two fair dice. What's the chance the total is exactly ${k}?`,ans:fr(c,36),
  hints:['How many equally likely outcomes do two dice have? Treat the dice as different colours.','There are 36 ordered pairs. List the ones that add to '+k+'.',`They are ${pairs.join(', ')}.`],
  steps:['Two dice, treated as red and blue, give 6 × 6 = 36 equally likely pairs.',`Pairs adding to ${k}: ${pairs.join(', ')}, which is ${c}.`,`So ${c}/36 = ${fs(fr(c,36))}.`],
  follow:{q:`Same dice. What's the chance the total is at least ${k}?`,ans:fr(ge,36),steps:[`Count every pair with total ${k} or more: ${ge} of 36, so ${fs(fr(ge,36))}.`]}}}});
F('six',{lv:1,need:['complement'],ways:['complement'],src:'GB §4.2–4.3 (complements); JS "Probabilities"',vars:[[3],[4],[6]],make:([n])=>{const a=sub([1,1],pw([5,6],n));
  return{t:'At least one six',q:`You roll a fair die ${n} times. What's the chance you see at least one six?`,ans:a,
  hints:['"At least one" is messy to count directly. What is its opposite?','The opposite is "no sixes at all".',`No sixes: (5/6)^${n}. Take that away from 1.`],
  steps:[`Opposite event: no six in ${n} rolls, chance (5/6)^${n} = ${fs(pw([5,6],n))}.`,`So 1 − ${fs(pw([5,6],n))} = ${fs(a)} ≈ ${(a[0]/a[1]).toFixed(3)}.`],
  follow:{q:`How many sixes do you expect in those ${n} rolls?`,ans:fr(n,6),steps:[`Each roll is a six with chance 1/6; add them up: ${n} × 1/6 = ${fs(fr(n,6))}.`]}}}});
F('month',{lv:1,need:['complement'],ways:['complement'],src:'GB §4.2 (birthday problem idea)',vars:[[3],[4],[5]],make:([k])=>{let all=[1,1];for(let i=0;i<k;i++)all=mul(all,[12-i,12]);const a=sub([1,1],all);
  return{t:'Shared month',q:`${k} people are in a room. Treat each person's birth month as random, all 12 equally likely. What's the chance at least two share a birth month?`,ans:a,
  hints:['Try the opposite: everyone in a different month.','First person: any month. Second: 11 of 12 left. Keep going.',`All different: ${Array.from({length:k},(_,i)=>`${12-i}/12`).join(' × ')}.`],
  steps:[`All different: ${Array.from({length:k},(_,i)=>`${12-i}/12`).join(' × ')} = ${fs(all)}.`,`At least one shared month: 1 − ${fs(all)} = ${fs(a)}.`],
  follow:{q:`Same ${k} people. What's the chance at least one was born in January?`,ans:sub([1,1],pw([11,12],k)),steps:[`Nobody in January: (11/12)^${k}. So 1 − (11/12)^${k} = ${fs(sub([1,1],pw([11,12],k)))}.`]}}}});
F('heads',{lv:1,need:['combos'],ways:['count'],src:'GB §4.2 (combinations); JS "Counting"',vars:[[5,2],[6,3],[4,2]],make:([n,k])=>{const c=C(n,k);let al=0;for(let j=k;j<=n;j++)al+=C(n,j);
  return{t:'Exactly k heads',q:`Flip a fair coin ${n} times. What's the chance of exactly ${k} heads?`,ans:fr(c,2**n),
  hints:[`How many equally likely sequences are there?`,`${2**n} sequences. How many have exactly ${k} heads?`,`Choose which ${k} of the ${n} flips are heads: C(${n},${k}) = ${c}.`],
  steps:[`${n} flips give 2^${n} = ${2**n} equally likely sequences.`,`Sequences with ${k} heads: C(${n},${k}) = ${c}.`,`${c}/${2**n} = ${fs(fr(c,2**n))}.`],
  follow:{q:`What's the chance of at least ${k} heads?`,ans:fr(al,2**n),steps:[`Add C(${n},j) for j = ${k}…${n}: ${al}. So ${al}/${2**n} = ${fs(fr(al,2**n))}.`]}}}});
F('cards2',{lv:1,need:['counting'],ways:['count'],src:'GB §4.2–4.3; JS "Conditional Probability"',vars:[['rank'],['suit'],['colour']],make:([v])=>{
  const d={rank:{q:'are the same rank (two kings, say)',a:fr(3,51),h:'Whatever the first card is, how many cards of its rank are left among the 51?',s:'3 of the remaining 51 match its rank: 3/51 = 1/17.',fq:'What\'s the chance both are aces?',fa:fr(4*3,52*51),fs:'4/52 × 3/51 = 1/221.'},
    suit:{q:'are the same suit',a:fr(12,51),h:'Whatever the first card is, how many of its suit are left among the 51?',s:'12 of the remaining 51 share its suit: 12/51 = 4/17.',fq:'What\'s the chance both are hearts?',fa:fr(13*12,52*51),fs:'13/52 × 12/51 = 1/17.'},
    colour:{q:'are one red and one black',a:fr(26,51),h:'Whatever colour the first card is, how many of the other colour are left among 51?',s:'26 of the remaining 51 are the other colour: 26/51.',fq:'What\'s the chance both are red?',fa:fr(26*25,52*51),fs:'26/52 × 25/51 = 25/102.'}}[v];
  return{t:'Two cards',q:`Deal two cards from a shuffled 52-card deck. What's the chance they ${d.q}?`,ans:d.a,
  hints:['Don\'t worry about what the first card is. Focus on the second.',d.h,'Answer = (matching cards left) ÷ 51.'],steps:['The first card can be anything.',d.s],follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('evdie',{lv:1,need:['ev'],ways:['count'],src:'GB §4.5; JS "Expected Value"',vars:[['sq'],['even'],['max4']],make:([v])=>{
  const d={sq:{q:'pays £ the square of the number rolled (roll 3, get £9)',a:fr(91,6),s:'(1 + 4 + 9 + 16 + 25 + 36) ÷ 6 = 91/6 ≈ £15.17.'},
    even:{q:'pays £ double the roll if it\'s even, and nothing if it\'s odd',a:fr(4),s:'(0 + 4 + 0 + 8 + 0 + 12) ÷ 6 = 24/6 = £4.'},
    max4:{q:'pays £ the roll, but never less than £4',a:fr(9,2),s:'(4 + 4 + 4 + 4 + 5 + 6) ÷ 6 = 27/6 = £4.50.'}}[v];
  return{t:'A die game',q:`A game ${d.q}. What's it worth on average, in £?`,ans:d.a,hints:['List what each face pays.','Each face has chance 1/6.','Add the six payouts and divide by 6.'],steps:[d.s],
  follow:{q:'What\'s a fair price, in £, to play it 10 times?',ans:mul(d.a,[10,1]),steps:[`Ten plays: 10 × ${fs(d.a)} = ${fs(mul(d.a,[10,1]))}.`]}}}});
F('ants',{lv:1,need:['complement'],ways:['count','complement'],src:'GB Ch.2 / §4.2 (ants on a triangle idea)',vars:[[3],[4],[5]],make:([n])=>{const a=fr(2,2**n);const shape={3:'triangle',4:'square',5:'pentagon'}[n];
  return{t:'Ants on a '+shape,q:`One ant sits on each corner of a ${shape}. Each picks a direction along the edges at random and walks at the same speed. What's the chance no two ants bump into each other?`,ans:a,
  hints:['When can nobody bump into anyone?','Only if every ant goes the same way round.','There are 2 such patterns out of 2^'+n+'.'],
  steps:[`Each ant has 2 choices: 2^${n} = ${2**n} equally likely patterns.`,'No collision only if all go clockwise or all anticlockwise: 2 patterns.',`2/${2**n} = ${fs(a)}.`],
  follow:{q:'What\'s the chance at least two ants bump?',ans:sub([1,1],a),steps:[`1 − ${fs(a)} = ${fs(sub([1,1],a))}.`]}}}});
F('shake',{lv:1,need:['counting'],ways:['count','small'],src:'GB §4.2 (combinations); HOTS Ch.1 style',vars:[[6],[10],[24]],make:([n])=>({t:'Handshakes',q:`${n} people meet, and every pair shakes hands once. How many handshakes?`,ans:fr(n*(n-1)/2),
  hints:['Each person shakes how many hands?',`Each shakes ${n-1}. But ${n} × ${n-1} counts each handshake twice.`,`Divide by 2, or use C(${n},2).`],
  steps:[`Each of ${n} people shakes ${n-1} hands: ${n*(n-1)}.`,`Every handshake is counted twice: ${n*(n-1)} ÷ 2 = ${n*(n-1)/2}.`],
  follow:{q:`Now they're ${n/2} couples, and nobody shakes their own partner's hand. How many handshakes?`,ans:fr(n*(n-2)/2),steps:[`Take away the ${n/2} partner pairs: ${n*(n-1)/2} − ${n/2} = ${n*(n-2)/2}.`]}})});
F('socks',{lv:1,need:['counting'],ways:['logic'],src:'GB Ch.2 (pigeonhole)',vars:[['two'],['three'],['black']],make:([v])=>{
  const d={two:{q:'A drawer holds lots of black socks and lots of white socks. In the dark, how many must you take to be sure of a matching pair?',a:3,s:'Two socks could differ. A third must match one of them.',fq:'How many to be sure of two matching pairs?',fa:5,fs:'4 socks could be 3 of one colour and 1 of the other: only one pair. Any 5 socks give two pairs.'},
    three:{q:'A drawer holds lots of red, blue and green socks. In the dark, how many must you take to be sure of a matching pair?',a:4,s:'Three socks could all differ. The fourth must match one.',fq:'With four colours instead, how many?',fa:5,fs:'Four could all differ; the fifth must match.'},
    black:{q:'A drawer holds 10 black and 10 white socks. In the dark, how many must you take to be sure of two black socks?',a:12,s:'Worst case: all 10 whites first. Then 2 more must be black: 12.',fq:'How many to be sure of at least one of each colour?',fa:11,fs:'Worst case: all 10 of one colour first; the 11th is the other colour.'}}[v];
  return{t:'Socks in the dark',q:d.q,ans:fr(d.a),hints:['Think about the worst luck you could have.','How many could you take without succeeding?','One more than that guarantees it.'],steps:[d.s],follow:{q:d.fq,ans:fr(d.fa),steps:[d.fs]}}}});
F('lockers',{lv:1,need:['counting'],ways:['small'],src:'GB Ch.2 (100 lockers idea)',vars:[[50],[100],[200]],make:([n])=>{const s=Math.floor(Math.sqrt(n));let pr=0;for(let k=2;k<=n;k++){let p=true;for(let j=2;j*j<=k;j++)if(k%j===0){p=false;break}if(p)pr++}
  return{t:'Lockers',q:`${n} closed lockers in a row. Person 1 toggles every locker, person 2 every 2nd locker, person 3 every 3rd, and so on up to person ${n}. How many lockers are open at the end?`,ans:fr(s),
  hints:['Locker k is toggled once for each of its divisors.','A locker ends open if it\'s toggled an odd number of times.','Which numbers have an odd number of divisors?'],
  steps:['Locker k is toggled once per divisor of k.','Divisors come in pairs (d, k/d), except when d = k/d, which only happens for perfect squares.',`So only squares stay open: 1, 4, 9, …, up to ${s*s}. That's ${s}.`],
  follow:{q:`How many lockers are toggled exactly twice?`,ans:fr(pr),steps:[`Exactly two divisors means prime. There are ${pr} primes up to ${n}.`]}}}});
F('clock',{lv:1,need:['counting'],ways:['logic'],src:'HOTS Ch.1 (clock-hand questions)',vars:[[3,15],[9,20],[2,30]],make:([h,m])=>{const raw=Math.abs(30*h-5.5*m),a=Math.min(raw,360-raw);
  return{t:'Clock hands',q:`What's the smaller angle, in degrees, between the hour and minute hands at ${h}:${String(m).padStart(2,'0')}?`,ans:fr(Math.round(a*2),2),
  hints:['The minute hand moves 6° per minute.','The hour hand moves 30° per hour, plus 0.5° per minute.',`Minute hand: ${6*m}°. Hour hand: ${30*h} + ${0.5*m} = ${30*h+0.5*m}°.`],
  steps:[`Minute hand: ${m} × 6 = ${6*m}°.`,`Hour hand: ${h} × 30 + ${m} × 0.5 = ${30*h+0.5*m}°.`,`Difference: ${raw}°${raw>180?`, so the smaller angle is ${a}°`:''}.`],
  follow:{q:'After 12:00, how many minutes until the hands next line up exactly?',ans:fr(720,11),steps:['The minute hand gains 5.5° per minute on the hour hand.','It must gain 360°: 360 ÷ 5.5 = 720/11 ≈ 65.45 minutes.']}}}});
F('zeros',{lv:1,need:['counting'],ways:['count'],src:'GB Ch.2 / HOTS Ch.1 (number tricks)',vars:[[50],[100],[200]],make:([n])=>{const z=k=>{let s=0;for(let p=5;p<=k;p*=5)s+=Math.floor(k/p);return s};
  return{t:'Trailing zeros',q:`How many zeros does ${n}! end with?`,ans:fr(z(n)),hints:['Each trailing zero needs a factor of 10 = 2 × 5.','There are always more 2s than 5s. Count the 5s.',`Count multiples of 5, then add the extra 5 from multiples of 25${n>=125?', and of 125':''}.`],
  steps:[`Multiples of 5 up to ${n}: ${Math.floor(n/5)}.`,`Multiples of 25 give one more each: ${Math.floor(n/25)}.`+(n>=125?` Multiples of 125: ${Math.floor(n/125)}.`:''),`Total: ${z(n)}.`],
  follow:{q:'How many zeros does 1000! end with?',ans:fr(z(1000)),steps:['200 + 40 + 8 + 1 = 249.']}}}});
F('digit',{lv:1,need:['counting'],ways:['small'],src:'HOTS Ch.1 (last-digit questions)',vars:[[7,2026],[3,100],[2,50]],make:([b,e])=>{const cyc=[];let x=b%10;for(let i=0;i<4;i++){cyc.push(x);x=x*b%10}const ld=k=>cyc[(k-1)%4];
  return{t:'Last digit',q:`What's the last digit of ${b}^${e}?`,ans:fr(ld(e)),hints:['Write out the last digits of the first few powers.',`Last digits of ${b}^1, ${b}^2, …: ${cyc.join(', ')}, then it repeats.`,`The cycle has length 4. Where does ${e} land?`],
  steps:[`Last digits cycle: ${cyc.join(', ')} (length 4).`,`${e} leaves remainder ${e%4} when divided by 4, so it's position ${(e-1)%4+1} in the cycle: ${ld(e)}.`],
  follow:{q:`And the last digit of ${b}^${e+1}?`,ans:fr(ld(e+1)),steps:[`One step further round the cycle: ${ld(e+1)}.`]}}}});
F('divis',{lv:1,need:['counting'],ways:['count'],src:'GB §4.2 (inclusion–exclusion)',vars:[[100,3,5],[100,2,3],[60,4,6]],make:([n,a,b])=>{const l=a*b/gcd(a,b),c=Math.floor(n/a)+Math.floor(n/b)-Math.floor(n/l);
  return{t:'Divisible by either',q:`Pick a whole number from 1 to ${n} at random. What's the chance it's divisible by ${a} or by ${b}?`,ans:fr(c,n),
  hints:[`Count multiples of ${a}, and multiples of ${b}.`,'Some numbers are counted twice. Which ones?',`Numbers divisible by both are multiples of ${l}. Subtract them once.`],
  steps:[`Multiples of ${a}: ${Math.floor(n/a)}. Multiples of ${b}: ${Math.floor(n/b)}.`,`Both (multiples of ${l}): ${Math.floor(n/l)}.`,`${Math.floor(n/a)} + ${Math.floor(n/b)} − ${Math.floor(n/l)} = ${c}, so ${fs(fr(c,n))}.`],
  follow:{q:'What\'s the chance it\'s divisible by neither?',ans:fr(n-c,n),steps:[`1 − ${fs(fr(c,n))} = ${fs(fr(n-c,n))}.`]}}}});
F('duel',{lv:1,need:['counting'],ways:['symmetry','count'],src:'GB §4.2; JS "Counting"',vars:[['higher'],['tie'],['two']],make:([v])=>{
  const d={higher:{q:'your roll is higher than mine',a:fr(15,36),h:'Ties happen 6 times in 36. The rest split evenly.',s:'Ties: 6 of 36. By symmetry the other 30 split 15–15. So 15/36 = 5/12.',fq:'Given that it\'s not a tie, what\'s the chance yours is higher?',fa:fr(1,2),fs:'Symmetry: 1/2.'},
    tie:{q:'we roll the same number',a:fr(1,6),h:'Whatever I roll, what chance do you match it?',s:'Whatever I roll, you match it with chance 1/6.',fq:'With three people rolling, what\'s the chance all three match?',fa:fr(1,36),fs:'Second matches the first (1/6), third too (1/6): 1/36.'},
    two:{q:'your roll beats mine by at least 2',a:fr(dice2((a,b)=>a-b>=2),36),h:'Count by the gap: a gap of 2, 3, 4 or 5.',s:'Gap 2: 4 ways, 3: 3, 4: 2, 5: 1. Total 10, so 10/36 = 5/18.',fq:'What\'s the chance our rolls differ by exactly 1?',fa:fr(dice2((a,b)=>Math.abs(a-b)===1),36),fs:'5 ways each direction: 10/36 = 5/18.'}}[v];
  return{t:'Dice duel',q:`You and I each roll a fair die. What's the chance ${d.q}?`,ans:d.a,hints:['There are 36 equally likely pairs.',d.h,'Count, then divide by 36.'],steps:[d.s],follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('dprop',{lv:1,need:['counting'],ways:['count','complement'],src:'GB §4.2',vars:[['prime'],['prodeven'],['sumeven']],make:([v])=>{const isP=x=>[2,3,5,7,11].includes(x);
  const d={prime:{q:'the total is a prime number',a:fr(dice2((a,b)=>isP(a+b)),36),s:'Totals 2, 3, 5, 7, 11 come up 1 + 2 + 4 + 6 + 2 = 15 ways: 15/36 = 5/12.',fq:'What\'s the chance the total is a multiple of 3?',fa:fr(dice2((a,b)=>(a+b)%3===0),36),fs:'Totals 3, 6, 9, 12: 2 + 5 + 4 + 1 = 12 ways: 1/3.'},
    prodeven:{q:'the product is even',a:fr(dice2((a,b)=>a*b%2===0),36),s:'Odd only if both dice are odd: 1/2 × 1/2 = 1/4. So even: 3/4.',fq:'What\'s the chance the product is a multiple of 3?',fa:fr(dice2((a,b)=>a*b%3===0),36),fs:'Not a multiple only if neither die is 3 or 6: (4/6)² = 4/9. So 5/9.'},
    sumeven:{q:'the total is even',a:fr(dice2((a,b)=>(a+b)%2===0),36),s:'Whatever the first die shows, the second must match its parity: chance 1/2.',fq:'What\'s the chance both dice are even?',fa:fr(dice2((a,b)=>a%2===0&&b%2===0),36),fs:'1/2 × 1/2 = 1/4.'}}[v];
  return{t:'Dice properties',q:`Roll two fair dice. What's the chance ${d.q}?`,ans:d.a,hints:['36 equally likely pairs.','Is it easier to count the event or its opposite?','Count and divide by 36.'],steps:[d.s],follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('either',{lv:1,need:['indep'],ways:['complement'],src:'GB §4.3 (independence); JS "Independence"',vars:[[[1,2],[1,3]],[[1,4],[1,5]],[[2,3],[3,4]]],make:([p,q])=>{const a=sub([1,1],mul(sub([1,1],p),sub([1,1],q))),one=add(mul(p,sub([1,1],q)),mul(q,sub([1,1],p)));
  return{t:'Rain at the weekend',q:`Chance of rain is ${fs(p)} on Saturday and ${fs(q)} on Sunday, independently. What's the chance it rains at least one day?`,ans:a,
  hints:['Adding gives too much: rain on both days is counted twice.','Try the opposite: dry both days.',`Dry both days: (1 − ${fs(p)}) × (1 − ${fs(q)}).`],
  steps:[`Dry both days: ${fs(sub([1,1],p))} × ${fs(sub([1,1],q))} = ${fs(mul(sub([1,1],p),sub([1,1],q)))}.`,`Rain at least once: 1 − that = ${fs(a)}.`],
  follow:{q:'What\'s the chance it rains on exactly one of the two days?',ans:one,steps:[`Sat only + Sun only: ${fs(p)} × ${fs(sub([1,1],q))} + ${fs(q)} × ${fs(sub([1,1],p))} = ${fs(one)}.`]}}}});
F('urn',{lv:1,need:['bayes'],ways:['bayes'],src:'GB §4.3 (Bayes); JS "Conditional Probability"',vars:[[3,1,1,3],[2,2,1,3],[4,1,1,4]],make:([ra,ba,rb,bb])=>{const pa=fr(ra,ra+ba),pb=fr(rb,rb+bb),a=div(pa,add(pa,pb)),nx=add(mul(a,pa),mul(sub([1,1],a),pb));
  return{t:'Which urn?',q:`Urn A has ${ra} red and ${ba} blue balls. Urn B has ${rb} red and ${bb} blue. I pick an urn at random and draw a red ball. What's the chance it came from urn A?`,ans:a,
  hints:['Before the draw, each urn has chance 1/2.',`Chance of red: ${fs(pa)} from A, ${fs(pb)} from B.`,`P(A | red) = (½ × ${fs(pa)}) ÷ (½ × ${fs(pa)} + ½ × ${fs(pb)}).`],
  steps:[`Red from A: ½ × ${fs(pa)}. Red from B: ½ × ${fs(pb)}.`,`P(A | red) = ${fs(pa)} ÷ (${fs(pa)} + ${fs(pb)}) = ${fs(a)}.`],
  follow:{q:'I put the ball back and draw again from the same urn. What\'s the chance it\'s red?',ans:nx,steps:[`${fs(a)} × ${fs(pa)} + ${fs(sub([1,1],a))} × ${fs(pb)} = ${fs(nx)}.`]}}}});
F('twocoin',{lv:1,need:['bayes'],ways:['bayes'],src:'GB §4.3 (Bayes: the two-headed coin)',vars:[[1],[2],[3]],make:([k])=>{const a=fr(2**k,2**k+1),nx=fr(2**(k+1)+1,2**(k+1)+2);
  return{t:'Two-headed coin',q:`A bag holds a fair coin and a coin with heads on both sides. You pick one at random and flip it ${k===1?'once':k+' times'}: ${k===1?'heads':'heads every time'}. What's the chance it's the two-headed coin?`,ans:a,
  hints:['Start at 1/2 each.',`Chance of ${k} head${k>1?'s':''}: 1 for the two-headed coin, (1/2)^${k} for the fair one.`,`P(two-headed | heads) = 1 ÷ (1 + (1/2)^${k}).`],
  steps:[`Two-headed: ½ × 1. Fair: ½ × (1/2)^${k} = ½ × 1/${2**k}.`,`So 1 ÷ (1 + 1/${2**k}) = ${fs(a)}.`],
  follow:{q:'You flip the same coin once more. What\'s the chance of heads?',ans:nx,steps:[`${fs(a)} × 1 + ${fs(sub([1,1],a))} × ½ = ${fs(nx)}.`]}}}});
F('condev',{lv:1,need:['conditional'],ways:['count'],src:'JS "Conditional Probability" (expected value given a condition); GB §4.5',vars:[[4],[3],[5]],make:([m])=>{const vals=[];for(let x=m;x<=6;x++)vals.push(x);const a=fr(vals.reduce((s,x)=>s+x,0),vals.length);
  return{t:'Given it\'s high',q:`You roll a fair die and I tell you it's at least ${m}. What's its expected value?`,ans:a,hints:['Which faces are still possible?',`Only ${vals.join(', ')} remain, all equally likely.`,'Average them.'],
  steps:[`Given at least ${m}, the faces ${vals.join(', ')} are equally likely.`,`Average: (${vals.join(' + ')}) ÷ ${vals.length} = ${fs(a)}.`],
  follow:{q:'What if instead I tell you it\'s odd?',ans:fr(3),steps:['1, 3, 5 equally likely: average 3.']}}}});
F('wait',{lv:1,need:['waiting'],ways:['first'],src:'GB §4.4 (geometric distribution); GB §5.3',vars:[[[1,2]],[[1,3]],[[1,6]]],make:([p])=>{const a=fr(p[1],p[0]);
  return{t:'Waiting for a success',q:`Each try succeeds with chance ${fs(p)}, independently. On average, how many tries until the first success, counting that one?`,ans:a,
  hints:['Call the answer E. Look at the first try.',`With chance ${fs(p)} you're done in 1. Otherwise you've used 1 try and you're back to the start.`,`E = 1 + (1 − ${fs(p)}) × E. Solve for E.`],
  steps:[`E = 1 + ${fs(sub([1,1],p))} × E.`,`So ${fs(p)} × E = 1, giving E = ${fs(a)}.`],
  follow:{q:'On average, how many failures before the first success?',ans:sub(a,[1,1]),steps:[`All tries minus the success: ${fs(a)} − 1 = ${fs(sub(a,[1,1]))}.`]}}}});
F('snail',{lv:1,need:['counting'],ways:['small','logic'],src:'HOTS Ch.1 style',vars:[[10,3,2],[20,5,3],[30,4,3]],make:([H,u,d])=>{const days=Math.ceil((H-u)/(u-d))+1;
  return{t:'Snail in a well',q:`A snail is at the bottom of a ${H} m well. Each day it climbs ${u} m; each night it slides back ${d} m. On which day does it get out?`,ans:fr(days),
  hints:['Careful: once it reaches the top in the day, it doesn\'t slide back.','Net progress is '+(u-d)+' m per full day and night.',`It escapes the day it starts within ${u} m of the top.`],
  steps:[`It needs to start a day at ${H-u} m or higher.`,`At ${u-d} m per full day, that takes ${Math.ceil((H-u)/(u-d))} days.`,`It climbs out on day ${days}.`],
  follow:{q:'In total, how many metres does it climb (count only the climbing)?',ans:fr(days*u),steps:[`${days} days × ${u} m = ${days*u} m.`]}}}});
F('logicmc',{lv:1,need:['counting'],ways:['logic'],src:'GB Ch.2 (brain teasers); HOTS Ch.1',vars:[['fuse'],['bulbs'],['coins'],['guards']],make:([v])=>{
  const d={fuse:{t:'Two fuses',q:'You have two fuses. Each takes exactly 60 minutes to burn, but unevenly. How do you measure 45 minutes?',o:['Light fuse A at both ends and B at one end; when A finishes, light B\'s other end','Light both at one end; stop when half of A is gone','Cut each fuse in half and light the pieces','It can\'t be done'],
      s:['A lit at both ends finishes in 30 minutes, however uneven.','B has 30 minutes of burning left. Lighting its other end halves that to 15.','30 + 15 = 45.'],fq:'With one such fuse, can you measure 30 minutes?',fo:['Yes: light both ends','No: it burns unevenly','Only if it burns evenly'],fs:'Both ends burning meet after exactly 30 minutes.'},
    bulbs:{t:'Three switches',q:'Three switches downstairs control three bulbs upstairs. You may go upstairs once. How can you tell which switch is which?',o:['Turn one on for a few minutes, turn it off, turn another on, then go up and feel the bulbs','Flip all three on and off quickly','Go up with all off and guess','It can\'t be done with one trip'],
      s:['On bulb: the switch left on.','Off but warm: the one you turned on then off.','Off and cold: the one you never touched.'],fq:'Could the same trick handle four switches and four bulbs in one trip?',fo:['Yes: use on/off and warm/cold together','No: only three states exist','Only with a thermometer'],fs:'Switch on A and B, wait, then switch B off and C on. Upstairs: on and warm = A, off and warm = B, on and cold = C, off and cold = D.'},
    coins:{t:'Coins in the dark',q:'100 coins lie on a table, exactly 10 heads up. Blindfolded, you must split them into two piles with the same number of heads. How?',o:['Take any 10 coins as one pile and flip all of them','Take 50 coins each and flip one pile','Feel which ones are heads','It\'s impossible blindfolded'],
      s:['Say your 10-coin pile has k heads, so 10 − k tails.','The other pile has 10 − k heads.','Flip your pile: it now has 10 − k heads. They match.'],fq:'What if exactly 20 of the coins were heads up?',fo:['Take any 20 and flip them all','Take any 10 and flip them','Take 50 and flip them'],fs:'Same trick: the pile size equals the number of heads.'},
    guards:{t:'Two guards',q:'Two doors: one to freedom, one not. One guard always lies, one always tells the truth, and you don\'t know which is which. You get one question to one guard. What do you ask?',o:['"Which door would the other guard say leads out?", then take the other door','"Are you the liar?"','"Which door leads out?", then take it','"What is 1 + 1?"'],
      s:['If you ask the truth-teller, he truthfully reports the liar\'s wrong door.','If you ask the liar, he lies about the truth-teller\'s right door, so he also points to the wrong one.','Either way you get the wrong door, so take the other.'],fq:'If you asked the truthful guard "Which door leads out?", which door would he point to?',fo:['The right one','The wrong one','He would refuse'],fs:'He tells the truth: the right one.'}}[v];
  return{t:d.t,q:d.q,mc:d.o,ans:0,hints:['What can you control or observe besides the obvious?','Look for a second piece of information you can create.','Check each option against the worst case.'],steps:d.s,follow:{q:d.fq,mc:d.fo,ans:0,steps:[d.fs]}}}});

/* ---------------- level 2 ---------------- */
F('grid',{lv:2,need:['combos'],ways:['count'],src:'GB §4.2 (combinations)',vars:[[3,3],[4,4],[3,5]],make:([m,n])=>{const a=C(m+n,m),f=2*C(m+n-2,m-1);
  return{t:'Grid paths',q:`On a grid, you walk from the bottom-left corner to a point ${m} blocks right and ${n} blocks up, moving only right or up. How many shortest routes are there?`,ans:fr(a),
  hints:['Every route has the same number of moves. How many?',`${m+n} moves: ${m} rights and ${n} ups.`,`Choose which ${m} of the ${m+n} moves are "right": C(${m+n},${m}).`],
  steps:[`Every route is ${m+n} moves, ${m} of them right.`,`Choose the positions of the rights: C(${m+n},${m}) = ${a}.`],
  follow:{q:'How many of those routes pass through the point 1 right and 1 up from the start?',ans:fr(f),steps:[`2 ways to get there, then C(${m+n-2},${m-1}) = ${C(m+n-2,m-1)} ways on: ${f}.`]}}}});
F('committee',{lv:2,need:['combos'],ways:['count'],src:'GB §4.2',vars:[['chair'],['roles'],['teams']],make:([v])=>{
  const d={chair:{q:'From 8 people, how many ways to form a 3-person committee with one of the 3 as chair?',a:8*C(7,2),s:['Pick the chair: 8 ways.','Pick 2 others from 7: C(7,2) = 21.','8 × 21 = 168.'],fq:'How many plain 3-person committees (no chair) include one particular person?',fa:C(7,2),fs:'Choose the other 2 from 7: 21.'},
    roles:{q:'From 10 people, how many ways to choose a president and a vice-president (different people)?',a:90,s:['President: 10 choices. Vice-president: 9.','10 × 9 = 90.'],fq:'How many of those have one particular person in one of the two roles?',fa:18,fs:'They\'re president (9 choices of VP) or VP (9 choices of president): 18.'},
    teams:{q:'In how many ways can 6 people split into two teams of 3 (the teams have no names)?',a:10,s:['Choose 3 for "a team": C(6,3) = 20.','Each split is counted twice (team and its complement): 20 ÷ 2 = 10.'],fq:'Two named captains must be on different teams. How many splits now?',fa:C(4,2),fs:'Choose 2 of the other 4 to join the first captain: C(4,2) = 6.'}}[v];
  return{t:'Choosing people',q:d.q,ans:fr(d.a),hints:['Does order matter here?','Build it in stages and multiply.','Watch for counting the same thing twice.'],steps:d.s,follow:{q:d.fq,ans:fr(d.fa),steps:[d.fs]}}}});
F('anagram',{lv:2,need:['combos'],ways:['count'],src:'GB §4.2 (permutations with repeats)',vars:[['LETTER'],['BANANA'],['LEVEL']],make:([w])=>{const cnt={};for(const c of w)cnt[c]=(cnt[c]||0)+1;const den=Object.values(cnt).reduce((a,k)=>a*fact(k),1),a=fact(w.length)/den;
  const fq={LETTER:['the two E\'s stay next to each other',60,'Glue EE into one tile: L, T, T, R, EE. 5!/2! = 60.'],BANANA:['all three A\'s stay together',12,'Glue AAA into one tile: B, N, N, AAA. 4!/2! = 12.'],LEVEL:['the two E\'s stay next to each other',12,'Glue EE: L, V, L, EE. 4!/2! = 12.']}[w];
  return{t:'Rearranging letters',q:`How many different arrangements are there of the letters in ${w}?`,ans:fr(a),hints:['If all letters were different, it would be '+w.length+'!.','Swapping two identical letters gives the same word.',`Divide by the factorial of each letter's count.`],
  steps:[`${w.length}! = ${fact(w.length)} if all were different.`,`Repeats: ${Object.entries(cnt).filter(([,k])=>k>1).map(([c,k])=>`${c} ×${k}`).join(', ')}. Divide by ${den}.`,`${fact(w.length)} ÷ ${den} = ${a}.`],
  follow:{q:`How many arrangements if ${fq[0]}?`,ans:fr(fq[1]),steps:[fq[2]]}}}});
F('hats',{lv:2,need:['complement'],ways:['complement','small'],src:'GB §4.2 (inclusion–exclusion, derangements)',vars:[[4],[5],[6]],make:([n])=>{let D=[1,0];for(let k=2;k<=n;k++)D[k]=(k-1)*(D[k-1]+D[k-2]);const a=fr(D[n],fact(n));
  return{t:'Hat check',q:`${n} people leave their hats and get them back at random. What's the chance nobody gets their own hat?`,ans:a,
  hints:['Count the arrangements where nobody gets theirs (derangements).','For small n: D(1) = 0, D(2) = 1, D(3) = 2.','D(n) = (n − 1) × (D(n−1) + D(n−2)).'],
  steps:[`Derangements: D(2) = 1, D(3) = 2, D(4) = 9${n>=5?', D(5) = 44':''}${n>=6?', D(6) = 265':''}.`,`Chance: ${D[n]}/${fact(n)} = ${fs(a)}.`],
  follow:{q:'On average, how many people get their own hat back?',ans:fr(1),steps:[`Each person gets theirs with chance 1/${n}; add over ${n} people: 1.`]}}}});
F('fixed',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5 (linearity of expectation)',vars:[[5],[10],[100]],make:([n])=>({t:'Own seats',q:`${n} people sit at random in ${n} labelled seats, one each. On average, how many end up in their own seat?`,ans:fr(1),
  hints:['Don\'t try to find the whole distribution.','For each person, what\'s the chance they\'re in their own seat?','Add those chances up.'],steps:[`Each person is in their own seat with chance 1/${n}.`,`Expected total = ${n} × 1/${n} = 1, whatever n is.`],
  follow:{q:'What\'s the chance one particular person is in their own seat?',ans:fr(1,n),steps:[`1/${n}.`]}})});
F('faces',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5 (indicators)',vars:[[2],[3],[4]],make:([n])=>{const miss=pw([5,6],n),a=mul([6,1],sub([1,1],miss));
  return{t:'Different faces',q:`Roll a fair die ${n} times. On average, how many different faces show up?`,ans:a,
  hints:['Use one indicator per face: did it show up at least once?','A given face is missed with chance (5/6)^'+n+'.',`Expected count = 6 × (1 − (5/6)^${n}).`],
  steps:[`Face k shows at least once with chance 1 − (5/6)^${n} = ${fs(sub([1,1],miss))}.`,`Add over 6 faces: ${fs(a)} ≈ ${(a[0]/a[1]).toFixed(2)}.`],
  follow:{q:'On average, how many faces never show up?',ans:mul([6,1],miss),steps:[`6 × (5/6)^${n} = ${fs(mul([6,1],miss))}.`]}}}});
F('boxes',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5',vars:[[3],[4],[5]],make:([n])=>{const a=mul([n,1],pw([n-1,n],n)),f=fr(fact(n),n**n);
  return{t:'Empty boxes',q:`Drop ${n} balls into ${n} boxes, each ball into a random box. On average, how many boxes stay empty?`,ans:a,
  hints:['One indicator per box: is it empty?',`A box is empty if all ${n} balls miss it.`,`Each ball misses it with chance ${n-1}/${n}.`],
  steps:[`A given box is empty with chance (${n-1}/${n})^${n}.`,`Times ${n} boxes: ${fs(a)}.`],
  follow:{q:'What\'s the chance no box is empty?',ans:f,steps:[`Every ball in a different box: ${n}!/${n}^${n} = ${fs(f)}.`]}}}});
F('deckpairs',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5',vars:[['colour'],['suit'],['aces']],make:([v])=>{
  const d={colour:{q:'two neighbouring cards are the same colour',a:fr(25),s:'Each of the 51 neighbouring pairs matches in colour with chance 25/51. 51 × 25/51 = 25.'},
    suit:{q:'two neighbouring cards are the same suit',a:fr(12),s:'Each pair matches in suit with chance 12/51. 51 × 12/51 = 12.'},
    aces:{q:'two neighbouring cards are both aces',a:fr(3,13),s:'Each pair is two aces with chance (4/52)(3/51). 51 × 12/(52 × 51) = 12/52 = 3/13.'}}[v];
  return{t:'Neighbours in a deck',q:`Shuffle a 52-card deck and lay it in a row. On average, how many times do ${d.q}?`,ans:d.a,hints:['There are 51 neighbouring pairs.','Find the chance one pair has the property.','Multiply by 51.'],steps:[d.s],
  follow:{q:'On average, how many neighbouring pairs are the same rank?',ans:fr(3),steps:['Each pair matches rank with chance 3/51. 51 × 3/51 = 3.']}}}});
F('runs',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5',vars:[[10],[20],[5]],make:([n])=>({t:'Runs of flips',q:`Flip a fair coin ${n} times. A run is a maximal block of the same face (HHTHH has 3 runs). On average, how many runs?`,ans:fr(n+1,2),
  hints:['A new run starts at flip 1, and at every flip that differs from the one before.',`Each of the ${n-1} later flips differs from its neighbour with chance 1/2.`,`1 + (${n-1}) × ½.`],steps:['Runs = 1 + number of changes.',`Expected changes: ${n-1} × ½. So 1 + ${fs(fr(n-1,2))} = ${fs(fr(n+1,2))}.`],
  follow:{q:'On average, how many times do two heads appear side by side (HHH counts twice)?',ans:fr(n-1,4),steps:[`${n-1} neighbouring pairs, each HH with chance ¼: ${fs(fr(n-1,4))}.`]}})});
F('invers',{lv:2,need:['linearity'],ways:['linear','symmetry'],src:'GB §4.5',vars:[[4],[5],[10]],make:([n])=>({t:'Out of order',q:`Shuffle the numbers 1 to ${n}. A pair of positions is "out of order" if the bigger number comes first. On average, how many out-of-order pairs?`,ans:fr(n*(n-1),4),
  hints:['How many pairs of positions are there?',`C(${n},2) = ${C(n,2)} pairs.`,'Each pair is out of order with chance ½, by symmetry.'],steps:[`${C(n,2)} pairs, each out of order with chance ½.`,`${C(n,2)} × ½ = ${fs(fr(n*(n-1),4))}.`],
  follow:{q:'On average, how many places where a number is bigger than the very next one?',ans:fr(n-1,2),steps:[`${n-1} neighbouring pairs × ½ = ${fs(fr(n-1,2))}.`]}})});
F('adjacent',{lv:2,need:['counting'],ways:['count','symmetry'],src:'GB §4.2',vars:[[5],[10],[20]],make:([n])=>({t:'Side by side',q:`${n} people line up in a random order. What's the chance Ann and Bob end up next to each other?`,ans:fr(2,n),
  hints:['Glue Ann and Bob together into one block.',`The block and ${n-2} others: ${n-1}! orders, times 2 for AB or BA.`,`Divide by ${n}!.`],steps:[`Glued: 2 × ${n-1}! arrangements out of ${n}!.`,`2 × ${n-1}! / ${n}! = 2/${n}${n%2===0?` = ${fs(fr(2,n))}`:''}.`],
  follow:{q:'What if they sit at random around a round table instead?',ans:fr(2,n-1),steps:[`Fix Ann's seat. Bob has ${n-1} seats, 2 of them next to Ann: ${fs(fr(2,n-1))}.`]}})});
F('couples',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5',vars:[[3],[5]],make:([n])=>({t:'Couples at dinner',q:`${n} couples sit at random around a round table with ${2*n} seats. On average, how many couples sit next to each other?`,ans:fr(2*n,2*n-1),
  hints:['One indicator per couple.','Fix one partner\'s seat. How many seats can the other take, and how many are next door?',`Chance 2/${2*n-1} per couple.`],steps:[`Each couple sits together with chance 2/${2*n-1}.`,`${n} × 2/${2*n-1} = ${fs(fr(2*n,2*n-1))}.`],
  follow:{q:'What\'s the chance one particular couple sits together?',ans:fr(2,2*n-1),steps:[`2/${2*n-1}.`]}})});
F('kids',{lv:2,need:['conditional'],ways:['count'],src:'GB §4.3 (conditional probability)',vars:[['atleast'],['older']],make:([v])=>{
  const d={atleast:{q:'A family has two children. You learn at least one is a boy. What\'s the chance both are boys?',a:fr(1,3),s:['Equally likely: BB, BG, GB, GG.','"At least one boy" rules out GG, leaving 3.','Only BB has two boys: 1/3.']},
    older:{q:'A family has two children. You learn the older one is a boy. What\'s the chance both are boys?',a:fr(1,2),s:['Older is a boy leaves BB and BG.','The younger is a boy half the time: 1/2.']}}[v];
  return{t:'Two children',q:d.q,ans:d.a,hints:['Write out the four equally likely families: older first.','Cross out the ones the information rules out.','Count what\'s left.'],steps:d.s,
  follow:{q:'Three children, at least one is a boy. What\'s the chance all three are boys?',ans:fr(1,7),steps:['8 families, GGG ruled out: 7 left, 1 is BBB.']}}}});
F('boxcards',{lv:2,need:['conditional'],ways:['count'],src:'GB §4.3 (conditional probability)',vars:[['three'],['four']],make:([v])=>{
  const d={three:{q:'Three cards: one red on both sides, one blue on both sides, one red on one side and blue on the other. I pick one at random and show you a red side. What\'s the chance the other side is red?',a:fr(2,3),s:['There are 3 red faces you could be looking at.','2 of them belong to the red-red card.','So 2/3, not 1/2.'],fq:'If the side you see is blue instead, what\'s the chance the other side is blue?',fa:fr(2,3),fs:'Same by symmetry: 2/3.'},
    four:{q:'Four cards: two red on both sides, one blue on both sides, one red/blue. I pick one at random and show you a red side. What\'s the chance the other side is red?',a:fr(4,5),s:['Red faces: 2 + 2 + 1 = 5.','4 of them belong to red-red cards: 4/5.'],fq:'If you see a blue side, what\'s the chance the other side is blue?',fa:fr(2,3),fs:'Blue faces: 2 on blue-blue, 1 on red/blue: 2/3.'}}[v];
  return{t:'Coloured cards',q:d.q,ans:d.a,hints:['Count faces, not cards.','Each face is equally likely to be the one you see.','Of the red faces, how many have red on the back?'],steps:d.s,follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('monty',{lv:2,need:['conditional'],ways:['count','bayes'],src:'GB §4.3 (Monty Hall)',vars:[[3],[4],[5]],make:([n])=>{const a=fr(n-1,n*(n-2));
  return{t:'Game show doors',q:`${n} doors, a prize behind one. You pick a door. The host, who knows where the prize is, opens one other door with nothing behind it. You switch to one of the other closed doors at random. What's your chance of winning?`,ans:a,
  hints:['How often was your first pick wrong?',`Wrong with chance ${n-1}/${n}. Then the prize is behind one of the other closed doors.`,`After the host opens one, ${n-2} other doors are closed. You pick one of them at random.`],
  steps:[`Your first pick is wrong with chance ${n-1}/${n}.`,`Then the prize is behind one of the ${n-2} doors you might switch to: chance 1/${n-2}.`,`${n-1}/${n} × 1/${n-2} = ${fs(a)}.`],
  follow:{q:'What\'s your chance if you stay with your first door?',ans:fr(1,n),steps:[`The host's choice doesn't change your door: 1/${n}.`]}}}});
F('test',{lv:2,need:['bayes'],ways:['bayes'],src:'GB §4.3 (Bayes); JS "Conditional Probability"',vars:[[[1,100],[9,10],[1,10]],[[1,50],[1,1],[1,20]],[[1,10],[4,5],[1,5]]],make:([p,s,f])=>{const tp=mul(p,s),fp=mul(sub([1,1],p),f),a=div(tp,add(tp,fp));
  const t2=mul(p,s,s),f2=mul(sub([1,1],p),f,f),b=div(t2,add(t2,f2));
  return{t:'A positive test',q:`${fs(p)} of people have a condition. The test catches it ${s[0]===s[1]?'every time':fs(s)+' of the time'} when someone has it, and wrongly says "positive" for ${fs(f)} of people who don't. You test positive. What's the chance you have it?`,ans:a,
  hints:['Imagine 1,000 people.',`True positives: ${fs(p)} × ${fs(s)}. False positives: ${fs(sub([1,1],p))} × ${fs(f)}.`,'Answer = true positives ÷ all positives.'],
  steps:[`True positive: ${fs(p)} × ${fs(s)} = ${fs(tp)}.`,`False positive: ${fs(sub([1,1],p))} × ${fs(f)} = ${fs(fp)}.`,`${fs(tp)} ÷ (${fs(tp)} + ${fs(fp)}) = ${fs(a)}.`],
  follow:{q:'You take a second, independent test and it\'s positive too. Now what\'s the chance?',ans:b,steps:[`Square the test chances: ${fs(t2)} vs ${fs(f2)}. ${fs(t2)} ÷ (${fs(t2)} + ${fs(f2)}) = ${fs(b)}.`]}}}});
F('dicegiven',{lv:2,need:['conditional'],ways:['count'],src:'GB §4.3',vars:[['sum8'],['six'],['sum7']],make:([v])=>{
  const d={sum8:{q:'Two dice total 8. What\'s the chance one of them shows a 3?',a:fr(dice2((a,b)=>a+b===8&&(a===3||b===3)),dice2((a,b)=>a+b===8)),s:'Total 8: (2,6), (3,5), (4,4), (5,3), (6,2). Two have a 3: 2/5.',fq:'At least one die shows a 3. What\'s the chance the total is 8?',fa:fr(dice2((a,b)=>a+b===8&&(a===3||b===3)),dice2((a,b)=>a===3||b===3)),fs:'11 pairs have a 3; (3,5) and (5,3) total 8: 2/11.'},
    six:{q:'At least one of two dice shows a 6. What\'s the chance both do?',a:fr(1,11),s:'11 pairs have at least one 6. Only (6,6) has two: 1/11.',fq:'Same information. What\'s the chance the total is at least 10?',fa:fr(dice2((a,b)=>(a===6||b===6)&&a+b>=10),11),fs:'(6,4), (4,6), (6,5), (5,6), (6,6): 5/11.'},
    sum7:{q:'Two dice total 7. What\'s the chance one of them shows a 1?',a:fr(2,6),s:'Total 7: 6 pairs. (1,6) and (6,1) include a 1: 2/6 = 1/3.',fq:'Two dice total 8. What\'s the chance it\'s a double?',fa:fr(1,5),fs:'Only (4,4) out of 5: 1/5.'}}[v];
  return{t:'Dice, given a clue',q:d.q,ans:d.a,hints:['List the pairs that fit the clue.','Each of them is equally likely.','Count the ones that also satisfy the question.'],steps:[d.s],follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('meet',{lv:2,need:['orderstat'],ways:['geometry'],src:'GB §4.4 (two uniforms on a square: the meeting problem)',vars:[[10],[15],[20]],make:([m])=>{const a=sub([1,1],pw(fr(60-m,60),2));
  return{t:'Meeting up',q:`Two friends each arrive at a random time between 12:00 and 1:00. Each waits ${m} minutes, then leaves. What's the chance they meet?`,ans:a,
  hints:['Plot one arrival time on each axis: a 60 × 60 square.',`They meet when the times are within ${m} minutes: a band along the diagonal.`,`The two corners outside the band are triangles with legs ${60-m}.`],
  steps:[`Miss: two triangles, total area (${60-m})² out of 60².`,`Meet: 1 − (${60-m}/60)² = ${fs(a)}.`],
  follow:{q:'On average, how many minutes apart do they arrive?',ans:fr(20),steps:['For two uniform times on [0, 60], the average gap is 60/3 = 20 minutes.']}}}});
F('maxmin',{lv:2,need:['orderstat'],ways:['count'],src:'GB §4.6 (order statistics)',vars:[['max'],['min'],['gap']],make:([v])=>{
  const s=fn=>fr([...Array(36).keys()].reduce((t,i)=>t+fn(i%6+1,Math.floor(i/6)+1),0),36);
  const d={max:{q:'the larger of the two numbers',a:s((a,b)=>Math.max(a,b)),st:'P(max = k) = (2k − 1)/36. Σ k(2k − 1)/36 = 161/36 ≈ 4.47.',fq:'And the smaller of the two?',fa:s((a,b)=>Math.min(a,b)),fs:'max + min = total, which averages 7: 7 − 161/36 = 91/36.'},
    min:{q:'the smaller of the two numbers',a:s((a,b)=>Math.min(a,b)),st:'P(min ≥ k) = ((7 − k)/6)². Add for k = 1…6: (36 + 25 + 16 + 9 + 4 + 1)/36 = 91/36.',fq:'And the larger?',fa:s((a,b)=>Math.max(a,b)),fs:'7 − 91/36 = 161/36.'},
    gap:{q:'the gap between the two numbers',a:s((a,b)=>Math.abs(a-b)),st:'Gap 0: 6 ways, 1: 10, 2: 8, 3: 6, 4: 4, 5: 2. (0 + 10 + 16 + 18 + 16 + 10)/36 = 70/36 = 35/18.',fq:'What\'s the chance the gap is 0?',fa:fr(1,6),fs:'6 doubles out of 36: 1/6.'}}[v];
  return{t:'Two dice, ordered',q:`Roll two fair dice. What's the expected value of ${d.q}?`,ans:d.a,hints:['Work out the chance of each possible value.','For the max: P(max ≤ k) = (k/6)².','Multiply each value by its chance and add.'],steps:[d.st],follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('umax',{lv:2,need:['orderstat'],ways:['geometry','symmetry'],src:'GB §4.6 (order statistics of uniforms)',vars:[[2],[3],[5]],make:([n])=>({t:'Biggest of n',q:`Pick ${n} numbers uniformly at random between 0 and 1. What's the expected value of the largest?`,ans:fr(n,n+1),
  hints:[`P(max ≤ x) = x^${n}.`,'The n points cut [0,1] into n + 1 gaps.','By symmetry each gap averages 1/(n + 1).'],steps:[`The ${n} points split [0, 1] into ${n+1} gaps, each averaging 1/${n+1}.`,`The max sits ${n} gaps up: ${fs(fr(n,n+1))}.`],
  follow:{q:'And the expected value of the smallest?',ans:fr(1,n+1),steps:[`One gap up: 1/${n+1}.`]}})});
F('reroll',{lv:2,need:['ev'],ways:['first'],src:'JS "Making Markets" (re-roll contract); GB §5.3 (dynamic programming)',vars:[[2],[3]],make:([r])=>{const v=[null,[7,2]];for(let k=2;k<=5;k++){let s=[0,1];for(let x=1;x<=6;x++)s=add(s,x>v[k-1][0]/v[k-1][1]?fr(x):v[k-1]);v[k]=mul(s,[1,6])}
  return{t:'Roll and stop',q:`You may roll a die up to ${r} times. After each roll you can stop and take £ the number showing, or roll again (losing that number). With best play, what's the game worth?`,ans:v[r],
  hints:['Work backwards from the last roll.','With one roll left, you get 3.5 on average.','Keep a roll only if it beats what rolling on is worth.'],
  steps:['One roll left: worth 3.5.',`Two rolls: keep 4, 5, 6; re-roll 1–3. (4 + 5 + 6)/6 + (3/6) × 3.5 = 17/4.`].concat(r>=3?['Three rolls: keep 5, 6; re-roll the rest (worth 17/4). (5 + 6)/6 + (4/6) × 17/4 = 14/3.']:[]),
  follow:{q:`What if you could roll up to ${r+1} times?`,ans:v[r+1],steps:[`Keep only rolls above ${fs(v[r])}: ${fs(v[r+1])}.`]}}}});
F('stpete',{lv:2,need:['ev'],ways:['count'],src:'HOTS Q3.1 idea (a doubling coin game), my own capped version; GB §4.5',vars:[[10],[20],[30]],make:([c])=>({t:'Doubling game',q:`Flip a fair coin until the first head. If it comes on flip k, you win £2^k. But if there's no head in the first ${c} flips, you win nothing. What's the game worth?`,ans:fr(c),
  hints:['Chance the first head is on flip k?','(1/2)^k, paying 2^k.','Each possible k contributes exactly £1.'],steps:['First head on flip k: chance 1/2^k, pays 2^k: worth £1.',`k runs from 1 to ${c}: £${c}.`],
  follow:{q:'What\'s the chance you win nothing at all?',ans:fr(1,2**c),steps:[`${c} tails in a row: 1/2^${c}.`]}})});
F('pattern',{lv:2,need:['waiting'],ways:['first'],src:'GB §4.4 / §5.2 (waiting for a pattern)',vars:[['HT'],['HH'],['HTH'],['HHH']],make:([w])=>{const E={HT:4,HH:6,HTH:10,HHH:14,TH:4,HTT:8,HHHH:30};const f={HT:'TH',HH:'HHH',HTH:'HTT',HHH:'HHHH'}[w];
  const st={HT:['Wait for an H (2 flips on average).','Then wait for a T (2 more). Any extra H\'s don\'t hurt.','2 + 2 = 4.'],HH:['Let E = expected flips from scratch, A = from "just saw H".','E = 1 + ½A + ½E and A = 1 + ½ × 0 + ½E.','So E = 6.'],
    HTH:['States: start (E), after H (A), after HT (B).','E = 1 + ½A + ½E; A = 1 + ½A + ½B; B = 1 + ½ × 0 + ½E.','Solving: E = 10.'],HHH:['States: 0, 1 or 2 heads in a row.','E₀ = 1 + ½E₁ + ½E₀, E₁ = 1 + ½E₂ + ½E₀, E₂ = 1 + ½ × 0 + ½E₀.','E₀ = 14.']}[w];
  return{t:'Waiting for '+w,q:`Flip a fair coin until you see ${w.split('').join(' ')} in a row. On average, how many flips does it take?`,ans:fr(E[w]),
  hints:['Set up states by how much of the pattern you\'ve just seen.','Write an equation for each state from its next flip.','Solve the equations.'],steps:st,
  follow:{q:`And for ${f.split('').join(' ')}?`,ans:fr(E[f]),steps:[`Same method: ${E[f]}.`]}}}});
F('allfaces',{lv:2,need:['waiting'],ways:['linear','first'],src:'GB §4.4 (coupon collector)',vars:[['coin'],['die']],make:([v])=>{
  const d={coin:{q:'Flip a fair coin until you\'ve seen both heads and tails. On average, how many flips?',a:fr(3),s:['The first flip gives one face.','Then wait for the other face: 2 flips on average.','1 + 2 = 3.'],fq:'If the coin lands heads with chance 1/3, how many flips on average?',fa:fr(7,2),fs:'First flip H (1/3): then wait 3/2 for T. First flip T (2/3): then wait 3 for H. 1 + (1/3)(3/2) + (2/3)(3) = 7/2.'},
    die:{q:'Roll a fair die until every face has appeared. On average, how many rolls?',a:fr(147,10),s:['After k faces seen, a new one comes with chance (6 − k)/6.','Waits: 6/6 + 6/5 + 6/4 + 6/3 + 6/2 + 6/1.','= 14.7.'],fq:'On average, how many rolls until you\'ve seen both a 5 and a 6?',fa:fr(9),fs:'First of them: 3 rolls on average. Then the other: 6. 3 + 6 = 9.'}}[v];
  return{t:'Seeing everything',q:d.q,ans:d.a,hints:['Break the wait into stages: one per new face.','Each stage is a wait for a success.','A success with chance p takes 1/p tries on average.'],steps:d.s,follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('firstace',{lv:2,need:['linearity'],ways:['symmetry','linear'],src:'GB §4.5 (symmetry / indicators)',vars:[['ace'],['heart'],['face']],make:([v])=>{const k={ace:4,heart:13,face:12}[v],nm={ace:'ace',heart:'heart',face:'face card (J, Q or K)'}[v];
  return{t:'First '+v,q:`Turn over cards from a shuffled deck one at a time. On average, at which position does the first ${nm} appear?`,ans:fr(53,k+1),
  hints:[`The ${k} target cards split the other ${52-k} into ${k+1} gaps.`,'By symmetry each gap has the same average size.',`Each gap averages ${52-k}/${k+1} cards.`],
  steps:[`${52-k} other cards spread over ${k+1} gaps: ${fs(fr(52-k,k+1))} each on average.`,`The first target comes right after the first gap: ${fs(fr(52-k,k+1))} + 1 = ${fs(fr(53,k+1))}.`],
  follow:{q:`On average, how many other cards come before the first ${v==='face'?'face card':v}?`,ans:fr(52-k,k+1),steps:[`One gap: ${fs(fr(52-k,k+1))}.`]}}}});
F('race',{lv:2,need:['waiting'],ways:['first'],src:'GB §4.3 / §5.3 (who wins a turn-based race)',vars:[[[1,6],'roll a 6',0],[[1,2],'flip heads',1],[[1,3],'roll a 5 or 6',0]],make:([p,w,coin])=>{const a=fr(p[1],2*p[1]-p[0]);
  return{t:'First to win',q:`You and I take turns ${coin?'flipping a fair coin':'rolling a die'}, you first. The first to ${w} wins. What's your chance of winning?`,ans:a,
  hints:['Let x be your chance. Look at your first turn.',`You win at once with chance ${fs(p)}. If you miss and I miss, we're back at the start.`,`x = ${fs(p)} + (1 − ${fs(p)})² x.`],
  steps:[`x = ${fs(p)} + ${fs(pw(sub([1,1],p),2))} x.`,`x = ${fs(p)} ÷ (1 − ${fs(pw(sub([1,1],p),2))}) = ${fs(a)}.`],
  follow:{q:'On average, how many turns does the game last, counting both players\' turns?',ans:fr(p[1],p[0]),steps:[`Each turn ends the game with chance ${fs(p)}: ${fs(fr(p[1],p[0]))} turns.`]}}}});
F('sumrace',{lv:2,need:['conditional'],ways:['first','count'],src:'GB §4.3 (dice race, craps-style)',vars:[[7,6],[8,7],[2,12]],make:([x,y])=>{const a=dice2((p,q)=>p+q===x),b=dice2((p,q)=>p+q===y),r=fr(a,a+b);
  return{t:`${x} before ${y}`,q:`Roll two dice again and again. What's the chance a total of ${x} comes up before a total of ${y}?`,ans:r,
  hints:['Ignore every roll that\'s neither.','On the roll that settles it, it\'s one or the other.',`Total ${x}: ${a} ways. Total ${y}: ${b} ways.`],steps:[`Only the deciding roll matters: ${x} has ${a} ways, ${y} has ${b}.`,`${a}/(${a} + ${b}) = ${fs(r)}.`],
  follow:{q:'On average, how many rolls until one of them comes up?',ans:fr(36,a+b),steps:[`Each roll settles it with chance ${a+b}/36: ${fs(fr(36,a+b))} rolls.`]}}}});
F('ruin',{lv:2,need:['waiting'],ways:['first','symmetry'],src:'GB §4.3 / §5.2 (gambler\'s ruin)',vars:[[1,3],[3,10],[2,5]],make:([a,N])=>({t:'Gambler\'s ruin',q:`You have £${a}. You bet £1 on fair coin flips until you have £${N} or £0. What's your chance of reaching £${N}?`,ans:fr(a,N),
  hints:['A fair game: your expected wealth never changes.',`At the end you have £${N} (chance p) or £0.`,`So p × ${N} = ${a}.`],steps:[`Fair bets: expected final wealth = £${a}.`,`p × ${N} + (1 − p) × 0 = ${a}, so p = ${fs(fr(a,N))}.`],
  follow:{q:'On average, how many flips until the game ends?',ans:fr(a*(N-a)),steps:[`Known result: a × (N − a) = ${a} × ${N-a} = ${a*(N-a)}.`]}})});
F('wald',{lv:2,need:['linearity'],ways:['linear'],src:'GB §4.5 / §5.2',vars:[['sum'],['ones']],make:([v])=>{
  const d={sum:{q:'Roll a die until you get a 6. On average, what\'s the total of all the rolls, including the 6?',a:fr(21),s:['You make 6 rolls on average.','Before the 6, each roll is 1–5, averaging 3. That\'s 5 rolls × 3 = 15.','Plus the 6: 21.'],fq:'What\'s the average total of the rolls before the 6?',fa:fr(15),fs:'5 rolls averaging 3: 15.'},
    ones:{q:'Roll a die until you get a 6. On average, how many 1s do you roll along the way?',a:fr(1),s:['On average 5 rolls come before the 6.','Each is equally likely to be 1–5, so a 1 with chance 1/5.','5 × 1/5 = 1.'],fq:'On average, how many rolls in total, including the 6?',fa:fr(6),fs:'Wait for chance 1/6: 6.'}}[v];
  return{t:'Until a six',q:d.q,ans:d.a,hints:['How many rolls come before the 6, on average?','Those rolls can only be 1 to 5, each equally likely.','Multiply.'],steps:d.s,follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('bridge',{lv:2,need:['counting'],ways:['logic','small'],src:'GB Ch.2 (river / bridge crossing)',vars:[[[1,2,5,10]],[[1,3,6,8]],[[1,4,5,6]]],make:([t])=>{const a=bridge(t,2),f=bridge(t,3);
  return{t:'Night bridge',q:`Four people must cross a bridge at night with one torch. At most two cross at a time, at the slower one's pace, and someone must bring the torch back. They take ${t.join(', ')} minutes. What's the shortest total time?`,ans:fr(a),
  hints:['Try the obvious plan: the fastest escorts everyone. Time it.','Then try sending the two slowest across together.','With times a ≤ b ≤ c ≤ d, compare a + 3b + d with 2a + b + c + d.'],
  steps:[`Plan A (slowest pair together): ${t[0]+3*t[1]+t[3]}. Plan B (fastest escorts): ${2*t[0]+t[1]+t[2]+t[3]}.`,`Best: ${a} minutes.`],
  follow:{q:'If up to three can cross at once, what\'s the shortest time?',ans:fr(f),steps:[`Searching every plan gives ${f} minutes.`]}}}});
F('jugs',{lv:2,need:['counting'],ways:['logic'],src:'GB Ch.2 (measuring with jugs)',vars:[[3,5,4],[4,9,6],[5,7,1]],make:([a,b,t])=>{const s=jugs(a,b,t),f=jugs(a,b,b-a);
  return{t:'Two jugs',q:`You have a ${a}-litre jug, a ${b}-litre jug and a tap. Each fill, empty or pour (until one jug is full or empty) counts as a step. What's the fewest steps to get exactly ${t} litres in one jug?`,ans:fr(s),
  hints:['Try filling the bigger jug first, and also the smaller first.','Pouring the big jug into the small one leaves the difference.','Count every fill, empty and pour.'],steps:[`The shortest sequence has ${s} steps (fill, pour, empty, …).`],
  follow:{q:`Fewest steps to get exactly ${b-a} litres?`,ans:fr(f),steps:[`Fill the ${b}, pour into the ${a}: ${f} steps.`]}}}});
F('weigh',{lv:2,need:['counting'],ways:['logic','small'],src:'GB Ch.2 (weighing puzzles)',vars:[[9],[10],[27]],make:([n])=>{let w=0;while(3**w<n)w++;
  return{t:'One heavy ball',q:`${n} balls look the same, but one is heavier. With a balance scale, what's the fewest weighings that always finds it?`,ans:fr(w),
  hints:['A weighing has three outcomes: left heavy, right heavy, balanced.','Split into three groups, not two.',`w weighings can handle up to 3^w balls.`],steps:[`Each weighing cuts the candidates to a third.`,`3^${w-1} = ${3**(w-1)} < ${n} ≤ 3^${w} = ${3**w}: ${w} weighings.`],
  follow:{q:'What\'s the most balls you can handle in 4 weighings?',ans:fr(81),steps:['3^4 = 81.']}}}});
F('stairs',{lv:2,need:['counting'],ways:['first','small'],src:'JS "Problem Solving Tools: Recursion"; GB §5.3',vars:[[5],[8],[10]],make:([n])=>{const f=[1,1];for(let i=2;i<=n;i++)f[i]=f[i-1]+f[i-2];const t=[1,1,2];for(let i=3;i<=n;i++)t[i]=t[i-1]+t[i-2]+t[i-3];
  return{t:'Climbing stairs',q:`You climb ${n} stairs taking 1 or 2 steps at a time. How many different ways can you climb them?`,ans:fr(f[n]),
  hints:['Think about your last move: a 1-step or a 2-step.','Ways(n) = Ways(n − 1) + Ways(n − 2).','Ways(1) = 1, Ways(2) = 2.'],steps:['Ways(n) = Ways(n − 1) + Ways(n − 2).',`1, 2, 3, 5, 8, 13, …: Ways(${n}) = ${f[n]}.`],
  follow:{q:`What if you can also take 3 steps at a time?`,ans:fr(t[n]),steps:[`Ways(n) = Ways(n−1) + Ways(n−2) + Ways(n−3): ${t[n]}.`]}}}});
F('squares',{lv:2,need:['counting'],ways:['small','count'],src:'HOTS Ch.1 (counting squares)',vars:[[3],[5],[8]],make:([n])=>{let s=0;for(let k=1;k<=n;k++)s+=k*k;const r=C(n+1,2)**2;
  return{t:'Squares on a board',q:`How many squares of any size are there on a ${n} × ${n} grid of small squares?`,ans:fr(s),
  hints:['Count by size.',`A k × k square can sit in (${n} − k + 1)² places.`,'Add those up for k = 1 … '+n+'.'],steps:[`Sizes 1…${n}: ${Array.from({length:n},(_,i)=>`${(n-i)}²`).join(' + ')} = ${s}.`],
  follow:{q:'How many rectangles (squares included)?',ans:fr(r),steps:[`Choose 2 of the ${n+1} vertical lines and 2 of the ${n+1} horizontal ones: C(${n+1},2)² = ${r}.`]}}}});
F('overlap',{lv:2,need:['counting'],ways:['logic'],src:'HOTS Ch.1 (clock questions)',vars:[[24],[12]],make:([h])=>({t:'Hands together',q:h===24?'How many times in a full day (midnight to midnight, counting midnight once) do a clock\'s hour and minute hands point the same way?':'From noon up to (but not including) midnight, how many times do the hands point the same way?',ans:fr(h===24?22:11),
  hints:['The minute hand laps the hour hand.','It gains 330° per hour on the hour hand.','In 12 hours it gains 11 full laps.'],steps:['The minute hand catches the hour hand 11 times every 12 hours.',h===24?'So 22 times in 24 hours.':'So 11 times.'],
  follow:{q:'In 24 hours, how many times do the hands point in exactly opposite directions?',ans:fr(22),steps:['Also 11 per 12 hours: 22.']}})});
F('three',{lv:2,need:['counting'],ways:['count'],src:'GB §4.2',vars:[['diff'],['sum10'],['incr']],make:([v])=>{
  const d={diff:{q:'all three show different numbers',a:fr(dice3((a,b,c)=>a!==b&&b!==c&&a!==c),216),s:'6 × 5 × 4 = 120 of 216: 5/9.',fq:'What\'s the chance all three are the same?',fa:fr(6,216),fs:'6 of 216: 1/36.'},
    sum10:{q:'the total is 10',a:fr(dice3((a,b,c)=>a+b+c===10),216),s:'There are 27 ordered triples totalling 10: 27/216 = 1/8.',fq:'And the chance the total is 9?',fa:fr(dice3((a,b,c)=>a+b+c===9),216),fs:'25 triples: 25/216.'},
    incr:{q:'the three rolls come out strictly increasing (first < second < third)',a:fr(dice3((a,b,c)=>a<b&&b<c),216),s:'Pick 3 different numbers: C(6,3) = 20 ways, each in exactly one increasing order. 20/216 = 5/54.',fq:'What about never decreasing (first ≤ second ≤ third)?',fa:fr(dice3((a,b,c)=>a<=b&&b<=c),216),fs:'Multisets of size 3 from 6: C(8,3) = 56. 56/216 = 7/27.'}}[v];
  return{t:'Three dice',q:`Roll three fair dice. What's the chance ${d.q}?`,ans:d.a,hints:['6 × 6 × 6 = 216 equally likely outcomes.','Count the ones you want, carefully.','Divide by 216.'],steps:[d.s],follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('girls',{lv:2,need:['ev'],ways:['first'],src:'GB Ch.2 / §4.5 (boys and girls stopping rule)',vars:[['girl'],['cap']],make:([v])=>({t:'Stopping rule',q:v==='girl'?'Every family keeps having children until their first girl, then stops. Boys and girls are equally likely. On average, how many children does a family have?':'Every family keeps having children until their first girl, or until they have 3 children, whichever comes first. On average, how many children per family?',ans:v==='girl'?fr(2):fr(7,4),
  hints:['Each birth is a girl with chance 1/2.',v==='girl'?'Waiting for a chance-1/2 event takes 2 tries on average.':'List: girl first (1 child), BG (2), and the rest stop at 3.','Add value × chance.'],steps:v==='girl'?['Waiting for a girl: 1 ÷ ½ = 2 children.']:['1 child with chance ½, 2 with chance ¼, 3 with chance ¼.','½ + ½ + ¾ = 7/4.'],
  follow:{q:'Across all such families, what fraction of children are girls?',ans:fr(1,2),steps:['Every birth is still a fair coin: ½. Stopping rules can\'t change it.']}})});

/* ---------------- level 3 ---------------- */
F('poker',{lv:3,need:['combos'],ways:['count','complement'],src:'GB §4.2 (card combinations)',vars:[['four'],['full'],['ace']],make:([v])=>{const T=C(52,5);
  const d={four:{q:'four of a kind',a:fr(13*48,T),s:['Pick the rank: 13. Pick the fifth card: 48.','624 out of C(52,5) = 2,598,960: 1/4165.'],fq:'What\'s the chance of a flush (five cards of one suit, straight flushes included)?',fa:fr(4*C(13,5),T),fs:'4 × C(13,5) = 5,148: 33/16660.'},
    full:{q:'a full house (three of one rank, two of another)',a:fr(13*C(4,3)*12*C(4,2),T),s:['Rank for the three: 13, which three: 4. Rank for the pair: 12, which two: 6.','13 × 4 × 12 × 6 = 3,744: 6/4165.'],fq:'What\'s the chance of exactly three of a kind (no pair alongside)?',fa:fr(13*4*C(12,2)*16,T),fs:'13 × 4 × C(12,2) × 4 × 4 = 54,912: 88/4165.'},
    ace:{q:'at least one ace',a:sub([1,1],fr(C(48,5),T)),s:['No aces: C(48,5) = 1,712,304.','1 − 1,712,304 / 2,598,960 ≈ 0.341.'],fq:'What\'s the chance of exactly one ace?',fa:fr(4*C(48,4),T),fs:'4 × C(48,4) = 778,320 out of 2,598,960 ≈ 0.299.'}}[v];
  return{t:'Poker hands',q:`Deal 5 cards from a shuffled deck. What's the chance of ${d.q}?`,ans:d.a,hints:['Total hands: C(52,5) = 2,598,960.','Build the hand in stages: ranks first, then suits.','Multiply the stages, divide by the total.'],steps:d.s,follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('circle',{lv:3,need:['orderstat'],ways:['symmetry','geometry'],src:'GB §4.4 (points on a circle)',vars:[['centre'],['semi3'],['semi4']],make:([v])=>{
  const d={centre:{q:'Pick 3 random points on a circle. What\'s the chance the triangle they make contains the centre?',a:fr(1,4),s:['The triangle misses the centre exactly when all 3 points fit in a semicircle.','That has chance 3/4 (next puzzle\'s idea).','So 1 − 3/4 = 1/4.'],fq:'What\'s the chance all 3 points lie in some semicircle?',fa:fr(3,4),fs:'For each point, chance the other two lie in the semicircle clockwise from it: ¼. Three such disjoint events: ¾.'},
    semi3:{q:'Pick 3 random points on a circle. What\'s the chance they all lie in some semicircle?',a:fr(3,4),s:['Call point i the "start" if the others lie within the half-circle clockwise from it.','For a given point: (½)² = ¼. At most one point can be the start.','3 × ¼ = 3/4.'],fq:'And for 4 points?',fa:fr(1,2),fs:'4 × (½)³ = 1/2.'},
    semi4:{q:'Pick 4 random points on a circle. What\'s the chance they all lie in some semicircle?',a:fr(1,2),s:['A point is the "start" if the other 3 lie in the half-circle clockwise from it: (½)³.','Only one point can be the start: 4 × ⅛ = 1/2.'],fq:'And for 5 points?',fa:fr(5,16),fs:'5 × (½)⁴ = 5/16.'}}[v];
  return{t:'Points on a circle',q:d.q,ans:d.a,hints:['Think about one point as the "first" going clockwise.','Ask: do all the others lie within the next half-circle?','These events for different points can\'t overlap.'],steps:d.s,follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('stick',{lv:3,need:['orderstat'],ways:['geometry'],src:'GB §4.4 (broken stick)',vars:[['tri'],['short'],['long']],make:([v])=>{
  const d={tri:{q:'what\'s the chance the three pieces can form a triangle?',a:fr(1,4),s:['A triangle needs every piece shorter than ½.','Plot the two cut points on a unit square; the good region is ¼ of it.','So 1/4.'],fq:'What\'s the expected length of the shortest piece?',fa:fr(1,9),fs:'Known result for 3 pieces: (1/3)(1/3) = 1/9.'},
    short:{q:'what\'s the expected length of the shortest piece?',a:fr(1,9),s:['For n pieces, the shortest averages 1/n².','n = 3: 1/9.'],fq:'And the longest?',fa:fr(11,18),fs:'(1/3)(1 + ½ + ⅓) = 11/18.'},
    long:{q:'what\'s the expected length of the longest piece?',a:fr(11,18),s:['For 3 pieces, the sorted lengths average (1/3)(1/3), (1/3)(1/3 + 1/2) and (1/3)(1/3 + 1/2 + 1).','Longest: (1/3)(11/6) = 11/18.'],fq:'And the middle piece?',fa:fr(5,18),fs:'1 − 1/9 − 11/18 = 5/18.'}}[v];
  return{t:'Broken stick',q:`Break a 1 m stick at two random points. ${d.q[0].toUpperCase()+d.q.slice(1)}`,ans:d.a,hints:['Plot the two cut points as (x, y) in a unit square.','Each region of the square is a way the pieces can come out.','Find the area that matches, or use the spacing result.'],steps:d.s,follow:{q:d.fq,ans:d.fa,steps:[d.fs]}}}});
F('polya',{lv:3,need:['waiting'],ways:['first','small'],src:'GB §5.2 (Pólya urn / martingales)',vars:[[2],[3],[5]],make:([n])=>({t:'A growing urn',q:`An urn starts with 1 red and 1 blue ball. Each time, draw a ball, then put it back with one more of the same colour. What's the chance the first ${n} draws are all red?`,ans:fr(1,n+1),
  hints:['Write the chance of each draw given the ones before.','First red: 1/2. Then 2/3 (2 red of 3). Then 3/4…','Multiply: it telescopes.'],steps:[`1/2 × 2/3 × … × ${n}/${n+1} = 1/${n+1}.`],
  follow:{q:`Given the first ${n} draws were red, what's the chance the next is red?`,ans:fr(n+1,n+2),steps:[`There are now ${n+1} red out of ${n+2}: ${n+1}/${n+2}.`]}})});
F('plane',{lv:3,need:['conditional'],ways:['symmetry','small'],src:'GB Ch.2 / §4.3 (the lost boarding pass)',vars:[['last'],['second']],make:([v])=>({t:'Lost boarding pass',q:v==='last'?'100 people board a plane with 100 seats. The first lost his pass and sits at random. Everyone else takes their own seat if free, or a random free seat if not. What\'s the chance the last person gets their own seat?':'100 people board a plane with 100 seats. The first lost his pass and sits at random. Everyone else takes their own seat if free, or a random free seat if not. What\'s the chance passenger 99 gets their own seat?',ans:v==='last'?fr(1,2):fr(2,3),
  hints:['Try it with 2 people, then 3.','Whenever someone sits randomly, only two seats really matter.',v==='last'?'Seat 1 and seat 100 are always equally likely to be taken first.':'For passenger 99, the seats that matter are 1, 99 and 100.'],
  steps:v==='last'?['The game ends when someone takes seat 1 (all good) or seat 100 (last is unlucky).','Every random chooser picks those two with equal chance.','So 1/2.']:['A random chooser who takes seat 1 or seat 100 ends the chain before passenger 99 is affected.','One who takes seat 99 ruins it. Each of those three seats is equally likely to be hit first.','So passenger 99 is fine with chance 2/3.'],
  follow:{q:v==='last'?'And the chance passenger 99 gets their own seat?':'And the chance the last passenger gets their own seat?',ans:v==='last'?fr(2,3):fr(1,2),steps:[v==='last'?'Three seats matter (1, 99, 100): 2/3.':'Two seats matter (1, 100): 1/2.']}})});
F('evenroll',{lv:3,need:['conditional'],ways:['first'],src:'GB §4.3 (conditioning traps)',vars:[[0]],make:()=>({t:'Only even rolls',q:'Roll a die until you get a 6. Given that every roll was even, what\'s the expected number of rolls?',ans:fr(3,2),
  hints:['The answer isn\'t 3. Conditioning on "all even" throws out long games.','Each roll: 6 (chance 1/6) ends it, 2 or 4 (2/6) continues, odd (3/6) ruins it.','Among sequences that survive, each roll ends with chance (1/6) / (1/6 + 2/6) = 1/2.'],
  steps:['Each roll: a 6 ends it (1/6), a 2 or 4 keeps going (2/6), an odd roll throws the whole sequence out (3/6).','Among sequences that are never thrown out, each roll ends the game with chance (1/6) ÷ (1/6 + 2/6) = 1/2.','So the expected length is 1 ÷ ½ = 3/2, not 3.'],
  follow:{q:'Without that condition, what\'s the expected number of rolls?',ans:fr(6),steps:['Plain wait for a 6: 6.']}})});
F('fairbit',{lv:3,need:['waiting'],ways:['first'],src:'GB Ch.2 (fair result from a biased coin)',vars:[[[1,3]],[[1,4]]],make:([p])=>{const q=sub([1,1],p),pp=mul([2,1],p,q),a=div([2,1],pp);
  return{t:'Fair from unfair',q:`A coin lands heads with chance ${fs(p)}. To make a fair choice, flip it twice: HT means A, TH means B, otherwise flip twice again. On average, how many flips does that take?`,ans:a,
  hints:['Each pair of flips settles it with what chance?',`HT or TH: 2 × ${fs(p)} × ${fs(q)}.`,'Pairs needed = 1 ÷ that. Flips = 2 × pairs.'],steps:[`A pair settles it with chance ${fs(pp)}.`,`Pairs: ${fs(div([1,1],pp))}. Flips: ${fs(a)}.`],
  follow:{q:'On average, how many pairs of flips?',ans:div([1,1],pp),steps:[`1 ÷ ${fs(pp)} = ${fs(div([1,1],pp))}.`]}}}});
F('euler',{lv:3,need:['orderstat'],ways:['first','geometry'],src:'GB §4.4 / §5.2 (sum of uniforms passing 1)',vars:[[0]],make:()=>({t:'Passing 1',q:'Keep adding random numbers, each uniform between 0 and 1, until the total goes over 1. On average, how many numbers do you add? (Give 3 decimal places.)',approx:true,ans:Math.E,
  hints:['P(the first n stay under 1) = 1/n!.','Expected count = Σ P(count > n) over n ≥ 0.','Σ 1/n! = e.'],steps:['P(n numbers sum below 1) = 1/n! (volume of a corner of the cube).','E = Σ_{n≥0} 1/n! = e ≈ 2.718.'],
  follow:{q:'What\'s the chance two such numbers add up to less than 1?',ans:fr(1,2),steps:['Half the unit square lies below x + y = 1: 1/2.']}})});
F('repeat',{lv:3,need:['waiting'],ways:['linear','complement'],src:'GB §4.2 / §4.5 (birthday-style waiting)',vars:[[6],[4]],make:([n])=>{let s=[0,1],p=[1,1];for(let k=0;k<=n;k++){s=add(s,p);p=mul(p,fr(n-k,n))}const f=n===6?[fr(6*5*4*3,6**4),'4 rolls of a six-sided die all differ','6 × 5 × 4 × 3 / 6⁴ = 5/18']:[fr(4*3*2,64),'3 rolls of a four-sided die all differ','4 × 3 × 2 / 4³ = 3/8'];
  return{t:'First repeat',q:`Roll a fair ${n}-sided die until some number comes up for the second time. On average, how many rolls does that take?`,ans:s,
  hints:['E = Σ P(more than k rolls needed) for k = 0, 1, 2, …','More than k rolls needed means the first k rolls all differ.',`P(first k all differ) = ${n}!/((${n} − k)! × ${n}^k).`],
  steps:[`Add P(first k rolls all different) for k = 0 … ${n}.`,`Total: ${fs(s)} ≈ ${(s[0]/s[1]).toFixed(3)}.`],
  follow:{q:`What's the chance ${f[1]}?`,ans:f[0],steps:[f[2]+'.']}}}});
F('xyz',{lv:3,need:['orderstat'],ways:['geometry','symmetry'],src:'GB §4.4 (volumes in the unit cube)',vars:[[0]],make:()=>({t:'Bigger than the rest',q:'X, Y and Z are independent and uniform between 0 and 1. What\'s the chance X is bigger than Y + Z?',ans:fr(1,6),
  hints:['It\'s a volume inside the unit cube.','For a fixed X = x, the region Y + Z < x is a triangle of area x²/2.','Integrate x²/2 from 0 to 1.'],steps:['P = ∫₀¹ x²/2 dx = 1/6.'],
  follow:{q:'What\'s the chance X + Y + Z is less than 1?',ans:fr(1,6),steps:['A corner tetrahedron of the cube: volume 1/6.']}})});
F('headsgiven',{lv:3,need:['conditional'],ways:['count'],src:'GB §4.3 / §4.5 (conditional expectation)',vars:[[3],[10]],make:([n])=>{const a=fr(n*2**(n-1),2**n-1);
  return{t:'Given at least one head',q:`Flip a fair coin ${n} times. Given at least one head, what's the expected number of heads?`,ans:a,
  hints:[`Without the condition, the average is ${n}/2.`,'Throwing out the all-tails case removes zero heads but changes the total weight.',`E = (${n}/2) ÷ P(at least one head).`],
  steps:[`E[heads] = ${n}/2, and all-tails contributes 0.`,`So E[heads | ≥ 1] = (${n}/2) ÷ (1 − 1/${2**n}) = ${fs(a)}.`],
  follow:{q:'What\'s the chance of at least one head?',ans:fr(2**n-1,2**n),steps:[`1 − 1/${2**n}.`]}}}});

// build the list: id = family-variant
const LIST=[];for(const f of FAM)f.vars.forEach((v,i)=>{const p=f.make(v);LIST.push(Object.assign({id:f.id+'-'+i,fam:f.id,lv:f.lv,need:f.need,ways:f.ways,src:f.src,v},p))});
const PUZZLES={LIST,FAM,WAYS,fs,fr};
if(typeof module!=='undefined')module.exports=PUZZLES;else root.PUZZLES=PUZZLES;
})(typeof window!=='undefined'?window:globalThis);
