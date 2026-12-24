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
console.log('--- paper freshness test ---');
const D = JSON.parse(getEl('quiz-data')._tc);
// q1 (导论 judge-1) already answered correct by base test. Verify stored:
let st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('before paper, judge-1 correct:', st['导论-judge-1'] && st['导论-judge-1'].correct);
// generate a paper from 导论 only (source c0), 10 questions -> includes judge-1
getEl('tn-paper').onclick();
const form = getEl('paper-form');
// click 全部题库 off? simpler: click chapter button 导论 (adds c0 and removes all)
const pickrows = form.children.filter(c=>c._cls && c._cls.has('pickrow'));
const chapRow = pickrows[2];
chapRow.children[0].onclick();  // 导论
// set total to 10
const totRow = pickrows[0];
totRow.children[0].onclick();   // 10题
// regenerate form refs after re-render
const form2 = getEl('paper-form');
const act2 = form2.children[form2.children.length-1];
act2.children[0].onclick();     // 生成试卷
const pcards = getEl('main').children.filter(c=>c._cls && c._cls.has('qcard'));
console.log('paper cards:', pcards.length);
// judge-1 should be among them and show NO 答对 status
const first = pcards[0];
console.log('first card meta has 答对?', first._ih.includes('答对'), '(expect false)');
console.log('first card meta has 重做?', first._ih.includes('重做'), '(expect false)');
// check stored: judge-1 should be deleted during paper
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('during paper, judge-1 stored?', !!st['导论-judge-1'], '(expect false)');
// leave paper via prev button
getEl('btn-prev').onclick();
st = JSON.parse(memStore['xisi-quiz-2026-v1']||'{}');
console.log('after leave, judge-1 restored correct:', st['导论-judge-1'] && st['导论-judge-1'].correct, '(expect true)');
console.log('PAPER FRESH OK');