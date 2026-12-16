/**
 * 인덕대학교 언론부 2026 연말 매거진 - 메인 인터랙션 및 리더 앱
 * Induk University Press - Main Webzine Application & Reader
 */

class MagazineApp {
    constructor() {
        this.currentFilter = "all";
        this.searchQuery = "";
        this.wishes = [];
        this.snowEnabled = false;
        this.currentArticleId = null;

        this.init();
    }

    init() {
        // 움직임 줄이기 설정을 켠 사용자에게는 눈을 기본으로 끈다
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            this.snowEnabled = false;
            const canvas = document.getElementById("snow-canvas");
            const btn = document.getElementById("snow-toggle-btn");
            if (canvas) canvas.style.opacity = "0";
            if (btn) { btn.textContent = "눈 켜기"; btn.setAttribute("aria-pressed", "false"); }
        }
        // 첫 화면 로딩 막: 글꼴이 준비되면 걷는다 (최대 1.4초)
        const loader = document.getElementById("loader");
        if (loader) {
            const done = () => loader.classList.add("is-done");
            const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
            Promise.race([fonts.then(() => new Promise(r => setTimeout(r, 650))), new Promise(r => setTimeout(r, 1400))]).then(done);
        }
        this.loadWishes();
        this.initSnowCanvas();
        this.bindEvents();
        this.bindChrome();
        this.refreshMagazine();
        this.renderWishBoard();
    }

    // 소원 롤링페이퍼 데이터 로드
    loadWishes() {
        const stored = localStorage.getItem("induk_press_wishes");
        if (stored) {
            try {
                this.wishes = JSON.parse(stored);
            } catch (e) {
                this.wishes = [...DEFAULT_WISHES];
            }
        } else {
            this.wishes = [...DEFAULT_WISHES];
            localStorage.setItem("induk_press_wishes", JSON.stringify(this.wishes));
        }
    }

    saveWishes() {
        localStorage.setItem("induk_press_wishes", JSON.stringify(this.wishes));
    }

    bindEvents() {
        // 카테고리 필터 클릭
        // 카테고리 탭은 기사에 쓰인 카테고리로 만든다 (renderCategoryTabs)
        const tabs = document.getElementById("category-tabs");
        if (tabs) {
            tabs.addEventListener("click", (e) => {
                const btn = e.target.closest(".filter-btn");
                if (!btn) return;
                tabs.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("is-active"));
                btn.classList.add("is-active");
                this.currentFilter = btn.getAttribute("data-category");
                this.renderArticles();
            });
        }

        // 실시간 검색
        const searchInput = document.getElementById("search-input");
        if (searchInput) {
            searchInput.addEventListener("input", (e) => {
                this.searchQuery = e.target.value.toLowerCase().trim();
                this.renderArticles();
            });
        }

        // 눈 내리기 토글 버튼
        const snowToggleBtn = document.getElementById("snow-toggle-btn");
        if (snowToggleBtn) {
            snowToggleBtn.addEventListener("click", () => {
                this.snowEnabled = !this.snowEnabled;
                const canvas = document.getElementById("snow-canvas");
                if (canvas) canvas.style.opacity = this.snowEnabled ? "1" : "0";
                snowToggleBtn.textContent = this.snowEnabled ? "눈 끄기" : "눈 켜기";
                snowToggleBtn.setAttribute("aria-pressed", String(this.snowEnabled));
            });
        }

        // 리더 모달 닫기
        const closeReaderBtn = document.getElementById("close-reader-btn");
        const readerModal = document.getElementById("reader-modal");
        if (closeReaderBtn) closeReaderBtn.addEventListener("click", () => this.closeReader());
        if (readerModal) {
            readerModal.addEventListener("click", (e) => {
                if (e.target === readerModal) this.closeReader();
            });
        }

        // 리더 글자 크기 조절
        const fontBigger = document.getElementById("font-size-up");
        const fontSmaller = document.getElementById("font-size-down");
        const readerBody = document.getElementById("reader-body");
        let currentFontSize = 1.125; // rem

        if (fontBigger && readerBody) {
            fontBigger.addEventListener("click", () => {
                if (currentFontSize < 1.4) {
                    currentFontSize += 0.08;
                    readerBody.style.fontSize = `${currentFontSize}rem`;
                }
            });
        }
        if (fontSmaller && readerBody) {
            fontSmaller.addEventListener("click", () => {
                if (currentFontSize > 0.95) {
                    currentFontSize -= 0.08;
                    readerBody.style.fontSize = `${currentFontSize}rem`;
                }
            });
        }

        // 기사 인쇄 버튼
        const printBtn = document.getElementById("reader-print-btn");
        if (printBtn) {
            printBtn.addEventListener("click", () => window.print());
        }

        // 기사 링크 복사
        const shareBtn = document.getElementById("reader-share-btn");
        if (shareBtn) {
            shareBtn.addEventListener("click", () => {
                navigator.clipboard.writeText(window.location.href)
                    .then(() => showToast("주소를 복사했습니다."))
                    .catch(() => showToast("주소를 복사하지 못했습니다. 주소창에서 직접 복사해 주세요."));
            });
        }

        // 롤링페이퍼 등록 폼
        const wishForm = document.getElementById("wish-form");
        if (wishForm) {
            wishForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleAddWish();
            });
        }

        // 롤링페이퍼 수정 모달 닫기
        const closeWishEditBtn = document.getElementById("close-wish-edit-btn");
        const cancelWishEditBtn = document.getElementById("cancel-wish-edit-btn");
        const wishEditModal = document.getElementById("wish-edit-modal");
        if (closeWishEditBtn) closeWishEditBtn.addEventListener("click", () => this.closeEditWishModal());
        if (cancelWishEditBtn) cancelWishEditBtn.addEventListener("click", () => this.closeEditWishModal());
        if (wishEditModal) {
            wishEditModal.addEventListener("click", (e) => {
                if (e.target === wishEditModal) this.closeEditWishModal();
            });
        }

        // 롤링페이퍼 수정 폼 제출
        const wishEditForm = document.getElementById("wish-edit-form");
        if (wishEditForm) {
            wishEditForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleUpdateWish();
            });
        }
    }

    bindChrome() {
        const header = document.getElementById("site-header");
        const fab = document.getElementById("fab-editor-btn");
        const onScroll = () => {
            const past = window.scrollY > 120;
            if (header) header.classList.toggle("is-solid", past);
            if (fab) fab.classList.toggle("is-visible", past);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();

        let fitTimer = null;
        window.addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => this.fitMastheads(), 120); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.fitMastheads());

        // 모바일 메뉴
        const menuBtn = document.getElementById("menu-btn");
        const nav = document.getElementById("header-nav");
        if (menuBtn && nav && header) {
            const setMenu = (open) => {
                header.classList.toggle("menu-open", open);
                menuBtn.setAttribute("aria-expanded", String(open));
                menuBtn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
            };
            menuBtn.addEventListener("click", () => setMenu(!header.classList.contains("menu-open")));
            nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
        }

        // 리더 읽기 진행 막대
        const box = document.getElementById("reader-scroll-box");
        const bar = document.getElementById("reader-progress-bar");
        if (box && bar) {
            box.addEventListener("scroll", () => {
                const max = box.scrollHeight - box.clientHeight;
                bar.style.width = max > 0 ? `${(box.scrollTop / max) * 100}%` : "0%";
            }, { passive: true });
        }

        // Esc로 열린 창 닫기
        document.addEventListener("keydown", (e) => {
            if (e.key !== "Escape") return;
            if (!document.getElementById("reader-modal").classList.contains("hidden")) this.closeReader();
            else if (!document.getElementById("wish-edit-modal").classList.contains("hidden")) this.closeEditWishModal();
            else if (!document.getElementById("editor-modal").classList.contains("hidden") && window.magazineEditor) window.magazineEditor.closeEditor();
        });
    }

    // 제호가 어떤 서체로 렌더되든 화면 폭에 꼭 맞게 크기를 맞춘다
    fitMastheads() {
        document.querySelectorAll(".cover-masthead, .footer-mark").forEach(el => {
            el.style.fontSize = "";
            const avail = el.clientWidth;
            const base = parseFloat(getComputedStyle(el).fontSize);
            const range = document.createRange();
            range.selectNodeContents(el);
            const textW = range.getBoundingClientRect().width;
            if (textW > 0 && avail > 0) el.style.fontSize = `${Math.min(base * (avail / textW) * 0.99, 260)}px`;
        });
    }

    renderCategoryTabs(articles) {
        const tabs = document.getElementById("category-tabs");
        if (!tabs) return;
        const order = ["학교 소식", "축제·행사", "학과 소식", "봉사·나눔", "인덕 피플", "포토 에세이", "언론부 후기"];
        const used = [...new Set(articles.map(a => a.category))].sort((x, y) => {
            const ix = order.indexOf(x), iy = order.indexOf(y);
            return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy);
        });
        if (this.currentFilter !== "all" && !used.includes(this.currentFilter)) this.currentFilter = "all";
        tabs.innerHTML = [["all", "전체"], ...used.map(c => [c, c])].map(([v, label]) =>
            `<button type="button" class="filter-btn${this.currentFilter === v ? " is-active" : ""}" data-category="${v}">${label}</button>`).join("");
    }

    refreshMagazine() {
        const articles = window.magazineEditor ? window.magazineEditor.articles : DEFAULT_ARTICLES;
        this.renderCategoryTabs(articles);
        this.renderHeroCover(articles);
        this.renderArticles();
        if (window.bookBuilder) window.bookBuilder.invalidate();
    }

    // 커버 스토리 (Hero 섹션) 렌더링
    renderHeroCover(articles) {
        const heroContainer = document.getElementById("hero-cover-content");
        if (!heroContainer) return;
        const key = d => { const m = String(d || "").match(/(\d{4})(?:\D+(\d{1,2}))?(?:\D+(\d{1,2}))?/); return m ? +m[1] * 1e4 + +(m[2] || 0) * 100 + +(m[3] || 0) : 1e9; };
        const timeline = [...articles].sort((x, y) => key(x.date) - key(y.date));
        const recent = [...timeline].reverse().slice(0, 4);

        heroContainer.innerHTML = `
            <div class="wrap">
                <div class="hero-top">
                    <h1 class="hero-mast">INDUK PRESS</h1>
                    <p class="hero-intro"><strong>2026 연말호</strong>인덕대학교 총학생회 언론부가 현장에서 기록한 한 해의 이야기</p>
                </div>
                <div class="hero-grid">
                    <article class="hero-card is-intro">
                        <img class="hero-img" src="images/articles/entrance-1.jpg" alt="">
                        <div class="hero-text">
                            <span class="chip chip-accent">2026 ANNUAL</span>
                            <h2 class="hero-title">2026, 인덕의 한 해를<br>기록하다</h2>
                            <p class="hero-sub">2월의 입학식부터 연지축제, 농촌일손돕기까지. 총학생회 언론부가 카메라를 들고 함께한 ${articles.length}개의 현장을 한 권에 담았습니다.</p>
                            <div class="hero-meta">
                                <span>손과 머리로 無에서 有로</span>
                                <span class="hero-btns">
                                    <a class="btn-white" href="#article-grid-section">이번 호 기사 보기</a>
                                    <button type="button" class="btn-ghost light hero-book-btn">책 펼쳐 보기</button>
                                </span>
                            </div>
                        </div>
                    </article>
                    <aside class="hero-rail" aria-label="최근 기사">
                        <div class="rail-head">
                            <h3>최근 기록</h3>
                            <a href="#article-grid-section">전체 보기</a>
                        </div>
                        <ul class="rail-list">
                            ${recent.map(a => `
                                <li><button type="button" class="cover-line" data-id="${a.id}">
                                    <img src="${a.coverImage}" alt="" loading="lazy">
                                    <span class="rail-text">
                                        <span class="rail-cat">${a.category} · ${a.date}</span>
                                        <span class="rail-title">${a.title}</span>
                                    </span>
                                </button></li>`).join("")}
                        </ul>
                        <button type="button" class="rail-book">
                            <span class="rail-book-en">ANNUAL BOOK</span>
                            <span class="rail-book-ko">이번 호를 한 권의 책으로 넘겨 보기</span>
                            <span class="rail-book-arrow" aria-hidden="true">↗</span>
                        </button>
                    </aside>
                </div>
            </div>
        `;

        const openBook = () => { if (window.bookBuilder) window.bookBuilder.open(false); };
        heroContainer.querySelectorAll(".cover-line").forEach(btn =>
            btn.addEventListener("click", () => this.openReader(btn.getAttribute("data-id"))));
        heroContainer.querySelector(".rail-book").addEventListener("click", openBook);
        heroContainer.querySelector(".hero-book-btn").addEventListener("click", openBook);
    }

    // 기사 그리드 렌더링
    renderArticles() {
        const gridContainer = document.getElementById("articles-grid");
        const countSpan = document.getElementById("article-count");
        if (!gridContainer) return;

        let articles = window.magazineEditor ? window.magazineEditor.articles : DEFAULT_ARTICLES;

        // 카테고리 필터링
        if (this.currentFilter !== "all") {
            articles = articles.filter(a => a.category === this.currentFilter);
        }

        // 검색어 필터링
        if (this.searchQuery) {
            articles = articles.filter(a => 
                a.title.toLowerCase().includes(this.searchQuery) ||
                (a.subtitle && a.subtitle.toLowerCase().includes(this.searchQuery)) ||
                (a.reporter && a.reporter.toLowerCase().includes(this.searchQuery)) ||
                (a.tags && a.tags.some(t => t.toLowerCase().includes(this.searchQuery)))
            );
        }

        if (countSpan) countSpan.innerText = `${articles.length}편`;

        if (articles.length === 0) {
            gridContainer.innerHTML = `
                <div class="empty-state">
                    <h3>찾는 기사가 없습니다</h3>
                    <p>다른 검색어를 넣거나 카테고리를 바꿔 보세요. 직접 기사를 써서 실을 수도 있습니다.</p>
                    <button type="button" class="btn-solid" onclick="window.magazineEditor.openEditor()">기사 쓰기</button>
                </div>
            `;
            return;
        }

        const featured = this.currentFilter === "all" && !this.searchQuery;
        gridContainer.innerHTML = articles.map((article, i) => {
            const variant = featured ? (i === 0 ? " is-lead" : (i <= 2 ? " is-half" : "")) : "";
            return `
            <article class="article-card${variant}" data-id="${article.id}" tabindex="0" role="button" aria-label="${article.title.replace(/"/g, "&quot;")} 읽기">
                <div class="card-media">
                    <img src="${article.coverImage}" alt="" class="card-thumb" loading="lazy">
                    ${article.isCover ? '<span class="card-badge">표지</span>' : ''}
                </div>
                <div class="card-text">
                    <div class="card-kicker">${article.category}</div>
                    <h3 class="card-title">${article.title}</h3>
                    <p class="card-sub">${article.subtitle || article.summary || ''}</p>
                    <div class="card-meta">
                        <span class="reporter">${article.reporter}</span>
                        <span>${article.date}, ${article.readTime || '4분'}</span>
                    </div>
                </div>
            </article>`;
        }).join("");

        // 기사 카드 클릭 시 상세 읽기 모달
        gridContainer.querySelectorAll(".article-card").forEach(card => {
            const open = () => this.openReader(card.getAttribute("data-id"));
            card.addEventListener("click", open);
            card.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
            });
        });
    }

    // 상세 기사 리더 모달 열기
    openReader(articleId) {
        const articles = window.magazineEditor ? window.magazineEditor.articles : DEFAULT_ARTICLES;
        const article = articles.find(a => a.id === articleId);
        if (!article) return;

        this.currentArticleId = articleId;

        document.getElementById("reader-category").innerText = article.category;
        document.getElementById("reader-date").innerText = article.date;
        document.getElementById("reader-readtime").innerText = `${article.date} 발행, 읽는 데 ${article.readTime || '4분'}`;
        document.getElementById("reader-title").innerText = article.title;
        document.getElementById("reader-subtitle").innerText = article.subtitle || "";
        document.getElementById("reader-reporter").innerText = article.reporter;
        document.getElementById("reader-reporter-avatar").innerText = article.reporter.charAt(0);
        document.getElementById("reader-cover-img").src = article.coverImage;

        // 본문
        document.getElementById("reader-body").innerHTML = article.content;

        // 태그
        const tagsContainer = document.getElementById("reader-tags");
        if (tagsContainer) {
            tagsContainer.innerHTML = (article.tags || []).map(t => `<span>#${t}</span>`).join("");
        }

        const modal = document.getElementById("reader-modal");
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";

        // 모달 스크롤 맨 위로 이동
        const modalScroll = document.getElementById("reader-scroll-box");
        if (modalScroll) modalScroll.scrollTop = 0;
        const bar = document.getElementById("reader-progress-bar");
        if (bar) bar.style.width = "0%";
        const closeBtn = document.getElementById("close-reader-btn");
        if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    closeReader() {
        const modal = document.getElementById("reader-modal");
        if (modal) modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    // 롤링페이퍼 렌더링
    renderWishBoard() {
        const container = document.getElementById("wish-cards-container");
        if (!container) return;

        // 스티커 메모 회전 각도 랜덤감
        const angles = [-1.6, 1.1, -0.8, 1.8, -1.2, 0.6, 0];

        container.innerHTML = this.wishes.map((w, index) => {
            const rot = angles[index % angles.length];
            return `
                <div class="wish-note wish-${w.color || 'yellow'}" style="transform: rotate(${rot}deg);" data-id="${w.id}">
                    <div class="wish-tools">
                        <button type="button" class="btn-edit-wish" data-id="${w.id}" aria-label="메모 고치기">고치기</button>
                        <button type="button" class="btn-delete-wish" data-id="${w.id}" aria-label="메모 지우기">지우기</button>
                    </div>
                    <p class="wish-text">${w.text}</p>
                    <div class="wish-foot">
                        <span class="wish-author">${w.author}</span>
                        <span class="wish-date">${w.date}</span>
                    </div>
                </div>
            `;
        }).join("");

        // 수정 & 삭제 버튼 클릭 이벤트 바인딩
        container.querySelectorAll(".btn-edit-wish").forEach(btn => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const id = btn.getAttribute("data-id");
                this.openEditWishModal(id);
            });
        });

        container.querySelectorAll(".btn-delete-wish").forEach(btn => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const id = btn.getAttribute("data-id");
                this.handleDeleteWish(id);
            });
        });
    }

    // 롤링페이퍼 메모 수정 모달 열기
    openEditWishModal(id) {
        const wish = this.wishes.find(w => w.id === id);
        if (!wish) return;

        document.getElementById("edit-wish-id").value = wish.id;
        document.getElementById("edit-wish-author").value = wish.author || "";
        document.getElementById("edit-wish-text").value = wish.text || "";

        // 해당 색상 라디오 버튼 체크
        const colorRadio = document.querySelector(`input[name="edit-wish-color"][value="${wish.color || 'yellow'}"]`);
        if (colorRadio) colorRadio.checked = true;

        const modal = document.getElementById("wish-edit-modal");
        if (modal) {
            modal.classList.remove("hidden");
            document.body.style.overflow = "hidden";
        }
    }

    closeEditWishModal() {
        const modal = document.getElementById("wish-edit-modal");
        if (modal) modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    // 롤링페이퍼 메모 수정 저장 처리
    handleUpdateWish() {
        const id = document.getElementById("edit-wish-id").value;
        const author = document.getElementById("edit-wish-author").value.trim() || "익명의 인덕인";
        const text = document.getElementById("edit-wish-text").value.trim();
        const colorInput = document.querySelector('input[name="edit-wish-color"]:checked') || { value: "yellow" };

        if (!text) {
            showToast("남길 말을 적어 주세요.");
            return;
        }

        const wishIndex = this.wishes.findIndex(w => w.id === id);
        if (wishIndex !== -1) {
            this.wishes[wishIndex].author = author;
            this.wishes[wishIndex].text = text;
            this.wishes[wishIndex].color = colorInput.value;

            // 수정 표시
            const today = new Date();
            const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')} (수정됨)`;
            this.wishes[wishIndex].date = dateStr;

            this.saveWishes();
            this.renderWishBoard();
            this.closeEditWishModal();
            showToast("메모를 고쳤습니다.");
        }
    }

    // 롤링페이퍼 메모 삭제 처리
    handleDeleteWish(id) {
        if (confirm("이 메모를 지울까요?")) {
            this.wishes = this.wishes.filter(w => w.id !== id);
            this.saveWishes();
            this.renderWishBoard();
            showToast("메모를 지웠습니다.");
        }
    }

    // 소원 메모 추가
    handleAddWish() {
        const authorInput = document.getElementById("wish-author");
        const textInput = document.getElementById("wish-text");
        const colorInput = document.querySelector('input[name="wish-color"]:checked') || { value: "yellow" };

        const author = authorInput.value.trim() || "익명의 인덕인";
        const text = textInput.value.trim();

        if (!text) {
            showToast("남길 말을 적어 주세요.");
            return;
        }

        const today = new Date();
        const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;

        const newWish = {
            id: `w-${Date.now()}`,
            author,
            text,
            color: colorInput.value,
            date: dateStr
        };

        this.wishes.unshift(newWish);
        this.saveWishes();
        this.renderWishBoard();

        authorInput.value = "";
        textInput.value = "";
        showToast("메모를 붙였습니다.");
    }

    // 겨울 눈 내리는 효과 캔버스
    initSnowCanvas() {
        const canvas = document.getElementById("snow-canvas");
        if (!canvas) return;
        const ctx = canvas.getContext("2d");

        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        window.addEventListener("resize", () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        const flakes = [];
        const flakeCount = window.innerWidth < 680 ? 40 : 80;

        for (let i = 0; i < flakeCount; i++) {
            flakes.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: Math.random() * 2.8 + 1,
                d: Math.random() * flakeCount,
                speed: Math.random() * 0.8 + 0.3,
                opacity: Math.random() * 0.6 + 0.3
            });
        }

        let angle = 0;
        const drawFlakes = () => {
            if (!this.snowEnabled) {
                ctx.clearRect(0, 0, width, height);
                requestAnimationFrame(drawFlakes);
                return;
            }

            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
            angle += 0.01;

            for (let i = 0; i < flakeCount; i++) {
                const f = flakes[i];
                f.y += f.speed;
                f.x += Math.sin(angle + f.d) * 0.5;

                if (f.y > height) {
                    flakes[i] = {
                        x: Math.random() * width,
                        y: 0,
                        r: f.r,
                        d: f.d,
                        speed: f.speed,
                        opacity: f.opacity
                    };
                }

                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2, true);
                // 밝은 바탕에서도 보이도록 차가운 회청색 눈송이
                ctx.fillStyle = `rgba(232, 214, 178, ${f.opacity * 0.85})`;
                ctx.fill();
            }

            requestAnimationFrame(drawFlakes);
        };

        requestAnimationFrame(drawFlakes);
    }
}

// 화면 하단 알림
let toastTimer = null;
function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 2600);
}
window.showToast = showToast;

// 글로벌 인스턴스 초기화
document.addEventListener("DOMContentLoaded", () => {
    window.magazineEditor = new MagazineEditor();
    window.magazineApp = new MagazineApp();
});
