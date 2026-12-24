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
console.log('--- wrongCount accumulation test ---');
const D = JSON.parse(getEl('quiz-data')._tc);
const cards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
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
// 1) wrong judge-2 in chap mode -> wrongCount=1
answerCard(cards[1], '导论', 2, false);
let st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('after chap wrong: wc=', st['导论-judge-2'].wrongCount, '(expect 1)');
// 2) generate paper from 导论 only, 10 questions (includes judge-2)
getEl('tn-paper').onclick();
let form = getEl('paper-form');
let pickrows = form.children.filter(c=>c._cls && c._cls.has('pickrow'));
pickrows[2].children[0].onclick();   // chapter 导论
form = getEl('paper-form');
pickrows = form.children.filter(c=>c._cls && c._cls.has('pickrow'));
pickrows[0].children[0].onclick();   // 10题
form = getEl('paper-form');
form.children[form.children.length-1].children[0].onclick();  // 生成
// 3) answer judge-2 wrong AGAIN inside paper
const pcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('paper cards:', pcards.length);
const target2 = pcards.find(c=>c._ih.includes('第2题'));
console.log('judge-2 card found:', !!target2);
answerCard(target2, '导论', 2, false);
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('after paper wrong: wc=', st['导论-judge-2'].wrongCount, '(expect 2)');
// 4) leave paper; wc preserved
getEl('btn-prev').onclick();
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('after leave: wc=', st['导论-judge-2'].wrongCount, '(expect 2), correct=', st['导论-judge-2'].correct, '(expect false)');
// 5) wrongbook contains it
getEl('tn-wrong').onclick();
const wcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('wrongbook cards:', wcards.length, '(expect >=1)');
console.log('wrong mode shows 重做:', wcards[0]._ih.includes('重做'), '(expect true)');
getEl('btn-prev').onclick();  // back to chap mode
const ccards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
const c2 = ccards.find(c=>c._ih.includes('第2题'));
console.log('chap view shows 已错2次:', c2._ih.includes('已错2次'), '(expect true)');
console.log('ACCUM OK');