// 7級（7きゅうに ちょうせん）の 問題の 点検。公開ページでは 使わない。
// つかいかた：node k7-check.js index.html [こ数]   → さいごに ALL OK と 出れば よい
// ページの 中の 7級の 問題の つくりかた（g7…）を node で 動かして、1しゅるい・1レベルごとに たくさん つくり、
// 答えを 問題の 文と 図（座標）から 計算しなおして くらべる。せんたくし・たしかめかたの 式・図の 文字の かさなりも 見る。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
const N = +(process.argv[3] || 1500);
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  NG  ') + m); if (!c) fails++; };
const bad = {}; const note = (gid, msg, q) => { (bad[gid] = bad[gid] || []).push(msg + ' :: ' + JSON.stringify({ lead: strip(q.lead), prompt: strip(q.prompt), answer: q.answer }).slice(0, 400)); };
const cut = (from, to) => { const i = html.indexOf(from), j = html.indexOf(to, i + 1); if (i < 0 || j < 0) { console.log('NG：コードが 見つからない ' + from.slice(0, 30)); process.exit(1); } return html.slice(i, j); };
const line = re => { const m = html.match(re); if (!m) { console.log('NG：' + re); process.exit(1); } return m[0]; };
const strip = h => String(h || '').replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const G = (a, b) => b ? G(b, a % b) : a;
function lcmLoop(a, b) { for (let x = Math.max(a, b); ; x++) if (x % a === 0 && x % b === 0) return x; }
function gcdLoop(a, b) { let g = 1; for (let d = 1; d <= Math.min(a, b); d++) if (a % d === 0 && b % d === 0) g = d; return g; }
function nDiv(n) { let c = 0; for (let d = 1; d <= n; d++) if (n % d === 0) c++; return c; }
// 小数を 整数の 組に（ぴったり 計算する）
function D(t) { const m = String(t).match(/^(\d+)(?:\.(\d+))?$/); if (!m) throw new Error('not decimal: ' + t); const f = m[2] || ''; return { n: BigInt(m[1] + f), s: 10n ** BigInt(f.length) }; }
const eqFrac = (x, num, den) => x.n * den === num * x.s;   // x == num/den
function ansNum(q) { const m = strip(q.answer).match(/^(\d+(?:\.\d+)?)(.*)$/); return m ? { v: +m[1], t: m[1], unit: m[2] } : null; }

// ヒントの 式（a × b ＝ c など）を 計算しなおす
function checkHint(q) {
  const errs = [];
  const eqs = String(q.hint).match(/<div class="eq">([\s\S]*?)<\/div>/g) || [];
  for (const e of eqs) {
    const lines = e.replace(/<div class="eq">|<\/div>/g, '').split('<br>').map(strip);
    for (let L of lines) {
      L = L.replace(/^→\s*/, '').replace(/（[^）]*）/g, '');
      const m = L.match(/^([\d.\s×÷＋−()]+?)＝\s*([\d.]+)$/);
      if (!m) continue;
      const expr = m[1].replace(/×/g, '*').replace(/÷/g, '/').replace(/＋/g, '+').replace(/−/g, '-');
      if (!/[*\/+\-]/.test(expr)) continue;
      const v = Function('return (' + expr + ')')();
      if (!near(v, +m[2], 1e-9)) errs.push(`式が ちがう: ${L}（${v}）`);
    }
  }
  return errs;
}

// --- SVG を よむ ---
function parseSvg(svg) {
  const vb = svg.match(/viewBox="([\d.\s-]+)"/)[1].split(/\s+/).map(Number);
  const shape = (svg.match(/<path class="sv-shape" d="([^"]+)"/) || [])[1];
  const poly = shape ? shape.replace(/Z/g, '').split(/[ML]/).filter(Boolean).map(s => s.trim().split(/\s+/).map(Number)) : [];
  const ghosts = [...svg.matchAll(/<line class="sv-ghost" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map(m => m.slice(1).map(Number));
  const texts = [...svg.matchAll(/<text class="sv-t" x="([-\d.]+)" y="([-\d.]+)" text-anchor="(\w+)">([^<]*)<\/text>/g)].map(m => ({ x: +m[1], y: +m[2], a: m[3], t: m[4] }));
  return { vb, poly, ghosts, texts };
}
const tw = t => t.length * 9 + 2;   // 15px 太字の めやす（すこし 大きめ）
function box(t) { const w = tw(t.t); const x1 = t.a === 'start' ? t.x : t.a === 'end' ? t.x - w : t.x - w / 2; return { x1, x2: x1 + w, y1: t.y - 12, y2: t.y + 2 }; }
function segHitsBox(p, q, b) {   // 線分が 四角に かかるか
  const inside = (x, y) => x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2;
  if (inside(p[0], p[1]) || inside(q[0], q[1])) return true;
  const E = [[[b.x1, b.y1], [b.x2, b.y1]], [[b.x2, b.y1], [b.x2, b.y2]], [[b.x2, b.y2], [b.x1, b.y2]], [[b.x1, b.y2], [b.x1, b.y1]]];
  const cr = (a, b2, c) => (b2[0] - a[0]) * (c[1] - a[1]) - (b2[1] - a[1]) * (c[0] - a[0]);
  return E.some(([r, s]) => { const d1 = cr(p, q, r), d2 = cr(p, q, s), d3 = cr(r, s, p), d4 = cr(r, s, q); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)); });
}
function layoutErrs(f) {
  const errs = [], B = f.texts.map(box);
  B.forEach((b, i) => {
    if (b.x1 < f.vb[0] - 1 || b.x2 > f.vb[0] + f.vb[2] + 1 || b.y1 < f.vb[1] - 1 || b.y2 > f.vb[1] + f.vb[3] + 1) errs.push(`文字が 図の 外: ${f.texts[i].t}`);
    for (let j = 0; j < i; j++) { const c = B[j]; if (b.x1 < c.x2 && c.x1 < b.x2 && b.y1 < c.y2 && c.y1 < b.y2) errs.push(`文字が かさなる: ${f.texts[i].t} / ${f.texts[j].t}`); }
    const P = f.poly; for (let k = 0; k < P.length; k++) if (segHitsBox(P[k], P[(k + 1) % P.length], b)) { errs.push(`文字が 辺に かかる: ${f.texts[i].t}`); break; }
  });
  return errs;
}
const area2 = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

function checkArea(q, hard, errs) {
  const f = parseSvg(q.figure), P = f.poly, txt = strip(q.lead + ' ' + q.prompt), a = ansNum(q);
  const shape = /三角形/.test(txt) ? 'tri' : /平行四辺形/.test(txt) ? 'para' : /台形/.test(txt) ? 'trap' : '?';
  if (P.length !== (shape === 'tri' ? 3 : 4)) errs.push('頂点の 数が ちがう');
  const yMax = Math.max(...P.map(p => p[1])), yMin = Math.min(...P.map(p => p[1]));
  const hl = f.ghosts.filter(g => near(g[0], g[2], 0.05));
  if (hl.length !== 1) { errs.push('高さの 線が ない'); return; }
  const H = hl[0], Hpx = Math.abs(H[3] - H[1]);
  if (!near(Math.min(H[1], H[3]), yMin, 0.06) || !near(Math.max(H[1], H[3]), yMax, 0.06)) errs.push('高さの 線が 上から 下まで ない');
  // 高さの 線の 上の はしは 頂点か 上の 辺の 上
  const topPts = P.filter(p => near(p[1], yMin, 0.06)); const hx = H[0];
  if (!topPts.some(p => near(p[0], hx, 0.06)) && !(topPts.length === 2 && hx > Math.min(topPts[0][0], topPts[1][0]) && hx < Math.max(topPts[0][0], topPts[1][0]))) errs.push('高さの 線が 頂点から 出て いない');
  // 直角の しるし
  if (!new RegExp(`<path class="sv-dim" fill="none" d="M[\\d.]+ ${H[1] > H[3] ? H[1] : H[3]}V`).test(q.figure)) errs.push('直角の しるしが ない');
  const vals = f.texts.map(t => ({ ...t, v: +t.t.replace('cm', '') }));
  const baseT = vals.reduce((m, t) => t.y > m.y ? t : m, vals[0]);
  const bottom = []; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; if (near(p[1], yMax, 0.06) && near(r[1], yMax, 0.06)) bottom.push(len(p, r)); }
  if (bottom.length !== 1) { errs.push('底辺が 1本で ない'); return; }
  const u = bottom[0] / baseT.v;
  const used = new Set([baseT]);
  const hT = vals.find(t => !used.has(t) && near(t.v * u, Hpx, 0.6)); if (!hT) { errs.push('高さの 文字が 線の 長さと あわない'); return; } used.add(hT);
  if (shape === 'trap') {
    const topT = vals.reduce((m, t) => t.y < m.y ? t : m, vals[0]);
    const tops = []; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; if (near(p[1], yMin, 0.06) && near(r[1], yMin, 0.06)) tops.push(len(p, r)); }
    if (tops.length !== 1 || !near(tops[0] / u, topT.v, 0.06)) errs.push('上底の 文字が 図と あわない'); used.add(topT);
  }
  if (shape === 'para') { const e = i => len(P[i], P[(i + 1) % 4]); if (!near(e(0), e(2), 0.3) || !near(e(1), e(3), 0.3)) errs.push('平行四辺形に なって いない'); }
  vals.filter(t => !used.has(t)).forEach(t => { let hit = false; for (let i = 0; i < P.length; i++) if (near(len(P[i], P[(i + 1) % P.length]) / u, t.v, 0.06)) hit = true; if (!hit) errs.push(`辺の 文字 ${t.t} が 図と あわない`); });
  const S = area2(P) / (u * u);
  if (!near(S, a.v, a.v * 0.004)) errs.push(`図の 面積 ${S.toFixed(2)} と 答え ${a.v} が ちがう`);
  if (!near(a.v, Math.round(a.v), 1e-9)) errs.push('答えが 整数で ない');
  if (a.unit !== 'cm²') errs.push('単位');
  if (!hard) {   // ふつう：文の 数と 図の 数
    const nums = (txt.match(/(\d+)cm/g) || []).map(s => +s.replace('cm', ''));
    const want = shape === 'trap' ? [vals.find(t => t.y === Math.min(...vals.map(v => v.y))).v, baseT.v, hT.v] : [baseT.v, hT.v];
    if (JSON.stringify(nums) !== JSON.stringify(want)) errs.push(`文の 数 ${nums} と 図 ${want} が ちがう`);
  } else if (q.lead) errs.push('本番レベルでは 文に 数を 書かない はず');
  layoutErrs(f).forEach(e => errs.push(e));
  return shape;
}
function checkVol(q, hard, errs) {
  const txt = strip(q.lead + ' ' + q.prompt), a = ansNum(q);
  if (/水そう/.test(txt)) {
    const m = txt.match(/たて (\d+)cm、横 (\d+)cm、深さ (\d+)cm/); const V = m[1] * m[2] * m[3];
    if (V % 1000 || !near(a.v, V / 1000) || a.unit !== 'L') errs.push('水そうの 答え'); return 'tank';
  }
  const f = parseSvg(q.figure), byA = k => f.texts.filter(t => t.a === k).map(t => +t.t.replace('cm', ''));
  const [b] = byA('middle'), [c] = byA('end'), [d] = byA('start');
  if ([b, c, d].some(x => !x)) { errs.push('直方体の 文字が たりない'); return; }
  // 前の 面の 大きさと 文字
  const ep = q.figure.match(/<path class="sv-edge" stroke-linejoin="round" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)ZM[\d.]+ [\d.]+L([\d.]+) ([\d.]+)/).slice(1).map(Number);
  const W = ep[2] - ep[0], H = ep[5] - ep[3], dep = Math.hypot(ep[8] - ep[0], ep[9] - ep[1]);
  const u = W / b; if (!near(H / u, c, 0.08) || !near(dep / (u * Math.hypot(0.62, 0.46)), d, 0.08)) errs.push('直方体の 図の 大きさが 文字と あわない');
  const cube = /立方体/.test(txt);
  if (cube) { const m = txt.match(/1辺が (\d+)cm/); if (!(+m[1] === b && b === c && c === d)) errs.push('立方体の 辺'); }
  if (!near(a.v, b * c * d)) errs.push(`体積 ${b}×${c}×${d} と 答え ${a.v}`);
  if (a.unit !== 'cm³') errs.push('単位');
  if (!cube && !hard) { const m = txt.match(/たて (\d+)cm、横 (\d+)cm、高さ (\d+)cm/); if (!m || +m[1] !== d || +m[2] !== b || +m[3] !== c) errs.push('文の 長さと 図が ちがう'); }
  layoutErrs({ ...f, poly: [] }).forEach(e => errs.push(e));
  return cube ? 'cube' : 'box';
}
function checkAngle(q, errs) {
  const f = parseSvg(q.figure), P = f.poly, n = P.length, txt = strip(q.lead), a = ansNum(q);
  if (n !== (/四角形/.test(txt) ? 4 : 3)) errs.push('頂点の 数');
  const ang = P.map((v, i) => { const p = P[(i + n - 1) % n], r = P[(i + 1) % n]; const u1 = [p[0] - v[0], p[1] - v[1]], u2 = [r[0] - v[0], r[1] - v[1]]; return Math.acos((u1[0] * u2[0] + u1[1] * u2[1]) / (Math.hypot(...u1) * Math.hypot(...u2))) * 180 / Math.PI; });
  // 凸か
  const cr = P.map((v, i) => { const p = P[(i + n - 1) % n], r = P[(i + 1) % n]; return (v[0] - p[0]) * (r[1] - v[1]) - (v[1] - p[1]) * (r[0] - v[0]); });
  if (!(cr.every(c => c > 0) || cr.every(c => c < 0))) errs.push('凸でない');
  if (f.texts.length !== n) errs.push('文字の 数');
  const seen = new Set();
  f.texts.forEach(t => {
    let bi = 0, bd = 1e9; P.forEach((v, i) => { const d = Math.hypot(v[0] - t.x, v[1] - t.y + 5); if (d < bd) { bd = d; bi = i; } });
    if (seen.has(bi)) errs.push('2つの 文字が 同じ 角に'); seen.add(bi);
    const val = t.t === '㋐' ? a.v : +t.t.replace('°', '');
    if (!near(ang[bi], val, 0.6)) errs.push(`角 ${t.t} が 図では ${ang[bi].toFixed(1)}°`);
  });
  const known = f.texts.filter(t => t.t !== '㋐').map(t => +t.t.replace('°', ''));
  if (!near(known.reduce((x, y) => x + y, 0) + a.v, n === 3 ? 180 : 360)) errs.push('角の 和');
  if (a.unit !== '°') errs.push('単位');
  layoutErrs(f).forEach(e => errs.push(e));
  return n === 3 ? 'tri' : 'quad';
}
function checkAvg(q, errs) {
  const txt = strip(q.lead + ' ' + q.prompt), a = ansNum(q);
  let m;
  if ((m = txt.match(/テストを (\d+)回 受けて、平均点は (\d+)点でした。 (\d+)回目に 何点を とれば、(\d+)回の 平均点が (\d+)点/))) {
    const n = +m[1], m1 = +m[2], m2 = +m[5]; if (+m[3] !== n + 1 || +m[4] !== n + 1) errs.push('回数');
    const x = m2 * (n + 1) - m1 * n; if (a.v !== x || x > 100 || x < 0) errs.push(`逆算 ${x}`); return 'back';
  }
  const list = [...strip(q.lead).matchAll(/(\d+)(点|g|分|m)(?=、|でした)/g)];
  if (!list.length) { errs.push('数の ならびが よめない'); return; }
  const v = list.map(x => +x[1]), u = list[0][2], cnt = { '点': 5, 'g': 4, '分': 5, 'm': 4 }[u];
  if (list.some(x => x[2] !== u)) errs.push('単位が そろって いない');
  if (v.length !== cnt) errs.push('数の こ数');
  const mean = v.reduce((x, y) => x + y, 0) / v.length;
  if (!near(mean, a.v) || a.unit !== u) errs.push(`平均 ${mean} と 答え ${a.v}${a.unit}`);
  return 'mean';
}
function checkMult(q, errs) {
  const txt = strip(q.lead + ' ' + q.prompt), a = ansNum(q); let m;
  if ((m = txt.match(/(\d+)と (\d+)の 最小公倍数/))) { if (a.v !== lcmLoop(+m[1], +m[2])) errs.push('最小公倍数'); return 'lcm'; }
  if ((m = txt.match(/(\d+)と (\d+)の 最大公約数/))) { if (a.v !== gcdLoop(+m[1], +m[2])) errs.push('最大公約数'); return 'gcd'; }
  if ((m = txt.match(/(\d+)の 約数は、ぜんぶで/))) { if (a.v !== nDiv(+m[1]) || a.unit !== 'こ') errs.push('約数の こ数'); return 'count'; }
  if ((m = txt.match(/Aの バスは (\d+)分ごとに、Bの バスは (\d+)分ごと/))) { if (a.v !== lcmLoop(+m[1], +m[2]) || a.unit !== '分後') errs.push('バス'); return 'bus'; }
  if ((m = txt.match(/たて (\d+)cm、横 (\d+)cmの 長方形の カード/))) { if (a.v !== lcmLoop(+m[1], +m[2]) || a.unit !== 'cm') errs.push('カード'); return 'tile'; }
  errs.push('文が よめない'); return '?';
}
function checkDec(q, errs) {
  const txt = strip(q.lead + ' ' + q.prompt), at = ansNum(q); let m;
  const A = D(at.t);
  if (q.gid === 'k7decmul') { m = strip(q.prompt).match(/^([\d.]+) × ([\d.]+)$/); const x = D(m[1]), y = D(m[2]); if (!eqFrac(A, x.n * y.n, x.s * y.s)) errs.push('かけ算'); if (!/\./.test(m[1]) || !/\./.test(m[2])) errs.push('小数×小数に なって いない'); return 'mul'; }
  if (q.gid === 'k7decdiv') { m = strip(q.prompt).match(/^([\d.]+) ÷ ([\d.]+)$/); const x = D(m[1]), y = D(m[2]); if (!eqFrac(A, x.n * y.s, x.s * y.n)) errs.push('わり算'); if (!/\./.test(m[2])) errs.push('わる数が 小数で ない'); return 'div'; }
  if ((m = txt.match(/1mの ねだんが (\d+)円の リボン.*リボンを ([\d.]+)m 買う/))) { const x = D(m[1]), y = D(m[2]); if (!eqFrac(A, x.n * y.n, x.s * y.s) || at.unit !== '円' || /\./.test(at.t)) errs.push('リボン'); return 'price'; }
  if ((m = txt.match(/1mの 重さが ([\d.]+)kgの 鉄の ぼう.*ぼう ([\d.]+)mの 重さ/))) { const x = D(m[1]), y = D(m[2]); if (!eqFrac(A, x.n * y.n, x.s * y.s) || at.unit !== 'kg') errs.push('ぼう ×'); return 'wmul'; }
  if ((m = txt.match(/長さが ([\d.]+)mで、重さが ([\d.]+)kgの/))) { const L = D(m[1]), W = D(m[2]); if (!eqFrac(A, W.n * L.s, W.s * L.n) || at.unit !== 'kg') errs.push('ぼう ÷'); return 'wdiv'; }
  errs.push('文が よめない'); return '?';
}


// ページの コードを 切りだして 動かす（document は つかわない ところだけ）
const code = [
  cut("const LV_KEY='sansu8.level';", '/* ================= figures ================= */'),
  line(/^const NAMES=.*$/m), line(/^const nr=.*$/m), line(/^const T_=.*$/m),
  line(/^let FORCE=null;$/m), line(/^const withF=.*$/m),
  cut('/* ================= 7きゅうに ちょうせん', '\nconst CATS={'),
  cut('const K7U=[', '\nK7U.forEach('),
  cut('function hissanOps(f){', '\nfunction drawOps('),
  cut('function specOf(answerHtml){', '\nfunction fieldsFor('),
].join('\n');
const env = { localStorage: { getItem: () => null, setItem() { } }, window: { localStorage: { getItem: () => null } }, plain: strip };
const P = new Function(...Object.keys(env), code + '\nreturn {K7GENS,K7U,hissanOps,specOf,setLV(v){LV=v;}};')(...Object.values(env));
const makeOne = g => { let q = null; for (let t = 0; t < 80 && !q; t++) q = g(); return q; };

console.log('[しくみ]');
const gids = { g7DecMul: 'k7decmul', g7DecDiv: 'k7decdiv', g7DecWord: 'k7decword', g7Area: 'k7area', g7Volume: 'k7vol', g7AngleSum: 'k7angle', g7Average: 'k7avg', g7Multiple: 'k7mult' };
ok(P.K7GENS.map(g => g.name).join() === Object.keys(gids).join(), '7級の 問題は 8しゅるい：' + P.K7GENS.map(g => g.name).join(' '));
const CAT = ['keisan', 'menseki', 'bunsu', 'tokei', 'graph', 'bunshou', 'zukei', 'kimari'];
ok(P.K7GENS.every(g => g.homes && g.homes.length && g.homes.every(h => CAT.includes(h) && !['tokei', 'graph', 'kimari'].includes(h))), 'まぜる 先（homes）は けいさん・めんせき・しょうすう・ぶんしょうだい・ずけい');
ok(Object.values(gids).every(id => html.includes(id + ":'7級：")), 'きろくの 名前（GIDJA）が ある');
ok(html.includes("CATS.kyu7={label:'7きゅうに ちょうせん',gens:K7GENS};") && html.includes('id="k7Btn"') && html.includes("start('kyu7')") && html.includes('id="k7menu"') && html.includes('id="k7video"'), '「7きゅうに ちょうせん」の ボタン・メニュー・どうがの 画面');
ok(html.includes("const MIX7_KEY='sansu8.mix7';") && html.includes('id="optMix7"') && html.includes("if(!mix7On||K7CAT(cat)||qs.length<5)return qs;") && html.includes('qs[ri(1,qs.length-1)]=q;'), 'まぜる 設定（sansu8.mix7）と、2〜5もんめに 1もん（7きゅうの 回には まぜない）');
console.log('[分野と どうが]');
ok(P.K7U.map(u => u.id).join() === 'k7u1,k7u2,k7u3,k7u4,k7u5,k7u6,k7u7' && P.K7U.every((u, i) => u.v === 'k7-' + (i + 1)), '分野は 7つ（k7u1〜k7u7、どうがは k7-1〜k7-7）');
{
  const path = require('path'), root = path.dirname(path.resolve(process.argv[2] || 'index.html')), vdir = path.join(root, 'videos'), src = path.join(root, 'video-src');
  const miss = P.K7U.flatMap(u => [u.v + '.mp4', u.v + '.jpg', u.v + '-s.jpg']).filter(f => !fs.existsSync(path.join(vdir, f)));
  ok(!miss.length, 'どうが・ポスター・小さな 絵の ファイルが ある' + (miss.length ? '：たりない ' + miss.join(' ') : ''));
  /* mp4 の 中の トラック（絵 vide・音 soun）と 長さ */
  const tracks = f => {
    const b = fs.readFileSync(f), out = [];
    const walk = (s, e, t) => {
      for (let o = s; o + 8 <= e;) {
        let n = b.readUInt32BE(o), h = 8; const k = b.toString('latin1', o + 4, o + 8);
        if (n === 1) { n = Number(b.readBigUInt64BE(o + 8)); h = 16; } if (n === 0) n = e - o; if (n < 8) break;
        if (k === 'trak') { const x = {}; walk(o + h, o + n, x); out.push(x); }
        else if (k === 'moov' || k === 'mdia') walk(o + h, o + n, t);
        else if (t && k === 'hdlr') t.kind = b.toString('latin1', o + h + 8, o + h + 12);
        else if (t && k === 'mdhd') { const v = b[o + h]; t.sec = v === 1 ? Number(b.readBigUInt64BE(o + h + 24)) / b.readUInt32BE(o + h + 20) : b.readUInt32BE(o + h + 16) / b.readUInt32BE(o + h + 12); }
        o += n;
      }
    };
    walk(0, b.length, null); return out;
  };
  /* こえ：台本（say.js）・こえの 長さ（koe.js）と 動画が あっているか。どうがを 写す しくみ（lib.js）を そのまま よんで、のばした あとの ときを 出す */
  if (!miss.length) {
    const V = new Function(['lib.js', ...P.K7U.map((_, i) => `v${i + 1}.js`), 'say.js', 'koe.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n') + '\nreturn {vids:info(),VIDEOS,SAY,KOE};')();
    for (const u of P.K7U) {
      const vi = V.vids.findIndex(v => v.id === u.v), v = V.vids[vi], probs = [], tr = tracks(path.join(vdir, u.v + '.mp4'));
      const starts = []; v.scenes.reduce((a, d, i) => (starts[i] = a, a + d), 0);
      const total = v.scenes.reduce((a, d) => a + d, 0), vt = tr.filter(t => t.kind === 'vide'), at = tr.filter(t => t.kind === 'soun');
      if (vt.length !== 1 || at.length !== 1) probs.push(`絵 ${vt.length}・音 ${at.length} トラック`);
      else {
        if (Math.abs(vt[0].sec - total) > 0.15) probs.push(`動画の 長さが 台本と ちがう（${vt[0].sec.toFixed(2)}／${total.toFixed(2)}。render.js を うごかす）`);
        if (Math.abs(at[0].sec - vt[0].sec) > 0.15) probs.push(`音の 長さ ${at[0].sec.toFixed(2)}`);
      }
      const cs = v.say.map(([si, t, len]) => ({ a: starts[si] + t, len }));
      if (cs.length < 10 || cs.some(c => !(c.len > 0.3))) probs.push('こえが たりない');
      cs.forEach((c, i) => {
        const nxt = i + 1 < cs.length ? cs[i + 1].a : total;
        if (nxt - c.a < c.len + 0.35) probs.push(`#${i + 1} こえが おさまらない（${(nxt - c.a).toFixed(2)} < ${c.len}）`);
      });
      const last = V.VIDEOS[vi].scenes[V.VIDEOS[vi].scenes.length - 1].draw(2);
      if (!last.includes('tohoku-f01') || !last.includes('CC BY 4.0')) probs.push('さいごの 画面に こえの 出典が ない');
      ok(!probs.length, `${u.v}：こえ ${cs.length}こ（動画の 中）、${total.toFixed(1)}びょう` + (probs.length ? '：' + [...new Set(probs)].slice(0, 4).join(' / ') : ''));
    }
    ok(html.includes('HTS voice tohoku-f01') && html.includes('creativecommons.org/licenses/by/4.0'), '「おうちの方へ」に こえの 出典（CC BY 4.0）が ある');
    ok(!/speechSynthesis/.test(html) && html.includes('v.muted=!k7Voice;'), 'こえは 動画の 音だけ（端末の 読み上げは つかわない）。「こえ：なし」は 動画の 音を けす');
  }
  const want = { k7u1: { k7decmul: 1, 'k7decword:mul': 1, 'k7decword:price': 1 }, k7u2: { k7decdiv: 1, 'k7decword:div': 1 }, k7u3: { k7area: 1 }, k7u4: { k7vol: 1 }, k7u5: { k7angle: 1 }, k7u6: { k7avg: 1 }, k7u7: { k7mult: 1 } };
  for (const lv of ['normal', 'hard']) {
    P.setLV(lv);
    for (const u of P.K7U) {
      const seen = {}; let bad = 0;
      for (let i = 0; i < 300; i++) for (const g of u.gens) { const q = makeOne(g); if (!q) { bad++; continue; } const k = q.gid + (q.gid === 'k7decword' ? ':' + q.p.mode : ''); seen[k] = (seen[k] || 0) + 1; if (!want[u.id][k]) bad++; }
      ok(!bad && Object.keys(want[u.id]).every(k => seen[k]), `${lv} ${u.id} ${u.t}：${Object.entries(seen).map(([k, v]) => k + ' ' + v).join('・')}`);
    }
  }
  P.setLV('hard');
}
ok(!/CATS\.all=\{[^\n]*K7GENS/.test(html) && !/const EXAM=[\s\S]*?g7[A-Z][\s\S]*?const EXAM_SLOTS/.test(html), '本番の 配分（EXAM）と「ぜんぶ まぜる」の もとには 入れない');

console.log('[問題と 答え]');
const kinds = {};
for (const lv of ['normal', 'hard']) {
  P.setLV(lv); const hard = lv === 'hard';
  for (const g of P.K7GENS) {
    let errN = 0, nul = 0;
    for (let i = 0; i < N; i++) {
      const q0 = makeOne(g); if (!q0) { nul++; continue; }
      const q = JSON.parse(JSON.stringify(q0)); if (q.hissan) q._ops = P.hissanOps(q.hissan); q._spec = P.specOf(q.answer);
      const errs = [];
      if (q.gid !== gids[g.name]) errs.push('gid');
      const all = [q.lead, q.prompt, q.answer, q.hint, q.summary, q.figure || '', ...q.choices.map(c => c.html)].join(' ');
      if (/undefined|NaN|null|Infinity|《|》/.test(all)) errs.push('へんな 文字');
      if (q.cat !== 'kyu7' || !q.k7) errs.push('cat');
      const a = ansNum(q); if (!a) { errN++; note(q.gid, '答えが 数で ない', q); continue; }
      if (!q._spec || q._spec.kind !== 'num' || !near(q._spec.v, a.v) || q._spec.unit !== a.unit) errs.push('うつ形で よめない');
      const oks = q.choices.filter(c => c.ok);
      if (q.choices.length !== 4 || oks.length !== 1 || strip(oks[0].html) !== strip(q.answer)) errs.push('せんたくし');
      if (new Set(q.choices.map(c => strip(c.html))).size !== 4) errs.push('同じ せんたくし');
      q.choices.filter(c => !c.ok).forEach(c => { const m = strip(c.html).match(/^(\d+(?:\.\d+)?)(.*)$/); if (!m) errs.push('せんたくしが 数で ない'); else { if (near(+m[1], a.v)) errs.push('正解が 2つ'); if (m[2] !== a.unit) errs.push('せんたくしの 単位'); } });
      checkHint(q).forEach(e => errs.push(e));
      if (!strip(q.hint).includes(a.t)) errs.push('ヒントに 答えが ない');
      let k = '?';
      if (q.gid === 'k7area') k = checkArea(q, hard, errs);
      else if (q.gid === 'k7vol') k = checkVol(q, hard, errs);
      else if (q.gid === 'k7angle') k = checkAngle(q, errs);
      else if (q.gid === 'k7avg') k = checkAvg(q, errs);
      else if (q.gid === 'k7mult') k = checkMult(q, errs);
      else k = checkDec(q, errs);
      if (q.gid === 'k7decmul') {
        const o = q._ops, row = r => o.T.filter(t => t.row === r && /\d/.test(t.t)).sort((x, y) => x.col - y.col);
        const [x, y] = strip(q.prompt).split(' × ');
        [[x, 1], [y, 2]].forEach(([v, r]) => {
          const ds = row(r); if (ds.map(t => t.t).join('') !== v.replace('.', '')) errs.push('筆算の 数字');
          const f = (v.split('.')[1] || '').length, dot = o.D.find(d => d.row === r);
          if (f && (!dot || dot.col !== ds[ds.length - 1].col - f + 1)) errs.push('筆算の 小数点');
          if (ds[ds.length - 1].col !== row(1)[row(1).length - 1].col) errs.push('筆算の 右はし');
        });
      }
      kinds[lv + ' ' + q.gid + ' ' + k] = (kinds[lv + ' ' + q.gid + ' ' + k] || 0) + 1;
      if (errs.length) { errN++; note(q.gid, [...new Set(errs)].join(' / '), q); }
    }
    ok(nul === 0 && errN === 0, `${lv} ${g.name}：${N}もん（つくれなかった ${nul}・まちがい ${errN}）`);
  }
}
console.log('しゅるいの 内わけ：' + Object.entries(kinds).map(([k, v]) => k.split(' ').slice(1).join(':') + (k.startsWith('hard') ? '(本番)' : '') + ' ' + v).join('、'));
for (const [g, list] of Object.entries(bad)) { console.log('---', g, list.length); list.slice(0, 6).forEach(x => console.log('   ', x)); }
console.log(fails ? `\n${fails} NG` : '\nALL OK');
