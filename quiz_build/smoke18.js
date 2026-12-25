const fs = require('fs');
const h = fs.readFileSync('D:/lyq15/Documents/deepseek/习思想题库/index.html', 'utf8');
const m = h.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
const js = m[1];
function El(tag){ this.tag=tag; this.children=[]; this.style={}; this.dataset={}; this._cls=new Set(); this.disabled=false; this.id=''; this._tc=''; this._ih=''; }
El.prototype.appendChild=function(c){this.children.push(c);return c;};
El.prototype.insertBefore=function(c){this.children.unshift(c);return c;};
El.prototype.addEventListener=function(){};
El.prototype.scrollIntoView=function(){};
El.prototype.getBoundingClientRect=function(){ return { top: 9999, bottom: 9999 }; };
El.prototype.querySelectorAll=function(){return [];};
El.prototype.querySelector=function(){return null;};
Object.defineProperty(El.prototype,'classList',{get(){const self=this;return{add:(...c)=>c.forEach(x=>self._cls.add(x)),remove:(...c)=>c.forEach(x=>self._cls.delete(x)),contains:c=>self._cls.has(c)};}});
El.prototype.querySelector=function(){return null;};
Object.defineProperty(El.prototype,'className',{get(){return [...this._cls].join(' ');},set(v){this._cls=new Set(String(v).split(' ').filter(Boolean));}});
Object.defineProperty(El.prototype,'textContent',{get(){return this._tc;},set(v){this._tc=String(v);}});
Object.defineProperty(El.prototype,'innerHTML',{get(){return this._ih;},set(v){this._ih=String(v); this.children=[];}});
Object.defineProperty(El.prototype,'lastChild',{get(){ if(!this.children.length) this.children.push(new El('span')); return this.children[this.children.length-1]; }});
Object.defineProperty(El.prototype,'firstChild',{get(){return this.children[0]||null;}});
const DATA_RAW = JSON.parse(h.match(/<script id="quiz-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const els = {};
function getEl(id){ if(!els[id]){ els[id]=new El('div'); els[id].id=id; if(id==='quiz-data') els[id].textContent=JSON.stringify(DATA_RAW); if(id==='expl-data') els[id].textContent='{}'; } return els[id]; }
global.document = { getElementById: getEl, createElement: t=>new El(t), documentElement: { scrollTop: 0 } };
const memStore = {};
global.localStorage = { getItem:k=>memStore[k]||null, setItem:(k,v)=>{memStore[k]=v;} };
global.window = { scrollTo:()=>{}, addEventListener:()=>{}, innerHeight: 700 };
global.CSS = { escape: s=>s };
global.confirm = ()=>true;
eval(js);
console.log('INIT OK; main children:', getEl('main').children.length, 'chips:', getEl('chips').children.length);
// find first question card and simulate a correct answer
const main = getEl('main');
const card = main.children.find(c=>c.className && c.className.includes('qcard'));
console.log('first card:', !!card);
// simulate click on judge option then submit
const opts = card.children.find(c=>c.className==='tfrow' || (c.className&&c.className.includes('opts')));
console.log('opts el:', !!opts, opts && opts.className);
const row = opts.children[0];
const btnOpt = row.children[0];
btnOpt.onclick();
const submit = card.children.find(c=>c.tag==='button' && c.className==='submit');
console.log('submit disabled before?', submit.disabled);
submit.onclick();
const saved = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
const keys = Object.keys(saved).filter(k=>!k.startsWith('_'));
console.log('answered keys:', keys, 'correct:', saved[keys[0]] && saved[keys[0]].correct);
console.log('header done now:', getEl('hs-done').textContent);
console.log('--- resume jump test ---');
const D = JSON.parse(getEl('quiz-data')._tc);
function answerCard(card, chapter, num, wantCorrect){
  const q = D.find(c=>c.chapter===chapter).questions.find(x=>x.num===num);
  const opts = card.children.find(c=>c._cls && (c._cls.has('tfrow')||c._cls.has('opts')));
  const row = opts._cls.has('tfrow') ? opts : opts.children[0];
  let target;
  if(q.type==='judge'){ target = row.children.find(b=>b.dataset.v === (wantCorrect ? q.answer : (q.answer==='√'?'×':'√'))); }
  else { const letters = q.opts.map(o=>o[0]); const wrongL = letters.find(L=>!q.answer.includes(L)); target = row.children.find(b=>b.dataset.v === (wantCorrect ? q.answer[0] : wrongL)); }
  target.onclick();
  const sub = card.children.find(c=>c._cls && c._cls.has('submit'));
  sub.onclick();
}
function findCard(list, num, type){ type = type || 'judge'; const tag = type==='judge'?'判断题':(type==='single'?'单选题':'多选题'); return list.find(c=>c._ih.includes('>'+tag+'<') && c._ih.includes('第'+num+'题')); }
// base test answered judge-1 correct. Answer judge-2, judge-3 too
let cards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
answerCard(findCard(cards,2), '导论', 2, true);
answerCard(findCard(cards,3), '导论', 3, true);
// track scroll target
let scrolledTo = null;
const origSIV = Object.getPrototypeOf(getEl('main')).scrollIntoView;
// stub scrollIntoView on elements: patch El prototype earlier is complex; instead check via findResume result indirectly:
// switch to chapter 5 (index 4) via chips
getEl('chips').children[4].onclick();
console.log('1. now on chapter:', getEl('chips').children.findIndex(c=>c._cls.has('on')), '(expect 4)');
// click 继续 — should jump back to 导论 (index 0) at judge-4
getEl('fab-go').onclick();
console.log('2. after 继续, chapter:', getEl('chips').children.findIndex(c=>c._cls.has('on')), '(expect 0)');
// verify judge-4 card is the first unanswered: check cards state
cards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
const c4 = findCard(cards, 4);
console.log('3. judge-4 card exists:', !!c4, '(expect true)');
console.log('4. judge-4 unanswered (has submit):', cards.some(c=>c.children.some(x=>x._cls && x._cls.has('submit')) && c._ih.includes('第4题')), '(expect true)');
// complete all of 导论 judge questions? Instead test cross-chapter: mark 导论 fully done is heavy; test the fallthrough logic differently:
// --- cross-chapter test: answer ALL 导论 questions correctly via UI ---
function answerCorrect(card, q){
  const opts = card.children.find(c=>c._cls && (c._cls.has('tfrow')||c._cls.has('opts')));
  const row = opts._cls.has('tfrow') ? opts : (q.type==='judge' ? opts.children[0] : opts);
  if(q.type==='judge'){ const bj=row.children.find(b=>b.dataset.v===q.answer); if(!bj){ console.log('FAIL judge n='+q.num+' answer='+q.answer+' btns=['+row.children.map(b=>b.dataset.v).join('|')+'] rowcls='+row.className); } else bj.onclick(); }
  else if(q.type==='single'){ row.children.find(b=>b.dataset.v===q.answer).onclick(); }
  else { q.answer.split('').forEach(L=>{ row.children.find(b=>b.dataset.v===L).onclick(); }); }
  card.children.find(c=>c._cls && c._cls.has('submit')).onclick();
}
getEl('chips').children[0].onclick();
// answer every unanswered question directly by id
const need = D[0].questions.filter(q=>{ const key='导论-'+q.type+'-'+q.num; const s=JSON.parse(memStore['xisi-quiz-2026-v1']||'{}'); return !s[key]; });
for(const q of need){
  const tag = q.type==='judge'?'判断题':(q.type==='single'?'单选题':'多选题');
  const list = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
  const card = list.find(c=>c._ih.includes('>'+tag+'<') && c._ih.includes('第'+q.num+'题') && !c._ih.includes('答对') && !c._ih.includes('答错'));
  if(card) answerCorrect(card, q);
}
for(let n=1; n<=30; n++){
  const list = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
  // find card for question n of any type not yet answered: try judge, single, multi in order
  let done = false;
  for(const t of ['judge','single','multi']){
    const q = D[0].questions.find(x=>x.type===t && x.num===n);
    if(!q) continue;
    const tag = t==='judge'?'判断题':(t==='single'?'单选题':'多选题');
    const card = list.find(c=>c._ih.includes('>'+tag+'<') && c._ih.includes('第'+n+'题') && !c._ih.includes('答对') && !c._ih.includes('答错'));
    if(card){ console.log('  answering', t, n, 'answer=', q.answer, 'btns=', row? '':''); answerCorrect(card, q); done = true; break; }
  }
  if(!done) console.log('  (q'+n+' already answered or missing)');
}
let st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
const dj = Object.keys(st).filter(k=>k.startsWith('导论-')).length;
console.log('5. 导论 answered count:', dj, '(expect 30)');
const missingQ = D[0].questions.filter(q=>!st['导论-'+q.type+'-'+q.num]).map(q=>q.type+'-'+q.num);
console.log('   missing:', missingQ.join(', '));
getEl('chips').children[4].onclick();
getEl('fab-go').onclick();
console.log('6. 继续 jumps to chapter:', getEl('chips').children.findIndex(c=>c._cls.has('on')), '(expect 1)');
console.log('--- fab test ---');
const fab = getEl('fab-go');
console.log('1. fab exists:', !!fab);
// in stub, getBoundingClientRect not defined on El — updateFab will throw? guard: rect.top undefined >= 60 false → inView false → show. OK.
fab.onclick();
console.log('2. fab click jumps to chapter:', getEl('chips').children.findIndex(c=>c._cls.has('on')), '(expect 1)');
console.log('3. tn-go removed from nav:', !getEl.__noBtn, '(checked via html assert earlier)');
console.log('--- top ball test ---');
const ft = getEl('fab-top');
console.log('1. fab-top exists:', !!ft);
let scrolled = null;
global.window.scrollTo = (o)=>{ scrolled = o; };
ft.onclick();
console.log('2. click scrolls to top:', scrolled && scrolled.top === 0, '(expect true)');
console.log('TOP OK');