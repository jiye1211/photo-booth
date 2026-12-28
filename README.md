# zip.ongi photo booth

접속 주소: https://jiye1211.github.io/photo-booth/

노을 바다를 배경으로 한 네컷 포토부스 웹페이지입니다.

## 사용 순서

1. 첫 화면에서 `시작하기`
2. 형태 선택: 세로 4장 또는 2×2
3. 카메라 촬영(얼굴 효과·보정, 3·5·8초, `바로 찍기` 가능) 또는 사진 불러오기(4~8장)
4. 사진 4장 고르기
5. 프레임, 필터, 볼록렌즈, 스티커, 글자로 꾸미기
6. 저장 또는 4×6 인쇄

## 실행

- 화면 안 카메라는 `https` 주소(또는 localhost)에서 켜집니다.
- 카메라를 쓸 수 없으면 폰 카메라 앱으로 한 장씩 찍거나 사진을 불러옵니다. 이때 타이머와 얼굴 효과는 적용되지 않습니다.
- 사진과 얼굴 위치는 서버로 보내지 않고 기기 안에서만 처리합니다.

## 구성

- `index.html` 화면과 스타일, `app.js` 동작(Canvas)
- `404.html` 없는 주소로 들어왔을 때 화면
- `assets/` 배경, 집 로고, 파비콘, 공유 이미지, 글꼴
- `assets/face/` 얼굴 위치를 찾는 MediaPipe Face Detection (Apache 2.0), `backup/`은 안 되는 기기용 예비 도구 face-api (MIT)
- `assets/licenses/` 글꼴(SIL OFL 1.1)과 MediaPipe 라이선스

## 글꼴

Instrument Serif, Pinyon Script, Gowun Batang, Pretendard, Bodoni Moda, Shrikhand, Boldonse, Unbounded, Climate Crisis, x10y12pxDenkiChipHangul

## 확인한 것

- PC에서 5초 자동 촬영 (이전 버전, 사용자 확인)
- 가상 카메라로 휴대폰(390×844, 360×640)·PC(1440×900) 크기 전체 흐름
- 실제 휴대폰의 자동 촬영, 얼굴 효과의 움직임 속도는 아직 확인 전

## 다음에 할 일 (검토 중)

- 전면·후면 카메라 전환
- 스티커를 손가락으로 크기 조절·회전
- 스티커·문구를 새해 분위기로 교체

## 문서

- [기능 설명](docs/features.md)
- [개발 기록](docs/history.md)
- [배포 방법](docs/deploy.md)
- [보안 점검표](docs/security.md)
- [수정 작업용 스킬](.claude/skills/photo-booth/SKILL.md)
