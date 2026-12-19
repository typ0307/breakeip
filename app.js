const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const LS_KEY = "breakeip-progress-v1";
let progress = loadProgress();
let flashcards = [], quiz = [], taxonomy = null, theoryDocs = [];
let flashList = [], flashIdx = 0, flashFlipped = false;
let quizList = [], quizIdx = 0;
let currentTheory = null;

const FALLBACK_LABELS = {
  "db-theory":"DB 이론","dev-env":"개발 환경","algorithm":"자료구조·알고리즘",
  "interface-security":"인터페이스·보안","os-network":"OS·네트워크","sql":"SQL",
  "requirements":"요구사항·방법론","design":"설계·UML·패턴","test":"테스트",
  "c":"C","java":"Java","python":"Python","new-tech":"신기술 용어"
};
function label(id){
  const c = taxonomy?.categories?.find(x=>x.id===id);
  return c ? c.label : (FALLBACK_LABELS[id] || id);
}
function loadProgress(){
  try{ return JSON.parse(localStorage.getItem(LS_KEY)) || {known:{},unknown:{},quiz:{},theoryRead:{}}; }
  catch{ return {known:{},unknown:{},quiz:{},theoryRead:{}}; }
}
function saveProgress(){ localStorage.setItem(LS_KEY, JSON.stringify(progress)); renderProgress(); }
function esc(s){ return String(s??"").replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m])); }

function showView(name){
  $$(".view").forEach(v=>v.classList.toggle("active", v.id==="view-"+name));
  $$(".tabs button").forEach(b=>b.classList.toggle("active", b.dataset.view===name));
  window.scrollTo({top:0,behavior:"smooth"});
}
$$(".tabs button").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.goto)));

async function init(){
  const [fc,qz,tx] = await Promise.all([
    fetch("data/flashcards.json").then(r=>r.json()),
    fetch("data/quiz.json").then(r=>r.json()),
    fetch("data/taxonomy.json").then(r=>r.json())
  ]);
  flashcards = fc; quiz = qz; taxonomy = tx;
  theoryDocs = await Promise.all(tx.supplements.map(async s=>{
    const text = await fetch("data/theory/"+s.file).then(r=>r.text());
    return {...s, text};
  }));
  $("#home-flash-count").textContent = flashcards.length;
  $("#home-quiz-count").textContent = quiz.length;
  renderCategories(); renderTheoryLists(); setupFilters();
  flashList = [...flashcards]; quizList = [...quiz];
  renderFlash(); renderQuiz(); renderProgress(); renderWrong();
}
function renderCategories(){
  const counts = {};
  [...flashcards,...quiz].forEach(x=>counts[x.category]=(counts[x.category]||0)+1);
  $("#category-list").innerHTML = Object.keys(counts).sort()
    .map(id=>`<li>${esc(label(id))}<span>${counts[id]}개</span></li>`).join("");
}
function theoryItemHTML(doc){
  const done = progress.theoryRead[doc.id] ? " done" : "";
  const mark = progress.theoryRead[doc.id] ? " · 읽음 ✓" : "";
  return `<button class="theory-item${done}" data-theory="${esc(doc.id)}"><strong>${esc(doc.title)}</strong><span>${esc(doc.file)}${mark}</span></button>`;
}
function renderTheoryLists(){
  const html = theoryDocs.map(theoryItemHTML).join("");
  $("#theory-list").innerHTML = html;
  $("#home-theory-list").innerHTML = html;
  $$("[data-theory]").forEach(b=>b.addEventListener("click",()=>openTheory(b.dataset.theory)));
}
function mdToHtml(md){
  const lines = md.split(/\r?\n/); let html="", inList=false, inCode=false, code=[];
  const inline = s => esc(s)
    .replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>")
    .replace(/`([^`]+)`/g,"<code>$1</code>");
  const closeList = ()=>{ if(inList){ html+="</ul>"; inList=false; } };
  for(const line of lines){
    if(line.trim().startsWith("```")){
      if(inCode){ html += `<pre><code>${esc(code.join("\n"))}</code></pre>`; code=[]; inCode=false; }
      else { closeList(); inCode=true; }
      continue;
    }
    if(inCode){ code.push(line); continue; }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if(h){ closeList(); const lv=h[1].length; html+=`<h${lv}>${inline(h[2])}</h${lv}>`; continue; }
    const li = line.match(/^\s*[-*]\s+(.*)/);
    if(li){ if(!inList){ html+="<ul>"; inList=true; } html+=`<li>${inline(li[1])}</li>`; continue; }
    if(!line.trim()){ closeList(); continue; }
    closeList(); html+=`<p>${inline(line)}</p>`;
  }
  closeList();
  if(inCode) html += `<pre><code>${esc(code.join("\n"))}</code></pre>`;
  return html;
}
function openTheory(id){
  currentTheory = theoryDocs.find(d=>d.id===id);
  if(!currentTheory) return;
  showView("theory");
  $("#theory-list").hidden = true;
  $("#theory-reader").hidden = false;
  $("#theory-content").innerHTML = mdToHtml(currentTheory.text);
  $("#theory-done").textContent = progress.theoryRead[id] ? "읽음 표시됨 ✓" : "읽음 표시";
}
$("#theory-back").addEventListener("click",()=>{
  $("#theory-reader").hidden = true; $("#theory-list").hidden = false;
});
$("#theory-done").addEventListener("click",()=>{
  if(!currentTheory) return;
  progress.theoryRead[currentTheory.id] = true; saveProgress(); renderTheoryLists();
  $("#theory-done").textContent = "읽음 표시됨 ✓";
});

function setupFilters(){
  const mk = (sel, items)=>{
    const cats = [...new Set(items.map(x=>x.category))].sort();
    sel.innerHTML = `<option value="">전체 분야</option>` + cats.map(c=>`<option value="${esc(c)}">${esc(label(c))}</option>`).join("");
  };
  mk($("#flash-filter"), flashcards); mk($("#quiz-filter"), quiz);
  $("#flash-filter").addEventListener("change",e=>{
    const v=e.target.value; flashList = v?flashcards.filter(x=>x.category===v):[...flashcards];
    flashIdx=0; flashFlipped=false; renderFlash();
  });
  $("#quiz-filter").addEventListener("change",e=>{
    const v=e.target.value; quizList = v?quiz.filter(x=>x.category===v):[...quiz];
    quizIdx=0; renderQuiz();
  });
}
function renderFlash(){
  const card = flashList[flashIdx];
  if(!card){ $("#flash-text").textContent="카드가 없습니다."; return; }
  $("#flash-category").textContent = label(card.category);
  $("#flash-text").textContent = flashFlipped ? card.back : card.front;
  $("#flash-card").classList.toggle("flipped", flashFlipped);
  $("#flash-counter").textContent = `${flashIdx+1} / ${flashList.length}`;
  const st = progress.known[card.id] ? "아는 것으로 표시됨 ✓" : progress.unknown[card.id] ? "모르는 것으로 표시됨" : "아직 표시 안 함";
  $("#flash-status").textContent = st;
}
function flipFlash(){ flashFlipped=!flashFlipped; renderFlash(); }
$("#flash-card").addEventListener("click",flipFlash);
$("#flash-card").addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); flipFlash(); }});
$("#flash-next").addEventListener("click",()=>{ flashIdx=(flashIdx+1)%flashList.length; flashFlipped=false; renderFlash(); });
$("#flash-prev").addEventListener("click",()=>{ flashIdx=(flashIdx-1+flashList.length)%flashList.length; flashFlipped=false; renderFlash(); });
$("#flash-shuffle").addEventListener("click",()=>{
  flashList.sort(()=>Math.random()-.5); flashIdx=0; flashFlipped=false; renderFlash();
});
$("#flash-known").addEventListener("click",()=>{
  const c=flashList[flashIdx]; progress.known[c.id]=true; delete progress.unknown[c.id]; saveProgress();
  flashIdx=(flashIdx+1)%flashList.length; flashFlipped=false; renderFlash();
});
$("#flash-unknown").addEventListener("click",()=>{
  const c=flashList[flashIdx]; progress.unknown[c.id]=true; delete progress.known[c.id]; saveProgress();
  flashIdx=(flashIdx+1)%flashList.length; flashFlipped=false; renderFlash();
});

function normalize(s){ return String(s||"").trim().toLowerCase().replace(/\s+/g,""); }
function renderQuiz(){
  const q = quizList[quizIdx];
  if(!q) return;
  $("#quiz-category").textContent = label(q.category);
  $("#quiz-question").textContent = q.question;
  $("#quiz-counter").textContent = `${quizIdx+1} / ${quizList.length}`;
  $("#quiz-answer").value = progress.quiz[q.id]?.given || "";
  const r = $("#quiz-result");
  if(progress.quiz[q.id]){
    const rec = progress.quiz[q.id];
    r.hidden=false; r.className = rec.correct ? "correct" : "wrong";
    r.innerHTML = `<strong>${rec.correct?"정답입니다 ✓":"오답입니다"}</strong><br>정답: ${esc(q.answer)}<br>${esc(q.explanation)}`;
  } else { r.hidden=true; r.innerHTML=""; }
  renderScore();
}
function renderScore(){
  const done = Object.values(progress.quiz);
  const correct = done.filter(x=>x.correct).length;
  $("#quiz-score").textContent = `점수 ${correct} / ${quiz.length} (푼 문제 ${done.length})`;
}
function checkQuiz(showOnly=false){
  const q = quizList[quizIdx]; if(!q) return;
  const given = $("#quiz-answer").value;
  const correct = !showOnly && normalize(given) === normalize(q.answer);
  if(!showOnly) progress.quiz[q.id] = {correct, given};
  else if(!progress.quiz[q.id]) progress.quiz[q.id] = {correct:false, given:"(답 보기)"};
  saveProgress(); renderQuiz(); renderWrong();
}
$("#quiz-check").addEventListener("click",()=>checkQuiz(false));
$("#quiz-show").addEventListener("click",()=>checkQuiz(true));
$("#quiz-answer").addEventListener("keydown",e=>{ if(e.key==="Enter") checkQuiz(false); });
$("#quiz-next").addEventListener("click",()=>{ quizIdx=(quizIdx+1)%quizList.length; renderQuiz(); });
$("#quiz-prev").addEventListener("click",()=>{ quizIdx=(quizIdx-1+quizList.length)%quizList.length; renderQuiz(); });
function renderWrong(){
  const wrong = quiz.filter(q=>progress.quiz[q.id] && !progress.quiz[q.id].correct);
  $("#wrong-list").innerHTML = wrong.length
    ? wrong.map(q=>`<li><strong>${esc(label(q.category))}</strong> ${esc(q.question)}<br><span class="muted">정답: ${esc(q.answer)}</span></li>`).join("")
    : `<li class="muted">아직 오답이 없습니다.</li>`;
}

function renderProgress(){
  const known = Object.keys(progress.known||{}).length;
  const correct = Object.values(progress.quiz||{}).filter(x=>x.correct).length;
  const read = Object.keys(progress.theoryRead||{}).length;
  if(flashcards.length){
    $("#prog-flash").textContent = `${known} / ${flashcards.length}`;
    $("#bar-flash").style.width = (known/flashcards.length*100)+"%";
    $("#prog-quiz").textContent = `${correct} / ${quiz.length}`;
    $("#bar-quiz").style.width = (correct/quiz.length*100)+"%";
    $("#prog-theory").textContent = `${read} / ${theoryDocs.length||8}`;
    $("#bar-theory").style.width = (read/(theoryDocs.length||8)*100)+"%";
  }
  renderScore();
}
$("#reset-progress").addEventListener("click",()=>{
  if(!confirm("학습 진도를 초기화할까요?")) return;
  progress = {known:{},unknown:{},quiz:{},theoryRead:{}};
  saveProgress(); renderTheoryLists(); renderFlash(); renderQuiz(); renderWrong();
});

function snippet(text, kw){
  const i = text.toLowerCase().indexOf(kw.toLowerCase());
  if(i<0) return text.slice(0,120);
  return text.slice(Math.max(0,i-40), i+kw.length+60).replace(/\s+/g," ");
}
function doSearch(){
  const kw = $("#search-input").value.trim();
  const box = $("#search-results");
  if(!kw){ box.innerHTML = `<p class="muted">검색어를 입력하세요.</p>`; return; }
  const low = kw.toLowerCase();
  const th = theoryDocs.filter(d=>(d.title+d.text).toLowerCase().includes(low));
  const fc = flashcards.filter(c=>(c.front+c.back).toLowerCase().includes(low));
  const qz = quiz.filter(q=>(q.question+q.answer+q.explanation).toLowerCase().includes(low));
  let html = `<p class="muted">이론 ${th.length} · 플래시카드 ${fc.length} · 퀴즈 ${qz.length}</p>`;
  if(th.length) html += `<div class="search-group"><h3>이론</h3>` + th.map(d=>
    `<button class="search-item" data-open-theory="${esc(d.id)}"><strong>${esc(d.title)}</strong><span>${esc(snippet(d.text,kw))}</span></button>`).join("") + `</div>`;
  if(fc.length) html += `<div class="search-group"><h3>플래시카드</h3>` + fc.map(c=>
    `<button class="search-item" data-open-flash="${esc(c.id)}"><strong>${esc(c.front)}</strong><span>${esc(label(c.category))} · ${esc(c.back)}</span></button>`).join("") + `</div>`;
  if(qz.length) html += `<div class="search-group"><h3>퀴즈</h3>` + qz.map(q=>
    `<button class="search-item" data-open-quiz="${esc(q.id)}"><strong>${esc(q.question)}</strong><span>${esc(label(q.category))} · 정답: ${esc(q.answer)}</span></button>`).join("") + `</div>`;
  if(!th.length && !fc.length && !qz.length) html += `<p>결과가 없습니다.</p>`;
  box.innerHTML = html;
  $$("[data-open-theory]").forEach(b=>b.addEventListener("click",()=>openTheory(b.dataset.openTheory)));
  $$("[data-open-flash]").forEach(b=>b.addEventListener("click",()=>{
    $("#flash-filter").value=""; flashList=[...flashcards];
    flashIdx = flashList.findIndex(c=>c.id===b.dataset.openFlash); flashFlipped=false;
    showView("flash"); renderFlash();
  }));
  $$("[data-open-quiz]").forEach(b=>b.addEventListener("click",()=>{
    $("#quiz-filter").value=""; quizList=[...quiz];
    quizIdx = quizList.findIndex(q=>q.id===b.dataset.openQuiz);
    showView("quiz"); renderQuiz();
  }));
}
$("#search-btn").addEventListener("click",doSearch);
$("#search-input").addEventListener("keydown",e=>{ if(e.key==="Enter") doSearch(); });

init().catch(err=>{
  document.querySelector("main").innerHTML = `<article class="card"><h2>데이터를 불러오지 못했습니다</h2><p class="muted">${esc(err.message)}</p><p>로컬 파일로 직접 열면 브라우저 보안 정책 때문에 데이터 로딩이 막힐 수 있습니다. 정적 서버나 배포 주소에서 열어 주세요.</p></article>`;
});
