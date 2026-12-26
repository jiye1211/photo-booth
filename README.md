# Photo Booth

접속 주소: https://jiye1211.github.io/photo-booth/ (GitHub Pages 설정 후 열림)

크리스마스 테마의 네컷 포토부스 웹페이지입니다. `index.html` 파일 하나로 동작합니다.

## 사용 순서

1. 시작 화면에서 입장
2. 프레임 형태 선택: 세로 4장 또는 2×2
3. 자동 촬영(3·5·8초) 또는 사진 불러오기(4~8장)
4. 사진 4장 고르기
5. 프레임, 필터, 볼록렌즈, 스티커, 글자로 꾸미기
6. 저장 또는 인쇄

## 실행

- 화면 안 카메라는 `https` 주소에서 켜집니다. GitHub Pages 등에 올려서 여세요.
- 파일로 직접 열어 카메라가 막히면 폰 카메라 앱으로 한 장씩 찍거나 사진을 불러올 수 있습니다. 이때 타이머는 적용되지 않습니다.

## 구성

- HTML, CSS, JavaScript (Canvas)
- 배경 이미지와 글꼴(Great Vibes, Noto Sans)은 `index.html` 안에 포함

## 확인한 것

- PC에서 5초 자동 촬영 동작
- 모바일 `https` 환경의 자동 촬영은 아직 확인 전

## 다음에 할 일 (검토 중)

- 전면·후면 카메라 전환 버튼
- 스티커를 손가락으로 크기 조절·회전

## 문서

- [기능 설명](docs/features.md)
- [개발 기록](docs/history.md)
- [배포 방법](docs/deploy.md)
- [수정 작업용 스킬](.claude/skills/photo-booth/SKILL.md)
