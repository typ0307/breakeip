"use strict";
const $ = (s) => document.querySelector(s);
const app = $("#app");
const LS_DONE = "breakeip-done-v2";
const LS_LAST = "breakeip-last-v2";
let DATA = null;
let view = { name: "home", series: "theory", lectureId: null, query: "" };

const done = () => { try { return new Set(JSON.parse(localStorage.getItem(LS_DONE) || "[]")); } catch { return new Set(); } };
const saveDone = (set) => localStorage.setItem(LS_DONE, JSON.stringify([...set]));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const seriesOf = (id) => DATA.series.find((s) => s.id === id);
const lecturesOf = (sid) => DATA.lectures.filter((l) => l.series === sid);
const lectureById = (id) => DATA.lectures.find((l) => l.id === id);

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
      <button class="done-btn ${isDone ? "on" : ""}" data-done="${l.id}" type="button">
        ${isDone ? "완료 취소하기" : "이 강의 완료로 표시 ✓"}
      </button>
      <nav class="prevnext" aria-label="이전 다음 강의">
        ${prev ? `<button type="button" data-open="${prev.id}">← 이전<br><span>${esc(prev.title)}</span></button>` : "<span></span>"}
        ${next ? `<button type="button" data-open="${next.id}">다음 →<br><span>${esc(next.title)}</span></button>` : "<span></span>"}
      </nav>
    </article>`;
}

function renderSearch() {
  const q = view.query.trim().toLowerCase();
  const results = q ? DATA.lectures.filter((l) =>
    `${l.title} ${l.keywords.join(" ")} ${l.summary}`.toLowerCase().includes(q)) : [];
  app.innerHTML = `
    <section class="search-head">
      <h2>강의 검색</h2>
      <input id="searchInput" type="search" placeholder="예: 포인터, 스케줄링, SQL, UML"
        value="${esc(view.query)}" autocomplete="off" aria-label="강의 검색어">
      <p class="sub">${q ? `${results.length}개 강의를 찾았어요.` : "강의 제목과 핵심 키워드로 찾을 수 있어요."}</p>
    </section>
    <section class="lecture-list">${results.map(cardHtml).join("")}</section>`;
  const input = $("#searchInput");
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
  input.addEventListener("input", (e) => { view.query = e.target.value; renderSearch(); });
}

function render() {
  if (!DATA) return;
  setNav();
  ({ home: renderHome, list: renderList, detail: renderDetail, search: renderSearch })[view.name]();
}

document.addEventListener("click", (e) => {
  const open = e.target.closest("[data-open]");
  if (open) return go({ name: "detail", lectureId: open.dataset.open, series: lectureById(open.dataset.open).series });
  const ser = e.target.closest("[data-series]");
  if (ser) return go({ name: "list", series: ser.dataset.series });
  if (e.target.closest("[data-back]")) return go({ name: "list" });
  const nav = e.target.closest("[data-nav]");
  if (nav) return go({ name: nav.dataset.nav });
  const doneBtn = e.target.closest("[data-done]");
  if (doneBtn) {
    const set = done();
    set.has(doneBtn.dataset.done) ? set.delete(doneBtn.dataset.done) : set.add(doneBtn.dataset.done);
    saveDone(set); render();
  }
});
$("#brandBtn").addEventListener("click", () => go({ name: "home" }));

fetch("data/lectures.json")
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((d) => { DATA = d; render(); })
  .catch(() => { app.innerHTML = '<p class="loading">강의 데이터를 불러오지 못했어요. 새로고침해 주세요.</p>'; });
