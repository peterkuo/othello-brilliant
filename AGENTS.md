# Othello Brilliant (`othello-brilliant`) — Project Guide

- Standalone 8×8 Othello / Reversi Brilliant-move studio derived from `othello-master`, powered by **Egaroucid for Web WASM** (GNU GPL-3.0-or-later, 100% local in-browser + offline single-file HTML) with calibrated Lv.1–5 Bitboard AI and exact 20-empty endgame solving.
- Features:
  - **Othello Brilliant Classifier (`brilliant.js`)**: Detects counter-intuitive Stoner Traps / X-square & C-square sacrifices (`獻角`), edge wedges (`邊線楔子`), forced-pass squeezes (`迫停連擊`), quiet low-flip mobility reversals (`少子安靜手`), wipeouts (`全殲`), and unique exact winning moves (`唯一勝著`), backed by Egaroucid disc-diff & exact endgame solver.
  - **AI Styles**: Standard / Magician (`!!`) / Sparring (feeds high-tension corner/edge fights; alert defaults OFF; switches to strongest defense on `!!`).
  - **Player Eval Brilliant Modes**: Best only (`off`) / `!! Prefer brilliant` / `◇ Active setup` / `⚠ Romantic venture` + translucent numbered multi-ply ghost discs (`①②③④`, default 4 plies, configurable 0/2/4) with dashed flip-preview rings.
  - **Curated Setups & Classics**: 7 curated setups inside Endgame Setup (`擺殘局`) + `!! Brilliant` filter & jump button in Study Mode (`名局打譜`).
- Commands:
  - Build single-file offline HTML: `node tools/offline.mjs`
  - Verify & unit tests: `node --test tools/verify.mjs tests/othello-brilliant.test.mjs`
  - Hard gates: `node ../webapp-kit/tools/test-profile.mjs . --require-confirmed`, `node ../webapp-kit/tools/stability-lint.mjs . --strict`, `node ../webapp-kit/tools/stability-smoke.mjs .`
