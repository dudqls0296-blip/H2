/**
 * INDUK PRESS — 책 엮기 엔진
 * 웹진에 실린 기사를 표지 · 발간사 · 차례 · 본문 · 판권면 · 뒤표지를 갖춘
 * 한 권의 책으로 자동 조판하고, 페이지를 넘겨 읽거나 PDF로 저장한다.
 */

const DEFAULT_BOOK_LETTER = `2월의 운동장에서 2026학번 신입생을 맞으며 시작한 한 해가 어느덧 끝자락에 닿았습니다. 그 사이 우리 대학은 제10대 총장을 새로 모셨고, 체육부가 만든 'IDU ARENA'는 운동장을 함성으로, 기획부가 만든 '월하연회'는 캠퍼스를 달빛 아래 축제로 채웠습니다.

총학생회 언론부는 그 모든 현장에 카메라를 들고 서 있었습니다. 학과마다 준비한 작은 행사부터 양주의 고구마밭에서 흘린 땀까지, 한 장 한 장의 사진과 기록이 모여 이 책이 되었습니다. 기꺼이 렌즈 앞에 서 주고 자료를 보내 준 학우 여러분과 각 학과 학생회에 감사드립니다.

이 책이 여러분의 2026년을 오래 기억하게 하는 작은 기록이 되기를 바랍니다. 2027년에도 가장 가까운 곳에서 학교의 순간을 기록하겠습니다.`;

class BookBuilder {
    constructor() {
        this.sizes = { A5: [148, 210], B5: [182, 257], A4: [210, 297] };
        this.parts = [];
        this.settings = this.loadSettings();
        this.pages = [];          // 조판된 페이지 HTML
        this.toc = [];
        this.spreads = [];
        this.pos = 0;             // 현재 펼침면(또는 단면 모드에서 페이지) 위치
        this.single = false;
        this.animating = false;
        this.building = null;
        this.dirty = true;

        this.measure = document.getElementById("book-measure");
        this.stage = document.getElementById("book-stage");
        this.modal = document.getElementById("book-modal");

        this.bindEvents();
        this.schedulePreview(300);
    }

    // ---------------- 설정 ----------------
    defaults() {
        return {
            title: "INDUK PRESS",
            issue: "2026 연말호",
            vol: "VOL. 2026",
            theme: "2026 ANNUAL MAGAZINE",
            date: "2026. 12. 30",
            size: "B5",
            bleed: false,
            groupParts: true,
            coverId: "",
            coverImage: "images/articles/cover-2026.jpg",
            coverTitle: "모두가 같은 곳을 바라본 한 해",
            coverDek: "입학식의 첫 줄부터 연지축제의 함성, 고구마밭의 땀방울까지. 2026년 인덕의 현장을 한 권에 담았습니다.",
            coverStyle: "editorial",
            letter: DEFAULT_BOOK_LETTER,
            signer: "인덕대학교 총학생회 언론부장 김영빈",
            order: [],
            excluded: [],
            edition: "designed"   // designed = 편집본(디자인 완성본, print/pages.js) · auto = 자동 조판
        };
    }

    loadSettings() {
        try {
            const s = JSON.parse(localStorage.getItem("induk_press_book") || "null");
            const merged = Object.assign(this.defaults(), s || {});
            // 이전 버전 설정은 새 기본값(B5, 파트 구성)으로 올린다
            if (!s || (s.v || 0) < 6) {
                const d = this.defaults();
                Object.assign(merged, { size: d.size, theme: d.theme, groupParts: true, order: [], excluded: [], coverId: "", coverImage: d.coverImage, coverTitle: d.coverTitle, coverDek: d.coverDek, coverStyle: d.coverStyle, letter: d.letter });
            }
            // v7: 표지 기본값을 새 '에디토리얼' 표지로
            if (s && (s.v || 0) < 10) merged.coverStyle = "editorial";
            merged.v = 10;
            return merged;
        } catch (e) {
            return this.defaults();
        }
    }

    saveSettings() {
        localStorage.setItem("induk_press_book", JSON.stringify(this.settings));
    }

    allArticles() {
        const list = (window.magazineEditor && window.magazineEditor.articles) || DEFAULT_ARTICLES;
        const byId = new Map(list.map(a => [a.id, a]));
        const ordered = this.settings.order.filter(id => byId.has(id)).map(id => byId.get(id));
        list.forEach(a => { if (!this.settings.order.includes(a.id)) ordered.push(a); });
        return ordered;
    }

    includedArticles() {
        return this.allArticles().filter(a => !this.settings.excluded.includes(a.id));
    }

    coverArticle(included) {
        const list = included.length ? included : this.allArticles();
        return list.find(a => a.id === this.settings.coverId) || list.find(a => a.isCover) || list[0];
    }

    // ---------------- 유틸 ----------------
    esc(str) {
        return String(str ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    }

    // 편집본(디자인 완성본)을 쓰는지: print/pages.js 가 있고 설정이 '자동 조판'이 아닐 때
    designed() {
        return this.settings.edition !== "auto" && !!(window.PRESS_BOOK_EDITION && window.PRESS_BOOK_EDITION.pages);
    }

    // print=true 이면 인쇄소용 재단 여백(3mm)을 포함한 크기
    pageVars(print = false) {
        const ed = this.designed();
        const [w, h] = ed ? this.sizes.B5 : (this.sizes[this.settings.size] || this.sizes.B5);
        const bleed = print && this.settings.bleed && !ed ? 3 : 0;
        return {
            w: w + bleed * 2, h: h + bleed * 2, trimW: w, trimH: h, bleed,
            style: `--pw:${w}mm;--ph:${h}mm;--s:${(w / 148).toFixed(4)};--bleed:${bleed}mm`
        };
    }

    side(n) { return n % 2 === 1 ? "recto" : "verso"; }   // 홀수 쪽 = 오른쪽

    partOrder() {
        return ["학교 소식", "축제·행사", "학과 소식", "봉사·나눔", "인덕 피플", "포토 에세이", "언론부 후기"];
    }

    partEn(cat) {
        return ({ "학교 소식": "CAMPUS", "축제·행사": "FESTIVAL", "학과 소식": "DEPARTMENT", "봉사·나눔": "VOLUNTEER", "인덕 피플": "PEOPLE", "포토 에세이": "PHOTO ESSAY", "언론부 후기": "EDITORIAL" })[cat] || "STORIES";
    }

    // 날짜 "2026.05.06" → 정렬용 숫자 (월·일이 없으면 뒤로)
    dateKey(d) {
        const m = String(d || "").match(/(\d{4})(?:\D+(\d{1,2}))?(?:\D+(\d{1,2}))?/);
        if (!m) return 99999999;
        return Number(m[1]) * 10000 + Number(m[2] || 12) * 100 + Number(m[3] || 31);
    }

    // 책의 짜임: 표지 기사 → 파트별(카테고리별) 기사
    structure(included) {
        const rest = [...included].sort((a, b) => this.dateKey(a.date) - this.dateKey(b.date));
        if (!this.settings.groupParts) {
            return [{ part: null, articles: rest }];
        }
        const order = this.partOrder();
        const cats = [...new Set(rest.map(a => a.category))].sort((x, y) => {
            const ix = order.indexOf(x), iy = order.indexOf(y);
            return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy);
        });
        const parts = [];
        cats.forEach((cat, i) => parts.push({ part: cat, index: i + 1, articles: rest.filter(a => a.category === cat) }));
        return parts;
    }

    // ---------------- 조판 ----------------
    async build() {
        if (this.building) return this.building;
        this.building = this._build().finally(() => { this.building = null; });
        return this.building;
    }

    async _build() {
        if (document.fonts && document.fonts.ready) {
            try { await document.fonts.ready; } catch (e) { /* 계속 진행 */ }
        }
        const s = this.settings;
        const included = this.includedArticles();
        const cover = this.coverArticle(included);
        const vars = this.pageVars();
        this.measure.setAttribute("style", vars.style);
        this.measure.innerHTML = "";
        this.pages = [];
        this.toc = [];
        this.parts = this.structure(included);
        this.front = {};

        // 1. 앞표지
        this.pages.push(this.renderCover(cover, included));

        // 편집본: 2쪽부터는 print/pages.js 의 디자인 완성본을 그대로 싣는다
        if (this.designed()) {
            const ed = window.PRESS_BOOK_EDITION;
            ed.pages.forEach(html => {
                const pg = this.mountPage(html);
                if (pg && pg.classList.contains("op") && ed.fit) ed.fit(this.measure);
                this.pages.push(pg ? pg.outerHTML : html);
            });
            this.measure.innerHTML = "";
            this.toc = included.map(article => ({ article, page: 0, part: article.category }));
            this.makeSpreads();
            this.dirty = false;
            return this.pages;
        }

        // 2. 발간사
        const letterBlocks = s.letter.split(/\n\s*\n/).map(t => t.trim()).filter(Boolean)
            .map(t => `<p>${this.esc(t).replace(/\n/g, "<br>")}</p>`);
        letterBlocks.push(`<p class="bp-sign"><span>${this.esc(s.signer)}</span></p>`);
        this.flow(letterBlocks,
            n => this.pageShell("letter", n, `
                <header class="bp-letter-head">
                    <span class="bp-label-en">Editor's Letter</span>
                    <h2>발간사</h2>
                </header>`, false),
            n => this.pageShell("letter", n, "", true));

        // 3. 차례 (쪽 번호는 마지막에 채운다)
        const tocIndex = this.pages.length;
        this.pages.push("");

        // 4. 학교 소개 두 면
        this.front.about = this.pages.length + 1;
        this.pages.push(this.renderAboutA(this.pages.length + 1));
        this.pages.push(this.renderAboutB(this.pages.length + 1));

        // 5. 한눈에 보는 2026
        const timelineIndex = this.pages.length;
        this.front.timeline = timelineIndex + 1;
        this.pages.push("");

        // 4. 파트와 기사
        this.parts.forEach(p => {
            if (p.part && !p.cover) {
                p.page = this.pages.length + 1;
                this.pages.push(this.renderDivider(p, p.page));
            }
            p.articles.forEach(article => {
                const startPage = this.pages.length + 1;
                this.toc.push({ article, page: startPage, part: p.part });
                this.flow(this.articleBlocks(article.content),
                    n => this.pageShell("opener", n, this.openerHead(article), false, article),
                    n => this.pageShell("cont", n, "", true, article),
                    article);
            });
        });

        // 5. 차례·한눈에 보기 채우기
        this.pages[tocIndex] = this.renderToc(tocIndex + 1);
        this.pages[timelineIndex] = this.renderTimeline(timelineIndex + 1);

        // 6. 언론부 소개
        this.front.press = this.pages.length + 1;
        this.pages.push(this.renderPress(this.pages.length + 1, included));

        // 7. 전체 쪽수가 4의 배수가 되도록 메모 면을 넣고, 판권면·뒤표지
        while ((this.pages.length + 2) % 4 !== 0) this.pages.push(this.renderBlank(this.pages.length + 1));
        this.pages.push(this.renderColophon(this.pages.length + 1));
        this.pages.push(this.renderBack(this.pages.length + 1, included));
        this.pages[tocIndex] = this.renderToc(tocIndex + 1);

        this.measure.innerHTML = "";
        this.makeSpreads();
        this.dirty = false;
        return this.pages;
    }

    // 본문 블록을 페이지에 흘려 넣는다
    flow(blocks, makeFirst, makeNext, article) {
        const queue = [...blocks];
        let page = this.mountPage(makeFirst(this.pages.length + 1));
        let body = page.querySelector(".bp-body");

        const commit = () => {
            this.pages.push(page.outerHTML);
            this.measure.innerHTML = "";
        };
        const fresh = () => {
            commit();
            page = this.mountPage(makeNext(this.pages.length + 1));
            body = page.querySelector(".bp-body");
        };
        const overflows = () => body.scrollHeight > body.clientHeight + 1;
        const isContinuation = () => !page.querySelector(".bp-open-head, .bp-letter-head");

        let guard = 0;
        while (queue.length && guard++ < 4000) {
            const html = queue.shift();
            const tmp = document.createElement("div");
            tmp.innerHTML = html;
            const node = tmp.firstElementChild;
            if (!node) continue;

            // 한 면 전체 사진
            if (node.matches("figure.photo-full")) {
                const img = node.querySelector("img");
                const cap = node.querySelector("figcaption");
                if (body.children.length === 0 && isContinuation()) {
                    // 빈 이어지는 면을 사진 면으로 바꾼다
                    this.measure.innerHTML = "";
                } else {
                    commit();
                }
                const n = this.pages.length + 1;
                this.pages.push(this.renderPhotoPage(n, img ? img.getAttribute("src") : "", cap ? cap.textContent : "", article));
                page = this.mountPage(makeNext(this.pages.length + 1));
                body = page.querySelector(".bp-body");
                continue;
            }

            body.appendChild(node);
            if (!overflows()) continue;
            body.removeChild(node);

            // 사진 격자는 두 장씩 나눠 싣는다
            if (node.matches(".photo-grid") && node.querySelectorAll("figure").length > 2) {
                const figs = [...node.querySelectorAll("figure")];
                const a = node.cloneNode(false), b = node.cloneNode(false);
                figs.slice(0, 2).forEach(f => a.appendChild(f.cloneNode(true)));
                figs.slice(2).forEach(f => b.appendChild(f.cloneNode(true)));
                queue.unshift(a.outerHTML, b.outerHTML);
                continue;
            }

            const splittable = node.tagName === "P" && node.children.length === 0 && !node.classList.contains("bp-sign");
            if (splittable) {
                const [head, rest] = this.splitParagraph(node, body, overflows);
                if (head) body.appendChild(head);
                if (rest) queue.unshift(rest.outerHTML);
                fresh();
                continue;
            }

            if (body.children.length === 0) {
                body.appendChild(node);
                fresh();
                continue;
            }

            // 소제목이 면 끝에 홀로 남지 않도록 함께 넘긴다
            const carry = [];
            const last = body.lastElementChild;
            if (last && /^H[2-4]$/.test(last.tagName) && body.children.length > 1) {
                carry.push(last.outerHTML);
                body.removeChild(last);
            }
            queue.unshift(...carry, node.outerHTML);
            fresh();
        }
        // 마지막 면이 비었으면 버린다
        if (body.children.length === 0 && isContinuation()) { this.measure.innerHTML = ""; return; }
        commit();
    }

    splitParagraph(node, body, overflows) {
        const words = node.textContent.trim().split(/\s+/);
        let lo = 0, hi = words.length;
        const probe = node.cloneNode(false);
        body.appendChild(probe);
        while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            probe.textContent = words.slice(0, mid).join(" ");
            if (overflows()) hi = mid - 1; else lo = mid;
        }
        body.removeChild(probe);
        if (lo < 3) return [null, node];               // 두세 단어만 남기지 않는다
        if (lo >= words.length) return [node, null];
        if (words.length - lo < 3) lo = Math.max(3, words.length - 3);

        const head = node.cloneNode(false);
        head.textContent = words.slice(0, lo).join(" ");
        head.classList.add("is-split");
        const rest = node.cloneNode(false);
        rest.textContent = words.slice(lo).join(" ");
        rest.classList.remove("lead-paragraph");
        rest.classList.add("is-cont");
        return [head, rest];
    }

    mountPage(html) {
        this.measure.innerHTML = html;
        return this.measure.firstElementChild;
    }

    articleBlocks(content) {
        const tmp = document.createElement("div");
        tmp.innerHTML = content || "";
        const blocks = [];
        tmp.childNodes.forEach(n => {
            if (n.nodeType === 3) {
                const t = n.textContent.trim();
                if (t) blocks.push(`<p>${this.esc(t)}</p>`);
            } else if (n.nodeType === 1) {
                if (n.tagName === "HR") blocks.push("<hr>");
                else blocks.push(n.outerHTML);
            }
        });
        return blocks;
    }

    // ---------------- 페이지 템플릿 ----------------
    runningHead(n, article) {
        if (this.side(n) === "verso") {
            return `<div class="bp-run"><span class="bp-run-mark">${this.esc(this.settings.title)}</span><span>${this.esc(this.settings.issue)}</span></div>`;
        }
        const label = article ? article.category : "발간사";
        const title = article ? article.title : "";
        return `<div class="bp-run"><span class="bp-run-title">${this.esc(title)}</span><span class="bp-run-cat">${this.esc(label)}</span></div>`;
    }

    folio(n, light = false) { return `<div class="bp-folio${light ? " is-light" : ""}">${String(n).padStart(2, "0")}</div>`; }

    pageShell(kind, n, headHTML, withRun, article) {
        return `
            <div class="bp bp-${kind} ${this.side(n)}" data-page="${n}">
                ${withRun ? this.runningHead(n, article) : ""}
                ${headHTML}
                <div class="bp-body"></div>
                ${this.folio(n)}
            </div>`;
    }

    openerHead(a) {
        return `
            <figure class="bp-open-fig">
                <img src="${this.esc(a.coverImage)}" alt="">
                <span class="bp-open-chip">${this.esc(a.category)}</span>
            </figure>
            <header class="bp-open-head">
                <h2 class="bp-open-title">${this.esc(a.title)}</h2>
                ${a.subtitle ? `<p class="bp-open-sub">${this.esc(a.subtitle)}</p>` : ""}
                <p class="bp-open-by"><span>${this.esc(a.reporter)}</span><span>${this.esc(a.date)}</span></p>
            </header>`;
    }

    renderPhotoPage(n, src, caption, article) {
        return `
            <div class="bp bp-photo ${this.side(n)}" data-page="${n}">
                <img class="bpp-img" src="${this.esc(src)}" alt="">
                <div class="bpp-shade"></div>
                ${caption ? `<p class="bpp-cap">${article ? `<span>${this.esc(article.category)}</span>` : ""}${this.esc(caption)}</p>` : ""}
                ${this.folio(n, true)}
            </div>`;
    }

    renderDivider(p, n) {
        // 파트 표지 사진: 기사 본문 속 마지막 사진 (첫 면 사진과 겹치지 않게)
        const inner = p.articles.flatMap(a => [...String(a.content || "").matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]));
        const covers = new Set(p.articles.map(a => a.coverImage));
        const pick = inner.filter(src => !covers.has(src)).pop();
        const img = pick || (p.articles[p.articles.length - 1] && p.articles[p.articles.length - 1].coverImage) || "";
        return `
            <div class="bp bp-divider ${this.side(n)}" data-page="${n}">
                <img class="bpd-img" src="${this.esc(img)}" alt="">
                <div class="bpd-shade"></div>
                <div class="bpd-top">
                    <span class="bpd-no">PART ${String(p.index).padStart(2, "0")}</span>
                    <span class="bpd-en">${this.esc(this.partEn(p.part))}</span>
                </div>
                <div class="bpd-bottom">
                    <h2 class="bpd-title">${this.esc(p.part)}</h2>
                    <ul class="bpd-list">
                        ${p.articles.map(a => `<li>${this.esc(a.title)}</li>`).join("")}
                    </ul>
                </div>
                ${this.folio(n, true)}
            </div>`;
    }

    renderCover(cover, included) {
        const style = this.settings.coverStyle || "editorial";
        const b5 = this.designed() || this.settings.size === "B5";
        if (style === "burgundy" && b5) return this.renderCoverBurgundy(included);
        if (style === "frame" && b5) return this.renderCoverBurgundyFrame(included);
        if (style === "luxe" && b5) return this.renderCoverLuxe(included);
        if (style === "editorial" && b5) return this.renderCoverEditorial(included);
        if (style === "vertical") return this.renderCoverVertical(included);
        if (style === "mosaic") return this.renderCoverMosaic(included);
        if (style === "classic") return this.renderCoverClassic(included);
        if (style === "crimson") return this.renderCoverCrimson(included);
        return this.renderCoverMagazine(included);
    }

    coverLines(included, n) {
        return [...included].sort((a, c) => this.dateKey(a.date) - this.dateKey(c.date)).slice(0, n);
    }

    // 글자를 상자 너비(또는 세로쓰기면 높이)에 꼭 맞춘다
    fitText(el, vertical) {
        if (!el) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        const textLen = vertical ? r.height : r.width;
        const avail = vertical ? el.clientHeight : el.clientWidth;
        if (textLen > 0 && avail > 0) {
            const cur = parseFloat(getComputedStyle(el).fontSize);
            const pageFont = parseFloat(getComputedStyle(el.closest(".bp")).fontSize);
            el.style.fontSize = `${((cur * avail / textLen) * 0.995 / pageFont).toFixed(3)}em`;
        }
    }

    finishCover(html, fits) {
        const page = this.mountPage(html);
        fits.forEach(([sel, vertical]) => page.querySelectorAll(sel).forEach(el => this.fitText(el, vertical)));
        const out = page.outerHTML;
        this.measure.innerHTML = "";
        return out;
    }

    coverPhotos(included, n) {
        const seen = new Set(); const out = [];
        const add = (src) => { if (src && !seen.has(src)) { seen.add(src); out.push(src); } };
        const sorted = [...included].sort((a, c) => this.dateKey(a.date) - this.dateKey(c.date));
        sorted.forEach(a => add(a.coverImage));
        let round = 1;
        while (out.length < n && round < 6) {
            sorted.forEach(a => {
                const imgs = [...String(a.content || "").matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]);
                if (out.length < n) add(imgs[round]);
            });
            round++;
        }
        return out.slice(0, n);
    }

    // 표지에서 사진 속 피사체를 제호 위로 겹쳐 올리는 컷아웃 (기본 표지 사진 전용)
    coverCutout(img) {
        const cut = {
            "images/articles/cover-2026.jpg": { src: "images/articles/cover-2026-ball.png", left: 24.2297, top: 0, width: 35.761, ratio: 2142 / 3024 }
        };
        return cut[img] || null;
    }

    // 버건디 표지 v5 — 잡지 표지의 기본 문법(제호는 맨 위, 주인공이 제호 끝을 살짝 가림, 커버라인 3단계 위계, 바코드)
    //   하늘을 위로 30mm 확장한 보정본(cover-2026-sky.jpg)과 윗부분을 복원한 공(cover-2026-ball-full.png)을 쓴다 — print/cover_sky.py
    renderCoverBurgundy(included) {
        const s = this.settings;
        const toPrint = (u) => (this.designed() && /^images\/(?!print\/)/.test(u || "")) ? u.replace(/^images\//, "images/print/") : u;
        const raw = s.coverImage || (included[0] && included[0].coverImage) || "";
        const sky = raw === "images/articles/cover-2026.jpg";
        const img = sky ? "images/print/articles/cover-2026-sky.jpg" : toPrint(raw);
        const pagesById = (window.PRESS_BOOK_EDITION && this.designed() && window.PRESS_BOOK_EDITION.articlePages) || {};
        const pg = (id) => pagesById[id] ? String(pagesById[id]).padStart(2, "0") : "—";
        const picks = [["yeonji-festival-2026", "IDU ARENA<br>× 월하연회", "체육부와 기획부의<br>두 대표 행사"], ["mechatronics-squid-game-2026", "메징어게임", "운동장 위<br>오징어게임"], ["farm-volunteer-2026", "농촌일손돕기", "양주에서 보낸<br>1박 2일"]]
            .filter(([id]) => included.some(a => a.id === id));
        const t4 = String(s.coverTitle || "").replace(/\s*(같은 곳을)\s*/, "<br>$1<br>").replace(/\s+(한 해)$/, "<br>$1");
        return `
            <section class="pg r cover-bg cvx" data-page="1">
                ${img ? `<img class="cvx-photo" src="${this.esc(img)}" alt="">` : ""}
                <svg class="cvx-mast" viewBox="0 0 162 28" preserveAspectRatio="none" aria-label="${this.esc(s.title)}"><text x="0" y="25.5" textLength="162" lengthAdjust="spacingAndGlyphs">INDUK PRESS</text></svg>
                ${sky ? `<img class="cvx-ball" src="images/print/articles/cover-2026-ball-full.png" alt="">` : ""}
                <div class="cvx-date l">N° 2026<br>Annual Issue</div>
                <div class="cvx-date r">Winter 2026<br>인덕대학교 총학생회 언론부</div>
                <div class="cvx-lines">${picks.map(([id, t, d]) => `<div class="cvx-line"><i>${pg(id)}</i><b>${t}</b><span>${d}</span></div>`).join("")}</div>
                <div class="cvx-main"><span>Special Issue · 2026 인덕의 기록</span><h2>${this.esc(t4).replace(/&lt;br&gt;/g, "<br>")}</h2><em>The year we all looked up.</em></div>
                <img class="cvx-logo" src="assets/induk-logo-white.svg" alt="인덕대학교">
                <div class="cvx-code"><div class="t"><b>비매품</b><span>Vol.26</span></div><svg class="cvx-bars" viewBox="0 0 39.90 11" preserveAspectRatio="none"><rect x="0.00" y="0" width="0.42" height="11"/><rect x="0.84" y="0" width="0.42" height="11"/><rect x="1.68" y="0" width="0.42" height="11"/><rect x="3.36" y="0" width="0.42" height="11"/><rect x="4.20" y="0" width="1.26" height="11"/><rect x="5.88" y="0" width="0.42" height="11"/><rect x="7.56" y="0" width="0.42" height="11"/><rect x="9.24" y="0" width="0.42" height="11"/><rect x="10.08" y="0" width="0.42" height="11"/><rect x="10.92" y="0" width="0.42" height="11"/><rect x="11.76" y="0" width="1.26" height="11"/><rect x="14.28" y="0" width="0.84" height="11"/><rect x="15.54" y="0" width="0.42" height="11"/><rect x="16.38" y="0" width="0.84" height="11"/><rect x="17.64" y="0" width="0.42" height="11"/><rect x="18.48" y="0" width="1.26" height="11"/><rect x="20.58" y="0" width="0.84" height="11"/><rect x="22.68" y="0" width="1.26" height="11"/><rect x="24.36" y="0" width="0.42" height="11"/><rect x="25.62" y="0" width="0.42" height="11"/><rect x="27.30" y="0" width="1.26" height="11"/><rect x="28.98" y="0" width="0.42" height="11"/><rect x="29.82" y="0" width="0.42" height="11"/><rect x="30.66" y="0" width="0.42" height="11"/><rect x="31.50" y="0" width="1.26" height="11"/><rect x="33.18" y="0" width="0.84" height="11"/><rect x="34.44" y="0" width="0.84" height="11"/><rect x="35.70" y="0" width="1.26" height="11"/><rect x="37.38" y="0" width="1.26" height="11"/><rect x="39.06" y="0" width="0.42" height="11"/></svg><div class="n">2026 · 1220</div></div>
            </section>`;
    }

    // 버건디 액자형 표지(초기안) — 어두운 학교 버건디 바탕, 두 줄 제호(바른체+이탤릭), 오른쪽·아래로 흘러나간 사진, 공이 제호에 닿음 (B5 전용)
    renderCoverBurgundyFrame(included) {
        const s = this.settings;
        const toPrint = (u) => (this.designed() && /^images\/(?!print\/)/.test(u || "")) ? u.replace(/^images\//, "images/print/") : u;
        const raw = s.coverImage || (included[0] && included[0].coverImage) || "";
        const img = toPrint(raw);
        const cut0 = this.coverCutout(raw);
        // 사진 너비 124mm(x 58mm~판 오른쪽 끝), 사진 맨 위 86mm, 액자는 112mm부터 → 공 위쪽이 액자 밖으로 솟아 'Press'에 닿는다
        const fx = 58, fw = 124, imgTop = 95, frameTop = 121;
        const cutStyle = cut0 ? `left:${fx + fw * cut0.left / 100}mm;top:${imgTop + fw * 1.412 * cut0.top / 100}mm;width:${fw * cut0.width / 100}mm` : "";
        const title = String(s.coverTitle || "").replace(/\s*(같은 곳을)\s*/, "<br>$1<br>").replace(/\s+(한 해)$/, "<br>$1");
        const pagesById = (window.PRESS_BOOK_EDITION && this.designed() && window.PRESS_BOOK_EDITION.articlePages) || {};
        const picks = [["yeonji-festival-2026", "IDU ARENA · 월하연회"], ["mechatronics-squid-game-2026", "메징어게임"], ["farm-volunteer-2026", "농촌일손돕기"]]
            .filter(([id]) => included.some(a => a.id === id));
        return `
            <section class="pg r cover-bg" data-page="1">
                <div class="cb-top"><span>N° 2026 — Annual Issue</span><span>인덕대학교 총학생회 언론부</span><span>${this.esc(s.issue)}</span></div>
                <svg class="cb-m1" viewBox="0 0 122 46" preserveAspectRatio="none" aria-hidden="true"><text x="0" y="40" textLength="122" lengthAdjust="spacingAndGlyphs">Induk</text></svg>
                <svg class="cb-m2" viewBox="0 0 112 46" preserveAspectRatio="none" aria-label="${this.esc(s.title)}"><text x="112" y="40" text-anchor="end" textLength="112" lengthAdjust="spacingAndGlyphs">Press</text></svg>
                <div class="cb-photo" style="left:${fx}mm;top:${frameTop}mm">${img ? `<img src="${this.esc(img)}" alt="" style="top:${imgTop - frameTop}mm;width:${fw}mm">` : ""}</div>
                <div class="cb-rule" style="left:${fx - 3}mm;top:${frameTop}mm"></div>
                ${cut0 ? `<img class="cb-cut" src="${this.esc(toPrint(cut0.src))}" alt="" style="${cutStyle}">` : ""}
                <div class="cb-side">
                    <div class="cb-yr">’26</div>
                    <div class="cb-tag">Annual Issue<br>Winter 2026</div>
                    <ul>${picks.map(([id, t]) => `<li><b>${pagesById[id] ? "p." + String(pagesById[id]).padStart(2, "0") : "—"}</b>${this.esc(t)}</li>`).join("")}</ul>
                    <h2>${this.esc(title).replace(/&lt;br&gt;/g, "<br>")}</h2>
                    <img class="cb-logo" src="assets/induk-logo-white.svg" alt="인덕대학교">
                </div>
            </section>`;
    }

    // 하이엔드 표지 — 전면 사진(필름 톤) · 세리프 제호 뒤로 지나가는 배구공 · 하단 헤드라인 (B5 전용)
    renderCoverLuxe(included) {
        const s = this.settings;
        // 편집본이면 보정본 사진(images/print/)을 쓴다 — print/grade_images.py 로 생성
        const toPrint = (u) => (this.designed() && /^images\/(?!print\/)/.test(u || "")) ? u.replace(/^images\//, "images/print/") : u;
        const img = toPrint(s.coverImage || (included[0] && included[0].coverImage) || "");
        const cut0 = this.coverCutout(s.coverImage || (included[0] && included[0].coverImage) || "");
        const cut = cut0 ? Object.assign({}, cut0, { src: toPrint(cut0.src) }) : null;
        const title = String(s.coverTitle || "").replace(/\s+(바라본)/, "<br>$1");
        return `
            <section class="pg r cover-lux" data-page="1">
                ${img ? `<img class="cl-photo" src="${this.esc(img)}" alt="">` : ""}
                <div class="cl-vig"></div>
                <div class="cl-top"><span>N° 2026 — Annual Issue</span><span>인덕대학교 총학생회 언론부</span><span>${this.esc(s.issue)}</span></div>
                <svg class="cl-mast" viewBox="0 0 164 44" preserveAspectRatio="none" aria-label="${this.esc(s.title)}"><text x="0" y="40" textLength="164" lengthAdjust="spacingAndGlyphs">Induk Press</text></svg>
                ${cut ? `<img class="cl-cut" src="${this.esc(cut.src)}" alt="" style="left:${cut.left}%;top:${cut.top}%;width:${cut.width}%">` : ""}
                <div class="cl-sub"><em>The Annual Magazine of Induk University</em><span>Winter 2026</span></div>
                <div class="cl-bot">
                    <div><div class="cl-kick">2026 인덕의 기록</div><h2>${this.esc(title).replace(/&lt;br&gt;/g, "<br>")}</h2></div>
                    <div class="cl-meta"><img src="assets/induk-logo-white.svg" alt="인덕대학교">${included.length} Stories · ${this.designed() ? window.PRESS_BOOK_EDITION.pages.length + 1 : ""} Pages<br>비매품</div>
                </div>
            </section>`;
    }

    // 2026 에디토리얼 표지 — 크림슨 바탕, 사진 액자 밖으로 튀어나온 배구공이 제호를 가린다 (B5 전용)
    renderCoverEditorial(included) {
        const s = this.settings;
        const toPrint = (u) => (this.designed() && /^images\/(?!print\/)/.test(u || "")) ? u.replace(/^images\//, "images/print/") : u;
        const raw = s.coverImage || (included[0] && included[0].coverImage) || "";
        const img = toPrint(raw);
        const cut0 = this.coverCutout(raw);
        // 편집본이면 윗부분까지 복원한 공(print/cover_sky.py)을 쓴다 — 잘린 공 윗면이 보이지 않게
        const fullBall = this.designed() && raw === "images/articles/cover-2026.jpg";
        const cut = cut0 ? Object.assign({}, cut0, { src: fullBall ? "images/print/articles/cover-2026-ball-full.png" : toPrint(cut0.src) }) : null;
        const pagesById = (window.PRESS_BOOK_EDITION && this.designed() && window.PRESS_BOOK_EDITION.articlePages) || {};
        const picks = ["yeonji-festival-2026", "president-inauguration-2026", "mechatronics-squid-game-2026", "farm-volunteer-2026"]
            .map(id => included.find(a => a.id === id)).filter(Boolean);
        const lines = (picks.length >= 3 ? picks : this.coverLines(included, 4)).slice(0, 4).filter(a => a.id !== "president-inauguration-2026").slice(0, 3);
        // 사진은 액자 너비(162mm)에 맞추고 위쪽 44mm를 잘라 낸다 → 공(이미지 맨 위)은 액자 밖, 제호 위로 올라온다
        // 공 윗변이 제호 글자 밑동에만 살짝 닿게(글자가 묻히지 않게) 사진 맨 위를 40mm에 둔다
        // 액자 폭 130mm(가운데) → 사진 아래쪽(사람들 발끝)까지 잘리지 않고, 위쪽 하늘만 액자 밖으로 밀려나며 공이 솟는다
        const fx = 26, fw = 130, top = 40, frameTop = 72, frameH = top + fw * 2600 / 1841 - frameTop, capMm = fullBall ? fw * cut0.width / 100 / 766 * 62 : 0;
        const imgStyle = `position:absolute;left:0;top:${top - frameTop}mm;width:${fw}mm;height:auto`;
        const cutStyle = cut ? `position:absolute;left:${fx + fw * cut.left / 100}mm;top:${(top - capMm).toFixed(2)}mm;width:${fw * cut.width / 100}mm;height:auto;z-index:3` : "";
        const count = this.designed() ? `${window.PRESS_BOOK_EDITION.pages.length + 1} Pages · ${included.length} Stories` : `${included.length} Stories`;
        return `
            <section class="pg r cover-ed" data-page="1">
                <div class="ce-top"><span>Annual Issue — ${this.esc(s.vol.replace(/^VOL\.?\s*/i, ""))}</span><span>인덕대학교 총학생회 언론부</span><span>${this.esc(s.issue)} · 비매품</span></div>
                <svg class="ce-mast" viewBox="0 0 162 26" preserveAspectRatio="none" aria-label="${this.esc(s.title)}"><text x="0" y="23.2" textLength="162" lengthAdjust="spacingAndGlyphs">${this.esc(s.title)}</text></svg>
                <div class="ce-sub"><span>No. 2026</span><em>The Annual Magazine of Induk University</em></div>
                <div class="ce-frame" style="left:${fx}mm;width:${fw}mm;top:${frameTop}mm;height:${frameH.toFixed(2)}mm">${img ? `<img src="${this.esc(img)}" alt="" style="${imgStyle}">` : ""}
                    <ul class="ce-lines">${lines.map(a => `<li><b>${pagesById[a.id] ? "p." + String(pagesById[a.id]).padStart(2, "0") : this.esc((a.categoryEn || "").slice(0, 4))}</b>${this.esc(a.coverLine || a.title)}</li>`).join("")}</ul>
                    <div class="ce-yr">’26</div>
                </div>
                ${cut ? `<img class="ce-cut" src="${this.esc(cut.src)}" alt="" style="${cutStyle}">` : ""}
                <div class="x-sticker" style="right:9mm;top:64mm;z-index:4"><em>${this.esc(count.split(" · ")[0])}</em><span>${this.esc(count.split(" · ")[1] || "")}</span></div>
                <div class="ce-foot">
                    <div class="ce-head"><span>2026 인덕의 기록</span><h2>${this.esc(s.coverTitle || "")}</h2></div>
                    <div class="ce-mark"><img src="assets/induk-logo-white.svg" alt="인덕대학교"></div>
                </div>
            </section>`;
    }

    renderCoverMagazine(included) {
        const s = this.settings;
        const img = s.coverImage || (included[0] && included[0].coverImage) || "";
        const cut = this.coverCutout(img);
        const lines = this.coverLines(included, 8).map(a => a.coverLine || a.title);
        const art = (layer) => `<div class="cvh-art" style="--ar:${cut ? cut.ratio : 0.7083}">${layer}</div>`;
        const html = `
            <div class="bp bp-cover cv-magazine recto" data-page="1">
                ${art(img ? `<img class="cvh-photo" src="${this.esc(img)}" alt="">` : "")}
                <div class="cvh-shade"></div>
                <div class="cvh-mastwrap"><div class="cvh-mast">${this.esc(s.title)}</div></div>
                ${cut ? art(`<img class="cvh-cut" src="${this.esc(cut.src)}" alt="" style="left:${cut.left}%;top:${cut.top}%;width:${cut.width}%">`) : ""}
                <div class="cvh-top">
                    <span>${this.esc(s.issue)}<i></i>인덕대학교 총학생회 언론부</span>
                    <span>${this.esc(s.vol)}</span>
                </div>
                <div class="cvh-under">
                    <span>${this.esc(s.theme)}</span>
                </div>
                <div class="cvh-bottom">
                    <div class="cvh-story">
                        <span class="cvh-kicker">2026 인덕의 기록</span>
                        <h2>${this.esc(s.coverTitle || "")}</h2>
                        ${s.coverDek ? `<p>${this.esc(s.coverDek)}</p>` : ""}
                    </div>
                    <div class="cvh-foot">
                        <ul class="cvh-lines">${lines.map(t => `<li>${this.esc(t)}</li>`).join("")}</ul>
                        <div class="cvh-mark">
                            <img src="assets/induk-logo-white.svg" alt="인덕대학교">
                            <span class="cvh-free">비매품</span>
                        </div>
                    </div>
                </div>
            </div>`;
        return this.finishCover(html, [[".cvh-mast", false]]);
    }

    renderCoverCrimson(included) {
        const s = this.settings;
        const img = s.coverImage || (included[0] && included[0].coverImage) || "";
        const lines = this.coverLines(included, 8);
        const html = `
            <div class="bp bp-cover cv-crimson recto" data-page="1">
                <img class="cvc-emblem" src="assets/induk-emblem-white.png" alt="">
                <div class="cvc-in">
                    <div class="cvc-issue"><span>${this.esc(s.issue)}</span><span>${this.esc(s.theme)}</span><span>${this.esc(s.vol)}</span></div>
                    <div class="cvc-mast"><div class="cvc-line">INDUK</div><div class="cvc-line">PRESS</div></div>
                    <div class="cvc-mid">
                        <div class="cvc-photo">${img ? `<img src="${this.esc(img)}" alt="">` : ""}</div>
                        <div class="cvc-side">
                            <div class="cvc-year">2026</div>
                            <h2>${this.esc(String(s.coverTitle || "").replace(/^\s*2026\s*,?\s*/, ""))}</h2>
                            <ol class="cvc-lines">${lines.map(a => `<li>${this.esc(a.title)}</li>`).join("")}</ol>
                        </div>
                    </div>
                    <div class="cvc-foot">
                        <img src="assets/induk-logo-white.svg" alt="인덕대학교">
                        <span>인덕대학교 총학생회 언론부</span>
                    </div>
                </div>
            </div>`;
        return this.finishCover(html, [[".cvc-line", false]]);
    }

    renderCoverVertical(included) {
        const s = this.settings;
        const img = s.coverImage || (included[0] && included[0].coverImage) || "";
        const lines = this.coverLines(included, 8);
        const html = `
            <div class="bp bp-cover cv-vertical recto" data-page="1">
                <div class="cvv-band">
                    <div class="cvv-mast">INDUK PRESS</div>
                </div>
                <div class="cvv-main">
                    <div class="cvv-top">
                        <img src="assets/induk-logo.svg" alt="인덕대학교">
                        <span>${this.esc(s.issue)}<b>${this.esc(s.vol)}</b></span>
                    </div>
                    <div class="cvv-mid">
                        <div class="cvv-photo">${img ? `<img src="${this.esc(img)}" alt="">` : ""}</div>
                        <h2 class="cvv-title">${this.esc(s.coverTitle || "")}</h2>
                    </div>
                    <div class="cvv-bottom">
                        <div class="cvv-theme">${this.esc(s.theme)}</div>
                        <ul class="cvv-lines">${lines.map(a => `<li><span>${this.esc(a.category)}</span>${this.esc(a.title)}</li>`).join("")}</ul>
                    </div>
                </div>
            </div>`;
        return this.finishCover(html, [[".cvv-mast", true]]);
    }

    renderCoverMosaic(included) {
        const s = this.settings;
        const pics = this.coverPhotos(included, 8);
        const cells = [...pics.slice(0, 4), null, ...pics.slice(4, 8)];
        const lines = this.coverLines(included, 8);
        const html = `
            <div class="bp bp-cover cv-mosaic recto" data-page="1">
                <div class="cvm-in">
                    <div class="cvm-top">
                        <img src="assets/induk-logo.svg" alt="인덕대학교">
                        <span>${this.esc(s.issue)} · ${this.esc(s.vol)}</span>
                    </div>
                    <div class="cvm-mast">${this.esc(s.title)}</div>
                    <div class="cvm-grid">
                        ${cells.map(src => src === null
                            ? `<div class="cvm-center"><img src="assets/induk-emblem-white.png" alt=""><b>2026</b><span>${this.esc(s.theme)}</span></div>`
                            : `<div class="cvm-cell">${src ? `<img src="${this.esc(src)}" alt="">` : ""}</div>`).join("")}
                    </div>
                    <div class="cvm-bottom">
                        <h2>${this.esc(s.coverTitle || "")}</h2>
                        <ul class="cvm-lines">${lines.map(a => `<li>${this.esc(a.title)}</li>`).join("")}</ul>
                    </div>
                </div>
            </div>`;
        return this.finishCover(html, [[".cvm-mast", false]]);
    }

    renderCoverClassic(included) {
        const s = this.settings;
        const lines = [...included].sort((a, c) => this.dateKey(a.date) - this.dateKey(c.date)).slice(0, 6);
        const img = s.coverImage || (included[0] && included[0].coverImage) || "";
        const html = `
            <div class="bp bp-cover recto" data-page="1">
                ${img ? `<img class="bpc-img" src="${this.esc(img)}" alt="">` : ""}
                <div class="bpc-shade"></div>
                <div class="bpc-top">
                    <div class="bpc-issue"><span>${this.esc(s.issue)}</span><span>${this.esc(s.vol)}</span></div>
                    <div class="bpc-mast">${this.esc(s.title)}</div>
                    <div class="bpc-sub">${this.esc(s.theme)}</div>
                </div>
                <div class="bpc-bottom">
                    <div class="bpc-story">
                        <span class="bpc-kicker">인덕대학교 총학생회 언론부</span>
                        <h2>${this.esc(s.coverTitle || "")}</h2>
                    </div>
                    <ul class="bpc-lines">
                        ${lines.map(a => `<li><span>${this.esc(a.category)}</span>${this.esc(a.title)}</li>`).join("")}
                    </ul>
                    <div class="bpc-foot">
                        <img src="assets/induk-logo-white.svg" alt="인덕대학교">
                        <span>손과 머리로 無에서 有로</span>
                    </div>
                </div>
            </div>`;
        const page = this.mountPage(html);
        const mast = page.querySelector(".bpc-mast");
        const avail = mast.clientWidth;
        const range = document.createRange();
        range.selectNodeContents(mast);
        const textW = range.getBoundingClientRect().width;
        if (textW > 0) {
            const cur = parseFloat(getComputedStyle(mast).fontSize);
            const pageFont = parseFloat(getComputedStyle(page).fontSize);
            mast.style.fontSize = `${((cur * avail / textW) * 0.99 / pageFont).toFixed(3)}em`;
        }
        const out = page.outerHTML;
        this.measure.innerHTML = "";
        return out;
    }

    renderToc(n) {
        const groups = this.parts.map(p => ({ p, items: this.toc.filter(t => t.part === p.part) }));
        const total = this.toc.length;
        const dense = total > 7 ? " is-dense" : "";
        return `
            <div class="bp bp-toc ${this.side(n)}${dense}" data-page="${n}">
                <header class="bp-toc-head">
                    <span class="bp-label-en">Contents</span>
                    <h2>차례</h2>
                </header>
                <div class="bp-toc-groups">
                    <section class="bp-toc-group bp-toc-front">
                        <h3>INTRO</h3>
                        <ol>
                            <li><span class="bp-toc-dot"></span><span class="bp-toc-title">학교 소개 · 인덕대학교</span><span class="bp-toc-num">${String(this.front.about).padStart(2, "0")}</span></li>
                            <li><span class="bp-toc-dot"></span><span class="bp-toc-title">한눈에 보는 2026</span><span class="bp-toc-num">${String(this.front.timeline).padStart(2, "0")}</span></li>
                        </ol>
                    </section>
                    ${groups.map(({ p, items }) => `
                        <section class="bp-toc-group">
                            <h3>${p.part ? `<span>PART ${String(p.index).padStart(2, "0")}</span>${this.esc(p.part)}` : "STORIES"}</h3>
                            <ol>
                                ${items.map(t => `
                                    <li>
                                        <img src="${this.esc(t.article.coverImage)}" alt="">
                                        <span class="bp-toc-title">${this.esc(t.article.title)}</span>
                                        <span class="bp-toc-num">${String(t.page).padStart(2, "0")}</span>
                                    </li>`).join("")}
                            </ol>
                        </section>`).join("")}
                    <section class="bp-toc-group bp-toc-front">
                        <h3>OUTRO</h3>
                        <ol>
                            <li><span class="bp-toc-dot"></span><span class="bp-toc-title">우리는, 학교의 순간을 기록합니다 · 총학생회 언론부</span><span class="bp-toc-num">${String(this.front.press).padStart(2, "0")}</span></li>
                        </ol>
                    </section>
                </div>
                ${this.folio(n)}
            </div>`;
    }

    renderTimeline(n) {
        const items = [...this.toc].sort((a, b) => this.dateKey(a.article.date) - this.dateKey(b.article.date));
        const monthOf = d => { const m = String(d || "").match(/\d{4}\D+(\d{1,2})/); return m ? Number(m[1]) : null; };
        const dayOf = d => { const m = String(d || "").match(/\d{4}\D+\d{1,2}\D+(\d{1,2})/); return m ? Number(m[1]) : null; };
        return `
            <div class="bp bp-timeline ${this.side(n)}" data-page="${n}">
                <header class="bp-toc-head">
                    <span class="bp-label-en">2026 at a glance</span>
                    <h2>한눈에 보는 2026</h2>
                </header>
                <ol class="bp-tl">
                    ${items.map(t => {
                        const m = monthOf(t.article.date), d = dayOf(t.article.date);
                        return `
                        <li>
                            <span class="bp-tl-date">${m ? `<b>${String(m).padStart(2, "0")}</b>${d ? `.${String(d).padStart(2, "0")}` : ""}` : "<b>2026</b>"}</span>
                            <span class="bp-tl-dot"></span>
                            <span class="bp-tl-text"><em>${this.esc(t.article.category)}</em>${this.esc(t.article.title)}</span>
                            <span class="bp-tl-page">p.${t.page}</span>
                        </li>`;
                    }).join("")}
                </ol>
                ${this.folio(n)}
            </div>`;
    }

    renderColophon(n) {
        const s = this.settings;
        return `
            <div class="bp bp-colophon ${this.side(n)}" data-page="${n}">
                <div class="bp-colo-inner">
                    <div class="bp-colo-mark">${this.esc(s.title)}</div>
                    <p class="bp-colo-issue">${this.esc(s.issue)} · ${this.esc(s.vol)}</p>
                    <dl class="bp-colo-list">
                        <div><dt>발행일</dt><dd>${this.esc(s.date)}</dd></div>
                        <div><dt>발행처</dt><dd>인덕대학교 총학생회 언론부</dd></div>
                        <div><dt>부장</dt><dd>김영빈 (게임&amp;VR콘텐츠디자인학과)</dd></div>
                        <div><dt>차장</dt><dd>방현식 (방송영상미디어학과)</dd></div>
                        <div><dt>사진</dt><dd>총학생회 언론부, 각 학과 학생회, 인덕대학교 학생지원팀</dd></div>
                        <div><dt>수록</dt><dd>기사 ${this.toc.length}편</dd></div>
                        <div><dt>표지</dt><dd>${this.esc(s.coverTitle || "")}</dd></div>
                        <div><dt>주소</dt><dd>서울특별시 노원구 초안산로 12 인덕대학교</dd></div>
                    </dl>
                    <p class="bp-colo-note">이 책에 실린 글과 사진의 저작권은 인덕대학교 총학생회 언론부와 각 제공처에 있습니다. 무단 전재와 복제를 금합니다. 비매품.</p>
                    <img class="bp-colo-logo" src="assets/induk-logo.svg" alt="인덕대학교">
                </div>
                ${this.folio(n)}
            </div>`;
    }

    renderAboutA(n) {
        return `
            <div class="bp bp-about-a ${this.side(n)}" data-page="${n}">
                <img class="bpa-emblem" src="assets/induk-emblem-white.png" alt="">
                <header class="bpa-head">
                    <span class="bp-label-en">About Induk University</span>
                    <h2>인덕대학교</h2>
                </header>
                <p class="bpa-lead">인덕대학교의 건학 이념은 '하나님을 경외하고 나를 바쳐 남을 섬기자'라는 그리스도 정신을 바탕으로 한 봉사정신과, '손과 머리로 無에서 有로'라는 창조정신을 갖춘 국가 발전을 주도할 지도자를 기르는 데 있습니다.</p>
                <div class="bpa-motto">
                    <span class="bpa-label">학훈</span>
                    <p class="bpa-big">손과 머리로<br>無에서 有로</p>
                    <p class="bpa-en">With Hand and Head, Create Something Out of Nothing</p>
                </div>
                <div class="bpa-spirit">
                    <span class="bpa-label">인덕정신</span>
                    <p class="bpa-mid">하나님을 경외하고 나를 바쳐 남을 섬기자</p>
                    <p class="bpa-en">God First, Others Second, Myself Last</p>
                </div>
                ${this.folio(n, true)}
            </div>`;
    }

    renderAboutB(n) {
        const schools = ["AI융합학부", "스마트시티학부", "크리에이티브디자인학부", "융합미디어콘텐츠학부", "서비스·경영학부", "글로벌학부", "K-뷰티아트학부", "자율전공학부", "외국인전담학과"];
        return `
            <div class="bp bp-about-b ${this.side(n)}" data-page="${n}">
                <header class="bp-toc-head">
                    <span class="bp-label-en">Induk in 2026</span>
                    <h2>더 잘 키우는 대학</h2>
                </header>
                <section class="bpb2-block">
                    <h3>제10대 박춘란 총장의 세 가지 약속</h3>
                    <ol class="bpb2-vision">
                        <li><b>학생 중심의 맞춤형 교육</b><span>학생 한 사람 한 사람의 가능성을 발견하고, 세상을 섬기는 전문 인재로 성장하도록 돕습니다.</span></li>
                        <li><b>AI 융합 역량 강화</b><span>현장 중심의 실천적 직무 교육에 첨단 기술을 접목해 미래 경쟁력을 갖춘 인재를 기릅니다.</span></li>
                        <li><b>정직과 성실이 존중받는 대학</b><span>투명하고 공정한 운영으로 모든 구성원이 신뢰할 수 있는 공동체를 만듭니다.</span></li>
                    </ol>
                </section>
                <section class="bpb2-block">
                    <h3>학부 구성</h3>
                    <ul class="bpb2-chips">${schools.map(x => `<li>${x}</li>`).join("")}</ul>
                </section>
                <section class="bpb2-block">
                    <h3>주요 사업</h3>
                    <ul class="bpb2-list">
                        <li>교육부 전문대학 혁신지원사업 (2025–2027)</li>
                        <li>교육부–서울시 RISE 사업</li>
                        <li>고용노동부 대학일자리플러스센터 사업</li>
                        <li>노원구 노원메이커스원 운영</li>
                    </ul>
                </section>
                <p class="bpb2-foot"><b>채우는 IN, 좋아하는 DUK.</b> 서울특별시 노원구 초안산로 12</p>
                ${this.folio(n)}
            </div>`;
    }

    renderPress(n, included) {
        const pics = included.map(a => a.coverImage).filter(Boolean).slice(-4);
        return `
            <div class="bp bp-press ${this.side(n)}" data-page="${n}">
                <div class="bpr-strip">${pics.map(p => `<img src="${this.esc(p)}" alt="">`).join("")}</div>
                <header class="bp-toc-head">
                    <span class="bp-label-en">The Press Room</span>
                    <h2>우리는, 학교의 순간을<br>기록합니다.</h2>
                </header>
                <ol class="bpr-pillars">
                    <li><b>기록하는 사람들</b><span>대동제, 체육대회, 새내기 배움터, 졸업식까지 교내 행사와 총학생회 사업을 현장에서 사진·영상·글로 기록합니다.</span></li>
                    <li><b>잇는 사람들</b><span>PHOTO · VIDEO · CONTENT · COMMUNICATION 네 데스크가 학우와 학생자치기구를 연결합니다.</span></li>
                    <li><b>남기는 사람들</b><span>한 해의 모든 기록을 연말 잡지 한 권으로 완성해 남깁니다.</span></li>
                </ol>
                <div class="bpr-staff">
                    <div><span>부장</span><b>김영빈</b><em>게임&amp;VR콘텐츠디자인학과</em></div>
                    <div><span>차장</span><b>방현식</b><em>방송영상미디어학과</em></div>
                </div>
                ${this.folio(n)}
            </div>`;
    }

    renderBlank(n) {
        return `<div class="bp bp-blank ${this.side(n)}" data-page="${n}"><p>NOTES</p><div class="bp-notes"></div></div>`;
    }

    renderBack(n, included) {
        const s = this.settings;
        const pics = included.map(a => a.coverImage).filter(Boolean).slice(0, 6);
        return `
            <div class="bp bp-back ${this.side(n)}" data-page="${n}">
                <div class="bpb-mosaic">${pics.map(p => `<img src="${this.esc(p)}" alt="">`).join("")}</div>
                <div class="bpb-text">
                    <div class="bpb-quote">우리가 함께한 순간들,<br>한 권의 기록이 되다.</div>
                    <div class="bpb-en">We keep the moments.</div>
                </div>
                <div class="bpb-foot">
                    <img src="assets/induk-logo-white.svg" alt="인덕대학교">
                    <div class="bpb-meta">
                        <span class="bpb-mark">${this.esc(s.title)}</span>
                        <span>${this.esc(s.issue)} · ${this.esc(s.vol)} · 비매품</span>
                    </div>
                </div>
            </div>`;
    }

    // ---------------- 뷰어 ----------------
    makeSpreads() {
        const n = this.pages.length;
        this.spreads = [[-1, 0]];
        for (let i = 1; i < n; i += 2) this.spreads.push([i, i + 1 < n ? i + 1 : -1]);
    }

    async open(withSettings = false) {
        this.modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        this.toggleSettings(withSettings || window.innerWidth >= 1100);
        this.fillSettingsForm();
        this.stage.innerHTML = `<p class="book-loading">책을 엮는 중입니다…</p>`;
        if (this.dirty || !this.pages.length) await this.build();
        this.pos = 0;
        this.layout();
        document.getElementById("close-book-btn").focus({ preventScroll: true });
    }

    close() {
        this.modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    isOpen() { return !this.modal.classList.contains("hidden"); }

    toggleSettings(show) {
        const panel = document.getElementById("book-settings");
        const btn = document.getElementById("book-settings-toggle");
        const on = typeof show === "boolean" ? show : panel.classList.contains("is-collapsed");
        panel.classList.toggle("is-collapsed", !on);
        btn.setAttribute("aria-expanded", String(on));
        btn.textContent = on ? "구성 닫기" : "구성 편집";
        if (this.isOpen() && this.pages.length) requestAnimationFrame(() => this.layout());
    }

    pageEl(i) {
        const slot = document.createElement("div");
        slot.className = "book-slot-inner";
        if (i >= 0 && i < this.pages.length) slot.innerHTML = this.pages[i];
        return slot;
    }

    layout() {
        if (!this.pages.length) return;
        const vars = this.pageVars();
        const wrap = this.stage.parentElement;
        const availW = this.stage.clientWidth;
        const availH = this.stage.clientHeight;
        const pw = vars.w * 96 / 25.4, ph = vars.h * 96 / 25.4;

        const wasSingle = this.single;
        this.single = availW < 720;
        if (wasSingle !== this.single) {
            // 모드 전환 시 같은 페이지를 유지
            if (this.single) {
                const [l, r] = this.spreads[Math.min(this.pos, this.spreads.length - 1)] || [-1, 0];
                this.pos = Math.max(l, r, 0);
            } else {
                this.pos = Math.min(Math.ceil(this.pos / 2), this.spreads.length - 1);
            }
        }

        const cols = this.single ? 1 : 2;
        const scale = Math.min((availW - 24) / (pw * cols), (availH - 24) / ph, 1.6);
        this.scale = scale;

        this.stage.innerHTML = `
            <div class="book-spread${this.single ? " is-single" : ""}" style="${vars.style};width:${pw * cols}px;height:${ph}px;transform:translate(-50%,-50%) scale(${scale})">
                <div class="book-slot left"></div>
                ${this.single ? "" : '<div class="book-slot right"></div>'}
            </div>`;
        this.spreadEl = this.stage.firstElementChild;
        this.paint();
        wrap.classList.toggle("is-single", this.single);
    }

    current() {
        if (this.single) return [this.pos, -1];
        return this.spreads[this.pos] || [-1, 0];
    }

    paint() {
        const [l, r] = this.current();
        const left = this.spreadEl.querySelector(".book-slot.left");
        const right = this.spreadEl.querySelector(".book-slot.right");
        left.replaceChildren(this.pageEl(l));
        if (right) right.replaceChildren(this.pageEl(r));
        this.spreadEl.classList.toggle("only-right", !this.single && l < 0);
        this.spreadEl.classList.toggle("only-left", !this.single && r < 0);
        this.updateNav();
    }

    updateNav() {
        const total = this.pages.length;
        const [l, r] = this.current();
        const nums = [l, r].filter(i => i >= 0).map(i => i + 1);
        const info = document.getElementById("book-pageinfo");
        info.textContent = `${nums.join("–")}쪽 / 전체 ${total}쪽`;
        const range = document.getElementById("book-range");
        range.max = String(this.single ? total - 1 : this.spreads.length - 1);
        range.value = String(this.pos);
        document.getElementById("book-prev").disabled = this.pos <= 0;
        document.getElementById("book-next").disabled = this.pos >= Number(range.max);
        const meta = document.getElementById("book-meta");
        const [w, h] = this.sizes[this.settings.size];
        meta.textContent = `${this.settings.size} (${w}×${h}mm), ${total}쪽, 기사 ${this.toc.length}편`;
    }

    reducedMotion() {
        return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    go(delta) {
        if (this.animating || !this.pages.length) return;
        const max = this.single ? this.pages.length - 1 : this.spreads.length - 1;
        const target = Math.max(0, Math.min(max, this.pos + delta));
        if (target === this.pos) return;

        if (this.single || this.reducedMotion() || Math.abs(delta) !== 1) {
            this.pos = target;
            this.paint();
            if (this.single && !this.reducedMotion()) {
                const slot = this.spreadEl.querySelector(".book-slot.left");
                slot.animate([{ opacity: 0, transform: `translateX(${delta > 0 ? 24 : -24}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.7,.1,1)" });
            }
            return;
        }

        // 종이 한 장이 넘어가는 애니메이션
        const [L, R] = this.spreads[this.pos];
        const [L2, R2] = this.spreads[target];
        const forward = delta > 0;
        const leaf = document.createElement("div");
        leaf.className = `book-leaf ${forward ? "from-right" : "from-left"}`;
        const front = document.createElement("div");
        front.className = "leaf-face front";
        front.appendChild(this.pageEl(forward ? R : L));
        const back = document.createElement("div");
        back.className = "leaf-face back";
        back.appendChild(this.pageEl(forward ? L2 : R2));
        leaf.append(front, back);

        const leftSlot = this.spreadEl.querySelector(".book-slot.left");
        const rightSlot = this.spreadEl.querySelector(".book-slot.right");
        // 넘어가는 장 아래에 드러날 면을 먼저 깔아 둔다
        if (forward) rightSlot.replaceChildren(this.pageEl(R2));
        else leftSlot.replaceChildren(this.pageEl(L2));
        this.spreadEl.classList.remove("only-right", "only-left");
        this.spreadEl.appendChild(leaf);
        this.animating = true;

        const anim = leaf.animate(
            [{ transform: "rotateY(0deg)" }, { transform: `rotateY(${forward ? -180 : 180}deg)` }],
            { duration: 760, easing: "cubic-bezier(.45,.05,.25,1)", fill: "forwards" }
        );
        anim.onfinish = () => {
            this.pos = target;
            leaf.remove();
            this.paint();
            this.animating = false;
        };
    }

    // ---------------- 설정 패널 ----------------
    fillSettingsForm() {
        const s = this.settings;
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
        set("bk-title", s.title);
        set("bk-issue", s.issue);
        set("bk-vol", s.vol);
        set("bk-theme", s.theme);
        set("bk-date", s.date);
        set("bk-size", s.size);
        set("bk-edition", this.designed() ? "designed" : "auto");
        set("bk-cover-style", s.coverStyle || "magazine");
        set("bk-cover-dek", s.coverDek || "");
        set("bk-letter", s.letter);
        set("bk-signer", s.signer);
        set("bk-cover-title", s.coverTitle || "");
        const bleed = document.getElementById("bk-bleed"); if (bleed) bleed.checked = !!s.bleed;
        const parts = document.getElementById("bk-parts"); if (parts) parts.checked = s.groupParts !== false;
        this.renderArticleList();
    }

    renderArticleList() {
        const all = this.allArticles();
        const list = document.getElementById("bk-articles");
        const cover = this.coverArticle(this.includedArticles());
        list.innerHTML = all.map((a, i) => {
            const on = !this.settings.excluded.includes(a.id);
            return `
                <li class="bk-item${on ? "" : " is-off"}" data-id="${a.id}" draggable="true">
                    <span class="bk-grip" aria-hidden="true"></span>
                    <label class="bk-check">
                        <input type="checkbox" ${on ? "checked" : ""} aria-label="${this.esc(a.title)} 싣기">
                        <span class="bk-item-text">
                            <span class="bk-item-cat">${this.esc(a.category)}${this.settings.coverImage === a.coverImage ? " · 표지 사진" : ""}</span>
                            <span class="bk-item-title">${this.esc(a.title)}</span>
                        </span>
                    </label>
                    <span class="bk-item-tools">
                        <button type="button" class="bk-up" aria-label="위로" ${i === 0 ? "disabled" : ""}>↑</button>
                        <button type="button" class="bk-down" aria-label="아래로" ${i === all.length - 1 ? "disabled" : ""}>↓</button>
                        <button type="button" class="bk-cover" aria-label="이 기사 사진을 표지로" title="이 기사 사진을 표지로">표지</button>
                    </span>
                </li>`;
        }).join("");

        const select = document.getElementById("bk-cover");
        if (select) {
            select.innerHTML = all.map(a => `<option value="${a.id}">${this.esc(a.title)}</option>`).join("");
            if (cover) select.value = cover.id;
        }
    }

    currentOrder() {
        return [...document.querySelectorAll("#bk-articles .bk-item")].map(li => li.dataset.id);
    }

    applyChange(rebuildList = false) {
        this.saveSettings();
        if (rebuildList) this.renderArticleList();
        this.invalidate();
    }

    invalidate() {
        this.dirty = true;
        clearTimeout(this.rebuildTimer);
        this.rebuildTimer = setTimeout(async () => {
            if (this.isOpen()) {
                const keepPos = this.pos;
                await this.build();
                const max = this.single ? this.pages.length - 1 : this.spreads.length - 1;
                this.pos = Math.min(keepPos, max);
                this.layout();
                this.renderArticleList();
            }
            this.schedulePreview(0);
        }, 350);
    }

    // ---------------- 홈 화면 미리보기 ----------------
    schedulePreview(delay) {
        clearTimeout(this.previewTimer);
        this.previewTimer = setTimeout(() => this.renderHomePreview(), delay);
    }

    async renderHomePreview() {
        const mock = document.getElementById("book-mock-cover");
        const stats = document.getElementById("book-stats");
        if (!mock) return;
        if (this.dirty || !this.pages.length) await this.build();
        const vars = this.pageVars();
        const pw = vars.w * 96 / 25.4, ph = vars.h * 96 / 25.4;
        const box = mock.parentElement;
        const scale = box.clientWidth / pw;
        mock.innerHTML = `<div class="bm-scale" style="${vars.style};width:${pw}px;height:${ph}px;transform:scale(${scale})">${this.pages[0]}</div>`;
        box.style.aspectRatio = `${vars.w} / ${vars.h}`;
        if (stats) {
            stats.textContent = `지금 실린 기사 ${this.toc.length}편이 ${this.designed() ? "B5" : this.settings.size} 판형 ${this.pages.length}쪽짜리 책으로 엮입니다.`;
        }
    }

    // ---------------- 인쇄 / PDF ----------------
    async print() {
        if (this.dirty || !this.pages.length) await this.build();
        const vars = this.pageVars(true);
        const holder = document.getElementById("book-print");
        holder.setAttribute("style", vars.style);
        holder.innerHTML = this.pages.join("");

        let pageStyle = document.getElementById("book-page-style");
        if (!pageStyle) {
            pageStyle = document.createElement("style");
            pageStyle.id = "book-page-style";
            document.head.appendChild(pageStyle);
        }
        pageStyle.textContent = `@page { size: ${vars.w}mm ${vars.h}mm; margin: 0; }`;
        document.body.classList.add("print-book");

        // 이미지가 모두 로드된 뒤 인쇄
        await Promise.all([...holder.querySelectorAll("img")].map(img =>
            img.complete ? Promise.resolve() : new Promise(res => { img.onload = img.onerror = res; })));

        const cleanup = () => {
            document.body.classList.remove("print-book");
            pageStyle.textContent = "";
            holder.innerHTML = "";
            window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);
        window.print();
    }

    // ---------------- 이벤트 ----------------
    bindEvents() {
        const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };

        on("open-book-btn", "click", () => this.open(false));
        on("open-book-builder-btn", "click", () => this.open(true));
        on("nav-book-link", "click", (e) => { e.preventDefault(); this.open(false); });
        on("editor-book-btn", "click", () => { if (window.magazineEditor) window.magazineEditor.closeEditor(); this.open(true); });
        on("close-book-btn", "click", () => this.close());
        on("book-settings-toggle", "click", () => this.toggleSettings());
        on("book-print-btn", "click", () => this.print());
        on("book-prev", "click", () => this.go(-1));
        on("book-next", "click", () => this.go(1));
        on("book-range", "input", (e) => {
            this.pos = Number(e.target.value);
            this.paint();
        });

        // 펼친 면의 왼쪽/오른쪽을 눌러 넘기기
        if (this.stage) {
            this.stage.addEventListener("click", (e) => {
                if (!this.spreadEl || e.target.closest("a, button")) return;
                const rect = this.spreadEl.getBoundingClientRect();
                const x = e.clientX - rect.left;
                this.go(x > rect.width / 2 ? 1 : -1);
            });
            // 스와이프
            let sx = null;
            this.stage.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
            this.stage.addEventListener("touchend", (e) => {
                if (sx === null) return;
                const dx = e.changedTouches[0].clientX - sx;
                if (Math.abs(dx) > 40) this.go(dx < 0 ? 1 : -1);
                sx = null;
            });
        }

        document.addEventListener("keydown", (e) => {
            if (!this.isOpen()) return;
            if (e.target.matches("input, textarea, select")) return;
            if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); this.go(1); }
            if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); this.go(-1); }
            if (e.key === "Home") { this.pos = 0; this.paint(); }
            if (e.key === "End") { this.pos = Number(document.getElementById("book-range").max); this.paint(); }
            if (e.key === "Escape") this.close();
        });

        let resizeTimer = null;
        window.addEventListener("resize", () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (this.isOpen()) this.layout();
                this.schedulePreview(0);
            }, 150);
        });

        // 설정 필드
        const fields = { "bk-cover-title": "coverTitle", "bk-cover-dek": "coverDek", "bk-title": "title", "bk-issue": "issue", "bk-vol": "vol", "bk-theme": "theme", "bk-date": "date", "bk-letter": "letter", "bk-signer": "signer" };
        Object.entries(fields).forEach(([id, key]) => on(id, "input", (e) => {
            this.settings[key] = e.target.value;
            this.applyChange();
        }));
        on("bk-size", "change", (e) => { this.settings.size = e.target.value; this.applyChange(); });
        on("bk-edition", "change", (e) => { this.settings.edition = e.target.value; this.applyChange(); });
        on("bk-cover-style", "change", (e) => { this.settings.coverStyle = e.target.value; this.applyChange(); });
        on("bk-bleed", "change", (e) => { this.settings.bleed = e.target.checked; this.saveSettings(); });
        on("bk-parts", "change", (e) => { this.settings.groupParts = e.target.checked; this.applyChange(); });
        on("bk-cover", "change", (e) => { this.settings.coverId = e.target.value; this.applyChange(true); });
        on("bk-reset", "click", () => {
            if (!confirm("책 구성을 처음 상태로 되돌릴까요? 기사 순서와 발간사가 기본값으로 바뀝니다.")) return;
            this.settings = this.defaults();
            this.fillSettingsForm();
            this.applyChange();
            if (window.showToast) window.showToast("책 구성을 처음 상태로 되돌렸습니다.");
        });

        const list = document.getElementById("bk-articles");
        if (list) {
            list.addEventListener("change", (e) => {
                const li = e.target.closest(".bk-item");
                if (!li || e.target.type !== "checkbox") return;
                const id = li.dataset.id;
                this.settings.excluded = this.settings.excluded.filter(x => x !== id);
                if (!e.target.checked) this.settings.excluded.push(id);
                li.classList.toggle("is-off", !e.target.checked);
                this.applyChange();
            });
            list.addEventListener("click", (e) => {
                const btn = e.target.closest("button");
                const li = e.target.closest(".bk-item");
                if (!btn || !li) return;
                const order = this.currentOrder();
                const i = order.indexOf(li.dataset.id);
                if (btn.classList.contains("bk-up") && i > 0) [order[i - 1], order[i]] = [order[i], order[i - 1]];
                else if (btn.classList.contains("bk-down") && i < order.length - 1) [order[i + 1], order[i]] = [order[i], order[i + 1]];
                else if (btn.classList.contains("bk-cover")) {
                    const art = this.allArticles().find(a => a.id === li.dataset.id);
                    if (art) this.settings.coverImage = art.coverImage;
                }
                this.settings.order = order;
                this.applyChange(true);
            });

            // 끌어서 순서 바꾸기
            let dragging = null;
            list.addEventListener("dragstart", (e) => {
                dragging = e.target.closest(".bk-item");
                if (dragging) { dragging.classList.add("is-dragging"); e.dataTransfer.effectAllowed = "move"; }
            });
            list.addEventListener("dragover", (e) => {
                if (!dragging) return;
                e.preventDefault();
                const over = e.target.closest(".bk-item");
                if (!over || over === dragging) return;
                const rect = over.getBoundingClientRect();
                const after = e.clientY > rect.top + rect.height / 2;
                over.parentNode.insertBefore(dragging, after ? over.nextSibling : over);
            });
            list.addEventListener("dragend", () => {
                if (!dragging) return;
                dragging.classList.remove("is-dragging");
                dragging = null;
                this.settings.order = this.currentOrder();
                this.applyChange(true);
            });
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.bookBuilder = new BookBuilder();
});
