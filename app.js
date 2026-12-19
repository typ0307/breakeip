"use strict";
const $ = (s) => document.querySelector(s);
const app = $("#app");
const LS_DONE = "breakeip-done-v2";
const LS_LAST = "breakeip-last-v2";
const LS_CARD = "breakeip-card-v1";
const LS_QUIZ = "breakeip-quiz-v1";
let DATA = null, CARDS = [], QUIZ = [];
let view = { name: "home", series: "theory", lectureId: null };
// 카드 세션
let cardF = { series: "all", lecture: "all", unknownOnly: false };
let cardOrder = [], cardIdx = 0, cardFlipped = false;
// 퀴즈 세션
let quizF = { series: "all", lecture: "all", wrongOnly: false };
let quizOrder = [], quizIdx = 0, quizPicked = null, quizChecked = false, quizScore = 0, quizAnswered = 0;

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const done = () => new Set(load(LS_DONE, []));
const saveDone = (set) => localStorage.setItem(LS_DONE, JSON.stringify([...set]));
const cardState = () => load(LS_CARD, {});
const quizState = () => load(LS_QUIZ, {});
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const seriesOf = (id) => DATA.series.find((s) => s.id === id);
const lecturesOf = (sid) => DATA.lectures.filter((l) => l.series === sid);
const lectureById = (id) => DATA.lectures.find((l) => l.id === id);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function progressOf(list) {
  const d = done();
  const n = list.filter((l) => d.has(l.id)).length;
  return { n, total: list.length, pct: list.length ? Math.round((n / list.length) * 100) : 0 };
}
function bar(p) {
  return `<div class="bar" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p.pct}%"></span></div>`;
}
function setNav() {
  document.querySelectorAll("[data-nav]").forEach((b) => {
    const active = b.dataset.nav === view.name || (view.name === "detail" && b.dataset.nav === "list");
    b.classList.toggle("active", active);
  });
}
function go(next) { view = { ...view, ...next }; render(); window.scrollTo({ top: 0 }); }

function renderHome() {
  const all = progressOf(DATA.lectures);
  const lastId = localStorage.getItem(LS_LAST);
  const last = lastId ? lectureById(lastId) : null;
  const cs = cardState(), qs = quizState();
  const known = CARDS.filter((c) => cs[c.id] === "known").length;
  const correct = QUIZ.filter((q) => qs[q.id] === "correct").length;
  const wrong = QUIZ.filter((q) => qs[q.id] === "wrong").length;
  app.innerHTML = `
    <section class="hero">
      <p class="eyebrow">정보처리기사 실기 · 강의 자료 PPT 41개 정리</p>
      <h1>정처기 뽀개기,<br>강의 순서대로 한 판씩.</h1>
      <p class="sub">핵심이론 10강 · 프로그래밍+데이터 15강 · Python 입문 · 기출 5회 · 모의고사 5회</p>
      <div class="overall">
        <div class="overall-head"><strong>전체 진도</strong><span>${all.n} / ${all.total}강 완료 · ${all.pct}%</span></div>
        ${bar(all)}
      </div>
      ${last ? `<button class="continue" data-open="${last.id}" type="button">이어서 보기 — ${esc(last.title)} →</button>` : ""}
      <div class="review-grid">
        <button class="series-card" data-nav-go="cards" type="button">
          <span class="series-name">플래시카드</span>
          <span class="series-desc">강의별 핵심 개념 암기 카드</span>
          <span class="series-meta">아는 카드 ${known}/${CARDS.length}개</span>
          ${bar({ pct: CARDS.length ? Math.round(known / CARDS.length * 100) : 0 })}
        </button>
        <button class="series-card" data-nav-go="quiz" type="button">
          <span class="series-name">퀴즈</span>
          <span class="series-desc">객관식·OX·단답·코드 출력·SQL</span>
          <span class="series-meta">맞힌 문제 ${correct}/${QUIZ.length}문항${wrong ? ` · 오답 ${wrong}개` : ""}</span>
          ${bar({ pct: QUIZ.length ? Math.round(correct / QUIZ.length * 100) : 0 })}
        </button>
      </div>
    </section>
    <section class="series-grid" aria-label="시리즈 목록">
      ${DATA.series.map((s) => {
        const p = progressOf(lecturesOf(s.id));
        return `<button class="series-card" data-series="${s.id}" type="button">
          <span class="series-name">${esc(s.name)}</span>
          <span class="series-desc">${esc(s.description)}</span>
          <span class="series-meta">${p.n}/${p.total}강 · ${p.pct}%</span>
          ${bar(p)}
        </button>`;
      }).join("")}
    </section>`;
}

function tabsHtml() {
  return `<div class="tabs" role="tablist" aria-label="시리즈 선택">
    ${DATA.series.map((s) => `<button type="button" role="tab" aria-selected="${s.id === view.series}"
      class="tab ${s.id === view.series ? "active" : ""}" data-series="${s.id}">${esc(s.name)}</button>`).join("")}
  </div>`;
}
function cardHtml(l) {
  const isDone = done().has(l.id);
  return `<button class="lecture-card ${isDone ? "done" : ""}" data-open="${l.id}" type="button">
    <span class="lecture-no">${String(l.no).padStart(2, "0")}</span>
    <span class="lecture-main">
      <span class="lecture-title">${esc(l.title)}</span>
      <span class="lecture-kw">${l.keywords.slice(0, 4).map(esc).join(" · ")}</span>
    </span>
    <span class="lecture-side">${isDone ? "완료 ✓" : `${l.pages}p`}</span>
  </button>`;
}
function renderList() {
  const s = seriesOf(view.series);
  const list = lecturesOf(view.series);
  const p = progressOf(list);
  app.innerHTML = `
    ${tabsHtml()}
    <section class="list-head">
      <h2>${esc(s.name)}</h2>
      <p>${esc(s.description)} · ${p.n}/${p.total}강 완료 (${p.pct}%)</p>
      ${bar(p)}
    </section>
    <section class="lecture-list">${list.map(cardHtml).join("")}</section>`;
}

function renderDetail() {
  const l = lectureById(view.lectureId);
  if (!l) return go({ name: "list" });
  localStorage.setItem(LS_LAST, l.id);
  const siblings = lecturesOf(l.series);
  const idx = siblings.findIndex((x) => x.id === l.id);
  const prev = siblings[idx - 1], next = siblings[idx + 1];
  const isDone = done().has(l.id);
  const nCards = CARDS.filter((c) => c.lectureId === l.id).length;
  const nQuiz = QUIZ.filter((q) => q.lectureId === l.id).length;
  app.innerHTML = `
    <button class="back" data-back type="button">← ${esc(seriesOf(l.series).name)} 목록</button>
    <article class="detail">
      <p class="eyebrow">${esc(seriesOf(l.series).name)} · ${l.no}번째 · 자료 ${l.pages}페이지</p>
      <h2>${esc(l.title)}</h2>
      <div class="chips">${l.keywords.map((k) => `<span class="chip">${esc(k)}</span>`).join("")}</div>
      <p class="summary">${esc(l.summary)}</p>
      ${l.sections.map((sec, i) => `
        <details class="section" ${i === 0 ? "open" : ""}>
          <summary>${esc(sec.heading)}</summary>
          <ul>${sec.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>
        </details>`).join("")}
      <section class="checkpoints">
        <h3>학습 체크포인트</h3>
        <ul>${l.checkpoints.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      </section>
      <div class="review-btns">
        ${nCards ? `<button type="button" data-lecture-cards="${l.id}">이 강의 카드 ${nCards}개</button>` : ""}
        ${nQuiz ? `<button type="button" data-lecture-quiz="${l.id}">이 강의 퀴즈 ${nQuiz}문항</button>` : ""}
      </div>
      <button class="done-btn ${isDone ? "on" : ""}" data-done="${l.id}" type="button">
        ${isDone ? "완료 취소하기" : "이 강의 완료로 표시 ✓"}
      </button>
      <nav class="prevnext" aria-label="이전 다음 강의">
        ${prev ? `<button type="button" data-open="${prev.id}">← 이전<br><span>${esc(prev.title)}</span></button>` : "<span></span>"}
        ${next ? `<button type="button" data-open="${next.id}">다음 →<br><span>${esc(next.title)}</span></button>` : "<span></span>"}
      </nav>
    </article>`;
}

// ---------- 공통 필터 ----------
function filterHtml(kind, f) {
  const lectures = f.series === "all" ? DATA.lectures : lecturesOf(f.series);
  return `<div class="filters">
    <label>시리즈
      <select data-filter="${kind}-series" aria-label="시리즈 필터">
        <option value="all" ${f.series === "all" ? "selected" : ""}>전체 시리즈</option>
        ${DATA.series.map((s) => `<option value="${s.id}" ${f.series === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
      </select>
    </label>
    <label>강의
      <select data-filter="${kind}-lecture" aria-label="강의 필터">
        <option value="all" ${f.lecture === "all" ? "selected" : ""}>전체 강의</option>
        ${lectures.map((l) => `<option value="${l.id}" ${f.lecture === l.id ? "selected" : ""}>${esc(l.title)}</option>`).join("")}
      </select>
    </label>
  </div>`;
}
function filtered(items, f) {
  return items.filter((it) => {
    const l = lectureById(it.lectureId);
    if (!l) return false;
    if (f.series !== "all" && l.series !== f.series) return false;
    if (f.lecture !== "all" && it.lectureId !== f.lecture) return false;
    return true;
  });
}
function sourceChip(it) {
  const l = lectureById(it.lectureId);
  return `<div class="chips">
    <span class="chip ${it.source === "추가" ? "chip-add" : "chip-ppt"}">${it.source === "추가" ? "추가 개념" : "PPT 기반"}</span>
    ${l ? `<span class="chip">${esc(l.title)}</span>` : ""}
  </div>`;
}

// ---------- 플래시카드 ----------
function resetCards(shuffled) {
  let list = filtered(CARDS, cardF);
  if (cardF.unknownOnly) {
    const cs = cardState();
    list = list.filter((c) => cs[c.id] !== "known");
  }
  cardOrder = shuffled ? shuffle(list.map((c) => c.id)) : list.map((c) => c.id);
  cardIdx = 0; cardFlipped = false;
}
function renderCards() {
  if (!cardOrder.length && !renderCards._init) { resetCards(false); }
  renderCards._init = true;
  const cs = cardState();
  const known = CARDS.filter((c) => cs[c.id] === "known").length;
  const cur = CARDS.find((c) => c.id === cardOrder[cardIdx]);
  app.innerHTML = `
    <section class="list-head">
      <h2>플래시카드</h2>
      <p>전체 ${CARDS.length}개 중 아는 카드 ${known}개 · 카드를 눌러 뒤집어 보세요</p>
      ${bar({ pct: CARDS.length ? Math.round(known / CARDS.length * 100) : 0 })}
    </section>
    ${filterHtml("card", cardF)}
    <div class="tool-row">
      <button type="button" class="tool ${cardF.unknownOnly ? "on" : ""}" data-card-unknown>모르는 것만</button>
      <button type="button" class="tool" data-card-shuffle>셔플</button>
      <span class="tool-meta">${cardOrder.length ? `${cardIdx + 1} / ${cardOrder.length}` : "0개"}</span>
    </div>
    ${cur ? `
      ${sourceChip(cur)}
      <button type="button" class="flashcard ${cardFlipped ? "flipped" : ""}" data-card-flip aria-label="카드 뒤집기">
        <span class="flash-label">${cardFlipped ? "답" : "질문"}</span>
        <span class="flash-text">${esc(cardFlipped ? cur.back : cur.front)}</span>
        ${cardFlipped && cur.note ? `<span class="flash-note">${esc(cur.note)}</span>` : ""}
        <span class="flash-hint">${cardFlipped ? "" : "눌러서 답 보기"}</span>
      </button>
      <div class="judge-row">
        <button type="button" class="judge unknown" data-card-judge="unknown">모르겠어요</button>
        <button type="button" class="judge known" data-card-judge="known">알아요 ✓</button>
      </div>
      <nav class="prevnext" aria-label="카드 이동">
        <button type="button" data-card-move="-1" ${cardIdx === 0 ? "disabled" : ""}>← 이전 카드</button>
        <button type="button" data-card-move="1" ${cardIdx >= cardOrder.length - 1 ? "disabled" : ""}>다음 카드 →</button>
      </nav>`
    : `<p class="loading">조건에 맞는 카드가 없어요. 필터를 바꿔 보세요.</p>`}`;
}

// ---------- 퀴즈 ----------
function resetQuiz(shuffled) {
  let list = filtered(QUIZ, quizF);
  if (quizF.wrongOnly) {
    const qs = quizState();
    list = list.filter((q) => qs[q.id] === "wrong");
  }
  quizOrder = shuffled ? shuffle(list.map((q) => q.id)) : list.map((q) => q.id);
  quizIdx = 0; quizPicked = null; quizChecked = false; quizScore = 0; quizAnswered = 0;
}
const TYPE_LABEL = { choice: "객관식", ox: "OX", short: "단답", code: "코드 출력 예측", sql: "SQL" };
function isCorrect(q, picked) {
  if (Array.isArray(q.choices)) return picked === q.answer;
  const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, " ");
  const answers = [q.answer, ...(q.accept || [])].map(norm);
  return answers.includes(norm(picked ?? ""));
}
function renderQuiz() {
  if (!quizOrder.length && !renderQuiz._init) resetQuiz(true);
  renderQuiz._init = true;
  const qs = quizState();
  const wrongList = QUIZ.filter((q) => qs[q.id] === "wrong");
  const cur = QUIZ.find((q) => q.id === quizOrder[quizIdx]);
  const finished = quizOrder.length > 0 && quizIdx >= quizOrder.length;
  let body = "";
  if (finished) {
    body = `<section class="summary quiz-result">
      <h3>퀴즈 완료</h3>
      <p>${quizAnswered}문항 중 ${quizScore}문항 정답 (${quizAnswered ? Math.round(quizScore / quizAnswered * 100) : 0}%)</p>
      <div class="tool-row">
        <button type="button" class="tool" data-quiz-restart>다시 풀기</button>
        ${wrongList.length ? `<button type="button" class="tool on" data-quiz-wrong>오답 ${wrongList.length}개만 다시 풀기</button>` : ""}
      </div>
    </section>`;
  } else if (cur) {
    const hasChoices = Array.isArray(cur.choices);
    body = `
      ${sourceChip(cur)}
      <article class="quiz-card">
        <p class="eyebrow">${TYPE_LABEL[cur.type] || cur.type} · ${quizIdx + 1} / ${quizOrder.length} · 점수 ${quizScore}/${quizAnswered}</p>
        <p class="quiz-q">${esc(cur.question)}</p>
        ${hasChoices ? `<div class="choices">
          ${cur.choices.map((c, i) => {
            let cls = "";
            if (quizChecked && i === cur.answer) cls = "right";
            else if (quizChecked && i === quizPicked) cls = "wrong-pick";
            else if (!quizChecked && i === quizPicked) cls = "picked";
            return `<button type="button" class="choice ${cls}" data-quiz-pick="${i}" ${quizChecked ? "disabled" : ""}>${esc(c)}</button>`;
          }).join("")}
        </div>` : `
          <input id="quizInput" type="text" placeholder="답을 입력하세요" autocomplete="off"
            value="${esc(quizPicked ?? "")}" ${quizChecked ? "disabled" : ""} aria-label="답 입력">`}
        ${quizChecked ? `<div class="feedback ${isCorrect(cur, quizPicked) ? "ok" : "no"}">
            <strong>${isCorrect(cur, quizPicked) ? "정답이에요 ✓" : "아쉬워요"}</strong>
            ${isCorrect(cur, quizPicked) ? "" : `<p>정답: ${esc(hasChoices ? cur.choices[cur.answer] : cur.answer)}</p>`}
            <p>${esc(cur.explanation)}</p>
          </div>
          <button type="button" class="done-btn" data-quiz-next>${quizIdx >= quizOrder.length - 1 ? "결과 보기" : "다음 문제 →"}</button>`
        : `<button type="button" class="done-btn" data-quiz-check>채점하기</button>`}
      </article>`;
  } else {
    body = `<p class="loading">조건에 맞는 문제가 없어요. 필터를 바꿔 보세요.</p>`;
  }
  app.innerHTML = `
    <section class="list-head">
      <h2>퀴즈</h2>
      <p>전체 ${QUIZ.length}문항 · 오답 ${wrongList.length}개 저장됨</p>
    </section>
    ${filterHtml("quiz", quizF)}
    <div class="tool-row">
      <button type="button" class="tool ${quizF.wrongOnly ? "on" : ""}" data-quiz-wrong>오답만 풀기</button>
      <button type="button" class="tool" data-quiz-restart>처음부터·셔플</button>
    </div>
    ${body}
    ${wrongList.length ? `<section class="checkpoints">
      <h3>오답 목록 (${wrongList.length}개)</h3>
      <ul>${wrongList.slice(0, 10).map((q) => `<li>${esc(q.question.split("\n")[0])} <span class="wrong-lecture">— ${esc(lectureById(q.lectureId)?.title || "")}</span></li>`).join("")}</ul>
    </section>` : ""}`;
}

function render() {
  if (!DATA) return;
  setNav();
  ({ home: renderHome, list: renderList, detail: renderDetail, cards: renderCards, quiz: renderQuiz })[view.name]();
}

document.addEventListener("click", (e) => {
  const open = e.target.closest("[data-open]");
  if (open) return go({ name: "detail", lectureId: open.dataset.open, series: lectureById(open.dataset.open).series });
  const ser = e.target.closest("[data-series]");
  if (ser) return go({ name: "list", series: ser.dataset.series });
  if (e.target.closest("[data-back]")) return go({ name: "list" });
  const navGo = e.target.closest("[data-nav-go]");
  if (navGo) return go({ name: navGo.dataset.navGo });
  const nav = e.target.closest("[data-nav]");
  if (nav) return go({ name: nav.dataset.nav });
  const doneBtn = e.target.closest("[data-done]");
  if (doneBtn) {
    const set = done();
    set.has(doneBtn.dataset.done) ? set.delete(doneBtn.dataset.done) : set.add(doneBtn.dataset.done);
    saveDone(set); render(); return;
  }
  const lc = e.target.closest("[data-lecture-cards]");
  if (lc) {
    const l = lectureById(lc.dataset.lectureCards);
    cardF = { series: l.series, lecture: l.id, unknownOnly: false };
    resetCards(false); return go({ name: "cards" });
  }
  const lq = e.target.closest("[data-lecture-quiz]");
  if (lq) {
    const l = lectureById(lq.dataset.lectureQuiz);
    quizF = { series: l.series, lecture: l.id, wrongOnly: false };
    resetQuiz(true); return go({ name: "quiz" });
  }
  // 카드
  if (e.target.closest("[data-card-flip]")) { cardFlipped = !cardFlipped; render(); return; }
  if (e.target.closest("[data-card-shuffle]")) { resetCards(true); render(); return; }
  if (e.target.closest("[data-card-unknown]")) { cardF.unknownOnly = !cardF.unknownOnly; resetCards(false); render(); return; }
  const judge = e.target.closest("[data-card-judge]");
  if (judge) {
    const cur = CARDS.find((c) => c.id === cardOrder[cardIdx]);
    if (cur) {
      const cs = cardState(); cs[cur.id] = judge.dataset.cardJudge;
      localStorage.setItem(LS_CARD, JSON.stringify(cs));
    }
    if (cardIdx < cardOrder.length - 1) cardIdx++;
    cardFlipped = false; render(); return;
  }
  const move = e.target.closest("[data-card-move]");
  if (move) {
    cardIdx = Math.min(Math.max(cardIdx + Number(move.dataset.cardMove), 0), cardOrder.length - 1);
    cardFlipped = false; render(); return;
  }
  // 퀴즈
  const pick = e.target.closest("[data-quiz-pick]");
  if (pick && !quizChecked) { quizPicked = Number(pick.dataset.quizPick); render(); return; }
  if (e.target.closest("[data-quiz-check]")) {
    const cur = QUIZ.find((q) => q.id === quizOrder[quizIdx]);
    if (!cur) return;
    if (!Array.isArray(cur.choices)) {
      const input = $("#quizInput");
      quizPicked = input ? input.value : "";
      if (!String(quizPicked).trim()) return;
    } else if (quizPicked === null) return;
    quizChecked = true; quizAnswered++;
    const ok = isCorrect(cur, quizPicked);
    if (ok) quizScore++;
    const qs = quizState(); qs[cur.id] = ok ? "correct" : "wrong";
    localStorage.setItem(LS_QUIZ, JSON.stringify(qs));
    render(); return;
  }
  if (e.target.closest("[data-quiz-next]")) {
    quizIdx++; quizPicked = null; quizChecked = false; render(); return;
  }
  if (e.target.closest("[data-quiz-restart]")) { resetQuiz(true); render(); return; }
  if (e.target.closest("[data-quiz-wrong]")) {
    quizF.wrongOnly = !quizF.wrongOnly; resetQuiz(true); render(); return;
  }
});
document.addEventListener("change", (e) => {
  const sel = e.target.closest("[data-filter]");
  if (!sel) return;
  const [kind, key] = sel.dataset.filter.split("-");
  if (kind === "card") {
    cardF[key] = sel.value;
    if (key === "series") cardF.lecture = "all";
    resetCards(false);
  } else {
    quizF[key] = sel.value;
    if (key === "series") quizF.lecture = "all";
    resetQuiz(true);
  }
  render();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "quizInput" && !quizChecked) {
    e.preventDefault();
    document.querySelector("[data-quiz-check]")?.click();
  }
});
$("#brandBtn").addEventListener("click", () => go({ name: "home" }));

Promise.all([
  fetch("data/lectures.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
  fetch("data/flashcards.json").then((r) => (r.ok ? r.json() : [])).catch(() => []),
  fetch("data/quiz.json").then((r) => (r.ok ? r.json() : [])).catch(() => []),
]).then(([d, cards, quiz]) => {
  DATA = d;
  CARDS = Array.isArray(cards) ? cards : cards.cards || [];
  QUIZ = Array.isArray(quiz) ? quiz : quiz.quiz || [];
  render();
}).catch(() => { app.innerHTML = '<p class="loading">강의 데이터를 불러오지 못했어요. 새로고침해 주세요.</p>'; });
