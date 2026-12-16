/**
 * 인덕대학교 언론부 2026 연말 매거진 - 기사 제작 및 관리 폼 엔진
 * Induk University Press - Magazine Creator & Article Form Engine
 */

// 내보낸 content/articles.js 맨 위에 붙는 안내문
const ARTICLES_FILE_HEADER = `/* ==========================================================
   INDUK PRESS — 기사 원고 파일
   ----------------------------------------------------------
   이 파일에 적힌 기사가 홈페이지와 책(연말 잡지)에 실립니다.
   GitHub에 올리면 누가 접속해도 같은 기사가 보입니다.

   ■ 기사 추가하는 방법
     1) 아래 배열에 { ... } 하나를 복사해 붙이고 내용을 바꿉니다.
        (기사 사이에는 쉼표 , 를 꼭 넣어 주세요)
     2) 사진은 images/articles/ 폴더에 넣고 경로를 적습니다.
        예) coverImage: "images/articles/festival-01.jpg"
     3) 또는 홈페이지의 [기사 쓰기]로 작성한 뒤
        [기사 관리] → [사이트 파일로 내보내기]를 누르면
        이 파일과 사진이 함께 담긴 ZIP이 만들어집니다.
        ZIP을 풀어 H2 폴더에 덮어쓰고 커밋하면 끝입니다.

   ■ 항목 설명
     id          겹치지 않는 영문 이름 (예: "art-festival-2026")
     isCover     true 이면 표지 기사 (한 편만)
     category    커버 스토리 / 캠퍼스 보도 / 인덕 피플 / 문화 & 라이프 /
                 포토 에세이 / 기획 르포 / 언론부 후기 / 자유 투고
     categoryEn  영문 카테고리 (없어도 됨)
     title       제목            subtitle   부제
     reporter    바이라인        date       "2026.12.30"
     readTime    "4분"           tags       ["태그", "태그"]
     coverImage  대표 사진 경로  summary    목록용 요약 (없으면 제목)
     content     본문 HTML. 쓸 수 있는 서식:
       <p class="lead-paragraph">첫 문단 (첫 글자가 크게)</p>
       <p>일반 문단</p>
       <h3 class="article-subheading">소제목</h3>
       <blockquote class="magazine-quote">"인용" <cite>— 출처</cite></blockquote>
       <div class="article-inline-image"><img src="images/articles/사진.jpg" alt="설명">
         <span class="caption">사진 설명</span></div>
       <hr>
   ========================================================== */`;

class MagazineEditor {
    constructor() {
        this.articles = [];
        this.currentEditingId = null;
        this.presetImages = [
            { label: "월하연회", url: "images/pr-desk-1.jpg" },
            { label: "연지체전", url: "images/articles/yeonji-1.jpg" },
            { label: "체전 운동장", url: "images/articles/yeonji-6.jpg" },
            { label: "입학식", url: "images/articles/entrance-1.jpg" },
            { label: "총장 취임", url: "images/articles/president-1.jpg" },
            { label: "푸드트럭", url: "images/articles/moon-5.jpg" },
            { label: "농촌일손돕기", url: "images/articles/farm-1.jpg" },
            { label: "단체 줄넘기", url: "images/articles/yeonji-2.jpg" }
        ];

        this.init();
    }

    init() {
        this.loadArticles();
        this.bindEvents();
        this.renderPresetSelector();
    }

    // 사이트 원고(content/articles.js)를 기준으로, 이 브라우저에서 쓰거나 고친 것만 덧입힌다
    baseArticles() {
        return (window.PRESS_ARTICLES || DEFAULT_ARTICLES || []).map(a => ({ ...a }));
    }

    loadArticles() {
        const base = this.baseArticles();
        let local = { created: [], edited: {}, hidden: [] };
        try {
            const v2 = localStorage.getItem("induk_press_local_v2");
            if (v2) local = Object.assign(local, JSON.parse(v2));
            else {
                // 예전 저장 방식(전체 목록 저장)에서 옮겨 오기
                const old = JSON.parse(localStorage.getItem("induk_press_articles") || "null");
                if (Array.isArray(old)) {
                    const baseIds = new Set(base.map(a => a.id));
                    local.created = old.filter(a => !baseIds.has(a.id));
                    localStorage.removeItem("induk_press_articles");
                }
            }
        } catch (err) {
            console.error("저장된 기사 데이터를 읽지 못했습니다:", err);
        }
        this.local = local;
        const byBase = base
            .filter(a => !local.hidden.includes(a.id))
            .map(a => local.edited[a.id] ? { ...a, ...local.edited[a.id] } : a);
        this.articles = [...local.created, ...byBase];
        // 표지 기사가 둘 이상이면 하나만 남긴다
        let seen = false;
        this.articles.forEach(a => { if (a.isCover) { if (seen) a.isCover = false; seen = true; } });
    }

    articleStatus(article) {
        const base = this.baseArticles().find(a => a.id === article.id);
        if (!base) return "local";
        return this.sameArticle(base, article) ? "site" : "edited";
    }

    sameArticle(a, b) {
        const keys = ["title", "subtitle", "category", "reporter", "date", "readTime", "coverImage", "summary", "content", "isCover"];
        return keys.every(k => JSON.stringify(a[k] ?? "") === JSON.stringify(b[k] ?? "")) &&
            JSON.stringify(a.tags || []) === JSON.stringify(b.tags || []);
    }

    saveToStorage() {
        const base = this.baseArticles();
        const baseIds = new Set(base.map(a => a.id));
        const local = { created: [], edited: {}, hidden: [] };
        this.articles.forEach(a => {
            if (!baseIds.has(a.id)) local.created.push(a);
            else if (!this.sameArticle(base.find(b => b.id === a.id), a)) local.edited[a.id] = a;
        });
        const present = new Set(this.articles.map(a => a.id));
        local.hidden = base.filter(a => !present.has(a.id)).map(a => a.id);
        this.local = local;
        try {
            localStorage.setItem("induk_press_local_v2", JSON.stringify(local));
            return true;
        } catch (err) {
            showToast("브라우저 저장 공간이 가득 찼습니다. [사이트 파일로 내보내기]로 저장한 뒤 사진 수를 줄여 주세요.");
            return false;
        }
    }

    // 사진을 가로 최대 1600px JPG로 줄인다 (저장 공간·로딩 속도 절약)
    async compressImage(file, max = 1600, quality = 0.84) {
        const url = URL.createObjectURL(file);
        try {
            const img = await new Promise((res, rej) => {
                const i = new Image();
                i.onload = () => res(i);
                i.onerror = rej;
                i.src = url;
            });
            const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.naturalWidth * scale);
            canvas.height = Math.round(img.naturalHeight * scale);
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL("image/jpeg", quality);
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    bindEvents() {
        // 모달 열기/닫기
        const openBtn = document.getElementById("open-editor-btn");
        const fabBtn = document.getElementById("fab-editor-btn");
        const closeBtn = document.getElementById("close-editor-btn");
        const modal = document.getElementById("editor-modal");

        if (openBtn) openBtn.addEventListener("click", () => this.openEditor());
        if (fabBtn) fabBtn.addEventListener("click", () => this.openEditor());
        if (closeBtn) closeBtn.addEventListener("click", () => this.closeEditor());

        // 탭 전환 (폼 작성 vs 실시간 미리보기 vs 전체 기사 관리)
        const tabForm = document.getElementById("tab-form-btn");
        const tabPreview = document.getElementById("tab-preview-btn");
        const tabList = document.getElementById("tab-list-btn");

        if (tabForm) tabForm.addEventListener("click", () => this.switchTab("form"));
        if (tabPreview) tabPreview.addEventListener("click", () => {
            this.updateLivePreview();
            this.switchTab("preview");
        });
        if (tabList) tabList.addEventListener("click", () => {
            this.renderArticlesManagementList();
            this.switchTab("list");
        });

        // 폼 제출 (기사 저장)
        const articleForm = document.getElementById("article-form");
        if (articleForm) {
            articleForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.handleSaveArticle();
            });
        }

        // 새 기사 작성 폼 초기화 버튼
        const resetFormBtn = document.getElementById("reset-form-btn");
        if (resetFormBtn) {
            resetFormBtn.addEventListener("click", () => this.resetForm());
        }

        // 이미지 파일 직접 첨부 (Base64 변환)
        const fileInput = document.getElementById("form-image-file");
        if (fileInput) {
            fileInput.addEventListener("change", (e) => this.handleImageFileUpload(e));
        }

        // 이미지 URL 직접 입력 시 미리보기 변경
        const urlInput = document.getElementById("form-image-url");
        if (urlInput) {
            urlInput.addEventListener("input", (e) => this.updateImagePreview(e.target.value));
        }

        // 서식 툴바 도구 버튼 바인딩
        this.bindToolbarButtons();

        // JSON 내보내기 & 가져오기
        const exportBtn = document.getElementById("export-json-btn");
        if (exportBtn) exportBtn.addEventListener("click", () => this.exportArticlesJSON());

        const importInput = document.getElementById("import-json-input");
        if (importInput) importInput.addEventListener("change", (e) => this.importArticlesJSON(e));

        const inlineFile = document.getElementById("inline-image-file");
        const inlineBtn = document.getElementById("tool-img-file");
        if (inlineBtn && inlineFile) inlineBtn.addEventListener("click", () => inlineFile.click());
        if (inlineFile) inlineFile.addEventListener("change", (e) => this.handleInlineImage(e));

        const exportSiteBtn = document.getElementById("export-site-btn");
        if (exportSiteBtn) exportSiteBtn.addEventListener("click", () => this.exportSitePackage());

        const resetDefaultBtn = document.getElementById("reset-default-btn");
        if (resetDefaultBtn) resetDefaultBtn.addEventListener("click", () => this.resetToDefault());
    }

    // 프리셋 추천 이미지 렌더링
    renderPresetSelector() {
        const container = document.getElementById("preset-images-container");
        if (!container) return;

        container.innerHTML = this.presetImages.map(img => `
            <button type="button" class="preset-img-btn" data-url="${img.url}" aria-label="${img.label} 사진 고르기">
                <img src="${img.url}" alt="" loading="lazy">
                <span>${img.label}</span>
            </button>
        `).join("");

        container.querySelectorAll(".preset-img-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const url = btn.getAttribute("data-url");
                const urlInput = document.getElementById("form-image-url");
                if (urlInput) {
                    urlInput.value = url;
                    this.updateImagePreview(url);
                }
            });
        });
    }

    // 대표 사진 첨부: 줄여서 넣는다
    async handleImageFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            showToast("사진 파일(JPG, PNG 등)만 올릴 수 있습니다.");
            return;
        }
        try {
            const dataUrl = await this.compressImage(file);
            const urlInput = document.getElementById("form-image-url");
            if (urlInput) urlInput.value = dataUrl;
            this.updateImagePreview(dataUrl);
        } catch (err) {
            showToast("사진을 읽지 못했습니다. 다른 파일로 다시 시도해 주세요.");
        }
    }

    // 본문에 내 사진 넣기
    async handleInlineImage(event) {
        const file = event.target.files[0];
        event.target.value = "";
        if (!file) return;
        try {
            const dataUrl = await this.compressImage(file);
            const textarea = document.getElementById("form-content");
            const snippet = `\n<div class="article-inline-image">\n    <img src="${dataUrl}" alt="사진 설명">\n    <span class="caption">사진 설명을 입력하세요.</span>\n</div>\n`;
            const start = textarea.selectionStart;
            textarea.value = textarea.value.slice(0, start) + snippet + textarea.value.slice(textarea.selectionEnd);
            textarea.focus();
            showToast("본문에 사진을 넣었습니다. 캡션을 고쳐 주세요.");
        } catch (err) {
            showToast("사진을 읽지 못했습니다. 다른 파일로 다시 시도해 주세요.");
        }
    }

    updateImagePreview(url) {
        const previewImg = document.getElementById("image-preview-thumb");
        const placeholder = document.getElementById("image-preview-placeholder");
        if (!previewImg || !placeholder) return;

        if (url && url.trim().length > 0) {
            previewImg.src = url;
            previewImg.classList.remove("hidden");
            placeholder.classList.add("hidden");
        } else {
            previewImg.classList.add("hidden");
            placeholder.classList.remove("hidden");
        }
    }

    // 서식 툴바 버튼
    bindToolbarButtons() {
        const textarea = document.getElementById("form-content");
        if (!textarea) return;

        const insertAtCursor = (textToInsert) => {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const text = textarea.value;
            textarea.value = text.substring(0, start) + textToInsert + text.substring(end);
            textarea.focus();
            textarea.selectionStart = textarea.selectionEnd = start + textToInsert.length;
        };

        const tools = [
            { id: "tool-h3", snippet: '\n<h3 class="article-subheading">소제목을 입력하세요</h3>\n' },
            { id: "tool-p", snippet: '\n<p>본문 단락 내용을 작성하세요.</p>\n' },
            { id: "tool-quote", snippet: '\n<blockquote class="magazine-quote">\n    "학우들의 목소리를 담은 핵심 명언 또는 인용구를 입력하세요."\n    <cite>— 인터뷰이 또는 출처</cite>\n</blockquote>\n' },
            { id: "tool-img", snippet: '\n<div class="article-inline-image">\n    <img src="images/pr-vision-camp.jpg" alt="사진 설명">\n    <span class="caption">▲ 사진에 대한 캡션 설명을 입력하세요.</span>\n</div>\n' },
            { id: "tool-hr", snippet: '\n<hr>\n' }
        ];

        tools.forEach(t => {
            const btn = document.getElementById(t.id);
            if (btn) {
                btn.addEventListener("click", () => insertAtCursor(t.snippet));
            }
        });
    }

    // 모달 제어
    openEditor(articleId = null) {
        const modal = document.getElementById("editor-modal");
        if (!modal) return;

        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";

        if (articleId) {
            this.loadArticleIntoForm(articleId);
        } else {
            this.resetForm();
        }
        this.switchTab("form");
    }

    closeEditor() {
        const modal = document.getElementById("editor-modal");
        if (!modal) return;
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }

    switchTab(tabName) {
        const formView = document.getElementById("view-form");
        const previewView = document.getElementById("view-preview");
        const listView = document.getElementById("view-list");

        const tabForm = document.getElementById("tab-form-btn");
        const tabPreview = document.getElementById("tab-preview-btn");
        const tabList = document.getElementById("tab-list-btn");

        [formView, previewView, listView].forEach(v => v && v.classList.add("hidden"));
        [tabForm, tabPreview, tabList].forEach(b => b && b.classList.remove("is-active"));

        if (tabName === "form") {
            formView.classList.remove("hidden");
            tabForm.classList.add("is-active");
        } else if (tabName === "preview") {
            previewView.classList.remove("hidden");
            tabPreview.classList.add("is-active");
        } else if (tabName === "list") {
            listView.classList.remove("hidden");
            tabList.classList.add("is-active");
        }
        const body = document.querySelector("#editor-modal .modal-body");
        if (body) body.scrollTop = 0;
    }

    // 폼 초기화
    resetForm() {
        this.currentEditingId = null;
        document.getElementById("form-editing-id").value = "";
        document.getElementById("form-title").value = "";
        document.getElementById("form-subtitle").value = "";
        document.getElementById("form-category").value = "학교 소식";
        document.getElementById("form-reporter").value = "총학생회 언론부";
        document.getElementById("form-readtime").value = "4분";
        
        // 오늘 날짜 기본 입력
        const today = new Date();
        const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
        document.getElementById("form-date").value = dateStr;
        
        document.getElementById("form-image-url").value = "images/pr-desk-1.jpg";
        this.updateImagePreview("images/pr-desk-1.jpg");
        document.getElementById("form-image-file").value = "";
        document.getElementById("form-summary").value = "";
        document.getElementById("form-tags").value = "인덕대학교, 언론부, 2026연말";
        document.getElementById("form-is-cover").checked = false;

        document.getElementById("form-content").value = `<p class="lead-paragraph">여기에 기사의 도입부(리드 문단)를 작성하세요. 잡지 스타일로 첫 글자가 강조되어 우아하게 시작됩니다.</p>

<h3 class="article-subheading">취재 배경과 주요 핵심 내용</h3>
<p>기사의 구체적인 본문 내용을 작성해 주세요. 인덕대학교 학우들의 이야기와 생생한 캠퍼스 현장을 기술합니다.</p>

<blockquote class="magazine-quote">
    "인덕대학교 언론부는 학우들의 목소리를 가장 가까이서 듣고 진실하게 전달합니다."
    <cite>— 취재 인터뷰 중</cite>
</blockquote>

<p>마무리 문단을 작성하세요. 연말을 맞아 학우들에게 전하는 따스한 격려와 메시지로 맺을 수 있습니다.</p>`;

        document.getElementById("form-status-badge").innerText = "새 기사";
        document.getElementById("form-status-badge").className = "status status-new";
        document.getElementById("save-btn-text").innerText = "기사 발행하기";
    }

    // 기존 기사 폼으로 불러오기
    loadArticleIntoForm(id) {
        const article = this.articles.find(a => a.id === id);
        if (!article) return;

        this.currentEditingId = id;
        document.getElementById("form-editing-id").value = article.id;
        document.getElementById("form-title").value = article.title || "";
        document.getElementById("form-subtitle").value = article.subtitle || "";
        document.getElementById("form-category").value = article.category || "학교 소식";
        document.getElementById("form-reporter").value = article.reporter || "";
        document.getElementById("form-date").value = article.date || "";
        document.getElementById("form-readtime").value = article.readTime || "4분";
        document.getElementById("form-image-url").value = article.coverImage || "";
        this.updateImagePreview(article.coverImage || "");
        document.getElementById("form-summary").value = article.summary || "";
        document.getElementById("form-tags").value = (article.tags || []).join(", ");
        document.getElementById("form-is-cover").checked = !!article.isCover;
        document.getElementById("form-content").value = article.content || "";

        document.getElementById("form-status-badge").innerText = "고치는 중: " + (article.title.length > 24 ? article.title.slice(0, 24) + "…" : article.title);
        document.getElementById("form-status-badge").className = "status status-edit";
        document.getElementById("save-btn-text").innerText = "고친 내용 저장";
    }

    // 기사 저장 처리 (신규 생성 or 기존 수정)
    handleSaveArticle() {
        const title = document.getElementById("form-title").value.trim();
        const subtitle = document.getElementById("form-subtitle").value.trim();
        const category = document.getElementById("form-category").value;
        const reporter = document.getElementById("form-reporter").value.trim();
        const date = document.getElementById("form-date").value.trim();
        const readTime = document.getElementById("form-readtime").value.trim() || "3분";
        const coverImage = document.getElementById("form-image-url").value.trim() || "images/pr-desk-1.jpg";
        const summary = document.getElementById("form-summary").value.trim();
        const tagsRaw = document.getElementById("form-tags").value.trim();
        const isCover = document.getElementById("form-is-cover").checked;
        const content = document.getElementById("form-content").value.trim();

        if (!title) {
            showToast("제목을 입력해 주세요.");
            return;
        }

        const tags = tagsRaw.split(",").map(t => t.trim()).filter(t => t.length > 0);

        // 카테고리 영문 매핑
        const categoryEnMap = {
            "학교 소식": "CAMPUS",
            "축제·행사": "FESTIVAL",
            "학과 소식": "DEPARTMENT",
            "봉사·나눔": "VOLUNTEER",
            "인덕 피플": "PEOPLE",
            "포토 에세이": "PHOTO ESSAY",
            "언론부 후기": "EDITORIAL NOTE"
        };

        // 만약 커버 스토리로 지정했으면 다른 기사들의 isCover는 해제
        if (isCover) {
            this.articles.forEach(a => a.isCover = false);
        }

        if (this.currentEditingId) {
            // 수정
            const index = this.articles.findIndex(a => a.id === this.currentEditingId);
            if (index !== -1) {
                this.articles[index] = {
                    ...this.articles[index],
                    title,
                    subtitle,
                    category,
                    categoryEn: categoryEnMap[category] || "ARTICLE",
                    reporter,
                    date,
                    readTime,
                    coverImage,
                    summary: summary || title,
                    tags,
                    isCover,
                    content
                };
            }
        } else {
            // 신규 등록
            const newArticle = {
                id: `art-${Date.now()}`,
                isCover,
                category,
                categoryEn: categoryEnMap[category] || "ARTICLE",
                title,
                subtitle,
                reporter,
                date,
                readTime,
                tags,
                coverImage,
                summary: summary || title,
                content
            };
            this.articles.unshift(newArticle);
        }

        this.saveToStorage();
        
        // 메인 웹진 새로고침 렌더링 호출
        if (window.magazineApp) {
            window.magazineApp.refreshMagazine();
        }

        showToast(this.currentEditingId ? "고친 내용을 저장했습니다." : "기사를 발행했습니다.");
        
        // 관리 탭으로 이동하여 결과 확인
        this.renderArticlesManagementList();
        this.switchTab("list");
    }

    // 실시간 미리보기 렌더링
    updateLivePreview() {
        const previewContainer = document.getElementById("live-preview-content");
        if (!previewContainer) return;

        const title = document.getElementById("form-title").value || "기사 제목이 이곳에 표시됩니다";
        const subtitle = document.getElementById("form-subtitle").value || "부제목과 기사 요약문이 표시됩니다.";
        const category = document.getElementById("form-category").value;
        const reporter = document.getElementById("form-reporter").value || "언론부 기자";
        const date = document.getElementById("form-date").value || "2026.12.30";
        const readTime = document.getElementById("form-readtime").value || "4분";
        const coverImage = document.getElementById("form-image-url").value || "images/pr-desk-1.jpg";
        const content = document.getElementById("form-content").value || "<p>기사 본문을 작성하면 실시간으로 잡지 스타일이 적용됩니다.</p>";
        const tags = document.getElementById("form-tags").value.split(",").map(t => t.trim()).filter(Boolean);

        previewContainer.innerHTML = `
            <div class="preview-sheet">
                <article class="reader-article">
                    <header class="reader-head">
                        <div class="kicker" style="margin-bottom:14px">${category}</div>
                        <h1 class="reader-title">${title}</h1>
                        ${subtitle ? `<p class="reader-subtitle">${subtitle}</p>` : ''}
                        <div class="byline">
                            <div class="avatar">${reporter.charAt(0)}</div>
                            <div class="byline-text">
                                <span class="byline-name">${reporter}</span>
                                <span class="byline-meta">${date} 발행, 읽는 데 ${readTime}</span>
                            </div>
                        </div>
                    </header>
                    <figure class="reader-figure"><img src="${coverImage}" alt=""></figure>
                    <div class="article-reader-content">${content}</div>
                    <div class="reader-tags">${tags.map(tag => `<span>#${tag}</span>`).join("")}</div>
                </article>
            </div>
        `;
    }

    // 작성된 기사 전체 관리 목록 렌더링
    renderArticlesManagementList() {
        const listContainer = document.getElementById("articles-management-list");
        if (!listContainer) return;

        listContainer.innerHTML = this.articles.map(article => `
            <div class="manage-item">
                <img src="${article.coverImage}" alt="">
                <div style="min-width:0">
                    <div class="manage-meta">
                        <span class="${article.isCover ? 'tag-cover' : ''}">${article.isCover ? '표지 기사' : article.category}</span>
                        <span>${article.date}</span>
                        ${(() => {
                            const st = this.articleStatus(article);
                            const label = { site: "사이트에 실림", edited: "고친 내용 · 내보내기 필요", local: "이 브라우저에만 저장" }[st];
                            return `<span class="pub pub-${st}">${label}</span>`;
                        })()}
                    </div>
                    <h4 class="manage-title">${article.title}</h4>
                    <p class="manage-sub">${article.reporter}</p>
                </div>
                <div class="manage-actions">
                    <button type="button" class="btn-edit-article" data-id="${article.id}">고치기</button>
                    <button type="button" class="btn-toggle-cover${article.isCover ? ' on' : ''}" data-id="${article.id}">${article.isCover ? '표지 해제' : '표지로'}</button>
                    <button type="button" class="btn-delete-article" data-id="${article.id}">지우기</button>
                </div>
            </div>
        `).join("");

        // 이벤트 연결
        listContainer.querySelectorAll(".btn-edit-article").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-id");
                this.loadArticleIntoForm(id);
                this.switchTab("form");
            });
        });

        listContainer.querySelectorAll(".btn-toggle-cover").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-id");
                const target = this.articles.find(a => a.id === id);
                if (target) {
                    const willBeCover = !target.isCover;
                    if (willBeCover) {
                        this.articles.forEach(a => a.isCover = false);
                        target.isCover = true;
                    } else {
                        target.isCover = false;
                    }
                    this.saveToStorage();
                    this.renderArticlesManagementList();
                    if (window.magazineApp) window.magazineApp.refreshMagazine();
                }
            });
        });

        listContainer.querySelectorAll(".btn-delete-article").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = btn.getAttribute("data-id");
                if (confirm("이 기사를 지울까요? 지운 기사는 되살릴 수 없습니다.")) {
                    this.articles = this.articles.filter(a => a.id !== id);
                    this.saveToStorage();
                    this.renderArticlesManagementList();
                    if (window.magazineApp) window.magazineApp.refreshMagazine();
                }
            });
        });
    }

    // JSON 파일로 전체 기사 내보내기 (백업)
    exportArticlesJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.articles, null, 2));
        const downloadAnchor = document.createElement("a");
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `induk_press_articles_${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }

    // JSON 파일 불러오기
    importArticlesJSON(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                if (Array.isArray(imported)) {
                    if (confirm(`파일에 기사 ${imported.length}편이 있습니다. 지금 목록을 이 파일로 바꿀까요?`)) {
                        this.articles = imported;
                        this.saveToStorage();
                        this.renderArticlesManagementList();
                        if (window.magazineApp) window.magazineApp.refreshMagazine();
                        showToast(`기사 ${imported.length}편을 불러왔습니다.`);
                    }
                } else {
                    showToast("기사 목록 파일이 아닙니다. 내보내기로 만든 .json 파일을 골라 주세요.");
                }
            } catch (err) {
                showToast("파일을 읽지 못했습니다. .json 파일이 손상되지 않았는지 확인해 주세요.");
            }
        };
        reader.readAsText(file);
    }

    // 이 브라우저에서 쓰거나 고친 내용을 버리고 사이트 원고로 되돌리기
    resetToDefault() {
        if (confirm("이 브라우저에서 쓰거나 고친 기사를 모두 버리고 사이트에 실린 원고로 되돌릴까요?")) {
            localStorage.removeItem("induk_press_local_v2");
            this.loadArticles();
            this.renderArticlesManagementList();
            if (window.magazineApp) window.magazineApp.refreshMagazine();
            showToast("사이트에 실린 원고로 되돌렸습니다.");
        }
    }

    // ---------- 사이트 파일로 내보내기 ----------
    // content/articles.js + 직접 첨부한 사진을 images/articles/ 에 담은 ZIP을 만든다
    async loadZipLib() {
        if (window.JSZip) return window.JSZip;
        await new Promise((res, rej) => {
            const s = document.createElement("script");
            s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
            s.onload = res;
            s.onerror = rej;
            document.head.appendChild(s);
        });
        return window.JSZip;
    }

    buildArticlesFile(articles) {
        const head = ARTICLES_FILE_HEADER + "\n\n";
        const clean = articles.map(a => {
            const { source, ...rest } = a;
            return rest;
        });
        return head + "window.PRESS_ARTICLES = " + JSON.stringify(clean, null, 4) + ";\n";
    }

    async exportSitePackage() {
        const btn = document.getElementById("export-site-btn");
        if (btn) { btn.disabled = true; btn.textContent = "파일 만드는 중…"; }
        try {
            const files = [];   // { path, base64 }
            const used = new Set();
            const fileName = (id, n, mime) => {
                const ext = (mime.split("/")[1] || "jpg").replace("jpeg", "jpg");
                let name = `${String(id).replace(/[^a-zA-Z0-9_-]/g, "")}-${n}.${ext}`;
                while (used.has(name)) name = name.replace(/(\.[a-z]+)$/, "x$1");
                used.add(name);
                return name;
            };
            const extract = (dataUrl, id, n) => {
                const m = /^data:(image\/[a-zA-Z+]+);base64,(.+)$/.exec(dataUrl);
                if (!m) return dataUrl;
                const name = fileName(id, n, m[1]);
                files.push({ path: `images/articles/${name}`, base64: m[2] });
                return `images/articles/${name}`;
            };

            const out = this.articles.map(a => {
                const copy = { ...a };
                let n = 1;
                if (copy.coverImage && copy.coverImage.startsWith("data:")) copy.coverImage = extract(copy.coverImage, copy.id, "cover");
                if (copy.content) {
                    copy.content = copy.content.replace(/src="(data:image\/[^"]+)"/g, (_, d) => `src="${extract(d, copy.id, n++)}"`);
                }
                return copy;
            });

            const articlesJs = this.buildArticlesFile(out);
            const guide = [
                "INDUK PRESS 사이트 반영 방법",
                "",
                "1. 이 ZIP의 압축을 풉니다.",
                "2. 안에 있는 content 폴더와 images 폴더를 H2 폴더에 그대로 덮어씁니다.",
                "   (content/articles.js 가 바뀌고, 첨부한 사진이 images/articles/ 에 들어갑니다)",
                "3. GitHub Desktop에서 커밋하고 Push 하면 누구에게나 보입니다.",
                "",
                `기사 ${out.length}편, 사진 ${files.length}장`,
            ].join("\r\n");

            let JSZip = null;
            try { JSZip = await this.loadZipLib(); } catch (err) { JSZip = null; }

            const stamp = new Date().toISOString().slice(0, 10);
            if (JSZip) {
                const zip = new JSZip();
                zip.file("content/articles.js", articlesJs);
                files.forEach(f => zip.file(f.path, f.base64, { base64: true }));
                zip.file("반영 방법.txt", guide);
                const blob = await zip.generateAsync({ type: "blob" });
                this.download(blob, `induk-press-기사-${stamp}.zip`);
                showToast(`기사 ${out.length}편과 사진 ${files.length}장을 ZIP으로 내보냈습니다.`);
            } else {
                // 인터넷이 없어 ZIP 도구를 못 불러오면 사진을 품은 articles.js 하나로 내보낸다
                const inline = this.buildArticlesFile(this.articles);
                this.download(new Blob([inline], { type: "text/javascript" }), "articles.js");
                showToast("ZIP 도구를 불러오지 못해 articles.js 한 파일로 내보냈습니다. content 폴더에 넣어 주세요.");
            }
        } catch (err) {
            console.error(err);
            showToast("내보내기에 실패했습니다. 잠시 뒤 다시 시도해 주세요.");
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = "사이트 파일로 내보내기"; }
        }
    }

    download(blob, name) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
}
