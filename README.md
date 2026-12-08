# 部落格圖片工作室

一個用來製作 Facebook 與 LINE 部落格社群圖片的瀏覽器工具。可以輸入標題與內文、選擇人物、上傳透明 PNG 附加物件，並調整圖層後下載成品。

## 功能

- Facebook 圖片：1200 × 630
- LINE 圖片：600 × 600
- 11 個預設人物可選擇
- 人物位置、大小與左右反轉
- 上傳透明背景 PNG 附加圖片
- 附加圖片位置、大小、顯示／隱藏與左右反轉
- 預覽圖下方切換目前移動對象
- 標題與內文間距調整
- PNG 圖片下載

## 文字規格

- 字體：思源黑體（Noto Sans TC）
- Facebook：標題 65px、內文 60px
- LINE：標題 47px、內文 45px
- 標題色：`#386b00`
- 內文色：`#427ba3`

## 本機使用

```bash
npm install
npm run dev
```

若直接雙擊根目錄的 `index.html`，也可以使用已建置的版本。

## 建置

```bash
npm run build
```

## 素材結構

```text
images/
├── bg.png
└── character/
    ├── p01.png
    └── ...
```

附加圖片必須是包含透明背景的 PNG 圖片。

## GitHub 發布建議

本專案預計放在 `jonsonjin/dev` repository 的 `blog-image-studio/` 子資料夾，避免影響 repository 內的其他內容。發布到 GitHub Pages 時，建議使用 GitHub Actions 從此子資料夾執行建置，再部署 `dist/`。
