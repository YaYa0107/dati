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
console.log('--- wrongbook test ---');
// answer 3 questions: 1 correct (q1), 2 wrong (q2,q3) in 导论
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
answerCard(cards[1], '导论', 2, false);
answerCard(cards[2], '导论', 3, false);
answerCard(cards[3], '导论', 4, false);
console.log('done:', getEl('hs-done')._tc, 'badge:', getEl('wrong-badge')._tc, 'visible:', getEl('wrong-badge')._cls.has ? 'n/a' : getEl('wrong-badge').style.display);
// open wrongbook
getEl('tn-wrong').onclick();
console.log('wrong mode banner text:', getEl('modebar')._ih.includes('错题本'));
// redo first wrong question correctly
const wcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('wrong cards rendered:', wcards.length);
const q2 = D.find(c=>c.chapter==='导论').questions.find(x=>x.num===2);
console.log('q2 answer:', JSON.stringify(q2.answer));
const opts2b = wcards[0].children.find(c=>c._cls && (c._cls.has('tfrow')||c._cls.has('opts')));
const row2b = opts2b._cls.has('tfrow') ? opts2b : opts2b.children[0];
console.log('row buttons:', row2b.children.map(b=>b.dataset.v));
answerCard(wcards[0], '导论', 2, true);
const fin = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('stored judge-2:', JSON.stringify(fin['导论-judge-2']));
console.log('after redo, badge now:', getEl('wrong-badge')._tc, '(expect 2)');
console.log('WRONGBOOK OK');
console.log('--- paper test ---');
getEl('tn-paper').onclick();
console.log('paper modal shown:', getEl('paper-modal')._cls.has('show'));
const form = getEl('paper-form');
console.log('form children:', form.children.length);
// find and click 生成试卷 button (last action button)
const act = form.children[form.children.length-1];
const genBtn = act.children[0];
console.log('gen btn text:', genBtn._tc);
genBtn.onclick();
console.log('modal closed:', !getEl('paper-modal')._cls.has('show'));
const pcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('paper cards:', pcards.length, '(expect 30 default)');
const sumEl = getEl('main').children.find(c=>c._cls && c._cls.has('paper-sum'));
console.log('summary present:', !!sumEl);
// check chapter balance: collect chapter groups rendered
const groups = getEl('main').children.filter(c=>c._cls && c._cls.has('wrong-group')).length;
console.log('chapter group headers (balanced mode shows none for paper):', groups);
// back to chapters
getEl('btn-prev').onclick();
console.log('back to chap mode, chips visible:', getEl('chipsbar').style.display !== 'none');
console.log('PAPER OK');

