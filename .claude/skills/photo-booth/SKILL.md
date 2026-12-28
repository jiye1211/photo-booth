---
name: photo-booth
description: Photo Booth 네컷 웹페이지(index.html)를 수정하거나 기능을 추가할 때 사용
---

# zip.ongi photo booth 수정 지침

## 구조

- `index.html`에 HTML과 CSS, `app.js`에 JS. 이미지와 글꼴은 `assets/`.
- `app.js`를 고치면 `index.html`의 `app.js?v=숫자`를 올린다.
- 화면 섹션: `s-start`, `s-layout`, `s-method`(방법), `s-shoot`(`.ready`이면 촬영 준비), `s-pick`, `s-edit`, `s-out`
- 주요 상수: `LAYOUT`, `GROUPS`(프레임 묶음), `INK`, `SAY`(프레임 문구), `FX`(얼굴 효과), `FILTERS`, `PROPS`, `WORDS`
- 주요 함수: `swap`(화면 전환), `startCam`, `preview`, `detect`, `soften`(보정), `wear`(효과), `ink2`(물결선), `shoot`, `phoneFallback`, `frameArt`, `render`, `frameThumbs`, `fisheye`, `addSticker`

## 규칙

- UI 문구는 한국어. h2는 고운바탕, 나머지는 Pretendard.
- 외부 CDN 없이 저장소 안의 파일만 사용.
- 얼굴 효과는 집 로고처럼 굵은 크림색 물결선으로 그린다. 좌표 기준은 눈 (420,408)(540,408), 코끝 (480,462).
- 얼굴 찾기에 실패해도 촬영은 계속되어야 한다. 도구는 `ENGINES` 순서로 바꿔 가며 시도한다.
- 폰은 세로 카메라(720×1280)로도 시험한다. 주소 끝에 `#debug`를 붙이면 얼굴 인식 상태가 보인다.
- CSP 때문에 HTML 안의 스크립트와 외부 주소는 막힌다. 바꿀 때는 `docs/security.md`를 확인한다.
- 프레임에 어색한 한글 문구와 주황빛 번짐은 넣지 않는다.
- 글꼴은 상업적 사용이 가능한 것만 쓰고 `assets/licenses/`에 라이선스를 함께 둔다.
- 꾸미기 화면은 모바일에서 스크롤 없이 쓸 수 있게 탭 구성 유지.
- 디자인 변경은 초안을 먼저 보여주고, 적용 요청을 받은 뒤 반영.

## 확인

- 360×640, 390×844, PC 가로 화면에서 전체 흐름과 콘솔 오류 확인
- 카메라는 `https` 또는 localhost에서 확인
