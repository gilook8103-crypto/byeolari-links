# 별아리 | 별거 아닌 리뷰 — 쿠팡파트너스 추천템 모아보기

김국환 님의 AI 쇼핑 숏츠 채널 **'별아리 | 별거 아닌 리뷰'**의 쿠팡파트너스 링크 모아보기 페이지입니다.
GitHub Pages로 배포되는 정적 사이트이며, 빌드 과정 없이 `data/products.json`만 고치면 내용이 바로 반영됩니다.

- 공개 주소: https://gilook8103-crypto.github.io/byeolari-links/
- 저장소: https://github.com/gilook8103-crypto/byeolari-links

## 폴더 구조

```
byeolari-links/
├── index.html              # 페이지 골격(제목, 공정위 안내 문구, 검색창·필터·정렬·목록 영역)
├── assets/
│   ├── styles.css          # 크림 톤 모바일 우선 스타일 (390px 기준, 데스크톱 2열)
│   ├── app.js              # 상품 렌더링, 검색·카테고리 필터·정렬, 딥링크 처리
│   ├── favicon.svg
│   └── og-cover.png        # 링크 공유용 미리보기 이미지 (1200x630)
├── data/
│   └── products.json       # ★ 상품 목록 (이 파일만 수정하면 됩니다)
├── .nojekyll               # GitHub Pages에서 Jekyll 처리 생략
└── README.md
```

## 11번 상품부터 추가하는 방법

`data/products.json`의 `products` 배열 **맨 끝에** 아래 형식의 객체 하나를 추가하고 커밋·푸시하면 끝입니다.
카테고리 필터 칩은 목록에 나오는 순서대로 자동으로 만들어지고, 정렬(`최신순`/`번호순`)도 `id` 숫자를 기준으로 하므로 다른 파일은 고칠 필요가 없습니다.

```json
{
  "id": 11,
  "name": "상품명 그대로",
  "category": "겨울·생활",
  "reason": "한 줄 추천 이유",
  "coupangUrl": "https://link.coupang.com/a/XXXXXXXXXX",
  "thumbnailUrl": "https://i.ytimg.com/vi/영상ID/hqdefault.jpg",
  "youtubeUrl": "https://youtube.com/shorts/영상ID"
}
```

주의할 점:

- `id`는 지금까지의 최대 번호 다음 숫자를 씁니다. (10 다음은 11)
- URL은 대소문자까지 정확히 적어 주세요. 쿠팡 링크의 `l`/`I`, `O`/`0`은 특히 헷갈리기 쉽습니다.
- **고정 가격은 넣지 않습니다.** 가격·재고·배송 정보는 쿠팡 상품 페이지에서 확인하도록 안내하고 있습니다.
- `category`는 기존 값과 똑같이 적으면 기존 칩에 합쳐지고, 새 값을 적으면 칩이 하나 새로 생깁니다.
- 새 상품을 넣은 뒤에는 `python3 -m json.tool data/products.json > /dev/null`로 JSON 문법을 한 번 확인하면 안전합니다.
- `thumbnailUrl`과 `youtubeUrl`의 영상 ID는 서로 같아야 합니다. 썸네일을 불러오지 못하면 카드에 "이미지 준비 중" 대체 이미지가 대신 표시됩니다.
- 쇼츠 영상을 아직 올리지 않았다면 `youtubeUrl`을 빈 문자열 `""`로 두세요. 카드는 그대로 표시되고 `쇼츠 영상 보기` 버튼만 숨겨집니다. 영상을 올린 뒤 주소를 채우면 버튼이 다시 나타납니다.

## 페이지 기능

- **번호 검색**: 검색창에 `3`, `3번`, `#3`처럼 입력하면 바로 3번 상품만 표시하고 강조합니다.
- **텍스트 검색**: 상품명·카테고리·추천 이유에서 검색합니다. (예: `핫팩`, `겨울`, `청소`)
- **카테고리 필터 칩**: `전체` + 데이터에 있는 카테고리 자동 생성.
- **정렬 토글**: `최신순(큰 번호부터)`가 기본값, `번호순(1번부터)`로 전환 가능(선택은 브라우저에 기억됨).
- **딥링크**:
  - `?q=3` — 3번 상품 검색 결과로 바로 열기
  - `?q=핫팩` — 텍스트 검색으로 열기
  - `?cat=겨울·생활` — 카테고리 필터로 열기
  - `?sort=asc` — 번호순으로 열기
  - `#3` 또는 `#item-3` — 페이지를 열자마자 3번 카드로 이동해 강조 표시
  - 조합 예: `https://gilook8103-crypto.github.io/byeolari-links/?q=3#3`
- **접근성**: 시맨틱 HTML, 스크린리더용 라벨·alt, 키보드 포커스 표시, `aria-pressed` 상태, 결과 변경 안내(라이브 리전), 모션 최소화 설정(`prefers-reduced-motion`) 대응.

## 공정위/쿠팡파트너스 안내 문구

페이지 상단과 하단에 아래 문구가 표시됩니다.

> 이 페이지는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.

쿠팡 링크는 모두 `rel="noopener noreferrer sponsored"`와 새 창(`target="_blank"`)으로 열립니다.

## 로컬에서 열어 보기

`data/products.json`을 `fetch`로 읽기 때문에 파일을 더블클릭(`file://`)하면 목록이 나오지 않습니다.
폴더에서 간단한 로컬 서버를 띄워 확인하세요.

```bash
cd byeolari-links
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

## 배포

GitHub 저장소 `gilook8103-crypto/byeolari-links`의 `main` 브랜치에 푸시하면 GitHub Pages
(`https://gilook8103-crypto.github.io/byeolari-links/`)에 그대로 반영됩니다.
