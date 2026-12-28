# 배포 (GitHub Pages)

1. 저장소 `Settings → Pages`
2. Source: `Deploy from a branch`
3. Branch: `main`, 폴더 `/(root)` 선택 후 `Save`
4. 몇 분 뒤 https://jiye1211.github.io/photo-booth/ 접속

`main`에 반영하면 같은 주소에 다시 배포됩니다. 폰에서는 새로고침이 필요합니다.

- `index.html`은 `app.js`, `assets/` 폴더와 함께 올려야 합니다.
- `app.js`를 고치면 `index.html`의 `app.js?v=숫자`를 올려야 이전 파일이 남지 않습니다.
- 주소가 바뀌면 `index.html`의 `og:url`, `og:image`와 `404.html`의 `/photo-booth/` 경로를 고칩니다.
- 카카오톡은 공유 미리보기를 저장해 두므로, 이미지를 바꾸면 카카오 디벨로퍼스의 OG 캐시 초기화가 필요할 수 있습니다.
