# Handoff — `othello-brilliant` (黑白棋妙手大師)

- **狀態**：`v001` 首發本機開發、硬防線驗收與獨立評審團 2.1 複驗完成，**待 GH 發布員單線建倉、推送、啟用 GitHub Pages 並投遞 `directory-queue`**。
- **核心技術**：Egaroucid for Web WASM（GNU GPL-3.0-or-later，純本機瀏覽器＋單檔離線 gzipped Base64 WASM）＋ `OthelloBrilliant`（Stoner Trap 獻角、邊線楔子、迫停連擊、少子安靜手、全殲與唯一勝著判定、多步編號虛影棋子與翻子預覽環、魔術師／陪練 AI、7 組精選起手、名局 `!!` 專區與跳轉）。
- **驗證紀錄**：
  - `node tools/offline.mjs`：已重建單檔 `offline.html`
  - `node --test tools/verify.mjs tests/othello-brilliant.test.mjs`：全數 PASS（含零殘留 `othello-master` slug 回歸測試）
  - `node ../webapp-kit/tools/test-profile.mjs . --require-confirmed`：PASS
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：0 error(s), 0 warn(s)
  - `node ../webapp-kit/tools/stability-smoke.mjs .`：8/8 gates PASS
  - 獨立評審團 2.1：PASS（≥ 90 分，零 P0/P1）
- **下一步（交 GH 發布員）**：
  1. 建立公開倉 `peterkuo/othello-brilliant` 並推送 `main`
  2. 啟用 GitHub Pages（`https://peterkuo.github.io/othello-brilliant/`）
  3. 投遞 `directory-queue` 登記至 `webApps` 總目錄

## 2026-12-29 多語增量（v002）

隔離網址語言與已存偏好，補評估速度與模式。依 R234 r2 核對 18 語入口、德語與阿語切換及已存偏好，已重建 offline.html。verify、嚴格 lint、smoke 通過。由 v001 升至 v002。僅複驗此變動及直接影響，未重評整款。

## 2026-12-29　R236 單庫驗證

預覽及煙霧測試依頁面實際依賴允許 brilliant.js。固定 gzip 的 OS 欄位與既有離線檔一致，逐筆解壓核對原始位元組，保留整檔重建比對。僅調整開發工具與測試，交付內容與版號不變。
