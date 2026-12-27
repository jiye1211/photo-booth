---
name: photo-booth
description: Photo Booth 네컷 웹페이지(index.html)를 수정하거나 기능을 추가할 때 사용
---

# zip.ongi photo booth 수정 지침

## 구조

- `index.html`에 HTML, CSS, JS. 이미지와 글꼴은 `assets/`.
- 화면 섹션: `s-start`, `s-layout`, `s-method`(방법·타이머), `s-shoot`, `s-pick`, `s-edit`, `s-out`
- 주요 상수: `LAYOUT`, `FRAMES`, `INK`, `FILTERS`, `PROPS`, `WORDS`
- 주요 함수: `swap`(화면 전환), `step`, `startCam`, `shoot`, `phoneFallback`, `frameArt`, `render`, `frameThumbs`, `fisheye`, `addSticker`

## 규칙

- UI 문구는 한국어. h2는 고운바탕, 나머지는 Pretendard.
- 외부 CDN 없이 저장소 안의 파일만 사용.
- 글꼴은 상업적 사용이 가능한 것만 쓰고 `assets/licenses/`에 라이선스를 함께 둔다.
- 꾸미기 화면은 모바일에서 스크롤 없이 쓸 수 있게 탭 구성 유지.
- 디자인 변경은 초안을 먼저 보여주고, 적용 요청을 받은 뒤 반영.

## 확인

- 360×640, 390×844, PC 가로 화면에서 전체 흐름과 콘솔 오류 확인
- 카메라는 `https` 또는 localhost에서 확인
