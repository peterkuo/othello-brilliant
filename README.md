# Othello Brilliant（黑白棋妙手大師）

Offline-ready 8×8 Othello / Reversi brilliant-move studio powered by **Egaroucid for Web WASM** (GNU GPL-3.0-or-later, 100% local in-browser) with calibrated Lv.1–5 instant Bitboard AI and Lv.6 Grandmaster + exact endgame solver.

## Key Features
- **AI Brilliant Styles**: Choose **Standard**, **Magician (`!!`)**, or **Sparring** (invites sharp corner/edge battles with optional progressive hints; alert defaults to OFF; switches to strongest defense once you land a `!!`).
- **Brilliant Evaluation & Multi-Ply Ghost Discs**: Toggle `◎ Evaluate` and switch between **Best only**, **`!!` Prefer brilliant**, **`◇` Active setup**, and **`⚠` Romantic venture**, with translucent numbered ghost discs (`①②③④`) and cyan flip-preview rings illustrating how the next 2–4 plies unfold.
- **Curated Setups & Classics**: Load curated Stoner Trap, edge wedge, forced-pass squeeze, quiet-move, and parity setups inside **Endgame Setup**, or replay annotated classic & exact endgame puzzles in **Study Mode** (`!! Brilliant` tab & `!! Jump to brilliant`).
- **Full Portability**: SGF/transcript import & export, QR & PNG board sharing, P2P rooms, 4 board themes, 6 eye-care page themes, 18 languages, and single-file `offline.html`.

## Verification
```powershell
node tools/offline.mjs
node --test tools/verify.mjs tests/othello-brilliant.test.mjs
```
