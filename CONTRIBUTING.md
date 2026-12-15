# 一起優化 Bike fitting 工作台

謝謝你願意幫忙！

## 架構

- 整個 App 就是根目錄的 `index.html`（HTML＋CSS＋JS 都在同一個檔案），沒有建置步驟。
- `i18n.js` 是英文／日文翻譯（key 為繁中原文，值為 [英文, 日文]），新增介面文字時請一併補上翻譯。
- `mp/` 是 MediaPipe Pose 的模型與 wasm（自行託管），一般不需要修改。
- 資料只存在使用者瀏覽器的 localStorage，不上傳任何伺服器。

## 本機測試

```bash
git clone https://github.com/arda1026/bikefit.git
cd bikefit
python3 -m http.server 8000
# 用 Chrome 或 Edge 開啟 http://localhost:8000/
```

攝影機與藍牙需要 `localhost` 或 https 才能使用。

量測與建議邏輯有回歸測試（需要 Node.js，不用安裝套件）：

```bash
node tests/regression.cjs
```

修改 `recommend()`、分圈或量測相關程式後請先跑過。

## 回報問題

- 有 GitHub 帳號：開一個 Issue（有範本）。
- 沒有帳號：網頁右上角「意見回饋」。
- 請不要在公開的地方貼上姓名、身高體重等個人資料。

## 送出修改（Pull Request）

1. Fork 這個 repo，開一個分支修改 `index.html`。
2. 說明改了什麼、為什麼，量測或建議邏輯的修改請附上依據（研究文獻或實測數據）。
3. 確認瀏覽器 Console 沒有錯誤，攝影機分析、影片分析、Fit 報告都還能正常使用。
4. 開 Pull Request 到 `main`，維護者審核後合併，合併後網站會自動更新。

送出 Pull Request 即表示你同意你的貢獻以本專案的 GPL-3.0 授權釋出。

建議範圍的調整會影響使用者的調車結果，請特別小心並附上來源。
