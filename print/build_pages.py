# -*- coding: utf-8 -*-
"""INDUK PRESS 2026 연말호 편집본 — 2~36쪽 HTML을 만들어 print/pages.js 로 저장한다.
   사용법: python print/build_pages.py   (H2 폴더에서 실행)
   pages.js 는 print/book.html(인쇄용 미리보기)과 홈페이지의 '책 펼쳐 보기'가 함께 쓴다."""
import json, os

IMG = "images/articles/"
P = []  # (html)

def run(section, light=False):
    st = ' style="color:rgba(255,255,255,.75);border-bottom-color:rgba(255,255,255,.3)"' if light else ""
    b = ' style="color:#fff"' if light else ""
    return f'<div class="x-run"{st}><span><b{b}>INDUK PRESS</b> / Annual 2026</span><span>{section}</span></div>'

def folio(n, label="", light=False):
    edge = f'<div class="x-edge{" lt" if light else ""}">INDUK PRESS — ANNUAL 2026 — P.{n:02d}/36{(" — " + label.upper()) if label else ""}</div>'
    return f'<div class="x-folio{" lt" if light else ""}"><b>{n:02d}</b><span>{label}</span></div>' + edge

def cap(no, text, style=""):
    return f'<p class="x-cap"{(" style=%s" % json.dumps(style)) if style else ""}><b>FIG.{no:02d}</b>{text}</p>'

def ph(src, pos="50% 50%", cls="", style=""):
    return f'<div class="x-ph {cls}" style="{style}"><img src="{src}" style="object-position:{pos}" alt=""></div>'

def meta(date, read, section, words="총학생회 언론부"):
    cells = [("Words · Photo", words), ("Date", date), ("Read", read), ("Section", section)]
    return '<div class="x-meta">' + "".join(f"<div>{a}<b>{b}</b></div>" for a, b in cells) + "</div>"

def sticker(em, span, style, paper=False):
    return f'<div class="x-sticker{" paper" if paper else ""}" style="{style}"><em>{em}</em><span>{span}</span></div>'

def page(side, cls, inner):
    P.append(f'<section class="pg {side} {cls}">{inner}</section>')

def opener(n, side, c, img, pos, tag, kick_en, kick_ko, title, dek, metah, lead, paras, extra="", label=""):
    body = "".join(f"<p>{p}</p>" for p in paras)
    page(side, f"op {c}", f'''
  {ph(img, pos, "x-bleedtop")}
  <div class="op-tag"><span class="x-tag">{tag}</span></div>
  {extra}
  <div class="x-frame op-f">
    <div class="x-kick"><em>{kick_en}</em><span>{kick_ko}</span></div>
    <h1 class="x-h">{title}</h1>
    <p class="x-dek">{dek}</p>
    {metah}
    <p class="x-lead">{lead}</p>
    <div class="x-body x-cols">{body}</div>
  </div>
  {folio(n, label or kick_en)}''')

def opener_split(n, side, c, img, pos, kick_en, kick_ko, title, dek, metah, lead, paras, cap_txt, pull=""):
    body = "".join(f"<p>{p}</p>" for p in paras)
    photo_side = "left:0" if side == "v" else "right:0"
    frame = "left:100mm;right:var(--mi)" if side == "v" else "left:var(--mi);right:100mm"
    capside = "left:4mm" if side == "v" else "right:4mm"
    pullh = f'<div class="x-pull">{pull}</div>' if pull else ""
    page(side, f"op-split {c}", f'''
  {ph(img, pos, "", f"{photo_side};top:0;bottom:0;width:90mm")}
  <p class="x-cap" style="position:absolute;{capside};bottom:5mm;color:#fff;background:rgba(0,0,0,.5);padding:1mm 2mm"><b style="color:#fff">FIG.01</b>{cap_txt}</p>
  <div class="x-frame" style="{frame};display:flex;flex-direction:column">
    <div class="x-kick"><em>{kick_en}</em><span>{kick_ko}</span></div>
    <h1 class="x-h" style="font-size:19pt">{title}</h1>
    <p class="x-dek" style="font-size:8.6pt">{dek}</p>
    {metah}
    <p class="x-lead" style="font-size:9.2pt">{lead}</p>
    <div class="x-body" style="margin-top:2.4mm">{body}</div>
    <div style="flex:1"></div>
    {pullh}
  </div>
  <div class="x-folio" style="{"left:var(--mi);right:auto;flex-direction:row" if side=="r" else "left:auto;right:var(--mi);flex-direction:row-reverse"}"><b>{n:02d}</b><span>{kick_en}</span></div>''')

# ---------------------------------------------------------------- 2 발간사
page("v", "letter c1", f'''
  {run("Editor's Letter")}
  <div class="x-frame" style="bottom:calc(257mm - 166mm)">
    <div class="bigit">Editor's<br>Letter</div>
    <h1 class="x-h">학교의 순간을, 한 권에 담아</h1>
    <div class="side">Issue — Annual 2026<br>Pages — 36<br>Stories — 08<br>Publisher — 총학생회 언론부</div>
    <div class="lb">
      <p>2월의 운동장에서 2026학번 신입생을 맞으며 시작한 한 해가 어느덧 끝자락에 닿았습니다. 그 사이 우리 대학은 제10대 총장을 새로 모셨고, 체육부가 만든 'IDU ARENA'는 운동장을 함성으로, 기획부가 만든 '월하연회'는 캠퍼스를 달빛 아래 축제로 채웠습니다.</p>
      <p>총학생회 언론부는 그 모든 현장에 카메라를 들고 서 있었습니다. 학과마다 준비한 작은 행사부터 양주의 고구마밭에서 흘린 땀까지, 한 장 한 장의 사진과 기록이 모여 이 책이 되었습니다. 기꺼이 렌즈 앞에 서 주고 자료를 보내 준 학우 여러분과 각 학과 학생회에 감사드립니다.</p>
      <p>이 책이 여러분의 2026년을 오래 기억하게 하는 작은 기록이 되기를 바랍니다. 2027년에도 가장 가까운 곳에서 학교의 순간을 기록하겠습니다.</p>
      <div class="sign"><i>with thanks,</i>인덕대학교 총학생회 언론부장 김영빈</div>
    </div>
  </div>
  {ph("images/campus-autumn.jpg", "50% 60%", "", "left:0;right:0;bottom:0;height:80mm")}
  {sticker("Vol.", "2026 Annual", "right:14mm;bottom:66mm")}
  <p class="x-cap" style="position:absolute;left:var(--mo);bottom:83mm"><b>Campus</b>단풍이 든 인덕대학교 캠퍼스</p>
  {folio(2, "", True)}''')

# ---------------------------------------------------------------- 3 차례
def tg(it, label, ko, color, items):
    lis = "".join(f'<li><div class="t">{t}</div><div class="n">p.{n:02d}</div></li>' for t, n in items)
    return f'<div class="tg" style="--pc:{color}"><div class="pn"><i>{it}</i><span>{label}</span><b>{ko}</b></div><ul>{lis}</ul></div>'
page("r", "toc c1", f'''
  {run("Contents")}
  <div class="x-frame">
    <div class="bigit">Contents</div>
    <div class="ko">차례 — INDUK PRESS 2026 연말호</div>
    <div class="tl">
      {tg("Intro", "여는 글", "", "#141414", [("발간사", 2), ("인덕대학교 · 더 잘 키우는 대학", 4), ("2026, 아홉 장면 — 사진으로 넘기는 한 해", 6)])}
      {tg("01", "Part", "학교 소식", "#6E1A2A", [("새 출발의 운동장, 2026학년도 입학식", 9), ("인덕대학교 제10대 박춘란 총장 취임", 11), ("2026 인덕 브리핑 — 숫자와 소식으로 본 한 해", 13)])}
      {tg("02", "Part", "축제·행사", "#1C2B45", [("함성의 아레나, 달빛의 연회 — IDU ARENA와 월하연회", 16), ("DID YOU TACO? 디지털산업디자인학과의 연지축제 주점", 22)])}
      {tg("03", "Part", "학과 소식", "#43284A", [("운동장에 등장한 분홍 가면들, 메카트로닉스공학과 '메징어게임'", 24), ("OST를 듣고, 그림으로 맞히고, 웹툰만화과 전공 특화 MT", 26), ("마네킹 머리 위에 사탕을, 방송헤어미용예술학과 간식 이벤트", 28)])}
      {tg("04", "Part", "봉사·나눔", "#4E5839", [("고구마밭에서 배운 땀의 가치, 2026학년도 농촌일손돕기", 31)])}
      {tg("Outro", "닫는 글", "", "#141414", [("2026 오브젝트 인덱스", 33), ("우리는, 학교의 순간을 기록합니다 · 총학생회 언론부", 34)])}
    </div>
  </div>
  {folio(3, "Contents")}''')

# ---------------------------------------------------------------- 4 학교 소개 A
page("v", "about-a", f'''
  <img class="emb" src="assets/induk-emblem-white.png" alt="">
  {run("About Induk", True)}
  <div class="x-frame">
    <div class="bigit">About</div>
    <h1 class="x-h">인덕대학교</h1>
    <p class="al">인덕대학교의 건학 이념은 '하나님을 경외하고 나를 바쳐 남을 섬기자'라는 그리스도 정신을 바탕으로 한 봉사정신과, '손과 머리로 無에서 有로'라는 창조정신을 갖춘 국가 발전을 주도할 지도자를 기르는 데 있습니다.</p>
    <div class="blk" style="top:118mm"><div class="lab">학훈 — Motto</div><div class="big">손과 머리로<br>無에서 有로</div><div class="en">With Hand and Head, Create Something Out of Nothing</div></div>
    <div class="blk" style="top:176mm"><div class="lab">인덕정신 — Spirit</div><div class="mid">하나님을 경외하고 나를 바쳐 남을 섬기자</div><div class="en">God First, Others Second, Myself Last</div></div>
  </div>
  {folio(4, "About", True)}''')

# ---------------------------------------------------------------- 5 학교 소개 B
schools = ["AI융합학부", "스마트시티학부", "크리에이티브디자인학부", "융합미디어콘텐츠학부", "서비스·경영학부", "글로벌학부", "K-뷰티아트학부", "자율전공학부", "외국인전담학과"]
page("r", "about-b c1", f'''
  {run("About Induk")}
  <div class="x-frame">
    <div class="x-kick"><em>Induk in 2026</em><span>더 잘 키우는 대학</span></div>
    <h1 class="x-h" style="font-size:28pt">더 잘 키우는 대학</h1>
    <div style="position:absolute;left:0;right:0;top:32mm">
      <div class="x-sec"><em>Three Promises</em><span>제10대 박춘란 총장의 세 가지 약속</span></div>
      <div class="prom"><i>01</i><div><b>학생 중심의 맞춤형 교육</b><p>학생 한 사람 한 사람의 가능성을 발견하고, 세상을 섬기는 전문 인재로 성장하도록 돕습니다.</p></div></div>
      <div class="prom"><i>02</i><div><b>AI 융합 역량 강화</b><p>현장 중심의 실천적 직무 교육에 첨단 기술을 접목해 미래 경쟁력을 갖춘 인재를 기릅니다.</p></div></div>
      <div class="prom" style="border-bottom:0"><i>03</i><div><b>정직과 성실이 존중받는 대학</b><p>투명하고 공정한 운영으로 모든 구성원이 신뢰할 수 있는 공동체를 만듭니다.</p></div></div>
    </div>
    <div style="position:absolute;left:0;right:0;top:106mm">
      <div class="x-sec"><em>Schools</em><span>학부 구성 · 9</span></div>
      <div class="sch">{"".join(f'<div><i>{i+1:02d}</i><b>{s}</b></div>' for i, s in enumerate(schools))}</div>
    </div>
    <div style="position:absolute;left:0;right:0;top:162mm">
      <div class="x-sec"><em>Projects</em><span>주요 사업</span></div>
      <div class="biz"><div>교육부 전문대학 혁신지원사업 (2025–2027)</div><div>교육부–서울시 RISE 사업</div><div>고용노동부 대학일자리플러스센터 사업</div><div>노원구 노원메이커스원 운영</div></div>
    </div>
    <div class="slo"><b>채우는 <em>IN</em>, 좋아하는 <em>DUK</em>.</b><span>서울특별시 노원구 초안산로 12</span></div>
  </div>
  {folio(5, "About")}''')

# ---------------------------------------------------------------- 6–7 2026, 아홉 장면 (사진으로 넘기는 한 해)
# 이 책에 실린 행사를 시간 순서대로, 기사에 쓰지 않은(또는 덜 쓴) 컷으로 모은 펼침면. 각 장면은 해당 기사 쪽수로 이어진다.
def scene(x, y, w, h, img, pos, date, title, pg, big=False):
    src = img if img.startswith("images/") else IMG + img
    return (f'<figure class="yr-f{" big" if big else ""}" style="left:{x}mm;top:{y}mm;width:{w}mm">'
            f'<div class="yr-ph" style="height:{h}mm"><img src="{src}" style="object-position:{pos}" alt=""></div>'
            f'<figcaption><span class="d">{date}</span><b>{title}</b><span class="p">p.{pg:02d}</span></figcaption></figure>')
page("v", "yr", f"""
  {run("The Year in Pictures")}
  <div class="x-frame">
    <div class="yr-head">
      <h1 class="x-h">2026,<br>아홉 장면</h1>
      <p class="yr-dek">입학식부터 농촌일손돕기까지, 이 책에 실린 한 해를 시간 순서대로 모았다. 쪽수를 따라가면 그 장면의 기사로 이어진다.</p>
    </div>
    {scene(0, 44, 148, 82, "entrance-2.jpg", "50% 45%", "02.25", "새 출발의 운동장, 2026학년도 입학식", 9, True)}
    {scene(0, 144, 71, 54, "president-3.jpg", "50% 60%", "04.14", "제10대 박춘란 총장 취임", 11)}
    {scene(77, 144, 71, 54, "meca-2.jpg", "50% 55%", "04.14", "메카트로닉스공학과 '메징어게임'", 24)}
  </div>
  {folio(6, "The Year in Pictures")}""")
page("r", "yr", f"""
  {run("The Year in Pictures")}
  <div class="x-frame">
    {scene(0, 0, 71, 54, "yeonji-10.jpg", "50% 50%", "05.06–08", "체육부 대표 행사 IDU ARENA", 16)}
    {scene(77, 0, 71, 54, "did-1.jpg", "50% 40%", "05", "디지털산업디자인학과 'DID YOU TACO?'", 22)}
    {scene(0, 74, 148, 64, "farm-4.jpg", "50% 45%", "10.08–09", "양주에서 보낸 1박 2일, 농촌일손돕기", 31, True)}
    {scene(0, 158, 45.33, 34, "hair-2.jpg", "50% 45%", "11.24", "사탕 마네킹 간식 이벤트", 28)}
    {scene(51.33, 158, 45.33, 34, "webtoon-1b.jpg", "50% 50%", "’26", "웹툰만화과 전공 특화 MT", 26)}
    {scene(102.67, 158, 45.33, 34, "moon-4.jpg", "50% 55%", "’26", "기획부 대표 행사 월하연회", 20)}
  </div>
  {folio(7, "The Year in Pictures")}""")

# ---------------------------------------------------------------- 파트 표지
def part(n, side, c, no, ko, en, items, img, pos):
    lis = "".join(f"<li>{t}<span>p.{p:02d}</span></li>" for t, p in items)
    page(side, f"partx {c}", f'''
  {ph(img, pos, "x-bleed")}
  <div class="shade"></div>
  <div class="top"><span>INDUK PRESS — Annual 2026</span><span>Part {no} / 04</span></div>
  <div class="bot">
    <div class="no"><i>N°</i>{no}</div>
    <div class="t">{ko}</div>
    <div class="e">{en}</div>
    <ul>{lis}</ul>
  </div>
  {folio(n, "Part " + no, True)}''')

# ---------------------------------------------------------------- PART 01
part(8, "v", "c1", "01", "학교 소식", "Campus News", [("새 출발의 운동장, 2026학년도 입학식", 9), ("인덕대학교 제10대 박춘란 총장 취임", 11), ("2026 인덕 브리핑", 13)], IMG+"entrance-3.jpg", "55% 50%")

opener(9, "r", "c1", IMG+"entrance-1.jpg", "50% 55%", "Campus · 학교 소식", "Campus", "No.01 — 학교 소식",
  "새 출발의 운동장,<br>2026학년도 입학식", "학과 팻말 아래 줄지어 선 신입생들, 인덕에서의 첫 장을 열다",
  meta("2026.02.25", "2분", "학교 소식"),
  "2월 25일, 인덕대학교 운동장에 2026학번 신입생들이 모였다. '인덕대학교' 글자가 새겨진 인조잔디 위로 학과 팻말이 하나둘 올라갔고, 그 뒤로 신입생들이 줄을 맞춰 섰다.",
  ["입학식은 탁 트인 운동장에서 진행됐다. 학과별로 늘어선 신입생들은 아직은 어색한 얼굴로 서로를 바라보면서도, 앞으로 함께할 동기들과 처음으로 같은 자리에 섰다."],
  extra=sticker("Class of", "2026 학번", "right:14mm;top:calc(var(--ph,112mm) - 22mm)"))

page("v", "c1", f'''
  {run("새 출발의 운동장")}
  <div class="x-frame"><div class="x-vs">
    <div class="x-grow">{ph(IMG+"entrance-2.jpg", "50% 45%")}{cap(1, "단상 앞에서 선서문을 읽는 신입생 대표들")}</div>
    <div class="x-two" style="align-items:end">
      <div class="x-body"><h3 class="x-sub">함께 읽은 다짐</h3><p class="ni">단상 앞에서는 신입생 대표들이 나란히 서서 선서문을 읽었다. 운동장을 채운 신입생들은 그 목소리에 귀를 기울이며 인덕인으로서의 첫 다짐을 함께 새겼다.</p><p>이날 운동장에 선 신입생들은 이후 학과 체육대회와 MT, 연지축제와 봉사활동을 거치며 한 해를 채워 갔다. 이 책은 그 첫날의 모습에서 시작한다.</p></div>
      <div>{ph(IMG+"entrance-3.jpg", "30% 60%", "x-rel", "height:46mm")}{cap(2, "학과 팻말 뒤로 줄을 맞춰 선 2026학번")}</div>
    </div>
  </div></div>
  {folio(10, "Campus")}''')

opener(11, "r", "c1", IMG+"president-1.jpg", "50% 40%", "Campus · 학교 소식", "Campus", "No.02 — 학교 소식",
  "인덕대학교 제10대<br>박춘란 총장 취임", "학생 중심 교육, AI 융합 역량, 정직과 성실을 세 축으로 새로운 도약을 약속하다",
  meta("2026.04.14", "3분", "학교 소식"),
  "4월 14일, 인덕대학교 제10대 박춘란 총장의 취임식이 열렸다. 무대 위 스크린에는 '인덕대학교 제10대 박춘란 총장 취임'이라는 문구가 걸렸고, 교직원과 학생, 내빈이 객석을 채웠다.",
  ["박춘란 총장은 교육부차관과 국가공무원인재개발원장을 지냈다. 박 총장은 은봉 박인덕 선생의 \"하나님을 경외하고 나를 바쳐 남을 섬긴다\"는 건학이념을 바탕으로, AI 대전환의 시대를 위기가 아닌 새로운 도약의 기회로 삼겠다는 뜻을 밝혔다."])

page("v", "c1", f'''
  {run("제10대 박춘란 총장 취임")}
  <div class="x-frame"><div class="x-vs" style="gap:6mm">
    <div class="x-grow">{ph(IMG+"president-2.jpg")}{cap(1, "취임식을 마친 뒤 무대 위에 함께 선 참석자들")}</div>
    <div>
      <h3 class="x-sub">세 가지 약속</h3>
      <div class="x-g2" style="grid-template-columns:repeat(3,1fr);margin-top:2mm">
        <div style="border-top:.45mm solid var(--ink);padding-top:2mm"><div style="font-family:var(--it);font-style:italic;font-size:22pt;line-height:.9;color:var(--acc)">01</div><b style="display:block;font-weight:800;font-size:9pt;letter-spacing:-.03em;margin-top:1.6mm">학생 중심의 맞춤형 교육</b><p class="x-body" style="font-size:7.6pt;margin-top:1mm">학생 한 사람 한 사람의 가능성을 발견하고 성장을 돕는다.</p></div>
        <div style="border-top:.45mm solid var(--ink);padding-top:2mm"><div style="font-family:var(--it);font-style:italic;font-size:22pt;line-height:.9;color:var(--acc)">02</div><b style="display:block;font-weight:800;font-size:9pt;letter-spacing:-.03em;margin-top:1.6mm">AI 융합 역량 강화</b><p class="x-body" style="font-size:7.6pt;margin-top:1mm">현장 중심의 실천적 직무 교육에 첨단 기술을 접목한다.</p></div>
        <div style="border-top:.45mm solid var(--ink);padding-top:2mm"><div style="font-family:var(--it);font-style:italic;font-size:22pt;line-height:.9;color:var(--acc)">03</div><b style="display:block;font-weight:800;font-size:9pt;letter-spacing:-.03em;margin-top:1.6mm">정직과 성실이 존중받는 대학</b><p class="x-body" style="font-size:7.6pt;margin-top:1mm">투명하고 공정한 운영으로 모든 구성원이 신뢰하는 대학을 만든다.</p></div>
      </div>
    </div>
    <div class="x-two" style="align-items:end">
      <blockquote class="x-quote">"손과 머리로 無에서 有로"라는 학훈은 변하지 않습니다. 그러나 시대가 요구하는 혁신은 담대히 실천하겠습니다.<small>— 박춘란 총장, 총장 인사말 중</small></blockquote>
      <div class="x-body"><p class="ni">학훈 '손과 머리로 無에서 有로'를 지키면서도 시대의 변화에 맞춰 나아가겠다는 다짐과 함께, 인덕대학교는 제10대 총장 체제의 첫걸음을 내디뎠다.</p></div>
    </div>
  </div></div>
  {folio(12, "Campus")}''')


# ---------------------------------------------------------------- 13–14 2026 인덕 브리핑
# 출처: 인덕대학교 홈페이지(메인·대학소식·인덕뉴스), 한국대학신문 2025.09.01 / 2026.07.28 / 2026.08.13 / 2026.09.28
def bf(num, unit, head, body, src):
    return (f'<div class="bf"><div class="bf-n">{num}<small>{unit}</small></div>'
            f'<div class="bf-t"><h3>{head}</h3><p>{body}</p><span>{src}</span></div></div>')
page("v", "brief", f"""
  {run("Campus Brief")}
  <div class="x-frame">
    <div class="br-head">
      <div class="x-kick"><em>Campus Brief</em><span>학교 소식</span></div>
      <h1 class="x-h">숫자와 소식으로 본<br>2026 인덕</h1>
      <p class="x-dek">우리가 행사를 치르는 동안 학교도 바쁘게 움직였다. 학교 홈페이지와 언론 보도로 올해 인덕대학교의 굵직한 소식을 정리했다.</p>
    </div>
    <div class="br-list">
      {bf("최다", "", "서울 RISE, 전문대학 중 최다 선정", "서울시 지역혁신중심 대학지원체계(RISE) 사업에서 전문대학 가운데 가장 많은 과제에 선정됐다.", "한국대학신문 · 학교 홈페이지")}
      {bf("75", "억", "3주기 전문대학 혁신지원사업 선정", "교육부 3주기 전문대학 혁신지원사업에 선정돼 1차년도에 75억 원을 지원받는다.", "학교 홈페이지")}
      {bf("40", "억", "서울 앵커 '산학협력 생태계 활성화' 선정", "7월, 2026 서울 앵커 신규사업 단위과제에 최종 선정됐다. 연간 10억 원, 총 40억 원 규모로 'AI-Play Ground HUB'를 중심으로 산학협력 모델을 만든다.", "한국대학신문 2026.07.28")}
    </div>
  </div>
  {folio(13, "Campus Brief")}""")
page("r", "brief", f"""
  {run("Campus Brief")}
  <div class="x-frame">
    <div class="br-list r">
      {bf("6", "개", "노원구와 '서울 앵커사업' 업무협약", "8월 12일 노원구청과 협약을 맺었다. 산학협력, AI 조기취업형 계약학과, 평생교육 고도화 등 6개 단위과제를 수행하며 연간 사업비는 약 33억 원이다.", "한국대학신문 2026.08.13")}
      {bf("2", "센터", "노원메이커스원 제2센터, 덕관 1층에", "3D프린터·레이저 커팅기·UV 평판프린터·3D 스캐너를 갖춘 제2센터가 덕관 1층에 문을 열었다. 학생과 청년, 지역 주민 누구나 쓸 수 있다.", "한국대학신문 2026.09.28")}
      {bf("7", "월", "서울특별시교육청과 직업계고 취업·진로 협약", "일자리센터가 서울특별시교육청과 직업계고 학생의 취업·진로 활성화를 위한 업무협약을 맺었다.", "인덕뉴스 2026.07.20")}
      {bf("2", "개국", "해외 자매대학과 오간 한 해", "대만 수덕과학기술대학교 대표단이 학교를 찾아 학과 교류를 했고, 일본 문리대 단기연수 개강식과 가을학기 교환학생 선발 설명회가 열렸다.", "학교 홈페이지 대학소식")}
    </div>
    <p class="br-src">출처 — 인덕대학교 홈페이지(대학소식·인덕뉴스), 한국대학신문. 수치는 보도 당시 기준.</p>
  </div>
  {folio(14, "Campus Brief")}""")

# ---------------------------------------------------------------- PART 02
part(15, "r", "c2", "02", "축제·행사", "Festival", [("함성의 아레나, 달빛의 연회 — IDU ARENA와 월하연회", 16), ("DID YOU TACO? 디지털산업디자인학과의 연지축제 주점", 22)], IMG+"moon-3.jpg", "50% 50%")

page("v", "c2", f'''
  {ph(IMG+"yeonji-7.jpg", "58% 50%", "x-bleed")}
  <div style="position:absolute;left:0;right:0;bottom:0;height:70mm;background:linear-gradient(to top,rgba(0,0,0,.62),rgba(0,0,0,0))"></div>
  <div style="position:absolute;left:var(--mo);bottom:20mm;color:#fff">
    <div style="font-family:var(--it);font-style:italic;font-size:44pt;line-height:.9;letter-spacing:-.02em">IDU Arena</div>
    <p class="x-cap" style="color:rgba(255,255,255,.85);margin-top:2.4mm"><b style="color:#fff">05.06</b>운동장 위로 솟구친 대형 배구공</p>
  </div>
  {folio(16, "Festival", True)}''')

page("r", "c2", f'''
  {run("Festival · 축제·행사")}
  
  <div class="x-frame" style="display:flex;flex-direction:column">
    <div class="x-kick"><em>Festival</em><span>No.03 — 축제·행사</span></div>
    <h1 class="x-h big" style="margin-top:4mm">함성의 아레나,<br>달빛의 연회</h1>
    <p class="x-dek"><b style="font-weight:800;color:var(--ink)">2026 두 개의 대표 행사</b> — 체육부가 만든 'IDU ARENA'와 기획부가 만든 '月下宴會' 월하연회, 서로 다른 시간에 열린 두 무대</p>
    <div class="x-meta"><div>IDU ARENA<b>체육부</b></div><div>Date<b>2026.05.06–08</b></div><div>월하연회<b>기획부</b></div><div>Read<b>4분</b></div></div>
    <p class="x-lead">2026년 인덕대학교에는 두 개의 대표 행사가 있었다. 체육부가 만든 'IDU ARENA'는 운동장을 함성으로 채웠고, 기획부가 만든 '月下宴會(월하연회)'는 본관 위로 달빛 아래 연회라는 글자를 띄웠다. 서로 다른 시간, 서로 다른 얼굴로 열린 두 행사를 차례로 싣는다.</p>
    <div class="x-body x-cols">
      <h3 class="x-sub">IDU ARENA — 체육부</h3>
      <p class="ni">5월 6일부터 8일까지 열린 IDU ARENA. 운동장을 내려다보는 건물 위로 대형 현수막이 걸렸고, 운동장 둘레로 학과별 천막이 빼곡하게 들어섰다. 가장 먼저 눈길을 끈 것은 운동장 한가운데 놓인 초록색 에어 바와 그 위를 넘나드는 대형 배구공이었다.</p>
      <p>사람 키보다 큰 공이 하늘로 솟구칠 때마다 양편에 선 학생들이 손을 뻗었고, 공이 떨어지는 쪽에서는 환호와 탄식이 동시에 터졌다.</p>
    </div>
    <div style="flex:1;min-height:0;display:flex;flex-direction:column;margin-top:4mm">{ph(IMG+"yeonji-1.jpg", "50% 70%", "x-rel", "flex:1")}{cap(1, "초록 에어 바 위를 넘나드는 대형 배구공")}</div>
  </div>
  {folio(17, "Festival")}''')

page("v", "c2", f'''
  {run("IDU ARENA — 체육부")}
  <div class="x-frame">
    <div style="position:absolute;left:0;top:0;width:96mm;height:150mm;display:flex;flex-direction:column">{ph(IMG+"yeonji-4.jpg", "50% 40%", "x-rel", "flex:1")}{cap(2, "대형 배구공 앞에서 남긴 한 장")}</div>
    <div style="position:absolute;right:0;top:0;width:46mm;height:150mm;display:flex;flex-direction:column;gap:2mm">
      {ph(IMG+"yeonji-2.jpg", "50% 50%", "x-rel", "flex:1")}{cap(3, "함께 넘는 단체 줄넘기")}
      {ph(IMG+"yeonji-3.jpg", "50% 50%", "x-rel", "flex:1")}{cap(4, "몸을 날려 장애물을 넘는 참가자")}
    </div>
    <div class="x-two" style="position:absolute;left:0;right:0;bottom:0;align-items:end">
      <div class="x-display">Arena</div>
      <div class="x-body"><p class="ni">긴 줄을 함께 넘는 단체 줄넘기에서는 박자를 맞추는 구령이 운동장에 울려 퍼졌다. 길게 펼친 천을 뛰어넘는 경기에서는 몸을 날리는 참가자들의 모습에 응원석이 들썩였다. 개구리와 딸기 같은 이색 의상을 맞춰 입은 학생들은 경기장 안팎에서 분위기를 띄웠다.</p></div>
    </div>
  </div>
  {folio(18, "Festival")}''')

page("r", "c2", f'''
  {run("IDU ARENA — 체육부")}
  <div class="x-frame"><div class="x-vs">
    <div class="x-grow">{ph(IMG+"yeonji-5.jpg", "50% 55%")}{cap(5, "교정 한편에 마련된 에어 슬라이드")}</div>
    <div class="x-two">
      <div class="x-pull">사람 키보다 큰 공이 하늘로 솟구칠 때마다, 환호와 탄식이 동시에 터졌다.</div>
      <div class="x-body"><p class="ni">한낮의 열기를 식혀 준 것은 물이었다. 운동장 위로 시원한 물줄기가 뿌려졌고, 교정 한편에는 대형 에어 슬라이드와 물놀이 시설이 마련됐다. 경기 사이사이 학생들은 천막 아래에서 쉬며 다음 경기를 기다렸다.</p></div>
    </div>
    <div class="x-g2">
      <div>{ph(IMG+"yeonji-8.jpg", "50% 50%", "", "height:52mm")}{cap(6, "이색 의상으로 응원을 이끈 학생들")}</div>
      <div>{ph(IMG+"yeonji-9.jpg", "50% 50%", "", "height:52mm")}{cap(7, "열기를 식혀 준 물줄기")}</div>
    </div>
  </div></div>
  {folio(19, "Festival")}''')

page("v", "night c2", f'''
  {ph("images/pr-desk-1.jpg", "50% 40%", "x-bleedtop", "height:146mm")}
  <p class="x-cap" style="position:absolute;left:var(--mo);top:148mm"><b>FIG.08</b>본관 위로 떠오른 '인덕대학교 月下宴會'</p>
  <div class="x-frame" style="top:160mm">
    <div class="x-kick"><em style="color:#C9B07A">月下宴會</em><span>기획부 대표 행사</span></div>
    <h2 class="x-h" style="font-size:24pt;color:#fff">월하연회 — 기획부</h2>
    <div class="x-body x-cols" style="margin-top:4mm">
      <p class="ni">기획부가 준비한 월하연회는 어둠이 내려앉은 캠퍼스에서 펼쳐졌다. 본관 외벽에 '인덕대학교 月下宴會' 글자가 떠올랐고, 영상과 조명이 낯익은 캠퍼스를 전혀 다른 공간으로 바꿔 놓았다. 학우들은 하나둘 교정으로 모여들었다.</p>
      <p>교정 한편에는 푸드트럭이 줄지어 섰다. 닭강정, 츄러스, 핫도그를 파는 트럭마다 간판 불이 환하게 켜졌고, 그 앞으로 긴 줄이 이어졌다. 친구와 나란히 줄을 서서 메뉴를 고르고, 벤치에 둘러앉아 나눠 먹는 모습이 축제의 밤을 채웠다. 학과마다 준비한 주점도 학우들의 발걸음을 붙잡았다.</p>
    </div>
  </div>
  {folio(20, "Festival", True)}''')

page("r", "night c2", f'''
  {run("월하연회 — 기획부")}
  <div class="x-frame"><div class="x-vs">
    <div class="x-grow">{ph(IMG+"moon-3.jpg", "50% 50%")}{cap(9, "밤늦게까지 불을 밝힌 푸드트럭")}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3mm">
      <div>{ph(IMG+"moon-2.jpg", "50% 50%", "x-rel", "height:36mm")}{cap(10, "메뉴판 불빛 아래 줄")}</div>
      <div>{ph(IMG+"moon-4.jpg", "50% 50%", "x-rel", "height:36mm")}{cap(11, "츄러스 트럭 앞")}</div>
      <div>{ph(IMG+"moon-5.jpg", "50% 50%", "x-rel", "height:36mm")}{cap(12, "벤치에 둘러앉은 저녁")}</div>
    </div>
    <div class="x-two" style="align-items:end">
      <div class="x-pull" style="font-size:14pt">운동장의 함성과<br>달빛 아래의 웃음.</div>
      <div class="x-body"><p class="ni">운동장에서 함께 뛴 IDU ARENA와 달빛 아래 함께 웃은 월하연회는 학과와 학번을 넘어 인덕 공동체를 하나로 묶었다. 총학생회 언론부는 두 대표 행사의 현장을 모두 기록했다.</p></div>
    </div>
  </div></div>
  {folio(21, "Festival", True)}''')

opener_split(22, "v", "c2", IMG+"did-1.jpg", "50% 50%", "Festival", "No.04 — 축제·행사",
  "DID YOU TACO? 디지털산업디자인학과의 연지축제 주점", "학과 영문 약자 'DID'로 만든 이름, 워킹타코와 무알코올 칵테일로 채운 축제의 밤",
  '<div class="x-meta" style="grid-template-columns:1fr 1fr"><div>Date<b>2026.05</b></div><div>Read<b>1분</b></div></div>',
  "디지털산업디자인학과는 2026 연지축제에서 학과 영문명의 약자 'DID'를 활용한 'DID YOU TACO?' 주점을 운영했다. 학과 이름으로 만든 말장난 같은 간판부터 디자인 학과다운 재치가 묻어났다.",
  ["메뉴는 워킹타코와 타코프라이, 무알코올 칵테일 등으로 꾸렸다. 개성 있는 홍보물과 간판으로 학과만의 분위기를 담아냈고, 주점 앞을 지나던 학우들의 발걸음을 붙잡았다.",
   "학생들은 행사를 함께 준비하고 운영하며 협력과 소통을 경험했고, 학우들과 축제의 즐거움을 나누는 시간을 보냈다."],
  "학과 영문 약자로 만든 'DID YOU TACO?' 간판", "학과 이름 세 글자가, 축제의 간판이 되었다.")

# ---------------------------------------------------------------- PART 03
part(23, "r", "c3", "03", "학과 소식", "Department", [("운동장에 등장한 분홍 가면들, 메카트로닉스공학과 '메징어게임'", 24), ("OST를 듣고, 그림으로 맞히고, 웹툰만화과 전공 특화 MT", 26), ("마네킹 머리 위에 사탕을, 방송헤어미용예술학과 간식 이벤트", 28)], IMG+"meca-2.jpg", "50% 50%")

opener(24, "v", "c3", IMG+"meca-1.jpg", "50% 60%", "Department · 학과 소식", "Department", "No.05 — 학과 소식",
  "운동장에 등장한 분홍 가면들,<br>메카트로닉스공학과 '메징어게임'", "무궁화 꽃이 피었습니다부터 얼음땡까지, 추억의 놀이로 하나 된 신입생들",
  meta("2026.04.14", "2분", "학과 소식"),
  "4월 14일 밤 운동장에 분홍색 운영요원 복장과 가면이 등장했다. 메카트로닉스공학과가 신입생들이 함께 어울리며 추억을 쌓고, 학과 구성원 간 친목과 소통을 도모하기 위해 마련한 학과 체육대회 '메징어게임'이다.",
  ["행사는 영화 「오징어게임」을 콘셉트로 기획됐다. 어릴 적 누구나 한 번쯤 해 봤던 놀이를 체육대회 형식으로 다시 꾸렸다. '무궁화 꽃이 피었습니다', '얼음땡'처럼 익숙하면서도 경쟁과 재미를 함께 느낄 수 있는 게임이 이어지자 운동장은 금세 웃음소리로 가득 찼다."])

page("r", "c3", f'''
  {run("메카트로닉스공학과 메징어게임")}
  <div class="x-frame">
    <div class="x-g2" style="position:absolute;left:0;right:0;top:0">
      <div>{ph(IMG+"meca-2.jpg", "50% 50%", "", "height:54mm")}{cap(1, "술래를 피해 달리는 학생들")}</div>
      <div>{ph(IMG+"meca-3.jpg", "50% 50%", "", "height:54mm")}{cap(2, "노을 진 운동장에서 이어진 게임")}</div>
    </div>
    <div style="position:absolute;left:0;width:var(--col);top:72mm;bottom:0;display:flex;flex-direction:column">
      <div class="x-body"><h3 class="x-sub">구운 계란과 사이다</h3>
        <p class="ni">참가 학생들에게는 오징어게임의 분위기를 살린 구운 계란과 사이다가 간식으로 주어졌다. 각 게임에서 좋은 성적을 거둔 참가자에게는 스타벅스 상품권을 전달해 참여 열기를 더했다.</p>
        <p>이번 행사는 승패를 겨루는 데서 그치지 않고, 신입생들이 서로 교류하며 공동체의 유대감을 쌓는 계기가 됐다. 메카트로닉스공학과 학생회는 앞으로도 재학생들이 학교생활 속에서 소속감과 즐거움을 느낄 수 있도록 다양한 행사를 이어 갈 계획이다.</p></div>
      <div style="flex:1"></div>
      <div class="x-pull">어릴 적 놀이가 체육대회가 되자, 운동장은 금세 웃음소리로 가득 찼다.</div>
    </div>
    <div style="position:absolute;right:0;width:var(--col);top:72mm;bottom:0;display:flex;flex-direction:column">{ph(IMG+"meca-4.jpg", "50% 50%", "x-rel", "flex:1")}{cap(3, "운영요원 복장으로 잔디 위에 누운 참가자")}</div>
  </div>
  {folio(25, "Department")}''')

def dept_b(n, side, runlabel, sub, paras, pull, img, pos, cap_txt):
    """학과 기사 둘째 면 — 위: 판 폭 사진(118mm) · 아래: 소제목 + 두 단 본문, 맨 아래 인용."""
    body = "".join(f'<p{" class=ni" if k == 0 else ""}>{t}</p>' for k, t in enumerate(paras))
    page(side, "c3 deptb", f'''
  {run(runlabel)}
  <div class="x-frame" style="display:flex;flex-direction:column">
    {ph(img, pos, "x-rel", "height:146mm;flex:none")}
    {cap(1, cap_txt)}
    <h3 class="x-sub" style="margin-top:6mm">{sub}</h3>
    <div class="x-body x-cols" style="margin-top:2mm">{body}</div>
    <div style="flex:1"></div>
    <div class="x-pull">{pull}</div>
  </div>
  {folio(n, "Department")}''')

opener(26, "v", "c3", IMG+"webtoon-1b.jpg", "50% 45%", "Department · 학과 소식", "Department", "No.06 — 학과 소식",
  "OST를 듣고, 그림으로 맞히고,<br>웹툰만화과 전공 특화 MT", "애니메이션 음악 퀴즈와 화이트보드 드로잉 퀴즈로 선후배가 한 팀이 되다",
  meta("2026", "1분", "학과 소식"),
  "웹툰만화과는 재학생 간 유대감을 쌓고 학과 소속감을 높이기 위해 2026학년도 학과 MT를 열었다. 레크리에이션은 전공의 특성을 살려 꾸몄다.",
  ["첫 순서는 대중적인 애니메이션의 OST를 듣고 제목을 맞히는 음악 퀴즈였다. 음악이 흘러나오면 여기저기서 제목을 외치는 목소리가 겹쳤다."])

dept_b(27, "r", "웹툰만화과 전공 특화 MT", "화이트보드 위의 드로잉 퀴즈",
  ["이어진 드로잉 퀴즈에서는 조별로 화이트보드에 만화와 캐릭터를 그려 제시어를 맞혔다. 손끝에서 그림이 완성될 때마다 정답을 외치는 목소리가 이어졌다.",
   "선배와 후배가 한 팀이 되어 머리를 맞댄 이번 MT는 서로 활발하게 소통하고 화합하는 교류의 장이 됐다."],
  "선배와 후배가 한 팀이 되어, 그림으로 정답을 외쳤다.",
  IMG+"webtoon-1b.jpg", "50% 50%;object-fit:contain;background:#2a211a", "드로잉 퀴즈에서 조별로 그린 화이트보드")

opener(28, "v", "c3", IMG+"hair-1.jpg", "50% 42%", "Department · 학과 소식", "Department", "No.07 — 학과 소식",
  "마네킹 머리 위에 사탕을,<br>방송헤어미용예술학과 간식 이벤트", "전공 실습용 마네킹으로 만든 사탕 헤어스타일, 핫초코와 함께 전한 겨울 응원",
  meta("2026.11.24", "1분", "학과 소식"),
  "11월 24일 제2공학관 앞에 독특한 마네킹이 등장했다. 머리카락 대신 알록달록한 사탕으로 헤어스타일을 연출한 마네킹이다.",
  ["방송헤어미용예술학과 학생회가 학과의 전공 특성을 살려 기획한 간식 이벤트의 주인공이었다. 학생회는 헤어 전공 실습에 쓰는 마네킹에 사탕으로 머리를 꾸며 행사 홍보와 사탕 뽑기 이벤트의 메인 소품으로 활용했다."])

dept_b(29, "r", "방송헤어미용예술학과 간식 이벤트", "핫초코와 사탕 뽑기",
  ["학회비 납부자에게는 따뜻한 핫초코와 간식 꾸러미를 나눠 주고, 사탕 뽑기를 통해 CJ 상품권을 증정했다.",
   "헤어 전공의 상징인 마네킹과 사탕을 접목한 아이디어는 학생들에게 전공에 대한 친근함과 색다른 즐거움을 전했고, 학과 구성원 간 소통과 화합을 다지는 시간이 됐다."],
  "머리카락 대신 사탕으로, 전공의 상징이 겨울 응원이 되다.",
  IMG+"hair-2.jpg", "50% 55%", "간식 꾸러미를 준비하는 방송헤어미용예술학과 학생회")

# ---------------------------------------------------------------- PART 04
part(30, "v", "c4", "04", "봉사·나눔", "Volunteer", [("고구마밭에서 배운 땀의 가치, 2026학년도 농촌일손돕기", 31)], IMG+"farm-6.jpg", "50% 40%")

opener(31, "r", "c4", IMG+"farm-1.jpg", "50% 55%", "Volunteer · 봉사·나눔", "Volunteer", "No.08 — 봉사·나눔",
  "고구마밭에서 배운 땀의 가치,<br>2026학년도 농촌일손돕기", "양주시 남면 구암리에서 보낸 1박 2일, 수확부터 헤어컷 봉사까지",
  meta("2026.10.08–09", "3분", "봉사·나눔"),
  "10월 8일부터 9일까지 1박 2일 동안 인덕대학교 학생들이 경기도 양주시 남면 구암리를 찾았다. 2026학년도 농촌일손돕기다. 재학생 36명과 인솔자 6명, 모두 42명이 함께했다.",
  ["농촌일손돕기는 대학의 건학이념인 봉사정신을 실천하고, 봉사와 협동, 자립의 정신을 기르기 위한 활동이다. 학생들은 농촌 지역사회의 어려움을 가까이에서 이해하고 노동의 참된 가치를 몸으로 배웠다.",
   "국제교류원의 추천으로 외국인 유학생 7명도 함께해 한국 농촌을 직접 경험했다."])

page("v", "c4", f'''
  {run("2026학년도 농촌일손돕기")}
  <div class="x-frame">
    <div style="position:absolute;left:0;top:0;width:86mm;height:134mm;display:flex;flex-direction:column">{ph(IMG+"farm-2.jpg", "40% 50%", "x-rel", "flex:1")}{cap(1, "직접 캐낸 고구마를 들어 보이는 학생")}</div>
    <div style="position:absolute;right:0;top:0;width:56mm;height:134mm;display:flex;flex-direction:column;gap:1.6mm">
      {ph(IMG+"farm-5.jpg", "50% 40%", "x-rel", "flex:1")}{cap(2, "고추밭 수확")}
      {ph(IMG+"farm-3.jpg", "50% 50%", "x-rel", "flex:1")}{cap(3, "화훼농원 분갈이")}
      {ph(IMG+"farm-4.jpg", "50% 50%", "x-rel", "flex:1")}{cap(4, "마을회관 헤어컷 봉사")}
    </div>
    <div class="x-two" style="position:absolute;left:0;right:0;top:144mm;bottom:0">
      <div class="x-body"><h3 class="x-sub">밭에서, 농원에서, 마을회관에서</h3>
        <p class="ni">학생들은 고구마와 고추를 수확하고, 화훼농원에서 분갈이를 도왔다. 비닐하우스 지붕을 철거하고 정리하는 일, 농약병과 폐비닐을 수거하는 일, 마을회관을 청소하는 일까지 농가의 요청에 따라 손을 보탰다.</p>
        <p>방송헤어미용예술학과의 추천으로 참여한 학생 4명은 마을 어르신들의 머리를 자르고 염색하는 헤어 봉사를 펼쳤다.</p></div>
      <div class="x-body"><h3 class="x-sub">"내년에도 함께하고 싶다"</h3>
        <p class="ni">참여한 학생들은 처음부터 끝까지 열정적이고 성실하게 봉사에 임했다. 마을 주민들은 내년에도 학생들과 함께하고 싶다는 마음을 전했다. 참가자에게는 사전교육을 포함해 총 14시간의 봉사활동 시간이 인정됐다.</p>
        <div class="x-pull" style="margin-top:4mm">밭에서 흘린 땀이, 마을의 내년 약속이 되었다.</div></div>
    </div>
  </div>
  {folio(32, "Volunteer")}''')

# ---------------------------------------------------------------- 29 오브젝트 인덱스
objs = [("01", "대형 배구공", "IDU ARENA의 주인공", "p.16", "articles/cover-2026-ball.png", "contain"),
        ("02", "분홍 가면", "메징어게임 운영요원", "p.24", "index/obj-02-mask.jpg", "cover"),
        ("03", "사탕 마네킹", "방송헤어미용예술학과", "p.28", "index/obj-03-candy.jpg", "cover"),
        ("04", "고구마", "양주 구암리의 수확", "p.31", "index/obj-04-potato.jpg", "cover"),
        ("05", "DID YOU TACO? 간판", "디지털산업디자인학과 주점", "p.22", "index/obj-05-taco.jpg", "cover"),
        ("06", "화이트보드", "웹툰만화과 드로잉 퀴즈", "p.26", "index/obj-06-board.jpg", "cover"),
        ("07", "츄러스 트럭", "월하연회의 불빛", "p.20", "index/obj-07-churros.jpg", "cover"),
        ("08", "'인덕대학교' 잔디", "입학식의 운동장", "p.09", "index/obj-08-turf.jpg", "cover")]
cells = "".join(f'<div class="oi"><div class="oi-img"><img src="images/{src}" style="object-fit:{fit}" alt=""></div><div class="oi-no">No.{no}</div><div class="oi-t">{t}</div><div class="oi-s">{sub} — {pg}</div></div>' for no, t, sub, pg, src, fit in objs)
page("r", "objidx c1", f'''
  {run("Object Index")}
  <div class="x-frame">
    <div class="bigit2">Object<br>Index</div>
    <div class="oi-head"><h1 class="x-h" style="font-size:18pt;margin-top:0">2026 오브젝트 인덱스</h1><p>한 해를 기억하게 하는 여덟 개의 사물. 기사 속 사진에서 하나씩 오려 내 표본처럼 늘어놓았습니다.</p></div>
    <div class="oi-grid">{cells}</div>
  </div>
  {folio(33, "Object Index")}''')

# ---------------------------------------------------------------- 30 언론부
fld = [("../pr-sports-festival.jpg", "2026 Sports Festival"), ("../pr-vision-camp.jpg", "2026 IDU비전캠프"), ("../pr-council-trip.jpg", "&nbsp;"), ("../pr-year-end.jpg", "&nbsp;")]
page("v", "press c1", f'''
  {run("The Press Room")}
  <div class="x-frame">
    <div class="bigit2">The Press<br>Room</div>
    <h1 class="x-h" style="font-size:20pt;margin-top:3mm">우리는, 학교의 순간을 기록합니다.</h1>
    <div class="pill" style="position:absolute;left:0;right:0;top:62mm">
      <div><em>Record</em><b>기록하는 사람들</b><p>대동제, 체육대회, 새내기 배움터, 졸업식까지 교내 행사와 총학생회 사업을 현장에서 사진·영상·글로 기록합니다.</p></div>
      <div><em>Connect</em><b>잇는 사람들</b><p>네 개의 데스크가 학우와 학생자치기구를 연결합니다.</p></div>
      <div><em>Keep</em><b>남기는 사람들</b><p>한 해의 모든 기록을 연말 잡지 한 권으로 완성해 남깁니다.</p></div>
    </div>
    <div class="desk" style="position:absolute;left:0;right:0;top:100mm"><div>PHOTO</div><div>VIDEO</div><div>CONTENT</div><div>COMMUNICATION</div></div>
    <div style="position:absolute;left:0;right:0;top:114mm">
      <div class="x-sec"><em>Outtakes</em><span>기사 밖의 장면들</span></div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:2.4mm">{"".join(f'<div>{ph(IMG+s, "50% 50%", "x-rel", "height:42mm")}<p class="x-cap" style="font-family:var(--mono);font-size:5.4pt">{t}</p></div>' for s, t in fld)}</div>
    </div>
    <div class="staff" style="position:absolute;left:0;right:0;bottom:0">
      <div><span>Head · 부장</span><b>김영빈</b><i>게임&amp;VR콘텐츠디자인학과</i></div>
      <div><span>Deputy · 차장</span><b>방현식</b><i>방송영상미디어학과</i></div>
    </div>
  </div>
  {folio(34, "The Press Room")}''')

# ---------------------------------------------------------------- 31 판권
page("r", "colo c1", f'''
  {run("Colophon")}
  <div class="x-frame">
    <div class="colo-ty">Thank you.</div>
    {ph("images/pr-council-meeting.jpg", "50% 50%", "", "left:0;right:0;top:22mm;height:96mm")}
    <p class="x-cap" style="position:absolute;left:0;top:120mm">2026 총학생회 — 한 해의 기록은 이렇게 함께 모인 자리에서 시작됐다.</p>
    <div class="colo-l">
      <div style="font-weight:900;font-size:20pt;letter-spacing:-.04em">INDUK PRESS</div>
      <div style="font-family:var(--mono);font-size:5.8pt;letter-spacing:.06em;color:var(--sub);margin:1mm 0 4mm;text-transform:uppercase">2026 연말호 · Vol. 2026</div>
      <p class="note">이 책에 실린 글과 사진의 저작권은 인덕대학교 총학생회 언론부와 각 제공처에 있습니다. 무단 전재와 복제를 금합니다. 비매품.</p>
      <img src="assets/induk-logo.svg" style="height:9mm;width:auto;margin-top:6mm" alt="인덕대학교">
    </div>
    <dl class="colo-r">
      <div><dt>발행일</dt><dd>2026. 12. 30</dd></div>
      <div><dt>발행처</dt><dd>인덕대학교 총학생회 언론부</dd></div>
      <div><dt>부장</dt><dd>김영빈 (게임&amp;VR콘텐츠디자인학과)</dd></div>
      <div><dt>차장</dt><dd>방현식 (방송영상미디어학과)</dd></div>
      <div><dt>사진</dt><dd>총학생회 언론부, 각 학과 학생회, 인덕대학교 학생지원팀 · 뒤표지 캠퍼스 전경 한국대학신문</dd></div>
      <div><dt>수록</dt><dd>기사 8편</dd></div>
      <div><dt>판형</dt><dd>B5 (182 × 257mm) · 36쪽</dd></div>
      <div><dt>주소</dt><dd>서울특별시 노원구 초안산로 12</dd></div>
    </dl>
  </div>
  {folio(35, "Colophon")}''')

# ---------------------------------------------------------------- 34 뒤표지
page("v", "backx bk2", f'''
  <svg class="bk2-mast" viewBox="0 0 162 26" preserveAspectRatio="none"><text x="0" y="23.2" textLength="162" lengthAdjust="spacingAndGlyphs">INDUK PRESS</text></svg>
  <div class="bk2-q">우리가 함께한 순간들,<br>한 권의 기록이 되다.</div>
  <div class="bk2-en">We keep the moments.</div>
  <figure class="bk2-plate"><img src="images/campus-autumn.jpg" alt=""></figure>
  <div class="bk2-cap">인덕대학교 캠퍼스 전경 — 우리가 한 해를 보낸 곳</div>
  <div class="bk2-bot"><img src="assets/induk-logo-white.svg" alt="인덕대학교"><span>인덕대학교 총학생회 언론부<br>2026 연말호 · Vol.26</span><div class="cvx-code bk2-code"><div class="t"><b>비매품</b><span>Vol.26</span></div><svg class="cvx-bars" viewBox="0 0 39.90 11" preserveAspectRatio="none"><rect x="0.00" y="0" width="0.42" height="11"/><rect x="0.84" y="0" width="0.42" height="11"/><rect x="1.68" y="0" width="0.42" height="11"/><rect x="3.36" y="0" width="0.42" height="11"/><rect x="4.20" y="0" width="1.26" height="11"/><rect x="5.88" y="0" width="0.42" height="11"/><rect x="7.56" y="0" width="0.42" height="11"/><rect x="9.24" y="0" width="0.42" height="11"/><rect x="10.08" y="0" width="0.42" height="11"/><rect x="10.92" y="0" width="0.42" height="11"/><rect x="11.76" y="0" width="1.26" height="11"/><rect x="14.28" y="0" width="0.84" height="11"/><rect x="15.54" y="0" width="0.42" height="11"/><rect x="16.38" y="0" width="0.84" height="11"/><rect x="17.64" y="0" width="0.42" height="11"/><rect x="18.48" y="0" width="1.26" height="11"/><rect x="20.58" y="0" width="0.84" height="11"/><rect x="22.68" y="0" width="1.26" height="11"/><rect x="24.36" y="0" width="0.42" height="11"/><rect x="25.62" y="0" width="0.42" height="11"/><rect x="27.30" y="0" width="1.26" height="11"/><rect x="28.98" y="0" width="0.42" height="11"/><rect x="29.82" y="0" width="0.42" height="11"/><rect x="30.66" y="0" width="0.42" height="11"/><rect x="31.50" y="0" width="1.26" height="11"/><rect x="33.18" y="0" width="0.84" height="11"/><rect x="34.44" y="0" width="0.84" height="11"/><rect x="35.70" y="0" width="1.26" height="11"/><rect x="37.38" y="0" width="1.26" height="11"/><rect x="39.06" y="0" width="0.42" height="11"/></svg><div class="n">2026 · 1220</div></div></div>''')

assert len(P) == 35, len(P)
P = [x.replace('src="images/', 'src="images/print/') for x in P]

JS_FIT = r"""
    // 기사 첫 면: 본문 길이에 맞춰 위 사진 높이를 조절해 글이 아래 여백선에 닿게 한다.
    // root 안의 .pg.op 들이 화면(또는 측정용 영역)에 붙어 있을 때 호출한다.
    fit: function (root) {
        var mm = 96 / 25.4;
        (root || document).querySelectorAll(".pg.op").forEach(function (pg) {
            var f = pg.querySelector(".op-f");
            if (!f) return;
            var last = f.lastElementChild;
            var content = (last.getBoundingClientRect().bottom - f.getBoundingClientRect().top) / mm;
            var scale = f.getBoundingClientRect().height / (f.offsetHeight || 1) || 1;
            content = content / scale;
            var ph = Math.max(96, Math.min(168, 257 - 24 - 7 - content - 1));
            pg.style.setProperty("--ph", ph.toFixed(1) + "mm");
        });
    }"""

out = "/* 자동 생성 파일 — print/build_pages.py 로 다시 만들 수 있습니다.\n   INDUK PRESS 2026 연말호 편집본 2~36쪽 (B5). 이미지 경로는 H2 폴더 기준. */\n"
out += "window.PRESS_BOOK_EDITION = {\n    size: \"B5\",\n    firstPage: 2,\n"
out += "    articlePages: " + json.dumps({"entrance-ceremony-2026": 9, "president-inauguration-2026": 11, "yeonji-festival-2026": 16, "did-you-taco-2026": 22, "mechatronics-squid-game-2026": 24, "webtoon-mt-2026": 26, "hair-candy-event-2026": 28, "farm-volunteer-2026": 31}) + ",\n"
out += "    pages: " + json.dumps(P, ensure_ascii=False, indent=0).replace("\n", "\n    ") + ","
out += JS_FIT + "\n};\n"
here = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(here, "pages.js"), "w", encoding="utf-8").write(out)
print("pages:", len(P))
