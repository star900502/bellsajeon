/* 벨과사전 테스트 사이트 — 서버 없이 data.json 하나로 동작해요. */
(() => {
  const MAEUM = "https://star900502.github.io/maeum-yangsik/";
  const K = { jjim: "bellsajeon.jjim", maeum: "bellsajeon.maeum", adult: "bellsajeon.adult", recent: "bellsajeon.recent" };
  const PLATS = [["리디", "리디"], ["봄툰", "봄툰"], ["레진코믹스", "레진"], ["미스터블루", "미스터블루"]];
  const SORTS = [["rec", "추천순"], ["new", "최근 시작순"], ["title", "제목순"]];
  const EXAMPLES = ["현대극", "ㅇㅇ버스", "역키잡", "광공", "오피스"];
  const SITE = "벨과사전";
  const ICON_OUT = '<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const ICON_HEART = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>';
  const ICON_BOOK = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/></svg>';
  const ICON_SHARE = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5"/></svg>';
  const ICON_X = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  const app = document.getElementById("app");
  const sheetRoot = document.getElementById("sheet-root");
  let D = null, hidden = new Set(), dictTags = new Set(), byId = {}, tagCat = {};
  const S = { q: "", sel: [], plats: [], done: false, sort: "rec", cat: "세계관", tq: "", tcat: "세계관", open: "" };
  let homeScroll = 0, lastRoute = "", firstRoute = true;

  // ---------- storage ----------
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let jjim = load(K.jjim, []);
  let recent = load(K.recent, []);
  let maeumOn = load(K.maeum, false);
  let adult = sessionStorage.getItem(K.adult) === "1";

  // ---------- helpers ----------
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const short = n => n === "레진코믹스" ? "레진" : n;
  const allTags = w => [].concat(...Object.values(w.g));
  const visTags = w => allTags(w).filter(t => !hidden.has(t));
  const names = w => w.cr.map(c => c[1]).join(", ");
  const creditLine = w => w.cr.map(c => `${c[0]} ${c[1]}`).join(" · ");
  const plats = w => [...new Set(w.p.map(p => p.name))];
  const mainAuthor = w => (w.cr.find(c => c[0] !== "원작") || ["", ""])[1];
  const maeumUrl = (w, p) => `${MAEUM}?title=${encodeURIComponent(w.t)}&url=${encodeURIComponent(p.url)}&platform=${encodeURIComponent(short(p.name))}&author=${encodeURIComponent(mainAuthor(w))}&tags=${encodeURIComponent(visTags(w).join(","))}&source=bellsajeon`;
  const isLiked = id => jjim.includes(id);
  const visible = w => adult || w.age !== "19세";
  const coverInner = w => w.cv ? `<img src="${esc(w.cv)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-ini="${esc(w.t.charAt(0))}">` : esc(w.t.charAt(0));
  const setTitle = t => { document.title = t ? `${t} — ${SITE}` : `${SITE} — BL 웹툰 사전 (테스트)`; };

  function badges(w) {
    const age = w.age === "19세" ? '<span class="bd r19">19</span>' : w.age === "15세" ? '<span class="bd r15">15</span>' : w.age === "전체" ? '<span class="bd rall">전체</span>' : "";
    const n = plats(w).length;
    return `<div class="badges">${age}${w.st ? `<span class="bd">${esc(w.st)}</span>` : ""}${n > 1 ? `<span class="bd multi">플랫폼 ${n}곳</span>` : ""}</div>`;
  }
  function heartBtn(w) {
    const on = isLiked(w.id);
    return `<button type="button" class="heart" data-like="${w.id}" aria-pressed="${on}" aria-label="${esc(w.t)} ${on ? "찜 해제" : "찜하기"}">${ICON_HEART}</button>`;
  }
  let toastTimer;
  function toast(msg) {
    let el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), 2200);
  }
  // 깨진 표지는 첫 글자로 바꿔요
  document.addEventListener("error", e => {
    const img = e.target;
    if (img.tagName === "IMG" && img.dataset.ini) { const s = img.parentElement; s.textContent = img.dataset.ini; }
  }, true);

  function updateNav(route) {
    document.querySelectorAll("[data-nav]").forEach(a => {
      if (a.dataset.nav === route) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.querySelectorAll(".jjim-count").forEach(s => { s.textContent = jjim.length ? jjim.length : ""; });
  }

  // ---------- home state <-> URL (공유 가능한 검색 링크) ----------
  function homeQuery() {
    const p = new URLSearchParams();
    if (S.q.trim()) p.set("q", S.q.trim());
    if (S.sel.length) p.set("t", S.sel.join(","));
    if (S.plats.length) p.set("p", S.plats.join(","));
    if (S.done) p.set("done", "1");
    if (S.sort !== "rec") p.set("sort", S.sort);
    const s = p.toString();
    return s ? `#/?${s}` : "#/";
  }
  function syncUrl() { if (currentRoute() === "home") history.replaceState(null, "", homeQuery()); }
  function readHomeQuery(h) {
    const i = h.indexOf("?");
    if (i < 0) return;
    const p = new URLSearchParams(h.slice(i + 1));
    S.q = p.get("q") || "";
    S.sel = (p.get("t") || p.get("tag") || "").split(",").filter(t => tagCat[t] || hidden.has(t));
    S.plats = (p.get("p") || "").split(",").filter(x => PLATS.some(([k]) => k === x));
    S.done = p.get("done") === "1";
    S.sort = SORTS.some(([k]) => k === p.get("sort")) ? p.get("sort") : "rec";
    if (S.sel.length && tagCat[S.sel[S.sel.length - 1]]) S.cat = tagCat[S.sel[S.sel.length - 1]];
  }

  // ---------- search ----------
  function searchWorks() {
    const q = S.q.trim(), syn = D.syn[q] || [];
    const base = D.works.filter(w => visible(w)
      && (!S.done || w.st === "완결")
      && (!S.plats.length || w.p.some(p => S.plats.includes(p.name)))
      && S.sel.every(t => allTags(w).includes(t)));
    const hit = w => !q || w.t.includes(q) || names(w).includes(q)
      || allTags(w).some(t => t === q || syn.includes(t) || (q.length > 1 && t.includes(q)))
      || w.p.some(p => p.orig.split(", ").includes(q));
    let list = base.filter(hit);
    if (S.sort === "new") list = [...list].sort((a, b) => (b.y || "0").localeCompare(a.y || "0"));
    if (S.sort === "title") list = [...list].sort((a, b) => a.t.localeCompare(b.t, "ko"));
    return { base, list, syn: syn.filter(() => !dictTags.has(q)) };
  }
  function suggestions(q) {
    if (!q) return [];
    // 검색어의 두 글자 조각이 겹치는 태그·동의어를 찾아요 (예: 버스물 → 오메가버스)
    const bits = q.length < 2 ? [q] : Array.from({ length: q.length - 1 }, (_, i) => q.slice(i, i + 2));
    const score = s => bits.filter(b => s.includes(b)).length + (s.includes(q) || q.includes(s) ? 2 : 0);
    const found = {};
    Object.keys(tagCat).forEach(t => { const n = score(t); if (n) found[t] = Math.max(found[t] || 0, n); });
    Object.entries(D.syn).forEach(([k, ts]) => { const n = score(k); if (n) ts.forEach(t => { if (tagCat[t]) found[t] = Math.max(found[t] || 0, n); }); });
    const n = t => D.works.filter(w => visible(w) && allTags(w).includes(t)).length;
    // '물'처럼 흔한 끝글자만 겹친 경우보다 앞쪽 글자가 겹친 태그를 먼저 보여줘요
    const head = t => bits.slice(0, -1).some(b => t.includes(b)) ? 1 : 0;
    return Object.keys(found).filter(t => n(t) > 0)
      .sort((a, b) => (found[b] - found[a]) || (head(b) - head(a)) || (n(b) - n(a))).slice(0, 8);
  }

  // ---------- pages ----------
  function renderHome() {
    setTitle("");
    app.innerHTML = `
      <div class="wrap">
        <section class="hero">
          <h1>리디·봄툰·레진·미스터블루의<br>BL 웹툰, 한 번에 찾아요</h1>
          <p>제목, 작가, 키워드 무엇으로 검색해도 돼요. 플랫폼마다 다른 태그 이름도 하나로 묶어 찾아드려요.</p>
          <form class="searchbox" role="search" onsubmit="return false">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <label class="sr" for="q">작품, 작가, 태그 검색</label>
            <input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="예: 오메가버스, 재회물, 팔재, 현대극" value="${esc(S.q)}">
            <button type="button" class="btn-ghost" data-act="clear-q" hidden>지우기</button>
          </form>
          <div class="examples"><span>이렇게도 찾아져요</span>${EXAMPLES.map(x => `<button type="button" class="pill" data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div>
          <div id="syn-note"></div>
        </section>
        <div id="recent"></div>
        <section class="panel" aria-labelledby="kw-h">
          <div class="panel-head"><h2 id="kw-h">키워드로 좁히기</h2><div class="tabs" role="group" aria-label="키워드 분류" id="cat-tabs"></div></div>
          <div class="chips" id="chips"></div>
          <div class="filters" id="filters"></div>
        </section>
        <section aria-labelledby="res-h">
          <div class="results-head">
            <h2 id="res-h">작품 <b id="count">0</b>개</h2>
            <div class="results-tools">
              <label class="sr" for="sort">정렬</label>
              <select id="sort" class="select">${SORTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>
              <button type="button" class="sq" data-act="copy-search" id="copy-search" hidden>${ICON_SHARE}<span>검색 공유</span></button>
            </div>
          </div>
          <div class="selbar" id="selbar"></div>
          <div id="results"></div>
        </section>
      </div>`;
    const input = document.getElementById("q");
    input.addEventListener("input", () => { S.q = input.value; updateHome(); });
    const sort = document.getElementById("sort");
    sort.value = S.sort;
    sort.addEventListener("change", () => { S.sort = sort.value; updateHome(); });
    updateHome();
  }

  function updateHome() {
    const { base, list, syn } = searchWorks();
    const q = S.q.trim();
    const filtered = !!(q || S.sel.length || S.plats.length || S.done);
    document.querySelector('[data-act="clear-q"]').hidden = !q;
    document.getElementById("syn-note").innerHTML = syn.length ? `<p class="note">‘${esc(q)}’은(는) 벨과사전에서 <b>${syn.map(esc).join(", ")}</b> 태그로 찾아요.</p>` : "";
    const rec = recent.map(id => byId[id]).filter(w => w && visible(w));
    document.getElementById("recent").innerHTML = !filtered && rec.length ? `<section class="recent" aria-labelledby="rc-h"><div class="panel-head"><h2 id="rc-h" class="h2" style="margin:0">최근 본 작품</h2><button type="button" class="linkbtn" data-act="clear-recent">지우기</button></div>
      <div class="hrow">${rec.map(w => `<a class="sim small" href="#/w/${w.id}"><span class="cover">${coverInner(w)}</span><b>${esc(w.t)}</b></a>`).join("")}</div></section>` : "";
    document.getElementById("cat-tabs").innerHTML = Object.keys(D.cats).map(k => `<button type="button" class="tab" data-cat="${k}" aria-pressed="${S.cat === k}">${k}</button>`).join("");
    const counts = {};
    base.forEach(w => allTags(w).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    document.getElementById("chips").innerHTML = D.cats[S.cat].map(x => x.t).filter(t => counts[t] || S.sel.includes(t))
      .map(t => `<button type="button" class="pill" data-tag="${esc(t)}" aria-pressed="${S.sel.includes(t)}">#${esc(t)} <small>${counts[t] || 0}</small></button>`).join("");
    document.getElementById("filters").innerHTML = `<span class="label">플랫폼</span>`
      + PLATS.map(([k, l]) => `<button type="button" class="sq" data-plat="${k}" aria-pressed="${S.plats.includes(k)}">${l}</button>`).join("")
      + `<button type="button" class="sq" data-act="done" aria-pressed="${S.done}">완결만</button>`
      + `<button type="button" class="sq adult" data-act="adult" aria-pressed="${adult}">${adult ? "19세 작품 숨기기" : "19세 작품 보기"}</button>`;
    const chips = [...S.sel.map(t => ["tag", t, `#${t}`]), ...S.plats.map(p => ["plat", p, short(p)]), ...(S.done ? [["done", "", "완결만"]] : [])];
    document.getElementById("selbar").innerHTML = chips.length
      ? `<span class="label">선택한 조건</span>${chips.map(([k, v, l]) => `<button type="button" class="selchip" data-rm="${k}" data-v="${esc(v)}" aria-label="${esc(l)} 조건 빼기">${esc(l)} ${ICON_X}</button>`).join("")}<button type="button" class="linkbtn" data-act="reset">모두 지우기</button>`
      : "";
    document.getElementById("count").textContent = list.length;
    document.getElementById("copy-search").hidden = !filtered;
    let html;
    if (list.length) html = `<div class="grid">${list.map(cardHtml).join("")}</div>`;
    else {
      const sug = suggestions(q).filter(t => !S.sel.includes(t));
      const hiddenAdult = !adult && D.works.some(w => w.age === "19세" && (!q || w.t.includes(q) || names(w).includes(q)));
      html = `<div class="empty"><p>조건에 맞는 작품이 없어요.</p>
        ${sug.length ? `<p class="meta">이 태그는 어때요?</p><div class="chips" style="justify-content:center;flex-wrap:wrap">${sug.map(t => `<button type="button" class="pill" data-sug="${esc(t)}">#${esc(t)}</button>`).join("")}</div>` : ""}
        ${S.sel.length > 1 ? `<p class="meta">키워드를 하나 빼 보세요.</p>` : ""}
        ${hiddenAdult ? `<p class="meta">19세 작품 중에는 있을 수 있어요.</p>` : ""}
        ${filtered ? `<button type="button" class="sq" data-act="reset" style="margin-top:8px">조건 모두 지우기</button>` : ""}</div>`;
    }
    document.getElementById("results").innerHTML = html;
    syncUrl();
  }

  function cardHtml(w) {
    const link = `#/w/${w.id}`;
    return `<article class="card">
      <div class="card-top">
        <a class="cover" href="${link}" tabindex="-1" aria-hidden="true">${coverInner(w)}</a>
        <div class="card-info">${badges(w)}
          <h3><a href="${link}">${esc(w.t)}</a></h3>
          <p class="meta">${esc(creditLine(w))}</p>
          ${w.cv ? `<p class="src">표지 이미지 · ${esc(w.cs)}</p>` : ""}
        </div>
      </div>
      <p class="desc">${esc(w.d)}</p>
      <div class="tagrow">${visTags(w).slice(0, 7).map(t => `<button type="button" class="tg" data-tag="${esc(t)}" aria-pressed="${S.sel.includes(t)}">#${esc(t)}</button>`).join("")}</div>
      <div class="card-foot">
        ${w.p.map(p => `<a class="go" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(short(p.name))}에서 보기 ${ICON_OUT}</a>`).join("")}
        ${heartBtn(w)}
      </div>
    </article>`;
  }

  function renderDetail(id) {
    const w = byId[id];
    if (!w) { setTitle("찾을 수 없음"); app.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:24px"><p>작품을 찾을 수 없어요.</p><a href="#/">작품 찾기로 돌아가기</a></div></div>`; return; }
    if (!visible(w)) {
      setTitle("19세 이용가 작품");
      app.innerHTML = `<div class="wrap"><a class="back" href="${homeQuery()}">← 작품 찾기</a><div class="empty" style="margin-top:12px"><p>19세 이용가 작품이에요.</p><button type="button" class="sq adult" data-act="adult">19세 작품 보기</button></div></div>`;
      return;
    }
    setTitle(w.t);
    recent = [w.id, ...recent.filter(x => x !== w.id)].slice(0, 10); save(K.recent, recent);
    const mine = new Set(visTags(w));
    const similar = D.works.filter(x => x.id !== w.id && visible(x))
      .map(x => ({ x, n: visTags(x).filter(t => mine.has(t)).length }))
      .filter(o => o.n > 0).sort((a, b) => b.n - a.n).slice(0, 6);
    const groups = Object.entries(w.g).map(([k, ts]) => [k, ts.filter(t => !hidden.has(t))]).filter(([, ts]) => ts.length);
    app.innerHTML = `<div class="wrap">
      <a class="back" href="${homeQuery()}" data-act="back">← 작품 목록으로</a>
      <section class="detail">
        <aside class="detail-side">
          <span class="cover">${coverInner(w)}</span>
          ${w.cv ? `<p class="src" style="margin-top:-6px">표지 이미지 · ${esc(w.cs)}</p>` : ""}
          <div class="panel">
            <h2 style="font-size:15px;margin-bottom:10px">어디서 볼까요?</h2>
            <div class="plats">${w.p.map(p => `<div class="plat">
              <a class="go-dark" href="${esc(p.url)}" target="_blank" rel="noopener"><span><b>${esc(p.name)}</b><small>${esc(p.price || "가격 정보 확인 필요")}</small></span>${ICON_OUT}</a>
              ${maeumOn ? `<a class="damgi" href="${esc(maeumUrl(w, p))}" target="_blank" rel="noopener" aria-label="${esc(short(p.name))} 구매처로 마음의 양식에 담기">담기</a>` : ""}
            </div>`).join("")}</div>
            <p class="src" style="font-size:12px;margin-top:10px">감상과 구매는 각 플랫폼에서 해요. 플랫폼마다 연령등급이나 판본이 다를 수 있어요.</p>
          </div>
        </aside>
        <div class="detail-main">
          <div>
            ${badges(w)}
            <div class="title-row"><h1>${esc(w.t)}</h1>
              <div class="title-acts"><button type="button" class="heart" data-act="share" aria-label="이 작품 공유하기">${ICON_SHARE}</button>${heartBtn(w)}</div></div>
            <dl class="dl">${w.cr.map(c => `<div><dt>${esc(c[0])}</dt><dd>${esc(c[1])}</dd></div>`).join("")}${w.y ? `<div><dt>시작</dt><dd>${esc(w.y)}년</dd></div>` : ""}</dl>
            <p class="lead">${esc(w.d)}</p>
            <p class="src" style="font-size:13px">한줄소개는 벨과사전이 직접 썼어요.</p>
          </div>
          <div class="panel">
            <div class="panel-head"><h2>키워드</h2><button type="button" class="sq" data-act="orig" aria-expanded="false" aria-controls="origs">플랫폼별 원래 태그 보기</button></div>
            <div class="kw">${groups.map(([k, ts]) => `<div><h3>${k}</h3><div class="tagrow">${ts.map(t => `<a class="tg tg-link" href="#/?t=${encodeURIComponent(t)}">#${esc(t)}</a>`).join("")}</div></div>`).join("")}</div>
            <div class="origs" id="origs" hidden>${w.p.map(p => `<div><h3>${esc(p.name)}에서는</h3><p>${esc(p.orig || "원본 태그 미확인")}</p></div>`).join("")}</div>
          </div>
          ${w.em ? `<div><h2 class="h2">그림체 미리보기</h2><a class="go" href="${esc(w.em)}" target="_blank" rel="noopener">${esc(w.ems || "공식 게시물")} 보기 ${ICON_OUT}</a></div>` : ""}
        </div>
      </section>
      ${similar.length ? `<section style="margin-top:40px"><h2 class="h2">키워드가 비슷한 작품</h2><div class="similar">${similar.map(o => `<a class="sim" href="#/w/${o.x.id}"><span class="cover">${coverInner(o.x)}</span><b>${esc(o.x.t)}</b><small>겹치는 키워드 ${o.n}개</small></a>`).join("")}</div></section>` : ""}
    </div>`;
  }

  function renderTags() {
    setTitle("태그 사전");
    app.innerHTML = `<div class="wrap">
      <section class="hero" style="padding-bottom:0">
        <h1>태그 사전</h1>
        <p>플랫폼마다 다른 키워드 이름을 하나로 묶었어요. 다른 이름으로 검색해도 찾아져요.</p>
        <form class="searchbox tagsearch" role="search" onsubmit="return false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.2"/></svg>
          <label class="sr" for="tq">태그 찾기</label>
          <input id="tq" type="search" enterkeyhint="search" autocomplete="off" placeholder="예: 광공, 역키잡, 현대극" value="${esc(S.tq)}">
        </form>
      </section>
      <div class="tabs" role="group" aria-label="태그 분류" id="tcat" style="margin-top:16px"></div>
      <p id="tnote" class="meta"></p>
      <ul class="tagrows" id="tagrows"></ul>
    </div>`;
    const input = document.getElementById("tq");
    input.addEventListener("input", () => { S.tq = input.value; S.open = ""; updateTags(); });
    updateTags();
  }

  function updateTags() {
    const q = S.tq.trim();
    const count = t => D.works.filter(w => visible(w) && allTags(w).includes(t)).length;
    document.getElementById("tcat").innerHTML = q ? "" : Object.keys(D.cats).map(k => `<button type="button" class="tab" data-tcat="${k}" aria-pressed="${S.tcat === k}">${k} <small>${D.cats[k].length}</small></button>`).join("");
    let items = [];
    if (q) Object.entries(D.cats).forEach(([k, xs]) => xs.forEach(x => { if (x.t.includes(q) || (D.rev[x.t] || []).some(s => s[0].includes(q))) items.push({ ...x, cat: k }); }));
    else items = D.cats[S.tcat].map(x => ({ ...x, cat: S.tcat }));
    items = items.map(x => ({ ...x, n: count(x.t) })).sort((a, b) => b.n - a.n);
    document.getElementById("tnote").textContent = q ? `‘${q}’ 검색 결과 ${items.length}개 · 모든 분류에서 찾았어요` : "";
    document.getElementById("tagrows").innerHTML = items.length ? items.map(x => {
      const syn = D.rev[x.t] || [], open = S.open === x.t;
      const works = D.works.filter(w => allTags(w).includes(x.t) && visible(w)).slice(0, 4);
      return `<li>
        <button type="button" class="tagrow-btn" data-open="${esc(x.t)}" aria-expanded="${open}">
          <span style="flex:1;min-width:0"><b>#${esc(x.t)}</b>${syn.length ? `<small>다른 이름 · ${syn.map(s => esc(s[0])).join(", ")}</small>` : ""}${q ? `<small>${x.cat} 분류</small>` : ""}</span>
          <span class="n">작품 ${x.n}</span>
        </button>
        ${open ? `<div class="tagrow-body">
          ${x.desc ? `<p style="margin:12px 0 0">${esc(x.desc)}</p>` : ""}
          ${syn.length ? `<div><h3>이 이름으로 검색해도 찾아져요</h3>${syn.map(s => `<span class="syn">${esc(s[0])} <small>${esc(s[1])}</small></span>`).join("")}</div>` : `<p class="meta" style="margin-top:12px">플랫폼에서도 같은 이름으로 써요.</p>`}
          ${works.length ? `<div><h3>대표 작품</h3>${works.map(w => `<a href="#/w/${w.id}" class="worklink">${esc(w.t)}</a>`).join("")}</div>` : ""}
          <a class="btn-acc" href="#/?t=${encodeURIComponent(x.t)}">#${esc(x.t)} 작품 모두 보기</a>
        </div>` : ""}
      </li>`;
    }).join("") : `<li class="empty">아직 사전에 없는 말이에요. 비슷한 다른 말로 찾아보세요.</li>`;
  }

  function renderJjim() {
    setTitle("찜");
    const list = jjim.map(id => byId[id]).filter(Boolean);
    const shown = list.filter(visible);
    app.innerHTML = `<div class="wrap">
      <section class="hero" style="padding-bottom:0">
        <h1>찜 <span style="color:var(--acc)">${list.length}</span></h1>
        <p>회원가입 없이 이 기기(브라우저)에만 저장돼요.</p>
        <button type="button" class="maeum-btn" data-act="sheet" aria-haspopup="dialog">${ICON_BOOK}<span style="flex:1">${maeumOn ? "마음의 양식 같이 쓰는 중" : "마음의 양식이랑 같이 쓰면?"}</span>›</button>
      </section>
      <div style="margin-top:20px">${shown.length ? `<div class="grid">${shown.map(jjimCard).join("")}</div>` : `<div class="empty"><p>찜한 작품이 없어요. 작품 카드의 하트를 눌러 모아 두세요.</p><a href="#/">작품 찾으러 가기</a></div>`}</div>
      ${list.length > shown.length ? `<p class="meta" style="margin-top:12px">19세 작품 ${list.length - shown.length}개는 숨겨져 있어요.</p>` : ""}
      ${list.length ? `<p style="margin-top:16px"><button type="button" class="linkbtn" data-act="clear-jjim">찜 모두 지우기</button></p>` : ""}
    </div>`;
  }

  function jjimCard(w) {
    const p = w.p[0];
    return `<article class="card">
      <div class="card-top"><a class="cover" href="#/w/${w.id}" tabindex="-1" aria-hidden="true">${coverInner(w)}</a>
        <div class="card-info">${badges(w)}<h3><a href="#/w/${w.id}">${esc(w.t)}</a></h3><p class="meta">${esc(creditLine(w))}</p><p class="src">${plats(w).map(short).join(" · ")}에서 볼 수 있어요</p></div>
        ${heartBtn(w)}
      </div>
      <div class="card-foot" style="border-top:0;padding-top:0">
        <a class="go go-solid" href="${esc(p.url)}" target="_blank" rel="noopener">보러 가기 · ${esc(short(p.name))} ${ICON_OUT}</a>
        ${maeumOn ? `<a class="damgi" href="${esc(maeumUrl(w, p))}" target="_blank" rel="noopener" aria-label="${esc(w.t)} 마음의 양식에 담기">담기</a>` : ""}
      </div>
    </article>`;
  }

  function openSheet() {
    const opener = document.activeElement;
    sheetRoot.innerHTML = `<div class="sheet-bg" data-act="close-sheet">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">
        <div style="display:flex;align-items:center;gap:10px"><span class="appicon" aria-hidden="true">${ICON_BOOK}</span><h2 id="sh-t">마음의 양식이랑 같이 쓰면</h2></div>
        <p style="margin:0;font-size:14px;line-height:1.6;color:var(--body)">마음의 양식은 리디·봄툰·레진·미스터블루에 흩어진 작품을 한곳에 등록하고, 어디까지 봤는지와 연재일 알림을 챙겨 주는 기록 앱이에요. 안 써도 벨과사전은 그대로 쓸 수 있어요.</p>
        <ol><li><span class="num">1</span>벨과사전에서 작품을 찾고</li><li><span class="num">2</span><span><b>담기</b>를 누르면 제목·구매처·링크가 채워져서</span></li><li><span class="num">3</span>마음의 양식에 바로 기록돼요</li></ol>
        <div class="switch-row"><span style="flex:1"><b style="display:block">같이 쓰기</b><small style="color:var(--muted)">켜면 작품 상세와 찜에 담기 버튼이 나타나요</small></span>
          <button type="button" class="switch" role="switch" aria-checked="${maeumOn}" aria-label="마음의 양식 같이 쓰기" data-act="toggle-maeum"><span></span></button></div>
        <a class="btn-dark" href="${MAEUM}" target="_blank" rel="noopener">마음의 양식 열기 ${ICON_OUT}</a>
        <button type="button" class="linkbtn" style="text-decoration:none;color:var(--muted)" data-act="close-sheet">닫기</button>
      </div></div>`;
    sheetRoot.querySelector(".switch").focus();
    sheetRoot.firstElementChild.addEventListener("keydown", e => {
      if (e.key === "Escape") closeSheet();
      if (e.key === "Tab") { // 팝업 안에서만 포커스가 돌게
        const f = [...sheetRoot.querySelectorAll("button, a")]; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    sheetRoot._opener = opener;
  }
  function closeSheet() { sheetRoot.innerHTML = ""; route(); if (sheetRoot._opener && document.contains(sheetRoot._opener)) sheetRoot._opener.focus(); }

  async function share(title, url) {
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url); toast("링크를 복사했어요");
    } catch (e) { if (e && e.name !== "AbortError") toast("링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요"); }
  }

  // ---------- events ----------
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a");
    if (!t) return;
    const d = t.dataset;
    if (d.like) {
      jjim = isLiked(d.like) ? jjim.filter(x => x !== d.like) : [d.like, ...jjim];
      save(K.jjim, jjim);
      const on = isLiked(d.like);
      document.querySelectorAll(`[data-like="${d.like}"]`).forEach(b => { b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/찜하기|찜 해제/, on ? "찜 해제" : "찜하기")); });
      toast(on ? "찜했어요" : "찜에서 뺐어요");
      updateNav(currentRoute());
      if (currentRoute() === "jjim") renderJjim();
      return;
    }
    if (d.ex) { S.q = d.ex; document.getElementById("q").value = d.ex; updateHome(); return; }
    if (d.sug) { S.q = ""; document.getElementById("q").value = ""; if (!S.sel.includes(d.sug)) S.sel.push(d.sug); S.cat = tagCat[d.sug] || S.cat; updateHome(); return; }
    if (d.cat) { S.cat = d.cat; updateHome(); return; }
    if (d.tcat) { S.tcat = d.tcat; S.open = ""; updateTags(); return; }
    if (d.open !== undefined) { S.open = S.open === d.open ? "" : d.open; updateTags(); return; }
    if (d.rm) {
      if (d.rm === "tag") S.sel = S.sel.filter(x => x !== d.v);
      if (d.rm === "plat") S.plats = S.plats.filter(x => x !== d.v);
      if (d.rm === "done") S.done = false;
      updateHome(); return;
    }
    if (d.tag && t.tagName === "BUTTON") {
      S.sel = S.sel.includes(d.tag) ? S.sel.filter(x => x !== d.tag) : [...S.sel, d.tag];
      if (tagCat[d.tag]) S.cat = tagCat[d.tag];
      updateHome();
      if (t.classList.contains("tg")) document.getElementById("res-h").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (d.plat) { S.plats = S.plats.includes(d.plat) ? S.plats.filter(x => x !== d.plat) : [...S.plats, d.plat]; updateHome(); return; }
    switch (d.act) {
      case "clear-q": S.q = ""; document.getElementById("q").value = ""; updateHome(); document.getElementById("q").focus(); break;
      case "reset": Object.assign(S, { q: "", sel: [], plats: [], done: false }); renderHome(); break;
      case "done": S.done = !S.done; updateHome(); break;
      case "adult":
        if (!adult && !confirm("만 19세 이상인가요?\n(테스트 사이트라 실제 성인 인증은 하지 않아요)")) return;
        adult = !adult; sessionStorage.setItem(K.adult, adult ? "1" : "0");
        currentRoute() === "home" ? updateHome() : route(); break;
      case "orig": { const o = document.getElementById("origs"); o.hidden = !o.hidden; t.setAttribute("aria-expanded", !o.hidden); t.textContent = o.hidden ? "플랫폼별 원래 태그 보기" : "플랫폼별 원래 태그 접기"; break; }
      case "back": if (lastFrom === "home") { e.preventDefault(); history.back(); } break;
      case "share": { const w = byId[decodeURIComponent((location.hash || "").slice(4))]; share(w ? `${w.t} — ${SITE}` : SITE, location.href); break; }
      case "copy-search": share(`${SITE} 검색`, location.href); break;
      case "clear-recent": recent = []; save(K.recent, recent); updateHome(); break;
      case "clear-jjim": if (confirm("찜한 작품을 모두 지울까요?")) { jjim = []; save(K.jjim, jjim); renderJjim(); updateNav("jjim"); } break;
      case "sheet": openSheet(); break;
      case "close-sheet": if (e.target === t || t.tagName === "BUTTON") closeSheet(); break;
      case "toggle-maeum": maeumOn = !maeumOn; save(K.maeum, maeumOn); t.setAttribute("aria-checked", maeumOn); toast(maeumOn ? "담기 버튼을 켰어요" : "담기 버튼을 껐어요"); break;
      case "top": window.scrollTo({ top: 0, behavior: "smooth" }); break;
    }
  });

  // 맨 위로 버튼
  const topBtn = document.createElement("button");
  topBtn.type = "button"; topBtn.className = "totop"; topBtn.dataset.act = "top"; topBtn.setAttribute("aria-label", "맨 위로");
  topBtn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>';
  document.body.appendChild(topBtn);
  window.addEventListener("scroll", () => {
    topBtn.classList.toggle("on", window.scrollY > 900);
    if (currentRoute() === "home") homeScroll = window.scrollY;
  }, { passive: true });

  // ---------- routing ----------
  function currentRoute() {
    const h = location.hash || "#/";
    if (h.startsWith("#/w/")) return "detail";
    if (h.startsWith("#/tags")) return "tags";
    if (h.startsWith("#/jjim")) return "jjim";
    return "home";
  }
  let lastFrom = "";
  function route() {
    const h = location.hash || "#/", r = currentRoute();
    lastFrom = lastRoute;
    if (r === "detail") renderDetail(decodeURIComponent(h.slice(4).split("?")[0]));
    else if (r === "tags") renderTags();
    else if (r === "jjim") renderJjim();
    else { readHomeQuery(h); renderHome(); }
    updateNav(r);
    if (r === "home" && lastRoute === "detail") window.scrollTo(0, homeScroll);
    else if (r !== lastRoute || r === "detail") window.scrollTo(0, 0);
    if (!firstRoute && r !== lastRoute) app.focus({ preventScroll: true });
    lastRoute = r; firstRoute = false;
  }

  const VER = (document.currentScript && document.currentScript.dataset.v) || "";
  fetch("data.json" + (VER ? "?v=" + VER : "")).then(r => r.json()).then(data => {
    D = data;
    hidden = new Set(D.hidden);
    Object.entries(D.cats).forEach(([k, xs]) => xs.forEach(x => { tagCat[x.t] = k; }));
    dictTags = new Set([...Object.keys(tagCat), ...D.hidden]);
    D.works.forEach(w => { byId[w.id] = w; });
    jjim = jjim.filter(id => byId[id]);
    recent = recent.filter(id => byId[id]);
    window.addEventListener("hashchange", route);
    route();
  }).catch(() => { app.innerHTML = '<div class="wrap"><p class="empty" style="margin-top:24px">데이터를 불러오지 못했어요. 페이지를 새로고침해 주세요.</p></div>'; });
})();
