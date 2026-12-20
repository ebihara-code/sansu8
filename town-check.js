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
  return new Function(...Object.keys(env), code + '\nreturn {MATS,MAT,KINDS,KID,TCOST,TPAGE,TOWN_KEY,COMBOS,CB,pickMat,tGive,tBuild,tReady,tNext,tHas,tCount,tTop,cReady,cBuild,cHas,cLeft,bSVG,cSVG,mIcon,tDefs,TW};')(...Object.values(env));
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
ok(kids.join() === 'ie,to,fu,sh', 'おなじ ざいりょうの たてもの：' + Z.KINDS.map(x => x.nm + ' ' + x.cost).join('・'));
ok(Z.TCOST.join() === '3,6,8,10', 'まい数は 3・6・8・10（さいだい 10まい）');
const cids = Z.COMBOS.map(c => c.id);
ok(cids.length === 20 && new Set(cids).size === 20 && !cids.some(id => kids.includes(id)), 'くみあわせの たてもの 20、id が かさならない：' + cids.join(' '));
const badNeed = Z.COMBOS.filter(c => { const e = Object.entries(c.need); return e.length < 2 || e.some(([id, n]) => !Z.MAT[id] || !(n >= 1 && n <= 10)); });
ok(!badNeed.length, 'くみあわせは 2しゅるい いじょうの ざいりょう、1つ 10まいまで' + (badNeed.length ? '：' + badNeed.map(c => c.id).join(' ') : ''));
const used = new Set(Z.COMBOS.flatMap(c => Object.keys(c.need)));
ok(ids.every(id => used.has(id)), 'どの ざいりょうも くみあわせに つかう');
ok([...Z.KINDS, ...Z.COMBOS].every(x => x.vb[1] + x.vb[3] === 140), '絵の わくの 下が そろっている（地面 y=136）');
const all = Z.MATS.length * Z.KINDS.length + Z.COMBOS.length;
ok(all === 72 && html.includes('全部で' + all + 'の建物') && html.includes(Z.COMBOS.length + '種類の建物'), `たてものは ぜんぶで ${all}（おうちの方への 説明と あわせる）`);
ok(Z.TOWN_KEY === 'sansu8.town', '記録の キーは sansu8.town');

console.log('[絵]');
const bad = [];
const chk = (s, tag) => { if (/undefined|NaN|null|\[object/.test(s) || s.length < 400) bad.push(tag); };
for (const m of Z.MATS) {
  if (!/<path|<rect|<circle|<ellipse/.test(Z.mIcon(m.id))) bad.push(m.id + ':icon');
  for (let t = 0; t < Z.KINDS.length; t++) for (const cls of ['', 'ghost']) chk(Z.bSVG(m.id, t, cls), m.id + ':' + Z.KINDS[t].id + cls);
  if (!Z.tDefs().includes(`id="tx-${m.id}"`)) bad.push(m.id + ':pattern');
}
for (const c of Z.COMBOS) for (const cls of ['', 'ghost']) chk(Z.cSVG(c.id, cls), c.id + cls);
ok(!bad.length, `13しゅるい × ${Z.KINDS.length}つ と くみあわせ ${Z.COMBOS.length}の 絵` + (bad.length ? '：' + bad.join(' ') : ''));
const Zm = load({}, false), moving = ['mill', 'aqua', 'light', 'ferris', 'rocket', 'sky'];
ok(/animateTransform/.test(Zm.bSVG('ki', Z.KID.fu)) && moving.every(id => /<animate/.test(Zm.cSVG(id))), 'ふうしゃ・すいしゃ・さかな・とうだい・かんらんしゃ・ロケット・そらの おしろが うごく');
ok(!/<animate/.test(Zm.bSVG('ki', Z.KID.fu, 'ghost')) && !moving.some(id => /<animate/.test(Zm.cSVG(id, 'ghost')) || /<animate/.test(Z.cSVG(id))), 'かげの 絵と うごきを へらす せっていでは うごかない');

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

console.log('[おなじ ざいりょうで たてる]');
Z.TW.c.ki = 2;
ok(!Z.tReady('ki'), '2まいでは たたない');
Z.tGive('ki');
ok(Z.tReady('ki') && Z.tBuild('ki') === 0 && Z.tHas('ki', 0), '3まいで いえ');
ok(!Z.tReady('ki') && Z.tBuild('ki') === -1, 'つぎは 6まいまで たたない');
Z.TW.c.ki = 10;
ok(Z.tBuild('ki') === 1 && Z.tBuild('ki') === 2 && Z.tBuild('ki') === 3 && Z.tBuild('ki') === -1, '10まいで とう・ふうしゃ・おしろ（1つずつ タップ）');
ok(Z.tNext('ki') === -1 && Z.tCount('ki') === 4, 'おしろで ぜんぶ');

console.log('[くみあわせで たてる]');
Object.assign(Z.TW.c, { wa: 2 });
ok(!Z.cReady('farm') && Z.cLeft(Z.CB.farm) === 1 && !Z.cBuild('farm'), 'のうじょう（わら3・き3）：わら 2まいでは たたない（あと 1こ）');
Z.tGive('wa');
ok(Z.cReady('farm') && Z.cBuild('farm') && Z.cHas('farm') && !Z.cReady('farm') && !Z.cBuild('farm'), 'わら 3まいで たつ。2かいめは たたない');
ok(Z.TW.c.wa === 3 && Z.TW.c.ki === 10, 'たてても ざいりょうは へらない');
let saved = JSON.parse(store['sansu8.town']);
ok(saved.v === 3 && saved.k.ki.join() === 'ie,to,fu,sh' && saved.b.ki === 3 && saved.x.join() === 'farm', '記録に のこる（v:3、x に くみあわせ、前の 版の b も）');
Object.assign(Z.TW.c, { dm: Z.CB.sky.need.dm - 1, su: 10, gl: 10 });
ok(!Z.cReady('sky') && Z.cLeft(Z.CB.sky) === 1, `そらの おしろは ダイヤ ${Z.CB.sky.need.dm}まい いる`);

console.log('[前の 版の 記録から うつす]');
const v1 = { 'sansu8.town': JSON.stringify({ v: 1, n: 30, c: { ki: 12, rg: 7, is: 3, zz: 5 }, r: ['ki', 'rg', '??'], b: { ki: 3, rg: 2, is: 1, zz: 2 } }) };
const Z1 = load(v1);
ok(Z1.TW.k.ki.join() === 'ie,to,sh' && Z1.TW.k.rg.join() === 'ie,to' && Z1.TW.k.is.join() === 'ie' && !Z1.TW.k.zz && !Z1.TW.x.length, 'v1：いえ・とう・おしろは たったまま');
ok(Z1.tNext('ki') === Z1.KID.fu && Z1.tReady('ki') && !Z1.tReady('rg'), 'v1：あいだの ふうしゃが ひかる（12まい）。7まいの レンガは まだ');
const v2 = { 'sansu8.town': JSON.stringify({ v: 2, n: 80, c: { ki: 15, wa: 14 }, r: ['ki'], k: { ki: ['ie', 'to', 'fu', 'sh', 'tt'], wa: ['ie', 'to', 'fu', 'sh', 'tt', 'py', 'oo', 'so'] }, b: { ki: 3, wa: 3 } }) };
const Z2 = load(v2);
ok(Z2.TW.k.ki.join() === 'ie,to,fu,sh' && Z2.TW.k.wa.join() === 'ie,to,fu,sh', 'v2：おなじ ざいりょうの たてものは おしろまで のこる');
ok(Z2.TW.x.join() === 'clock,pyra,bigc,sky', 'v2：とけいとう・ピラミッド・おおきな おしろ・そらの おしろは くみあわせの たてものに うつる');
const Zb = load({ 'sansu8.town': JSON.stringify({ n: 'x', c: { ki: '9' }, k: { ki: ['ie', 'xx', 'ie', 'to'], zz: ['ie'], rg: 'ie' }, x: ['farm', 'zz', 'farm', 'school'], b: { ki: 'q' } }) });
ok(Zb.TW.k.ki.join() === 'ie,to' && !Zb.TW.k.zz && !Zb.TW.k.rg && Zb.TW.n === 9 && Zb.TW.x.join() === 'farm,school', 'おかしな 値は すてて 読む');

console.log(fails ? `\n${fails} NG` : '\nALL OK');
process.exit(fails ? 1 : 0);
