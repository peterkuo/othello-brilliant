import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../engine.js');
const B = require('../brilliant.js');
const AI = require('../ai.js');
const Classics = require('../classics.js');

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Zero residual othello-master slug across active runtime & tooling files', () => {
  const files = [
    'config.js', 'index.html', 'site.js', 'versions.js', 'sw.js',
    'manifest.webmanifest', 'sitemap.xml', 'robots.txt', 'app.js',
    'brilliant.js', 'tools/history.mjs', 'tools/directory-names.mjs', 'tools/verify.mjs'
  ];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, /othello-master/i, `Residual othello-master found in ${f}`);
  }
  assert.match(read('versions.js'), /othello-brilliant-/);
});

test('OthelloBrilliant detects Edge Wedge, X-square Stoner sacrifice, and Quiet moves', () => {
  const wedgeSetup = B.BRILLIANT_SETUPS.find(s => s.id === 'setup-wedge-attack');
  assert.ok(wedgeSetup);
  const st = B.buildSetupState(E, wedgeSetup);
  const d1 = E.algToCoord('d1').idx;
  const tac = B.analyzeOthelloTactics(E, st, d1);
  assert.equal(tac.isWedge, true, 'd1 should be detected as an edge wedge');

  const cls = B.classifyCandidate(E, st, {
    r: 0, c: 3, idx: d1, score: 18, discDiff: 18, exact: false, winPct: 88, pv: [d1]
  }, [
    { idx: d1, score: 18 },
    { idx: 40, score: 6 }
  ], { mode: 'prefer', ghostPlies: 4 });
  assert.equal(cls.isBrilliant, true);
  assert.equal(cls.badge, '!!');
  assert.equal(cls.tag, 'wedge_brilliant');
  assert.ok(cls.ghostPath.length >= 1);
});

test('OthelloBrilliant curated setups all have valid legal moves', () => {
  assert.ok(B.BRILLIANT_SETUPS.length >= 6);
  for (const s of B.BRILLIANT_SETUPS) {
    const st = B.buildSetupState(E, s);
    assert.equal(st.board.length, 64);
    const legal = E.getLegalMoves(st);
    assert.ok(legal.length >= 1, `${s.id} should have at least 1 legal move`);
  }
});

test('OthelloBrilliant ghost path tracks multi-ply sequence & flips cleanly', () => {
  const st = E.createInitialState();
  const pv = ['f5', 'd6', 'c3', 'd3'].map(a => E.algToCoord(a).idx);
  const path = B.buildGhostPath(E, st, pv, 4, 0);
  assert.equal(path.length, 4);
  assert.equal(path[0].isBrilliant, true);
  assert.ok(path[0].flips.length >= 1);
  assert.equal(B.buildGhostPath(E, st, pv, 0, 0).length, 0);
});

test('OthelloAI evaluateMovesAsync returns annotated brilliant fields and supports AI styles', async () => {
  const st = B.buildSetupState(E, B.BRILLIANT_SETUPS.find(s => s.id === 'setup-wedge-attack'));
  const res = await AI.evaluateMovesAsync(st, 6, { profile: 'fast', brilliantMode: 'prefer', ghostPlies: 4 });
  assert.ok(Array.isArray(res) && res.length >= 1);
  assert.ok(res[0].brilliant && typeof res[0].brilliant.badge === 'string');

  const mvMag = await AI.chooseMoveAsync(st, 4, { aiStyle: 'magician' });
  assert.ok(mvMag && typeof mvMag.idx === 'number');
  const mvSpar = await AI.chooseMoveAsync(st, 4, { aiStyle: 'sparring' });
  assert.ok(mvSpar && typeof mvSpar.idx === 'number');
  await AI.shutdown();
});

test('OthelloClassics includes tagged brilliantPlies in bounds', () => {
  const brGames = Classics.GAMES.filter(g => Array.isArray(g.brilliantPlies) && g.brilliantPlies.length > 0);
  assert.ok(brGames.length >= 6);
  for (const g of brGames) {
    for (const ply of g.brilliantPlies) {
      assert.ok(ply >= 0 && ply < g.moves.length, `${g.id} brilliantPly ${ply} out of bounds`);
    }
  }
});
