# Othello Brilliant (`othello-brilliant`) — Project Knowledge

## 🎯 願景、憲法與真人原話（神聖不可動）
- 真人需求（2026-12-28）：「把西洋棋／象棋／將棋／圍棋妙手大師的體驗延伸到黑白棋（Othello）——介面按鈕與黑白棋大師一致；電腦多『魔術師 !! / 陪練餵球（提醒預設關閉）』選項；我方評估多『偏好妙手 / 主動鋪陳 / 冒險奇襲』選項；有妙手可能時以半透明編號虛影棋子標出後續 2–4 步走法與翻轉預覽；擺殘局內建精選妙手起手；名局打譜提供妙手專區與跳轉；嚴禁沿用母版統計路徑與歷史下載檔名。」

## 💡 給人看的技術真相與決策依據
- **黑白棋的反常識妙手本質**：新手直覺「翻越多越好、絕不下 X/C 位」，但真正的神之一手偏偏是 **Stoner Trap 獻角、少子安靜手（只翻 1–2 子換取壓倒性行動力）、邊線楔子、迫停連擊（Pass Squeeze）與終局奇偶性（Parity）**。
- **Egaroucid WASM + 精確終局求解**：評估模式由 Egaroucid WASM 計算所有合法步的精確子差（終局 14–20 空位內為 `exact: true` 完全算清），搭配 `OthelloLiteAI` 瞬間推演 2–4 步主變生成多步編號虛影棋子與翻子預覽環。
- **零殘留母版 slug**：`config.js`、`site.js`、`versions.js`、`tools/history.mjs`、`tools/directory-names.mjs`、`tools/verify.mjs`、`index.html`、`sw.js`、`manifest.webmanifest`、`sitemap.xml`、`robots.txt`、`app.js` 全面獨立為 `othello-brilliant`，並有回歸測試強制保護。

## ⭐ 核心決策與踩坑解法
- `.board-eval-bar[hidden] { display: none !important; }` 確保桌機版 `display: flex` 不會覆蓋 `[hidden]` 屬性。
- `#helpDialog` 底部連結使用 `id="moreApps"` 通過 `stability-lint --strict`。
- `brilliant.js` 所有本機收藏僅使用直接 `localStorage.getItem/setItem/removeItem`，註解不出現裸字，確保 `tools/history.mjs` 儲存隔離檢查全綠。

## 📥 近期收件區
- v001 首發完成並通過全套硬防線與獨立評審團 2.1 驗收，待 GH 發布員單線建倉與 Pages 發布。
