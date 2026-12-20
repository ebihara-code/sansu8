// まちづくり（ごほうび）の 点検。公開ページでは 使わない。
// つかいかた：node town-check.js index.html   → さいごに ALL OK と 出れば よい
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
const A = html.indexOf('/* ================= まちづくり（ごほうび）：ざいりょうと たてものの 絵');
const B = html.indexOf("document.body.insertAdjacentHTML('afterbegin',tDefs());");
if (A < 0 || B < 0 || B < A) { console.log('NG：まちづくりの コードが 見つからない'); process.exit(1); }
const code = html.slice(A, B);
// localStorage の 中身（store）と うごきの せってい（reduce）を かえて、なんども 読みこめるように する
function load(store, reduce = true) {
  const env = {
    S: { gain: [] }, REDUCE: reduce, $: () => null,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
    document: { createElement: () => ({}), querySelector: () => null }, window: {}
  };
  return new Function(...Object.keys(env), code + '\nreturn {MATS,MAT,KINDS,KID,TCOST,TPAGE,TOWN_KEY,pickMat,tGive,tBuild,tReady,tNext,tHas,tCount,tTop,bSVG,mIcon,tDefs,TW};')(...Object.values(env));
}
const store = {};
const Z = load(store);
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  NG  ') + m); if (!c) fails++; };

console.log('[ざいりょうと たてものの 表]');
const ids = Z.MATS.map(m => m.id);
ok(new Set(ids).size === ids.length, 'ざいりょうの id が かさならない：' + ids.join(' '));
const k = r => Z.MATS.filter(m => m.r === r).length;
ok(k('n') === 8 && k('r') === 4 && k('s') === 1, `ノーマル${k('n')}・レア${k('r')}・スーパーレア${k('s')}（おうちの方への 説明と あわせる）`);
const kids = Z.KINDS.map(x => x.id);
ok(new Set(kids).size === kids.length && kids.length === 8, 'たてものの id が かさならない：' + kids.join(' '));
ok(Z.TCOST.join() === '3,6,8,10,13,16,20,25', 'まい数：' + Z.KINDS.map(x => x.nm + ' ' + x.cost).join('・') + '（おうちの方への 説明と あわせる）');
ok(Z.TCOST.every((v, i) => !i || v > Z.TCOST[i - 1]), 'まい数は だんだん ふえる');
ok(Z.KINDS.every(x => x.vb[1] + x.vb[3] === 140), '絵の わくの 下が そろっている（地面 y=136）');
ok(Z.MATS.length * Z.KINDS.length === 104 && html.includes('全部で104の建物'), 'たてものは ぜんぶで 104（おうちの方への 説明にも 104）');
ok(Z.TOWN_KEY === 'sansu8.town', '記録の キーは sansu8.town');

console.log('[絵]');
const bad = [];
for (const m of Z.MATS) {
  const ic = Z.mIcon(m.id);
  if (!/<path|<rect|<circle|<ellipse/.test(ic)) bad.push(m.id + ':icon');
  for (let t = 0; t < Z.KINDS.length; t++) for (const cls of ['', 'ghost']) {
    const s = Z.bSVG(m.id, t, cls);
    if (/undefined|NaN|null/.test(s) || s.length < 400) bad.push(m.id + ':' + Z.KINDS[t].id + cls);
  }
  if (!Z.tDefs().includes(`id="tx-${m.id}"`)) bad.push(m.id + ':pattern');
}
ok(!bad.length, `13しゅるい × ${Z.KINDS.length}つの たてもの と カードの 絵` + (bad.length ? '：' + bad.join(' ') : ''));
const Zm = load({}, false), fu = Z.KID.fu, so = Z.KID.so;
ok(/animateTransform/.test(Zm.bSVG('ki', fu)) && /animateTransform/.test(Zm.bSVG('ki', so)), 'ふうしゃの はねが まわる・そらの おしろが うかぶ');
ok(!/animateTransform/.test(Zm.bSVG('ki', fu, 'ghost')) && !/animateTransform/.test(Z.bSVG('ki', fu)), 'かげの 絵と うごきを へらす せっていでは うごかない');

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
ok(Z.tReady('ki') && Z.tBuild('ki') === 0 && Z.tHas('ki', 0), '3まいで いえ');
ok(!Z.tReady('ki') && Z.tBuild('ki') === -1, 'つぎは 6まいまで たたない');
Z.TW.c.ki = 10;
ok(Z.tBuild('ki') === 1 && Z.tBuild('ki') === 2 && Z.tBuild('ki') === 3 && Z.tBuild('ki') === -1, '10まいで とう・ふうしゃ・おしろ（1つずつ タップ）');
ok(Z.tNext('ki') === Z.KID.tt && Z.tCount('ki') === 4, 'つぎは とけいとう');
let saved = JSON.parse(store['sansu8.town']);
ok(saved.v === 2 && saved.c.ki === 10 && saved.k.ki.join() === 'ie,to,fu,sh' && saved.b.ki === 3 && saved.n >= 1, '記録に のこる（前の 版の b も 3）');
Z.TW.c.ki = 99;
for (let i = 0; i < 9; i++) Z.tBuild('ki');
ok(Z.tCount('ki') === 8 && Z.tNext('ki') === -1 && !Z.tReady('ki'), '25まい いじょうで ぜんぶ たって おわり');

console.log('[前の 版の 記録から うつす]');
const old = { 'sansu8.town': JSON.stringify({ v: 1, n: 30, c: { ki: 12, rg: 7, is: 3, zz: 5 }, r: ['ki', 'rg', '??'], b: { ki: 3, rg: 2, is: 1, zz: 2 } }) };
const Zo = load(old);
ok(Zo.TW.k.ki.join() === 'ie,to,sh' && Zo.TW.k.rg.join() === 'ie,to' && Zo.TW.k.is.join() === 'ie' && !Zo.TW.k.zz, 'いえ・とう・おしろは たったまま');
ok(Zo.tNext('ki') === Zo.KID.fu && Zo.tReady('ki') && !Zo.tReady('rg'), 'あいだの ふうしゃが ひかる（12まい）。7まいの レンガは まだ');
ok(Zo.tBuild('ki') === Zo.KID.fu && Zo.TW.k.ki.join() === 'ie,to,fu,sh' && Zo.tNext('ki') === Zo.KID.tt && !Zo.tReady('ki'), 'ふうしゃを たてると つぎは とけいとう（13まい）');
saved = JSON.parse(old['sansu8.town']);
ok(saved.v === 2 && saved.b.ki === 3 && saved.b.rg === 2 && saved.k.rg.join() === 'ie,to', 'うつした 記録を 書く');
const Zb = load({ 'sansu8.town': JSON.stringify({ n: 'x', c: { ki: '9' }, k: { ki: ['ie', 'xx', 'ie', 'to'], zz: ['ie'], rg: 'ie' }, b: { ki: 'q' } }) });
ok(Zb.TW.k.ki.join() === 'ie,to' && !Zb.TW.k.zz && !Zb.TW.k.rg && Zb.TW.n === 9, 'おかしな 値は すてて 読む');

console.log(fails ? `\n${fails} NG` : '\nALL OK');
process.exit(fails ? 1 : 0);
