/**
 * 인덕대학교 언론부 2026 연말 잡지 초기 데이터
 * Induk University Press - Year-End Webzine Default Articles
 */

const DEFAULT_MAGAZINE_INFO = {
    title: "INDUK PRESS",
    subtitle: "인덕대학교 언론부 2026 연말 특별호",
    edition: "VOL. 48 | 2026 WINTER SPECIAL",
    theme: "RE:CORD & BLOOM - 기억의 파편, 내일의 도약",
    publishDate: "2026. 12. 30",
    editorInChief: "언론부 편집국장 이서연",
    director: "부장 김영빈 (게임&VR콘텐츠 디자인학과)",
    deputyDirector: "차장 방현식 (방송영상미디어학과)",
    editorialMotto: "학우의 시선으로 캠퍼스를 밝히고, 시대의 목소리를 기록합니다."
};

// 기사 원고는 content/articles.js 에 있습니다.
const DEFAULT_ARTICLES = window.PRESS_ARTICLES || [];

const DEFAULT_WISHES = [
    { id: "w-1", author: "스프트웨어과 24", text: "올 한 해 다들 고생 많았어요! 내년엔 전공 올A+ 맞고 취업길 걷자!", color: "yellow", date: "2026.12.29" },
    { id: "w-2", author: "시각디자인과 졸업반", text: "졸전 무사히 끝내서 너무 행복합니다. 인덕 시디 화이팅!", color: "pink", date: "2026.12.28" },
    { id: "w-3", author: "방송연예과 새내기", text: "입학한 게 엊그제 같은데 벌써 종강이라니.. 내년 2학년도 파이팅!", color: "blue", date: "2026.12.27" },
    { id: "w-4", author: "언론부 48기 막내", text: "선배님들 연말 잡지 만드느라 수고하셨습니다! 내년 언론부도 기대해주세요!", color: "green", date: "2026.12.26" },
    { id: "w-5", author: "월계역 통학생", text: "겨울방학 때 푹 쉬고 맛있는 거 많이 먹고 오기 약속!", color: "purple", date: "2026.12.25" }
];
