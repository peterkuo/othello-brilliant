'use strict';

// Othello Brilliant Move Classifier, Multi-Ply Ghost-Disc Preview,
// Tactical Tension Heuristic (for Sparring AI), Curated Brilliant Setups, and Local Collection.
const OthelloBrilliant = (() => {
  const COLLECTION_KEY = 'othello-brilliant.collection';

  const AI_STYLES = ['normal', 'magician', 'sparring'];
  const EVAL_MODES = ['off', 'prefer', 'active', 'romantic'];

  const CORNERS = new Set([0, 7, 56, 63]);
  const X_TO_CORNER = { 9: 0, 14: 7, 49: 56, 54: 63 };
  const C_TO_CORNER = { 1: 0, 8: 0, 6: 7, 15: 7, 48: 56, 57: 56, 55: 63, 62: 63 };

  function validAiStyle(v) {
    return AI_STYLES.includes(v) ? v : 'normal';
  }

  function validEvalMode(v) {
    return EVAL_MODES.includes(v) ? v : 'prefer';
  }

  function isEdgeIdx(idx) {
    const r = idx >> 3;
    const c = idx & 7;
    return r === 0 || r === 7 || c === 0 || c === 7;
  }

  // Analyze Othello-specific tactical features for playing `idx` in `state`.
  function analyzeOthelloTactics(E, state, idx) {
    const r = idx >> 3;
    const c = idx & 7;
    const out = {
      flipsCount: 0,
      maxFlipsOnBoard: 0,
      isCorner: CORNERS.has(idx),
      isXSquare: false,
      isCSquare: false,
      isWedge: false,
      forcesPass: false,
      isWipeout: false,
      isQuietMove: false,
      oppMobilityAfter: 0,
      myMobilityAfter: 0,
      mobilitySwing: 0
    };
    if (!state || state.over || idx < 0 || idx >= 64) return out;
    const legal = E.getLegalMoves(state);
    const mv = legal.find(m => m.idx === idx);
    if (!mv) return out;

    let maxFlips = 0;
    for (const m of legal) if (m.flips.length > maxFlips) maxFlips = m.flips.length;
    out.flipsCount = mv.flips.length;
    out.maxFlipsOnBoard = maxFlips;

    // X-square / C-square sacrifice only counts as counter-intuitive when the adjacent corner is still empty
    if (idx in X_TO_CORNER && state.board[X_TO_CORNER[idx]] === E.EMPTY) out.isXSquare = true;
    if (idx in C_TO_CORNER && state.board[C_TO_CORNER[idx]] === E.EMPTY) out.isCSquare = true;

    // Edge wedge: placed on an edge with both adjacent edge neighbors occupied by opponent
    const opp = E.opponent(state.turn);
    if (isEdgeIdx(idx) && !out.isCorner) {
      if ((r === 0 || r === 7) && c > 0 && c < 7) {
        if (state.board[r * 8 + (c - 1)] === opp && state.board[r * 8 + (c + 1)] === opp) out.isWedge = true;
      } else if ((c === 0 || c === 7) && r > 0 && r < 7) {
        if (state.board[(r - 1) * 8 + c] === opp && state.board[(r + 1) * 8 + c] === opp) out.isWedge = true;
      }
    }

    const res = E.applyMove(state, r, c);
    if (!res.ok) return out;
    const next = res.state;
    out.forcesPass = Boolean(next.lastMove && next.lastMove.passedOpponent && !next.over);
    if (next.over) {
      const oppCount = state.turn === E.BLACK ? next.counts.white : next.counts.black;
      if (oppCount === 0) out.isWipeout = true;
    }

    out.oppMobilityAfter = E.getLegalMovesForBoard(next.board, opp).length;
    out.myMobilityAfter = E.getLegalMovesForBoard(next.board, state.turn).length;
    out.mobilitySwing = out.myMobilityAfter - out.oppMobilityAfter;

    // Quiet move: flips only 1-2 discs when greedier captures exist, yet preserves/gains mobility
    if (out.flipsCount <= 2 && maxFlips >= 3 && !out.isCorner) {
      out.isQuietMove = true;
    }

    return out;
  }

  // Build multi-ply ghost-disc preview sequence along PV move indices (handles forced passes automatically).
  function buildGhostPath(E, state, pvIdxs, maxPlies = 4, brilliantPlyIdx = 0) {
    const cap = Math.max(0, Math.min(4, Number(maxPlies) || 0));
    if (cap === 0 || !Array.isArray(pvIdxs) || pvIdxs.length === 0) return [];
    let sim = E.cloneState(state);
    const steps = [];
    for (let i = 0; i < pvIdxs.length && steps.length < cap; i++) {
      const idx = pvIdxs[i];
      if (typeof idx !== 'number' || idx < 0 || idx >= 64 || sim.over) break;
      const r = idx >> 3;
      const c = idx & 7;
      const player = sim.turn;
      const res = E.applyMove(sim, r, c);
      if (!res.ok) break;
      sim = res.state;
      steps.push({
        ply: steps.length + 1,
        r,
        c,
        idx,
        player,
        flips: sim.lastMove && sim.lastMove.flips ? sim.lastMove.flips.slice() : [],
        passedOpponent: Boolean(sim.lastMove && sim.lastMove.passedOpponent),
        isBrilliant: steps.length === brilliantPlyIdx
      });
    }
    return steps;
  }

  // Classify a single candidate move for Othello brilliance (!! / ◇ / ⚠).
  function classifyCandidate(E, state, cand, allCands, opts = {}) {
    const mode = validEvalMode(opts.mode || 'prefer');
    if (!cand || cand.idx < 0 || cand.idx >= 64) {
      return { isBrilliant: false, badge: '', tag: '', score: 0, ghostPath: [], tactics: null };
    }

    const best = allCands[0] || cand;
    const second = allCands.find(x => x.idx !== cand.idx) || null;
    const bestScore = Number.isFinite(best.score) ? best.score : 0;
    const candScore = Number.isFinite(cand.score) ? cand.score : 0;
    const diffLoss = Math.max(0, bestScore - candScore);
    const gap = second ? (candScore - (Number.isFinite(second.score) ? second.score : 0)) : 0;
    const tactics = cand.tactics || analyzeOthelloTactics(E, state, cand.idx);
    const pv = Array.isArray(cand.pv) && cand.pv.length > 0 ? cand.pv : [cand.idx];
    const ghostPlies = opts.ghostPlies === undefined ? 4 : opts.ghostPlies;
    const onlyLegal = allCands.length <= 1;

    const isNearBest = diffLoss <= 2;
    const isTopCandidate = cand.idx === best.idx || isNearBest;

    let tag = '';
    let badge = '';
    let isBrilliant = false;
    let score = 0;

    if (!onlyLegal && isTopCandidate && (candScore >= -8 || gap >= 8)) {
      if (tactics.isWipeout) {
        tag = 'wipeout_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 99;
      } else if (tactics.isXSquare && (gap >= 2 || candScore >= 0)) {
        tag = 'stoner_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 98;
      } else if (tactics.isCSquare && (gap >= 3 || tactics.forcesPass || tactics.mobilitySwing >= 2)) {
        tag = 'corner_sac_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 95;
      } else if (tactics.forcesPass && (gap >= 2 || candScore >= 0)) {
        tag = 'pass_squeeze_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 94;
      } else if (tactics.isWedge && (gap >= 3 || tactics.mobilitySwing >= 2)) {
        tag = 'wedge_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 92;
      } else if (tactics.isQuietMove && (gap >= 4 || (tactics.mobilitySwing >= 3 && gap >= 2))) {
        tag = 'quiet_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 90;
      } else if (gap >= 8 || (second && candScore > 0 && second.score < 0 && gap >= 4)) {
        tag = 'only_win_brilliant';
        badge = '!!';
        isBrilliant = true;
        score = 91;
      }
    }

    // Active / Romantic setup modes (strict dual safety floor)
    if (!isBrilliant && !onlyLegal && (mode === 'active' || mode === 'romantic')) {
      const maxLoss = mode === 'romantic' ? 10 : 4;
      const throwsWin = (bestScore >= 8 && candScore < 0);
      const deadLoss = candScore <= -26;
      const hasSpark = tactics.isXSquare || tactics.isCSquare || tactics.isWedge ||
        tactics.forcesPass || tactics.isQuietMove || tactics.mobilitySwing >= 2;

      if (!throwsWin && !deadLoss && diffLoss <= maxLoss && hasSpark) {
        if (mode === 'romantic' && diffLoss > 4) {
          tag = 'trap_brilliant';
          badge = '⚠';
          score = 72;
        } else {
          tag = 'setup_brilliant';
          badge = '◇';
          score = 78;
        }
      }
    }

    const showGhost = (isBrilliant || badge === '◇' || badge === '⚠') && mode !== 'off';
    const ghostPath = showGhost ? buildGhostPath(E, state, pv, ghostPlies, 0) : [];

    return {
      isBrilliant,
      badge,
      tag,
      score,
      diffLoss,
      gap,
      ghostPath,
      tactics
    };
  }

  function annotateAndOrder(E, state, candidates, opts = {}) {
    const mode = validEvalMode(opts.mode || 'prefer');
    const ghostPlies = opts.ghostPlies === undefined ? 4 : opts.ghostPlies;
    const enriched = candidates.map(c => ({ ...c, tactics: analyzeOthelloTactics(E, state, c.idx) }));
    const annotated = enriched.map(c => ({
      ...c,
      brilliant: classifyCandidate(E, state, c, enriched, { mode, ghostPlies })
    }));

    if (mode === 'off') return annotated;

    const bestIdx = annotated[0] ? annotated[0].idx : -1;
    const ordered = annotated.slice().sort((a, b) => {
      const aPri = a.brilliant.isBrilliant ? 3 : (a.brilliant.badge === '◇' ? 2 : (a.brilliant.badge === '⚠' ? 1 : 0));
      const bPri = b.brilliant.isBrilliant ? 3 : (b.brilliant.badge === '◇' ? 2 : (b.brilliant.badge === '⚠' ? 1 : 0));
      if (mode === 'prefer') {
        if ((aPri === 3) !== (bPri === 3)) return bPri - aPri;
      } else if (mode === 'active' || mode === 'romantic') {
        if (aPri !== bPri) return bPri - aPri;
      }
      return (b.score || 0) - (a.score || 0) || a.idx - b.idx;
    });

    for (const c of ordered) c.isObjectiveBest = c.idx === bestIdx;
    return ordered.map((item, rank) => ({ ...item, rank: rank + 1 }));
  }

  // Measure tactical sharpness on the board (used by Sparring AI to feed !! opportunities).
  function tacticalTension(E, state) {
    const legal = E.getLegalMoves(state);
    let score = legal.length * 2;
    for (const m of legal) {
      if (CORNERS.has(m.idx)) score += 10;
      else if (m.idx in X_TO_CORNER || m.idx in C_TO_CORNER) score += 5;
      if (m.flips.length >= 4) score += 3;
    }
    return score;
  }

  // Parse 64-char board string ('.' empty, 'B' black, 'W' white) into OthelloEngine state.
  function buildSetupState(E, setup) {
    if (!setup || !setup.boardStr) return E.createInitialState();
    const s = setup.boardStr.replace(/\s+/g, '');
    const board = new Array(64).fill(E.EMPTY);
    for (let i = 0; i < 64 && i < s.length; i++) {
      const ch = s[i].toUpperCase();
      if (ch === 'B' || ch === 'X') board[i] = E.BLACK;
      else if (ch === 'W' || ch === 'O') board[i] = E.WHITE;
    }
    const turn = setup.turn === 2 ? E.WHITE : E.BLACK;
    const counts = E.countDiscs(board);
    return {
      board,
      turn,
      over: false,
      winner: E.EMPTY,
      counts,
      lastMove: null,
      moveNumber: 0,
      history: [],
      redoStack: []
    };
  }

  // Curated 8x8 Othello Brilliant Setups (available inside Endgame Setup bar)
  const BRILLIANT_SETUPS = [
    {
      id: 'setup-stoner-trap',
      turn: 1,
      boardStr:
        '........' +
        '..BBBB..' +
        '..BWWB..' +
        '..BWWB..' +
        '..BWWB..' +
        '...WW...' +
        '.W......' +
        '........',
      title: {
        en: '!! Stoner Trap & Corner Squeeze',
        'zh-TW': '!! 斯通納陷阱（棄角迫殺）',
        'zh-CN': '!! 斯通纳陷阱（弃角迫杀）',
        ja: '!! ストーナートラップ（隅捨ての妙手）'
      }
    },
    {
      id: 'setup-wedge-attack',
      turn: 1,
      boardStr:
        '.WW.WWW.' +
        '..BWWB..' +
        '..BWWB..' +
        '..BWWB..' +
        '..BBBB..' +
        '...BB...' +
        '........' +
        '........',
      title: {
        en: '!! Edge Wedge Breakthrough (d1)',
        'zh-TW': '!! 邊線楔子突破（d1）',
        'zh-CN': '!! 边线楔子突破（d1）',
        ja: '!! 辺へのウイング楔（d1）'
      }
    },
    {
      id: 'setup-pass-squeeze',
      turn: 1,
      boardStr:
        'BBBBBBB.' +
        'BWWWWWW.' +
        'BWWBWWB.' +
        'BWWBWWB.' +
        'BWWWWWB.' +
        'BBBBBBB.' +
        '........' +
        '........',
      title: {
        en: '!! Forced-Pass Endgame Squeeze',
        'zh-TW': '!! 迫停連擊終局逆轉',
        'zh-CN': '!! 迫停连击终局逆转',
        ja: '!! パス強要の終盤連撃'
      }
    },
    {
      id: 'setup-quiet-mobility',
      turn: 1,
      boardStr:
        '........' +
        '....W...' +
        '..WWWW..' +
        '..WBBW..' +
        '..WBBW..' +
        '..WWWW..' +
        '........' +
        '........',
      title: {
        en: '!! Quiet Move & Mobility Reversal',
        'zh-TW': '!! 少子安靜手（行動力大反殺）',
        'zh-CN': '!! 少子安静手（行动力大反杀）',
        ja: '!! 静かな手・開放度逆転'
      }
    },
    {
      id: 'setup-parity-endgame',
      turn: 1,
      boardStr: 'BBBW.B.WBBBBWWW.BBWWWWW.BWBWBBW.BBBWWWBBBBWWBBBBBWWWWBBBW..W.BBB',
      title: {
        en: '!! Endgame Parity & Corner Sweep (+42)',
        'zh-TW': '!! 終局奇偶性清盤精算（+42）',
        'zh-CN': '!! 终局奇偶性清盘精算（+42）',
        ja: '!! 終盤パリティ完全勝利（+42）'
      }
    },
    {
      id: 'setup-wipeout-tactic',
      turn: 1,
      boardStr:
        '........' +
        '........' +
        '...BB...' +
        '..BWWB..' +
        '..BWW...' +
        '...BB...' +
        '........' +
        '........',
      title: {
        en: '!! Midgame Wipeout Attack',
        'zh-TW': '!! 中局全殲閃電戰',
        'zh-CN': '!! 中局全歼闪电战',
        ja: '!! 中盤パーフェクト全滅戦術'
      }
    },
    {
      id: 'setup-standard-opening',
      turn: 1,
      boardStr: '',
      title: {
        en: 'Standard Opening (4 Center Discs)',
        'zh-TW': '標準開局（中央四子）',
        'zh-CN': '标准开局（中央四子）',
        ja: '標準初期配置（中央4石）'
      }
    }
  ];

  // Local collection of user-saved brilliant positions (direct storage calls only for archive isolation)
  function loadCollection() {
    try {
      const raw = localStorage.getItem(COLLECTION_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.slice(0, 30) : [];
    } catch {
      return [];
    }
  }

  function saveToCollection(entry) {
    try {
      const list = loadCollection();
      const item = {
        id: 'saved-' + Date.now().toString(36),
        title: String(entry.title || 'My Brilliant').slice(0, 60),
        turn: entry.turn === 2 ? 2 : 1,
        boardStr: String(entry.boardStr || ''),
        move: String(entry.move || ''),
        tag: String(entry.tag || ''),
        savedAt: new Date().toISOString().slice(0, 10)
      };
      list.unshift(item);
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(list.slice(0, 30)));
      return item;
    } catch {
      return null;
    }
  }

  return {
    AI_STYLES,
    EVAL_MODES,
    BRILLIANT_SETUPS,
    validAiStyle,
    validEvalMode,
    analyzeOthelloTactics,
    buildGhostPath,
    classifyCandidate,
    annotateAndOrder,
    tacticalTension,
    buildSetupState,
    loadCollection,
    saveToCollection
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = OthelloBrilliant;
}
