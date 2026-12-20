// まちづくり（ごほうび）の 点検。公開ページでは 使わない。
// つかいかた：node town-check.js index.html   → さいごに ALL OK と 出れば よい
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
const A = html.indexOf('/* ================= まちづくり（ごほうび）：ざいりょうと たてものの 絵');
const B = html.indexOf("document.body.insertAdjacentHTML('afterbegin',tDefs());");
if (A < 0 || B < 0 || B < A) { console.log('NG：まちづくりの コードが 見つからない'); process.exit(1); }
const code = html.slice(A, B);
const store = {};
const env = {
  S: { gain: [] }, REDUCE: true, $: () => null,
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
  document: { createElement: () => ({}), querySelector: () => null }, window: {}
};
const Z = new Function(...Object.keys(env), code + '\nreturn {MATS,MAT,TCOST,TKIND,TPAGE,TOWN_KEY,pickMat,tGive,tBuild,tReady,tLevel,bSVG,mIcon,tDefs,TW};')(...Object.values(env));
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  NG  ') + m); if (!c) fails++; };

console.log('[ざいりょうの 表]');
const ids = Z.MATS.map(m => m.id);
ok(new Set(ids).size === ids.length, 'id が かさならない：' + ids.join(' '));
const k = r => Z.MATS.filter(m => m.r === r).length;
ok(k('n') === 8 && k('r') === 4 && k('s') === 1, `ノーマル${k('n')}・レア${k('r')}・スーパーレア${k('s')}（おうちの方への 説明と あわせる）`);
ok(Z.TCOST.join() === '3,6,10' && Z.TKIND.length === 3, 'いえ 3・とう 6・おしろ 10');
ok(Z.TOWN_KEY === 'sansu8.town', '記録の キーは sansu8.town');

console.log('[絵]');
const bad = [];
for (const m of Z.MATS) {
  const ic = Z.mIcon(m.id);
  if (!/<path|<rect|<circle|<ellipse/.test(ic)) bad.push(m.id + ':icon');
  for (let t = 0; t < 3; t++) { const s = Z.bSVG(m.id, t); if (/undefined|NaN|null/.test(s) || s.length < 400) bad.push(m.id + ':' + t); }
  if (!Z.tDefs().includes(`id="tx-${m.id}"`)) bad.push(m.id + ':pattern');
}
ok(!bad.length, '13しゅるい × 3つの たてもの と カードの 絵' + (bad.length ? '：' + bad.join(' ') : ''));

console.log('[出かた]');
const N = 200000, cnt = {}, rec = [], tier = { n: 0, r: 0, s: 0 }; let pageBad = 0;
for (let i = 1; i <= N; i++) {
  const id = Z.pickMat(cnt, rec.slice(-2), i); cnt[id] = (cnt[id] || 0) + 1; rec.push(id); if (rec.length > 4) rec.shift();
  tier[Z.MAT[id].r]++; if (i % Z.TPAGE === 0 && Z.MAT[id].r === 'n') pageBad++;
}
console.log(`    ノーマル ${(tier.n / N * 100).toFixed(1)}%・レア ${(tier.r / N * 100).toFixed(1)}%・スーパーレア ${(tier.s / N * 100).toFixed(2)}%`);
ok(pageBad === 0, '10まいめ ごとに レア いじょう');
ok(Math.abs(tier.s / N - .03) < .005 && tier.r / N > .2 && tier.r / N < .3, 'わりあいが ほかのアプリと おなじ');
let firsts = [];
for (let t = 0; t < 2000; t++) { const c = {}, r = []; for (let i = 1; i <= 200; i++) { const id = Z.pickMat(c, r.slice(-2), i); c[id] = (c[id] || 0) + 1; r.push(id); if (Object.values(c).some(v => v >= 3)) { firsts.push(i); break; } } }
firsts.sort((a, b) => a - b);
const med = firsts[firsts.length >> 1];
ok(med <= 12, `さいしょの いえまで（まんなかの 値）${med}まい`);

console.log('[たてる]');
Z.TW.c.ki = 2;
ok(!Z.tReady('ki'), '2まいでは たたない');
Z.tGive('ki');
ok(Z.tReady('ki') && Z.tBuild('ki') === 0 && Z.tLevel('ki') === 1, '3まいで いえ');
ok(!Z.tReady('ki') && Z.tBuild('ki') === -1, 'つぎは 6まいまで たたない');
const saved = JSON.parse(store['sansu8.town']);
ok(saved.c.ki === 3 && saved.b.ki === 1 && saved.n >= 1, '記録に のこる');

console.log(fails ? `\n${fails} NG` : '\nALL OK');
process.exit(fails ? 1 : 0);
