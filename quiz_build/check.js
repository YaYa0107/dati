
"use strict";
const DATA = JSON.parse(document.getElementById("quiz-data").textContent);
let EXPL = {};
try { EXPL = JSON.parse(document.getElementById("expl-data").textContent) || {}; } catch(e) { EXPL = {}; }
const TYPE_NAME = {judge:"判断题", single:"单选题", multi:"多选题"};
const store = {
  key: "xisi-quiz-2026-v1",
  load() { try { return JSON.parse(localStorage.getItem(this.key)) || {}; } catch(e) { return {}; } },
  save(d) { try { localStorage.setItem(this.key, JSON.stringify(d)); } catch(e) {} }
};
let progress = store.load();   // {qid: {sel, correct, ts, wrongCount}}
let curChap = progress._chap || 0;
let mode = { name: "chap" };   // chap | wrong | paper
let wrongSessionDone = new Set();  // 本次进入错题本后已作答的题（作答后显示答案，可点"再做一遍"重置）
let paper = null;              // active paper state
// indexes
const IDX = {};                // qid -> {chapIdx, chapTitle, q}
DATA.forEach((c, ci) => c.questions.forEach(q => { IDX[qKey(c, q)] = { ci, chapTitle: c.title, q }; }));
const CHAP_ORDER = DATA.map(c => c.chapter);
const TYPE_ORDER = { judge: 0, single: 1, multi: 2 };
function sortByDoc(list) { return [...list].sort((a, b) => { const A = IDX[a.id], B = IDX[b.id]; return A.ci - B.ci || TYPE_ORDER[A.q.type] - TYPE_ORDER[B.q.type] || A.q.num - B.q.num; }); }
function allQuestions() { const out = []; DATA.forEach(c => c.questions.forEach(q => out.push(q))); return out; }
function wrongList() { return allQuestions().filter(q => { const p = progress[qKey2(q)]; return p && !p.mastered && ((p.wrongCount || 0) > 0); }); }
function qKey2(q) { const e = IDX[q.id]; return DATA[e.ci].chapter + "-" + q.type + "-" + q.num; }
function curList() {
  if (mode.name === "chap") return DATA[curChap].questions;
  if (mode.name === "wrong") return sortByDoc(wrongList());
  return paper ? paper.items.map(it => it.q) : [];
}
function curTitle() {
  if (mode.name === "chap") return DATA[curChap].title;
  if (mode.name === "wrong") return "错题本（按章节顺序）";
  return paper ? paper.title : "";
}
function chapOf(i){ return DATA[i]; }
function totalQ(){ return DATA.reduce((s,c)=>s+c.questions.length,0); }
function qKey(c,q){ return c.chapter + "-" + q.type + "-" + q.num; }
function stats(){
  let done=0, right=0; const per={judge:[0,0],single:[0,0],multi:[0,0]};
  DATA.forEach(c=>c.questions.forEach(q=>{
    const k=qKey(c,q); const p=progress[k];
    if(p){ done++; per[q.type][1]++; if(p.correct){ right++; per[q.type][0]++; } }
  }));
  return {done, right, per, total: totalQ()};
}
function renderHeader(){
  const s = stats();
  document.getElementById("hs-done").textContent = s.done;
  document.getElementById("hs-total").textContent = s.total;
  document.getElementById("hs-acc").textContent = s.done ? Math.round(s.right/s.done*100)+"%" : "--";
  ["judge","single","multi"].forEach(t=>{
    const el = document.getElementById("hs-"+t);
    el.textContent = s.per[t][0]+"/"+s.per[t][1];
  });
  document.getElementById("hs-bar").style.width = (s.total? s.done/s.total*100:0)+"%";
  const wb = document.getElementById("wrong-badge");
  const nw = wrongList().length;
  if(nw > 0){ wb.style.display = "inline-block"; wb.textContent = nw; } else { wb.style.display = "none"; }
}
function findResume(){
  // 返回 {ci, qi}：全书第一道未做的题（按章节顺序）；全部做完则返回最后有记录的题
  for(let ci = 0; ci < DATA.length; ci++){
    const c = DATA[ci];
    for(let qi = 0; qi < c.questions.length; qi++){
      if(!progress[qKey(c, c.questions[qi])]) return { ci, qi };
    }
  }
  // 全部做完：回到最后一道有记录的题所在章
  for(let ci = DATA.length - 1; ci >= 0; ci--){
    const c = DATA[ci];
    for(let qi = c.questions.length - 1; qi >= 0; qi--){
      if(progress[qKey(c, c.questions[qi])]) return { ci, qi };
    }
  }
  return null;
}
function jumpToResume(){
  const r = findResume();
  if(!r){ return; }
  mode = {name:"chap"}; paper = null; wrongSessionDone = new Set();
  curChap = r.ci; progress._chap = r.ci; store.save(progress);
  renderAll();
  const c = DATA[r.ci];
  const k = qKey(c, c.questions[r.qi]);
  const el = document.getElementById("q-" + CSS.escape(k));
  if(el){ el.scrollIntoView({block:"center"}); el.style.transition = "box-shadow .3s"; el.style.boxShadow = "0 0 0 3px #ffd54f"; setTimeout(()=>{ el.style.boxShadow = ""; }, 1600); }
}
function renderChips(){
  const bar = document.getElementById("chipsbar");
  bar.style.display = mode.name === "chap" ? "flex" : "none";
  const nav = document.getElementById("chips");
  nav.innerHTML = "";
  DATA.forEach((c,i)=>{
    const b = document.createElement("button");
    b.className = "chip" + (i===curChap?" on":"");
    const done = c.questions.filter(q=>progress[qKey(c,q)]).length;
    b.innerHTML = c.chapter.replace("第","").replace("章","") + (c.chapter==="导论"?"":"") + '<span class="cnt">'+done+"/"+c.questions.length+"</span>";
    b.onclick = ()=>{ curChap=i; mode={name:"chap"}; progress._chap=i; store.save(progress); renderAll(); window.scrollTo(0,0); };
    nav.appendChild(b);
  });
  const on = nav.querySelector(".chip.on");
  if(on) on.scrollIntoView({inline:"center", block:"nearest"});
}
function explFor(c,q){ const m = EXPL[c.chapter]; return m ? m[qKey(c,q)] : null; }
function renderQuestion(c,q,idx){
  let btn = null;
  const card = document.createElement("div");
  card.className = "qcard";
  const k = qKey(c,q);
  let p = progress[k];
  const redoable = mode.name === "wrong" && p && !p.mastered && !wrongSessionDone.has(k);
  const inPaperDone = mode.name === "paper" && paper && paper.items.some(it=>it.key === k);  // 本次组卷中已作答
  const fresh = mode.name === "paper" && !inPaperDone;   // 组卷：未作答前不显示之前的作答情况
  const canAnswer = redoable || !p;
  const prevWc = p ? (p.wrongCount || 0) : 0;
  if(redoable || fresh) p = null;
  const tagCls = {judge:"tag-judge",single:"tag-single",multi:"tag-multi"}[q.type];
  let meta = '<div class="qmeta"><span class="qtag '+tagCls+'">'+TYPE_NAME[q.type]+'</span><span class="qno">'+(mode.name==="chap" ? ("第"+q.num+"题 / 共"+c.questions.length+"题") : (c.chapter + " 第" + q.num + "题"))+'</span>';
  if(p && !redoable) meta += '<span class="qstatus '+(p.correct?"ok":"bad")+'">'+(p.correct?"✓ 答对":"✗ 答错")+(p.wrongCount>1 ? "（已错"+p.wrongCount+"次）" : "")+'</span>';
  if(redoable) meta += '<span class="wc">可重做'+(prevWc>1 ? "·已错"+prevWc+"次" : "")+'</span>';
  meta += '</div>';
  const stem = document.createElement("div");
  stem.className = "stem";
  stem.textContent = q.stem;
  card.innerHTML = meta;
  card.appendChild(stem);
  const opts = document.createElement("div");
  opts.className = "opts";
  let sel = new Set();
  if(q.type === "judge"){
    const row = document.createElement("div");
    row.className = "tfrow";
    [["√","正确"],["×","错误"]].forEach(([v,label])=>{
      const b = document.createElement("button");
      b.className = "opt judgeopt";
      b.innerHTML = '<span>'+label+' '+v+'</span>';
      b.dataset.v = v;
      b.onclick = ()=>{ if(!canAnswer) return; row.querySelectorAll(".opt").forEach(o=>o.classList.remove("sel")); b.classList.add("sel"); sel = new Set([v]); if(btn) btn.disabled=false; };
      if(p){
        b.classList.add("dim");
        if(v === q.answer) b.classList.add("right");
        else if(p.sel && p.sel[0] === v) b.classList.add("wrong");
      } else if(p0sel(p,v)) { b.classList.add("sel"); }
      row.appendChild(b);
    });
    opts.appendChild(row);
  } else {
    q.opts.forEach(([L,text])=>{
      const b = document.createElement("button");
      b.className = "opt";
      b.innerHTML = '<span class="lt">'+L+'</span><span></span>';
      b.lastChild.textContent = text;
      b.dataset.v = L;
      const isMulti = q.type === "multi";
      b.onclick = ()=>{ if(!canAnswer) return;
        if(isMulti){ if(sel.has(L)){ sel.delete(L); b.classList.remove("sel"); } else { sel.add(L); b.classList.add("sel"); } }
        else { sel = new Set([L]); opts.querySelectorAll(".opt").forEach(o=>o.classList.remove("sel")); b.classList.add("sel"); }
        btn.disabled = sel.size===0;
      };
      if(p){
        const ansSet = new Set(q.answer.split(""));
        const selSet = new Set(p.sel||[]);
        if(ansSet.has(L)) b.classList.add("right");
        else if(selSet.has(L)) b.classList.add("wrong");
        else b.classList.add("dim");
      }
      opts.appendChild(b);
    });
  }
  card.appendChild(opts);
  function p0sel(){ return false; }
  if(!p){
    btn = document.createElement("button");
    btn.className = "submit";
    btn.textContent = q.type==="multi" ? "提交（可多选）" : "提交答案";
    btn.disabled = true;
    btn.onclick = ()=>{
      if(sel.size===0) return;
      const answerStr = q.type==="multi" ? [...sel].sort().join("") : [...sel][0];
      const correct = answerStr === q.answer;
      const old = progress[k];
      let wc;
      if(mode.name === "paper"){
        // 组卷中：以进入组卷前的记录为基础累计答错次数
        const it = paper ? paper.items.find(x=>x.key === k) : null;
        const baseWc = (it && it.prev) ? (it.prev.wrongCount || (it.prev.correct ? 0 : 1)) : 0;
        wc = correct ? baseWc : baseWc + 1;
      } else if(mode.name === "wrong"){
        // 错题本重做：答错累计次数，答对不清零（不自动移出错题本）
        const baseWc2 = old ? (old.wrongCount || 1) : 1;
        wc = correct ? baseWc2 : baseWc2 + 1;
      } else {
        wc = (old && !old.correct ? (old.wrongCount||1) + 1 : (correct ? 0 : 1));
      }
      let mastered = (old && old.mastered) || false;
      if(mode.name === "paper" && paper){ const it2 = paper.items.find(x=>x.key === k); if(it2 && it2.prev && it2.prev.mastered) mastered = true; }
      progress[k] = { sel:[...sel], correct, ts: Date.now(), wrongCount: wc, mastered };
      if(mode.name === "wrong") wrongSessionDone.add(k);
      store.save(progress);
      renderAll();
      const el = document.getElementById("q-"+CSS.escape(k));
      if(el) el.scrollIntoView({block:"center"});
    };
    card.appendChild(btn);
  } else {
    const box = document.createElement("div");
    box.className = "ansbox " + (p.correct?"good":"bad");
    let head = p.correct ? "✓ 回答正确" : "✗ 回答错误";
    const userAns = q.type==="multi" ? (p.sel||[]).join("") : (p.sel||[])[0];
    head += " 答案：" + q.answer + (p.correct?"":"（你选了 "+userAns+"）");
    let html = '<div class="ahead">'+head+'</div>';
    const exp = explFor(c,q);
    if(exp) html += '<div class="exp"><b>解析</b> '+exp+'</div>';
    else html += '<div class="exp" style="color:#999">（解析整理中）</div>';
    box.innerHTML = html;
    card.appendChild(box);
  }
  card.id = "q-"+CSS.escape(k);
  if(mode.name === "wrong" && wrongSessionDone.has(k)){
    const rb = document.createElement("button");
    rb.className = "master-btn";
    rb.style.marginTop = "8px";
    rb.textContent = "再做一遍";
    rb.onclick = ()=>{ wrongSessionDone.delete(k); renderAll(); };
    card.appendChild(rb);
  }
  if(mode.name === "wrong"){
    const mb = document.createElement("button");
    mb.className = "master-btn";
    mb.textContent = "移出错题本";
    mb.onclick = ()=>{
      if(!confirm("确定把这道题移出错题本？\n（作答记录保留，只是不再出现在错题本，可随时在章节里重做）")) return;
      progress[k] = Object.assign({}, progress[k], { mastered: true });
      store.save(progress); renderAll();
    };
    card.appendChild(mb);
  }
  return card;
}
function renderModeBar(){
  const bar = document.getElementById("modebar");
  bar.innerHTML = "";
  if(mode.name === "chap"){ bar.style.display = "none"; return; }
  bar.style.display = "block";
  const div = document.createElement("div");
  div.className = "mode-banner";
  const back = document.createElement("button");
  back.className = "backbtn";
  back.textContent = "← 返回章节刷题";
  back.onclick = ()=>{ leavePaper(); mode = {name:"chap"}; paper = null; wrongSessionDone = new Set(); renderAll(); window.scrollTo(0,0); };
  const t = document.createElement("div");
  t.className = "mb-title";
  t.textContent = curTitle() + "（" + curList().length + " 题）";
  div.appendChild(back); div.appendChild(t);
  bar.appendChild(div);
}
function renderMain(){
  const main = document.getElementById("main");
  main.innerHTML = "";
  renderModeBar();
  const list = curList();
  const c = mode.name === "chap" ? DATA[curChap] : null;
  if(!c){
    const h = document.createElement("div");
    h.style.cssText = "font-size:14px;color:var(--sub);margin:2px 4px 10px";
    h.textContent = curTitle();
    main.appendChild(h);
  } else {
    const h = document.createElement("div");
    h.style.cssText = "font-size:14px;color:var(--sub);margin:2px 4px 10px";
    h.textContent = c.title;
    main.appendChild(h);
  }
  if(mode.name === "paper" && paper && list.length){
    const answered = paper.items.filter(it=>progress[it.key]).length;
    const right = paper.items.filter(it=>{ const p4 = progress[it.key]; return p4 && p4.correct; }).length;
    const sum = document.createElement("div");
    sum.className = "paper-sum";
    const h = document.createElement("h3");
    h.textContent = paper.title;
    sum.appendChild(h);
    const sc = document.createElement("div");
    sc.className = "score";
    sc.textContent = right + " / " + paper.items.length;
    sum.appendChild(sc);
    const r1 = document.createElement("div");
    r1.className = "psrow";
    r1.innerHTML = "<span>已作答</span><b>" + answered + " / " + paper.items.length + "</b>";
    sum.appendChild(r1);
    const r2 = document.createElement("div");
    r2.className = "psrow";
    r2.innerHTML = "<span>正确率</span><b>" + (answered? Math.round(right/answered*100)+"%" : "--") + "</b>";
    sum.appendChild(r2);
    const fin = document.createElement("button");
    fin.className = "tbtn primary";
    fin.style.marginTop = "10px";
    fin.textContent = answered === paper.items.length ? "试卷完成 ✓" : "完成全部作答后统计";
    fin.disabled = answered !== paper.items.length;
    sum.appendChild(fin);
    main.appendChild(sum);
  }
  if(list.length === 0){
    const e = document.createElement("div");
    e.className = "empty";
    e.innerHTML = mode.name === "wrong" ? '<div class="big">🎉</div>还没有错题，保持！' : '<div class="big">📄</div>暂无题目';
    main.appendChild(e);
    return;
  }
  let lastChap = null;
  list.forEach((q,i)=>{
    if(!c){
      const e = IDX[q.id];
      if(mode.name === "wrong" && e.ci !== lastChap){
        lastChap = e.ci;
        const g = document.createElement("div");
        g.className = "wrong-group";
        g.textContent = "—— " + e.chapTitle + " ——";
        main.appendChild(g);
      }
    }
    main.appendChild(renderQuestion(c || DATA[IDX[q.id].ci], q, i));
  });
  if(c){
    const rst = document.createElement("a");
    rst.className = "reset-link";
    rst.href = "javascript:;";
    rst.textContent = "重置本章记录";
    rst.onclick = ()=>{
      if(!confirm("确定清空本章的作答记录？")) return;
      c.questions.forEach(q=>{ delete progress[qKey(c,q)]; });
      store.save(progress); renderAll();
    };
    main.appendChild(rst);
  } else if(mode.name === "wrong"){
    const rst = document.createElement("a");
    rst.className = "reset-link";
    rst.href = "javascript:;";
    rst.textContent = "清空错题本（保留章节刷题记录）";
    rst.onclick = ()=>{
      if(!confirm("确定清空错题本？\n（错题记录将被清除，章节里已答对的记录保留）")) return;
      Object.keys(progress).forEach(k=>{
        if(k.startsWith("_")) return;
        const p2 = progress[k];
        if(p2 && (p2.wrongCount > 0 || p2.mastered)){
          progress[k] = { sel: p2.sel, correct: p2.correct, ts: p2.ts, wrongCount: 0, mastered: false };
        }
      });
      store.save(progress); renderAll();
    };
    main.appendChild(rst);
  }
  const s = stats();
  if(c && s.done === s.total){
    const d = document.createElement("div");
    d.className = "done-all";
    d.innerHTML = '<div class="big">🎉</div><b>全部 '+s.total+' 题已完成！</b><br>正确率 '+Math.round(s.right/s.total*100)+'%，继续巩固吧。';
    main.insertBefore(d, main.firstChild);
  }
}
function openReset(){
  const c = DATA[curChap];
  const done = c.questions.filter(q=>progress[qKey(c,q)]).length;
  document.getElementById("rst-chap-title").textContent = "清空本章记录（" + c.chapter + "）";
  document.getElementById("rst-chap-sub").textContent = done ? ("已做 " + done + " 题，清空后需重做") : "本章还没有作答记录";
  const s = stats();
  document.getElementById("rst-all-sub").textContent = s.done ? ("全部 " + s.total + " 题中已完成 " + s.done + " 题，正确 " + s.right + " 题") : "还没有任何作答记录";
  document.getElementById("reset-modal").classList.add("show");
}
function closeReset(){ document.getElementById("reset-modal").classList.remove("show"); }
function doResetChapter(){
  const c = DATA[curChap];
  const done = c.questions.filter(q=>progress[qKey(c,q)]).length;
  if(done && !confirm("确定清空【" + c.chapter + "】的 " + done + " 条作答记录？")) return;
  c.questions.forEach(q=>{ delete progress[qKey(c,q)]; });
  store.save(progress); closeReset(); renderAll(); window.scrollTo(0,0);
}
function doResetAll(){
  const s = stats();
  if(!s.done){ closeReset(); return; }
  if(!confirm("确定清空全部 " + s.total + " 章的作答记录？此操作不可恢复！")) return;
  DATA.forEach(c=>c.questions.forEach(q=>{ delete progress[qKey(c,q)]; }));
  store.save(progress); closeReset(); renderAll(); window.scrollTo(0,0);
}
function openWrong(){ mode = {name:"wrong"}; wrongSessionDone = new Set(); renderAll(); window.scrollTo(0,0); }
function leavePaper(){
  if(!paper) return;
  paper.items.forEach(it=>{
    if(progress[it.key]){
      // 组卷中的新作答保留（错题会自动进入错题库），仅当组卷中未作答时恢复原记录
    } else if(it.prev){ progress[it.key] = { sel: it.prev.sel, correct: it.prev.correct, ts: it.prev.ts || Date.now(), wrongCount: it.prev.wrongCount || (it.prev.correct ? 0 : 1) }; }
    else { delete progress[it.key]; }
  });
  store.save(progress);
}
// ---------- 组卷 ----------
function paperDefaults(){
  return { total: 30, balanced: true, perType: true, sources: new Set(["all"]), picked: new Set() };
}
let paperCfg = paperDefaults();
function openPaper(){
  paperCfg = paperDefaults();
  renderPaperForm();
  document.getElementById("paper-modal").classList.add("show");
}
function closePaper(){ document.getElementById("paper-modal").classList.remove("show"); }
function poolQuestions(){
  // source filter
  let out = [];
  DATA.forEach((c, ci)=>{
    const inAll = paperCfg.sources.has("all");
    const inChap = paperCfg.sources.has("c" + ci);
    const inWrong = paperCfg.sources.has("wrong");
    c.questions.forEach(q=>{
      const p2 = progress[qKey(c,q)];
      const isWrong = p2 && !p2.correct;
      if(inAll || inChap || (inWrong && isWrong)) out.push({ ci, q });
    });
  });
  return out;
}
function shuffleArr(a){
  const arr = [...a];
  for(let i = arr.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function buildBalanced(pool, total){
  // 随机抽题：章内先洗牌，再按章轮转，保证章节均衡且每次不同
  const byChap = new Map();
  pool.forEach(it=>{ if(!byChap.has(it.ci)) byChap.set(it.ci, []); byChap.get(it.ci).push(it.q); });
  const chapIds = [...byChap.keys()].sort((a,b)=>a-b);
  // interleave types within each chapter so a paper mixes 判断/单选/多选
  chapIds.forEach(ci=>{
    const arr = byChap.get(ci);
    arr.sort((a,b)=> TYPE_ORDER[a.type]-TYPE_ORDER[b.type] || a.num-b.num);
    const groups = [[],[],[]];
    arr.forEach(q=> groups[TYPE_ORDER[q.type]].push(q));
    const mixed = [];
    let guard = 0;
    while(mixed.length < arr.length && guard++ < 1000){
      for(let g = 0; g < 3; g++){ if(groups[g].length) mixed.push(groups[g].shift()); }
    }
    byChap.set(ci, shuffleArr(mixed));
  });
  const out = [];
  const ptr = new Map(chapIds.map(ci=>[ci,0]));
  while(out.length < total && ptr.size){
    // round 1: one per chapter; then second pass fill types proportionally
    for(const ci of [...chapIds]){
      if(out.length >= total) break;
      const arr = byChap.get(ci);
      const i = ptr.get(ci);
      if(i < arr.length){ out.push(arr[i]); ptr.set(ci, i+1); }
      else { ptr.delete(ci); }
    }
    if(chapIds.every(ci=>ptr.get(ci) >= byChap.get(ci).length)) break;
  }
  return out;
}
function renderPaperForm(){
  const f = document.getElementById("paper-form");
  f.innerHTML = "";
  // total
  const secT = document.createElement("div");
  secT.className = "pm-sec";
  secT.textContent = "① 题目数量";
  f.appendChild(secT);
  const row = document.createElement("div");
  row.className = "pickrow";
  [10,20,30,50,100].forEach(n=>{
    const b = document.createElement("button");
    b.className = "pick" + (paperCfg.total===n?" on":"");
    b.textContent = n + " 题";
    b.onclick = ()=>{ paperCfg.total = n; renderPaperForm(); };
    row.appendChild(b);
  });
  f.appendChild(row);
  // source
  const secS = document.createElement("div");
  secS.className = "pm-sec";
  secS.textContent = "② 题目来源（可多选）";
  f.appendChild(secS);
  const srcRow = document.createElement("div");
  srcRow.className = "pickrow";
  const nw = wrongList().length;
  [["all","全部题库"],["wrong","仅错题" + (nw?"("+nw+")":"")]].forEach(([k, label])=>{
    const b = document.createElement("button");
    b.className = "pick" + (paperCfg.sources.has(k)?" on":"");
    b.textContent = label;
    b.onclick = ()=>{
      if(paperCfg.sources.has(k)){ paperCfg.sources.delete(k); if(paperCfg.sources.size===0) paperCfg.sources.add(k); }
      else paperCfg.sources.add(k);
      renderPaperForm();
    };
    srcRow.appendChild(b);
  });
  f.appendChild(srcRow);
  const note = document.createElement("div");
  note.className = "pm-note";
  note.textContent = paperCfg.sources.has("all") ? "已选全部题库：按章节自动均衡分配" : "可再下方选择具体章节：";
  f.appendChild(note);
  // chapter picker
  const chRow = document.createElement("div");
  chRow.className = "pickrow";
  DATA.forEach((c, ci)=>{
    const key = "c" + ci;
    const b = document.createElement("button");
    b.className = "pick" + (paperCfg.sources.has(key)?" on":"");
    b.textContent = c.chapter;
    b.onclick = ()=>{
      if(paperCfg.sources.has("all")) paperCfg.sources.delete("all");
      if(paperCfg.sources.has(key)) paperCfg.sources.delete(key); else paperCfg.sources.add(key);
      if(paperCfg.sources.size===0) paperCfg.sources.add("all");
      renderPaperForm();
    };
    chRow.appendChild(b);
  });
  f.appendChild(chRow);
  // options
  const secO = document.createElement("div");
  secO.className = "pm-sec";
  secO.textContent = "③ 组卷方式";
  f.appendChild(secO);
  const optRow = document.createElement("div");
  optRow.className = "pickrow";
  const b1 = document.createElement("button");
  b1.className = "pick" + (paperCfg.balanced?" on":"");
  b1.textContent = "章节均衡分配";
  b1.onclick = ()=>{ paperCfg.balanced = !paperCfg.balanced; renderPaperForm(); };
  optRow.appendChild(b1);
  const b2 = document.createElement("button");
  b2.className = "pick" + (paperCfg.perType?" on":"");
  b2.textContent = "题型顺序排列";
  b2.onclick = ()=>{ paperCfg.perType = !paperCfg.perType; renderPaperForm(); };
  optRow.appendChild(b2);
  f.appendChild(optRow);
  const note2 = document.createElement("div");
  note2.className = "pm-note";
  const pool = poolQuestions();
  note2.textContent = "当前来源共 " + pool.length + " 题" + (pool.length < paperCfg.total ? "（不足 " + paperCfg.total + " 题，将全部取出）" : "");
  f.appendChild(note2);
  // actions
  const act = document.createElement("div");
  act.className = "pm-actions";
  const gen = document.createElement("button");
  gen.className = "tbtn primary";
  gen.textContent = "生成试卷";
  gen.onclick = ()=>{
    let pool2 = poolQuestions();
    let items;
    if(paperCfg.balanced){ items = buildBalanced(pool2, paperCfg.total); }
    else { items = shuffleArr(pool2.map(it=>it.q)).slice(0, paperCfg.total); }
    if(paperCfg.perType){
      const byT = [[],[],[]];
      items.forEach(q=> byT[TYPE_ORDER[q.type]].push(q));
      items = [...shuffleArr(byT[0]), ...shuffleArr(byT[1]), ...shuffleArr(byT[2])];
    }
    paper = { title: "自定义试卷 · " + items.length + " 题", items: items.map(q=>({ q })), startDone: null };
    paper.items.forEach(it=>{ const key = qKey2(it.q); const p3 = progress[key]; it.prev = p3 ? { sel: p3.sel, correct: p3.correct, ts: p3.ts, wrongCount: p3.wrongCount || (p3.correct ? 0 : 1), mastered: p3.mastered || false } : null; it.key = key; delete progress[key]; });
    store.save(progress);
    paper.startDone = stats().done;
    closePaper();
    mode = { name: "paper" };
    renderAll(); window.scrollTo(0,0);
  };
  act.appendChild(gen);
  f.appendChild(act);
}
function renderPaperResult(){
  if(!paper) return "";
  return "";
}
function renderToc(){
  const list = document.getElementById("toc-list");
  list.innerHTML = "";
  DATA.forEach((c,i)=>{
    const done = c.questions.filter(q=>progress[qKey(c,q)]).length;
    const right = c.questions.filter(q=>{const p=progress[qKey(c,q)];return p&&p.correct;}).length;
    const pct = c.questions.length? Math.round(done/c.questions.length*100):0;
    const item = document.createElement("div");
    item.className = "chap-item" + (i===curChap?" on":"");
    const mainDiv = document.createElement("div");
    mainDiv.className = "ci-main";
    const t = document.createElement("div");
    t.className = "ci-title";
    t.textContent = c.title;
    const sub = document.createElement("div");
    sub.className = "ci-sub";
    sub.textContent = "共"+c.questions.length+"题 · 已做"+done+(done?" · 对"+right:"");
    const pb = document.createElement("div");
    pb.className = "ci-pbar";
    const pbi = document.createElement("i");
    pbi.style.width = pct + "%";
    pb.appendChild(pbi);
    mainDiv.appendChild(t); mainDiv.appendChild(sub); mainDiv.appendChild(pb);
    const pctEl = document.createElement("div");
    pctEl.className = "ci-pct";
    pctEl.textContent = pct + "%";
    item.appendChild(mainDiv); item.appendChild(pctEl);
    item.onclick = ()=>{ if(mode.name==="paper") leavePaper(); curChap=i; mode={name:"chap"}; paper=null; progress._chap=i; store.save(progress); closeToc(); renderAll(); window.scrollTo(0,0); };
    list.appendChild(item);
  });
}
function openToc(){ renderToc(); document.getElementById("toc-modal").classList.add("show"); }
function closeToc(){ document.getElementById("toc-modal").classList.remove("show"); }
function renderAll(){ renderHeader(); renderChips(); renderMain(); setTimeout(()=>{ updateFab(); updateTop(); }, 30);
  const inChap = mode.name === "chap";
  document.getElementById("btn-prev").disabled = inChap ? curChap===0 : false;
  document.getElementById("btn-next").disabled = inChap ? curChap===DATA.length-1 : false;
  document.getElementById("btn-prev").textContent = inChap ? "← 上一章" : (mode.name==="wrong" ? "← 错题本" : "← 组卷");
  document.getElementById("btn-next").textContent = inChap ? "下一章 →" : "";
  if(!inChap){ document.getElementById("btn-next").style.display = "none"; }
  else { document.getElementById("btn-next").style.display = ""; }
}
document.getElementById("fab-go").onclick = jumpToResume;
function updateFab(){
  const fab = document.getElementById("fab-go");
  if(mode.name !== "chap"){ fab.classList.remove("hide"); return; }
  const r = findResume();
  if(!r){ fab.classList.remove("hide"); return; }
  const c = DATA[r.ci];
  const k = qKey(c, c.questions[r.qi]);
  const el = document.getElementById("q-" + CSS.escape(k));
  if(!el){ fab.classList.remove("hide"); return; }
  if(typeof el.getBoundingClientRect !== "function") return;
  const rect = el.getBoundingClientRect();
  const inView = rect.top >= 60 && rect.bottom <= (window.innerHeight || 700) - 70;
  if(inView){ fab.classList.add("hide"); } else { fab.classList.remove("hide"); }
}
window.addEventListener("scroll", updateFab, { passive: true });
function updateTop(){
  const bt = document.getElementById("fab-top");
  if((window.scrollY || document.documentElement.scrollTop || 0) > 300){ bt.classList.remove("hide"); }
  else { bt.classList.add("hide"); }
}
window.addEventListener("scroll", updateTop, { passive: true });
document.getElementById("fab-top").onclick = ()=>{ window.scrollTo({ top: 0, behavior: "smooth" }); };
document.getElementById("tn-toc").onclick = openToc;
document.getElementById("tn-wrong").onclick = openWrong;
document.getElementById("tn-paper").onclick = openPaper;
document.getElementById("tn-reset").onclick = openReset;
document.getElementById("paper-close").onclick = closePaper;
document.getElementById("chip-left").onclick = ()=>{ if(mode.name==="chap" && curChap>0){ curChap--; progress._chap=curChap; store.save(progress); renderAll(); window.scrollTo(0,0);} };
document.getElementById("chip-right").onclick = ()=>{ if(mode.name==="chap" && curChap<DATA.length-1){ curChap++; progress._chap=curChap; store.save(progress); renderAll(); window.scrollTo(0,0);} };
document.getElementById("reset-close").onclick = closeReset;
document.getElementById("rst-chap").onclick = doResetChapter;
document.getElementById("rst-all").onclick = doResetAll;
document.getElementById("toc-close").onclick = closeToc;
document.getElementById("btn-prev").onclick = ()=>{ if(mode.name !== "chap"){ if(mode.name==="paper") leavePaper(); mode = {name:"chap"}; paper = null; renderAll(); window.scrollTo(0,0); return; } if(curChap>0){ curChap--; progress._chap=curChap; store.save(progress); renderAll(); window.scrollTo(0,0);} };
document.getElementById("btn-next").onclick = ()=>{ if(curChap<DATA.length-1){ curChap++; progress._chap=curChap; store.save(progress); renderAll(); window.scrollTo(0,0);} };
renderAll();
updateTop();
