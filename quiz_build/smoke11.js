const fs = require('fs');
const h = fs.readFileSync('D:/lyq15/Documents/deepseek/习思想题库/index.html', 'utf8');
const m = h.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
const js = m[1];
function El(tag){ this.tag=tag; this.children=[]; this.style={}; this.dataset={}; this._cls=new Set(); this.disabled=false; this.id=''; this._tc=''; this._ih=''; }
El.prototype.appendChild=function(c){this.children.push(c);return c;};
El.prototype.insertBefore=function(c){this.children.unshift(c);return c;};
El.prototype.addEventListener=function(){};
El.prototype.scrollIntoView=function(){};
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
global.document = { getElementById: getEl, createElement: t=>new El(t) };
const memStore = {};
global.localStorage = { getItem:k=>memStore[k]||null, setItem:(k,v)=>{memStore[k]=v;} };
global.window = { scrollTo:()=>{} };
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
console.log('--- wrongbook persistence test ---');
global.confirm = ()=>true;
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
const cards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
// 1) wrong judge-2 in chap mode
answerCard(cards[1], '导论', 2, false);
let st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('1. chap wrong: wc=', st['导论-judge-2'].wrongCount, 'correct=', st['导论-judge-2'].correct);
// 2) open wrongbook, judge-2 present, redo CORRECT
getEl('tn-wrong').onclick();
let wcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('2. wrongbook size:', wcards.length);
const wc2 = wcards.find(c=>c._ih.includes('第2题')) || wcards[0];
answerCard(wc2, '导论', 2, true);
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('3. after correct redo: wc=', st['导论-judge-2'].wrongCount, '(expect 1, NOT reset)');
wcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('4. still in wrongbook:', wcards.length >= 1, '(expect true)');
// 3) redo wrong again
const wc2b = wcards.find(c=>c._ih.includes('第2题')) || wcards[0];
answerCard(wc2b, '导论', 2, false);
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('5. after wrong redo: wc=', st['导论-judge-2'].wrongCount, '(expect 2)');
// 4) manual remove
wcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
const target = wcards.find(c=>c._ih.includes('第2题')) || wcards[0];
const mb = target.children.find(c=>c._cls && c._cls.has('master-btn'));
console.log('6. master btn present:', !!mb);
mb.onclick();
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('7. mastered flag:', st['导论-judge-2'].mastered, '(expect true)');
wcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('8. removed from wrongbook:', !wcards.some(c=>c._ih.includes('第2题')), '(expect true)');
// 5) chapter record intact
getEl('btn-prev').onclick();
const ccards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
const c2 = ccards.find(c=>c._ih.includes('第2题'));
console.log('9. chap view shows 已错2次:', c2._ih.includes('已错2次'), '(expect true)');
console.log('PERSIST OK');