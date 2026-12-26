---
name: photo-booth
description: Photo Booth 네컷 웹페이지(index.html)를 수정하거나 기능을 추가할 때 사용
---

# Photo Booth 수정 지침

## 구조

- `index.html` 하나에 HTML, CSS, JS, 이미지와 글꼴(base64)이 모두 있음. 긴 base64 줄은 통째로 출력하지 말고 검색으로 필요한 부분만 읽기.
- 화면 섹션: `s-start`, `s-layout`, `s-method`, `s-shoot`, `s-pick`, `s-edit`, `s-out`
- 주요 상수: `LAYOUT`, `FRAMES`, `FILTERS`, `PROPS`, `WORDS`, `DEPTH`
- 주요 함수: `walk`(화면 전환), `startCam`, `shoot`, `phoneFallback`, `render`, `fisheye`, `addSticker`

## 규칙

- UI 문구는 영어. h1·h2는 Great Vibes, 나머지는 Noto Sans.
- 외부 CDN 없이 파일 하나로 동작하게 유지.
- 꾸미기 화면은 모바일에서 스크롤 없이 쓸 수 있게 탭 구성 유지.

## 확인

- 360×640, 400×780 화면에서 전체 흐름과 콘솔 오류 확인
- 카메라는 `https` 또는 localhost에서 확인
