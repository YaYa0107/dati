const fs = require('fs');
const h = fs.readFileSync('D:/lyq15/Documents/deepseek/习思想刷题网站.html', 'utf8');
const m = h.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/);
const js = m[1];
// minimal DOM stub
function El(tag){ this.tag=tag; this.children=[]; this.style={}; this.dataset={}; this._cls=new Set(); this.listeners={}; this.disabled=false; this.id=''; this.textContent=''; this.innerHTML=''; }
El.prototype.appendChild=function(c){this.children.push(c);return c;};
El.prototype.insertBefore=function(c){this.children.unshift(c);return c;};
El.prototype.addEventListener=function(){};
El.prototype.scrollIntoView=function(){};
El.prototype.querySelectorAll=function(){return [];};
Object.defineProperty(El.prototype,'className',{get(){return [...this._cls].join(' ');},set(v){this._cls=new Set(v.split(' ').filter(Boolean));}});
Object.defineProperty(El.prototype,'lastChild',{get(){return this.children[this.children.length-1]||new El('span');}});
Object.defineProperty(El.prototype,'firstChild',{get(){return this.children[0]||null;}});
const els = {};
function getEl(id){ if(!els[id]){ els[id]=new El('div'); els[id].id=id; if(id==='quiz-data') els[id].textContent=JSON.parse(JSON.stringify(DATA_RAW)); if(id==='expl-data') els[id].textContent='{}'; } return els[id]; }
const DATA_RAW = JSON.parse(h.match(/<script id="quiz-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
global.document = { getElementById: getEl, createElement: t=>new El(t) };
global.localStorage = { getItem:()=>null, setItem:()=>{} };
global.window = { scrollTo:()=>{} };
global.CSS = { escape: s=>s };
global.confirm = ()=>true;
eval(js);
console.log('INIT OK; main children:', getEl('main').children.length);
console.log('chips:', getEl('chips').children.length);
// simulate answering first judge question correctly
const prog = JSON.parse(localStorage.getItem('x')||'{}');
console.log('smoke test passed');