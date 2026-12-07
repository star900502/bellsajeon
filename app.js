/* 벨과사전 테스트 사이트 — 서버 없이 data.json 하나로 동작해요. */
(() => {
  const MAEUM = "https://star900502.github.io/maeum-yangsik/";
  const KEY_JJIM = "bellsajeon.jjim";
  const KEY_MAEUM = "bellsajeon.maeum";
  const KEY_ADULT = "bellsajeon.adult";
  const PLATS = [["리디", "리디"], ["봄툰", "봄툰"], ["레진코믹스", "레진"], ["미스터블루", "미스터블루"]];
  const EXAMPLES = ["현대극", "ㅇㅇ버스", "역키잡", "광공", "오피스"];
  const ICON_OUT = '<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const ICON_HEART = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>';
  const ICON_BOOK = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/></svg>';

  const app = document.getElementById("app");
  const sheetRoot = document.getElementById("sheet-root");
  let D = null, hidden = new Set(), dictTags = new Set(), byId = {};
  const S = { q: "", sel: [], plats: [], done: false, cat: "세계관", tq: "", tcat: "세계관", open: "" };

  // ---------- storage ----------
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let jjim = load(KEY_JJIM, []);
  let maeumOn = load(KEY_MAEUM, false);
  let adult = sessionStorage.getItem(KEY_ADULT) === "1";

  // ---------- helpers ----------
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const short = n => n === "레진코믹스" ? "레진" : n;
  const allTags = w => [].concat(...Object.values(w.g));
  const visTags = w => allTags(w).filter(t => !hidden.has(t));
  const author = w => (!w.dr || w.dr === w.wr) ? w.wr : `${w.wr} · ${w.dr}`;
  const plats = w => [...new Set(w.p.map(p => p.name))];
  const maeumUrl = (w, p) => `${MAEUM}?title=${encodeURIComponent(w.t)}&url=${encodeURIComponent(p.url)}&platform=${encodeURIComponent(short(p.name))}&author=${encodeURIComponent(author(w))}&source=bellsajeon`;
  const isLiked = id => jjim.includes(id);
  const visible = w => adult || w.age !== "19세";

  function cover(w, cls = "cover") {
    const ini = esc(w.t.charAt(0));
    if (!w.cv) return `<span class="${cls}" aria-hidden="true">${ini}</span>`;
    return `<span class="${cls}"><img src="${esc(w.cv)}" alt="${esc(w.t)} 표지" loading="lazy" referrerpolicy="no-referrer" data-ini="${ini}"></span>`;
  }
  function badges(w) {
    const age = w.age === "19세" ? '<span class="bd r19">19</span>' : w.age === "15세" ? '<span class="bd r15">15</span>' : w.age === "전체" ? '<span class="bd rall">전체</span>' : "";
    const n = plats(w).length;
    return `<div class="badges">${age}${w.st ? `<span class="bd">${esc(w.st)}</span>` : ""}${n > 1 ? `<span class="bd multi">플랫폼 ${n}곳</span>` : ""}</div>`;
  }
  function heartBtn(w) {
    const on = isLiked(w.id);
    return `<button type="button" class="heart" data-like="${w.id}" aria-pressed="${on}" aria-label="${esc(w.t)} ${on ? "찜 해제" : "찜하기"}">${ICON_HEART}</button>`;
  }
  // 깨진 표지는 첫 글자로 바꿔요
  document.addEventListener("error", e => {
    const img = e.target;
    if (img.tagName === "IMG" && img.dataset.ini) { const s = img.parentElement; s.textContent = img.dataset.ini; s.setAttribute("aria-hidden", "true"); }
  }, true);

  function updateNav(route) {
    document.querySelectorAll("[data-nav]").forEach(a => {
      if (a.dataset.nav === route) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.querySelectorAll(".jjim-count").forEach(s => { s.textContent = jjim.length ? jjim.length : ""; });
  }

  // ---------- search ----------
  function searchWorks() {
    const q = S.q.trim(), syn = D.syn[q] || [];
    const base = D.works.filter(w => visible(w)
      && (!S.done || w.st === "완결")
      && (!S.plats.length || w.p.some(p => S.plats.includes(p.name)))
      && S.sel.every(t => allTags(w).includes(t)));
    const hit = w => !q || w.t.includes(q) || author(w).includes(q)
      || allTags(w).some(t => t === q || syn.includes(t) || (q.length > 1 && t.includes(q)))
      || w.p.some(p => p.orig.split(", ").includes(q));
    return { base, list: base.filter(hit), syn: syn.filter(t => !dictTags.has(q)) };
  }

  // ---------- pages ----------
  function renderHome() {
    app.innerHTML = `
      <div class="wrap">
        <section class="hero">
          <h1>리디·봄툰·레진·미스터블루의<br>BL 웹툰, 한 번에 찾아요</h1>
          <p>제목, 작가, 키워드 무엇으로 검색해도 돼요. 플랫폼마다 다른 태그 이름도 하나로 묶어 찾아드려요.</p>
          <div class="searchbox">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
            <label class="sr" for="q">작품, 작가, 태그 검색</label>
            <input id="q" type="search" autocomplete="off" placeholder="예: 오메가버스, 재회물, 팔재, 현대극" value="${esc(S.q)}">
            <button type="button" class="btn-ghost" data-act="clear-q" hidden>지우기</button>
          </div>
          <div class="examples"><span>이렇게도 찾아져요</span>${EXAMPLES.map(x => `<button type="button" class="pill" data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div>
          <div id="syn-note"></div>
        </section>
        <section class="panel" aria-labelledby="kw-h">
          <div class="panel-head"><h2 id="kw-h">키워드로 좁히기</h2><div class="tabs" role="group" aria-label="키워드 분류" id="cat-tabs"></div></div>
          <div class="chips" id="chips"></div>
          <div class="filters" id="filters"></div>
        </section>
        <section aria-labelledby="res-h">
          <div class="results-head"><h2 id="res-h">작품 <b id="count">0</b>개</h2><button type="button" class="linkbtn" data-act="reset" id="reset" hidden>조건 모두 지우기</button></div>
          <div id="results"></div>
        </section>
      </div>`;
    const input = document.getElementById("q");
    input.addEventListener("input", () => { S.q = input.value; updateHome(); });
    updateHome();
  }

  function updateHome() {
    const { base, list, syn } = searchWorks();
    const q = S.q.trim();
    document.querySelector('[data-act="clear-q"]').hidden = !q;
    document.getElementById("syn-note").innerHTML = syn.length ? `<p class="note">‘${esc(q)}’은(는) 벨과사전에서 <b>${syn.map(esc).join(", ")}</b> 태그로 찾아요.</p>` : "";
    document.getElementById("cat-tabs").innerHTML = Object.keys(D.cats).map(k => `<button type="button" class="tab" data-cat="${k}" aria-pressed="${S.cat === k}">${k}</button>`).join("");
    const counts = {};
    base.forEach(w => allTags(w).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    document.getElementById("chips").innerHTML = D.cats[S.cat].map(x => x.t).filter(t => counts[t] || S.sel.includes(t))
      .map(t => `<button type="button" class="pill" data-tag="${esc(t)}" aria-pressed="${S.sel.includes(t)}">#${esc(t)} <small>${counts[t] || 0}</small></button>`).join("");
    document.getElementById("filters").innerHTML = `<span class="label">플랫폼</span>`
      + PLATS.map(([k, l]) => `<button type="button" class="sq" data-plat="${k}" aria-pressed="${S.plats.includes(k)}">${l}</button>`).join("")
      + `<button type="button" class="sq" data-act="done" aria-pressed="${S.done}">완결만</button>`
      + `<button type="button" class="sq adult" data-act="adult" aria-pressed="${adult}">${adult ? "19세 작품 숨기기" : "19세 작품 보기"}</button>`;
    document.getElementById("count").textContent = list.length;
    document.getElementById("reset").hidden = !(q || S.sel.length || S.plats.length || S.done);
    document.getElementById("results").innerHTML = list.length
      ? `<div class="grid">${list.map(cardHtml).join("")}</div>`
      : `<p class="empty">조건에 맞는 작품이 없어요. 키워드를 하나 빼거나 다른 말로 검색해 보세요.</p>`;
  }

  function cardHtml(w) {
    const link = `#/w/${w.id}`;
    return `<article class="card">
      <div class="card-top">
        <a class="cover" href="${link}" tabindex="-1" aria-hidden="true">${w.cv ? `<img src="${esc(w.cv)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-ini="${esc(w.t.charAt(0))}">` : esc(w.t.charAt(0))}</a>
        <div class="card-info">${badges(w)}
          <h3><a href="${link}">${esc(w.t)}</a></h3>
          <p class="meta">${esc(author(w))}</p>
          ${w.cv ? `<p class="src">표지 이미지 · ${esc(w.cs)}</p>` : ""}
        </div>
      </div>
      <p class="desc">${esc(w.d)}</p>
      <div class="tagrow">${visTags(w).slice(0, 7).map(t => `<button type="button" class="tg" data-tag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>
      <div class="card-foot">
        ${w.p.map(p => `<a class="go" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(short(p.name))}에서 보기 ${ICON_OUT}</a>`).join("")}
        ${heartBtn(w)}
      </div>
    </article>`;
  }

  function renderDetail(id) {
    const w = byId[id];
    if (!w) { app.innerHTML = `<div class="wrap"><p class="empty" style="margin-top:24px">작품을 찾을 수 없어요. <a href="#/">작품 찾기로 돌아가기</a></p></div>`; return; }
    if (!visible(w)) {
      app.innerHTML = `<div class="wrap"><a class="back" href="#/">← 작품 찾기</a><div class="empty" style="margin-top:12px"><p>19세 이용가 작품이에요.</p><button type="button" class="sq adult" data-act="adult">19세 작품 보기</button></div></div>`;
      return;
    }
    const mine = new Set(visTags(w));
    const similar = D.works.filter(x => x.id !== w.id && visible(x))
      .map(x => ({ x, n: visTags(x).filter(t => mine.has(t)).length }))
      .filter(o => o.n > 0).sort((a, b) => b.n - a.n).slice(0, 6);
    const groups = Object.entries(w.g).map(([k, ts]) => [k, ts.filter(t => !hidden.has(t))]).filter(([, ts]) => ts.length);
    app.innerHTML = `<div class="wrap">
      <a class="back" href="#/" data-act="back">← 작품 목록으로</a>
      <section class="detail">
        <aside class="detail-side">
          ${cover(w)}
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
            <div style="display:flex;align-items:flex-start;gap:12px"><h1 style="flex:1">${esc(w.t)}</h1>${heartBtn(w)}</div>
            <dl class="dl"><div><dt>글</dt><dd>${esc(w.wr)}</dd></div><div><dt>그림</dt><dd>${esc(w.dr || w.wr)}</dd></div>${w.y ? `<div><dt>시작</dt><dd>${esc(w.y)}년</dd></div>` : ""}</dl>
            <p class="lead">${esc(w.d)}</p>
            <p class="src" style="font-size:13px">한줄소개는 벨과사전이 직접 썼어요.</p>
          </div>
          <div class="panel">
            <div class="panel-head"><h2>키워드</h2><button type="button" class="sq" data-act="orig" aria-expanded="false">플랫폼별 원래 태그 보기</button></div>
            <div class="kw">${groups.map(([k, ts]) => `<div><h3>${k}</h3><div class="tagrow">${ts.map(t => `<a class="tg" style="display:inline-flex;align-items:center;text-decoration:none" href="#/?tag=${encodeURIComponent(t)}">#${esc(t)}</a>`).join("")}</div></div>`).join("")}</div>
            <div class="origs" id="origs" hidden>${w.p.map(p => `<div><h3>${esc(p.name)}에서는</h3><p>${esc(p.orig || "원본 태그 미확인")}</p></div>`).join("")}</div>
          </div>
          ${w.em ? `<div><h2 class="h2">그림체 미리보기</h2><a class="go" href="${esc(w.em)}" target="_blank" rel="noopener">${esc(w.ems || "공식 게시물")} 보기 ${ICON_OUT}</a></div>` : ""}
        </div>
      </section>
      ${similar.length ? `<section style="margin-top:40px"><h2 class="h2">키워드가 비슷한 작품</h2><div class="similar">${similar.map(o => `<a class="sim" href="#/w/${o.x.id}">${o.x.cv ? `<span class="cover"><img src="${esc(o.x.cv)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-ini="${esc(o.x.t.charAt(0))}"></span>` : `<span class="cover" aria-hidden="true">${esc(o.x.t.charAt(0))}</span>`}<b>${esc(o.x.t)}</b><small>겹치는 키워드 ${o.n}개</small></a>`).join("")}</div></section>` : ""}
    </div>`;
  }

  function renderTags() {
    app.innerHTML = `<div class="wrap">
      <section class="hero" style="padding-bottom:0">
        <h1>태그 사전</h1>
        <p>플랫폼마다 다른 키워드 이름을 하나로 묶었어요. 다른 이름으로 검색해도 찾아져요.</p>
        <div class="searchbox tagsearch">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.2"/></svg>
          <label class="sr" for="tq">태그 찾기</label>
          <input id="tq" type="search" autocomplete="off" placeholder="예: 광공, 역키잡, 현대극" value="${esc(S.tq)}">
        </div>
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
    const count = t => D.works.filter(w => allTags(w).includes(t)).length;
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
          ${works.length ? `<div><h3>대표 작품</h3>${works.map(w => `<a href="#/w/${w.id}" style="display:block;padding:4px 0;color:var(--ink)">${esc(w.t)}</a>`).join("")}</div>` : ""}
          <a class="btn-acc" href="#/?tag=${encodeURIComponent(x.t)}">#${esc(x.t)} 작품 모두 보기</a>
        </div>` : ""}
      </li>`;
    }).join("") : `<li class="empty">아직 사전에 없는 말이에요. 비슷한 다른 말로 찾아보세요.</li>`;
  }

  function renderJjim() {
    const list = jjim.map(id => byId[id]).filter(Boolean);
    app.innerHTML = `<div class="wrap">
      <section class="hero" style="padding-bottom:0">
        <h1>찜 <span style="color:var(--acc)">${list.length}</span></h1>
        <p>회원가입 없이 이 기기에만 저장돼요.</p>
        <button type="button" class="maeum-btn" data-act="sheet" aria-haspopup="dialog">${ICON_BOOK}<span style="flex:1">${maeumOn ? "마음의 양식 같이 쓰는 중" : "마음의 양식이랑 같이 쓰면?"}</span>›</button>
      </section>
      <div style="margin-top:20px">${list.length ? `<div class="grid">${list.map(w => visible(w) ? jjimCard(w) : "").join("")}</div>` : `<p class="empty">찜한 작품이 없어요. 작품 카드의 하트를 눌러 모아 두세요.<br><a href="#/">작품 찾으러 가기</a></p>`}</div>
      ${list.some(w => !visible(w)) ? `<p class="meta" style="margin-top:12px">19세 작품 ${list.filter(w => !visible(w)).length}개는 숨겨져 있어요.</p>` : ""}
    </div>`;
  }

  function jjimCard(w) {
    const p = w.p[0];
    return `<article class="card">
      <div class="card-top">${cover(w)}
        <div class="card-info">${badges(w)}<h3><a href="#/w/${w.id}">${esc(w.t)}</a></h3><p class="meta">${esc(author(w))}</p><p class="src">${plats(w).map(short).join(" · ")}에서 볼 수 있어요</p></div>
        ${heartBtn(w)}
      </div>
      <div class="card-foot" style="border-top:0;padding-top:0">
        <a class="go" style="flex:1;justify-content:center;background:var(--ink);color:#fff" href="${esc(p.url)}" target="_blank" rel="noopener">보러 가기 · ${esc(short(p.name))} ${ICON_OUT}</a>
        ${maeumOn ? `<a class="damgi" href="${esc(maeumUrl(w, p))}" target="_blank" rel="noopener" aria-label="${esc(w.t)} 마음의 양식에 담기">담기</a>` : ""}
      </div>
    </article>`;
  }

  function openSheet() {
    const opener = document.activeElement;
    sheetRoot.innerHTML = `<div class="sheet-bg" data-act="close-sheet">
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">
        <div style="display:flex;align-items:center;gap:10px"><span class="num" style="width:40px;height:40px;border-radius:10px;background:var(--ink);color:#fff" aria-hidden="true">${ICON_BOOK.replace("<svg", '<svg width="22" height="22" fill="none" stroke="#fff" stroke-width="2"')}</span><h2 id="sh-t">마음의 양식이랑 같이 쓰면</h2></div>
        <p style="margin:0;font-size:14px;line-height:1.6;color:var(--body)">마음의 양식은 리디·봄툰·레진·미스터블루에 흩어진 작품을 한곳에 등록하고, 어디까지 봤는지와 연재일 알림을 챙겨 주는 기록 앱이에요. 안 써도 벨과사전은 그대로 쓸 수 있어요.</p>
        <ol><li><span class="num">1</span>벨과사전에서 작품을 찾고</li><li><span class="num">2</span><span><b>담기</b>를 누르면 제목·구매처·링크가 채워져서</span></li><li><span class="num">3</span>마음의 양식에 바로 기록돼요</li></ol>
        <div class="switch-row"><span style="flex:1"><b style="display:block">같이 쓰기</b><small style="color:var(--muted)">켜면 작품 상세와 찜에 담기 버튼이 나타나요</small></span>
          <button type="button" class="switch" role="switch" aria-checked="${maeumOn}" aria-label="마음의 양식 같이 쓰기" data-act="toggle-maeum"><span></span></button></div>
        <a class="btn-dark" href="${MAEUM}" target="_blank" rel="noopener">마음의 양식 열기 ${ICON_OUT}</a>
        <button type="button" class="linkbtn" style="text-decoration:none;color:var(--muted)" data-act="close-sheet">닫기</button>
      </div></div>`;
    const sh = sheetRoot.querySelector(".sheet");
    sh.querySelector(".switch").focus();
    sheetRoot.firstElementChild.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
    sheetRoot._opener = opener;
  }
  function closeSheet() { sheetRoot.innerHTML = ""; if (sheetRoot._opener) sheetRoot._opener.focus(); route(); }

  // ---------- events ----------
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a");
    if (!t) return;
    const d = t.dataset;
    if (d.like) {
      jjim = isLiked(d.like) ? jjim.filter(x => x !== d.like) : [d.like, ...jjim];
      save(KEY_JJIM, jjim);
      const on = isLiked(d.like);
      document.querySelectorAll(`[data-like="${d.like}"]`).forEach(b => { b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/찜하기|찜 해제/, on ? "찜 해제" : "찜하기")); });
      updateNav(currentRoute());
      if (currentRoute() === "jjim") renderJjim();
      return;
    }
    if (d.ex) { S.q = d.ex; document.getElementById("q").value = d.ex; updateHome(); return; }
    if (d.cat) { S.cat = d.cat; updateHome(); return; }
    if (d.tcat) { S.tcat = d.tcat; S.open = ""; updateTags(); return; }
    if (d.open !== undefined) { S.open = S.open === d.open ? "" : d.open; updateTags(); return; }
    if (d.tag && t.tagName === "BUTTON") {
      S.sel = S.sel.includes(d.tag) ? S.sel.filter(x => x !== d.tag) : [...S.sel, d.tag];
      const c = Object.keys(D.cats).find(k => D.cats[k].some(x => x.t === d.tag)); if (c) S.cat = c;
      updateHome(); return;
    }
    if (d.plat) { S.plats = S.plats.includes(d.plat) ? S.plats.filter(x => x !== d.plat) : [...S.plats, d.plat]; updateHome(); return; }
    switch (d.act) {
      case "clear-q": S.q = ""; document.getElementById("q").value = ""; updateHome(); document.getElementById("q").focus(); break;
      case "reset": Object.assign(S, { q: "", sel: [], plats: [], done: false }); renderHome(); break;
      case "done": S.done = !S.done; updateHome(); break;
      case "adult":
        if (!adult && !confirm("만 19세 이상인가요?\n(테스트 사이트라 실제 성인 인증은 하지 않아요)")) return;
        adult = !adult; sessionStorage.setItem(KEY_ADULT, adult ? "1" : "0");
        currentRoute() === "home" ? updateHome() : route(); break;
      case "orig": { const o = document.getElementById("origs"); o.hidden = !o.hidden; t.setAttribute("aria-expanded", !o.hidden); t.textContent = o.hidden ? "플랫폼별 원래 태그 보기" : "플랫폼별 원래 태그 접기"; break; }
      case "back": if (history.length > 1 && document.referrer !== undefined && sessionStorage.getItem("bellsajeon.cameFromHome") === "1") { e.preventDefault(); history.back(); } break;
      case "sheet": openSheet(); break;
      case "close-sheet": if (e.target === t || t.tagName === "BUTTON") closeSheet(); break;
      case "toggle-maeum": maeumOn = !maeumOn; save(KEY_MAEUM, maeumOn); t.setAttribute("aria-checked", maeumOn); break;
    }
  });

  // ---------- routing ----------
  function currentRoute() {
    const h = location.hash || "#/";
    if (h.startsWith("#/w/")) return "detail";
    if (h.startsWith("#/tags")) return "tags";
    if (h.startsWith("#/jjim")) return "jjim";
    return "home";
  }
  let lastRoute = "";
  function route() {
    const h = location.hash || "#/", r = currentRoute();
    sessionStorage.setItem("bellsajeon.cameFromHome", lastRoute === "home" && r === "detail" ? "1" : "0");
    if (r === "detail") renderDetail(decodeURIComponent(h.slice(4)));
    else if (r === "tags") renderTags();
    else if (r === "jjim") renderJjim();
    else {
      const m = h.match(/[?&]tag=([^&]+)/);
      if (m) {
        const tag = decodeURIComponent(m[1]);
        Object.assign(S, { q: "", sel: [tag], plats: [], done: false });
        const c = Object.keys(D.cats).find(k => D.cats[k].some(x => x.t === tag)); if (c) S.cat = c;
        history.replaceState(null, "", "#/");
      }
      renderHome();
    }
    updateNav(r);
    if (r !== lastRoute || r === "detail") { window.scrollTo(0, 0); }
    lastRoute = r;
  }

  fetch("data.json").then(r => r.json()).then(data => {
    D = data;
    hidden = new Set(D.hidden);
    dictTags = new Set([].concat(...Object.values(D.cats).map(xs => xs.map(x => x.t)), D.hidden));
    D.works.forEach(w => { byId[w.id] = w; });
    jjim = jjim.filter(id => byId[id]);
    window.addEventListener("hashchange", route);
    route();
  }).catch(() => { app.innerHTML = '<div class="wrap"><p class="empty" style="margin-top:24px">데이터를 불러오지 못했어요. 페이지를 새로고침해 주세요.</p></div>'; });
})();
