/* ⑦ ばいすうと やくすう */
(function () {
  const NX0 = 160, NU = 40, NY = 340, nx = v => NX0 + v * NU;
  function numLine(t, a = 0, o = {}) {
    const u = op(t, a); if (u <= 0) return '';
    let s = line(NX0 - 20, NY, nx(24) + 24, NY, { w: 4, op: u });
    for (let v = 0; v <= 24; v++) {
      s += line(nx(v), NY - 8, nx(v), NY + 8, { w: 2.5, op: u });
      if (!o.few || v === 0) s += N(nx(v) - (o.few ? 22 : 0), NY + (o.few ? 0 : 34), String(v), { size: o.few ? 30 : 22, c: C.muted, op: u });
    }

    return s;
  }
  /* n ずつ とぶ（up：上か 下か）。a から step びょうごと */
  function hops(t, n, a, step, col, up, o = {}) {
    let s = '';
    for (let k = 0; (k + 1) * n <= 24; k++) {
      const at = a + k * step, u = op(t, at, 0.25);
      if (u <= 0) break;
      s += arrow(nx(k * n) + 4, NY + (up ? -10 : 10), nx((k + 1) * n) - 4, NY + (up ? -10 : 10), { h: up ? -n * 9 : n * 9, c: col, w: 4, hs: 11, op: u });
      if (!o.noDot) s += circ(nx((k + 1) * n), NY, 12, { fill: col, op: op(t, at + 0.2, 0.2) });
    }
    return s;
  }
  VIDEOS.push({
    id: 'k7-7', no: '⑦', title: 'ばいすうと やくすう', thumb: [2, 14.5],
    scenes: [
      titleScene('⑦', 'ばいすうと やくすう', '公倍数《こうばいすう》・公約数《こうやくすう》'),
      { d: 11, cap: [[0.2, '3の 倍数《ばいすう》は、3に 1、2、3 … を かけた 数'], [5.2, '3、6、9、12、15、18、21、24 …（3の だんの こたえ）']],
        draw: t => {
          let s = numLine(t, 0.1) + hops(t, 3, 1.4, 0.45, C.blue, true);
          for (let k = 1; k <= 8; k++) s += N(nx(3 * k), NY - 92, String(3 * k), { size: 34, c: C.blue, op: op(t, 1.6 + (k - 1) * 0.45) });
          return s;
        } },
      { d: 15, cap: [[0.2, '4の 倍数《ばいすう》（上）と、6の 倍数（下）'], [6, 'どちらにも ある 数を 公倍数《こうばいすう》と いう'], [10, 'いちばん 小さい 公倍数を 最小公倍数《さいしょうこうばいすう》と いう']],
        draw: t => {
          let s = numLine(t, 0.1, { few: true }) + hops(t, 4, 0.8, 0.4, C.blue, true) + hops(t, 6, 3.4, 0.5, C.pen, false);
          for (let k = 1; k <= 6; k++) s += N(nx(4 * k), NY - 104, String(4 * k), { size: 32, c: C.blue, op: op(t, 1.0 + (k - 1) * 0.4) });
          for (let k = 1; k <= 4; k++) s += N(nx(6 * k), NY + 104, String(6 * k), { size: 32, c: C.pen, op: op(t, 3.6 + (k - 1) * 0.5) });
          [12, 24].forEach(v => { s += box(nx(v) - 34, NY - 136, 68, 272, { fill: 'none', st: C.grn, sw: 5, r: 30, op: op(t, 6) }); });
          s += T(nx(12), NY - 190, '最小公倍数《さいしょうこうばいすう》 12', { size: 34, c: C.grn, op: op(t, 10), sc: pulse(t, 10.4), w: 600 });
          return s;
        } },
      { d: 10, cap: [[0.2, '4分ごとの バスと 6分ごとの バスが、いっしょに でた'], [4.6, 'つぎに いっしょに でるのは、最小公倍数の 12分後《ふんご》']],
        draw: t => {
          let s = numLine(t, 0.1, { few: true }) + hops(t, 4, 0.1, 0.01, C.blue, true) + hops(t, 6, 0.1, 0.01, C.pen, false);
          for (let k = 1; k <= 6; k++) s += N(nx(4 * k), NY - 104, `${4 * k}分`, { size: 28, c: C.blue, op: op(t, 0.3) });
          for (let k = 1; k <= 4; k++) s += N(nx(6 * k), NY + 104, `${6 * k}分`, { size: 28, c: C.pen, op: op(t, 0.3) });
          s += T(nx(2), NY - 165, 'A 4分ごと', { size: 30, c: C.blue, op: op(t, 0.3), w: 260 }) + T(nx(3), NY + 165, 'B 6分ごと', { size: 30, c: C.pen, op: op(t, 0.3), w: 260 });
          s += box(nx(12) - 34, NY - 136, 68, 272, { fill: 'none', st: C.grn, sw: 5, r: 30, op: op(t, 4.6) });
          s += T(nx(12), NY - 190, '12分後《ふんご》', { size: 40, c: C.grn, op: op(t, 4.6), sc: pulse(t, 5), w: 400 });
          return s;
        } },
      { d: 18, cap: [[0.2, '12を わりきれる 数を、12の 約数《やくすう》と いう'], [2.2, '12この タイルを 長方形《ちょうほうけい》に ならべて みよう'], [4.6, '2 × 6'], [8.4, '3 × 4'], [11.8, 'かけて 12に なる くみから、約数が わかる'], [15, '12の 約数は 1、2、3、4、6、12 の 6こ']],
        draw: t => {
          let s = '';
          const lay = (r, c) => k => { const row = Math.floor(k / c), col = k % c, w = c * 48, h = r * 48; return [480 - w / 2 + col * 48, 300 - h / 2 + row * 48]; };
          const L1 = lay(1, 12), L2 = lay(2, 6), L3 = lay(3, 4), u2 = E(t, 4.6, 6.0), u3 = E(t, 8.4, 9.8);
          for (let k = 0; k < 12; k++) {
            const a = L1(k), b = L2(k), c = L3(k);
            let p = [lp(a[0], b[0], u2), lp(a[1], b[1], u2)]; if (u3 > 0) p = [lp(b[0], c[0], u3), lp(b[1], c[1], u3)];
            s += `<rect x="${f1(p[0] + 2)}" y="${f1(p[1] + 2)}" width="44" height="44" rx="6" fill="#F6C77A" stroke="${C.ink}" stroke-width="2.5" opacity="${op(t, 0.2 + k * 0.05).toFixed(3)}"/>`;
          }
          const lab = t < 4.6 ? '1 × 12' : t < 8.4 ? '2 × 6' : '3 × 4';
          s += T(480, 470, lab, { size: 48, c: C.blue, op: op(t, 1.0) });
          s += T(1040, 160, '1 と 12', { size: 44, op: op(t, 2.2), w: 320 }) + T(1040, 240, '2 と 6', { size: 44, op: op(t, 6.0), w: 320 }) + T(1040, 320, '3 と 4', { size: 44, op: op(t, 9.8), w: 320 });
          s += T(1040, 420, '1・2・3・4・6・12', { size: 38, c: C.pen, op: op(t, 15), sc: pulse(t, 15.4), w: 360 });
          return s;
        } },
      { d: 15, cap: [[0.2, '12の 約数《やくすう》と 18の 約数'], [3.4, 'どちらにも ある 数を 公約数《こうやくすう》と いう'], [8.4, 'いちばん 大きい 公約数を 最大公約数《さいだいこうやくすう》と いう']],
        draw: t => {
          let s = '';
          const A = [1, 2, 3, 4, 6, 12], B = [1, 2, 3, 6, 9, 18], xs = i => 400 + i * 94;
          s += T(320, 200, '12の 約数', { size: 38, a: 'r', op: op(t, 0.2), w: 300 }) + T(320, 340, '18の 約数', { size: 38, a: 'r', op: op(t, 1.0), w: 300 });
          A.forEach((v, i) => { s += N(xs(i), 200, String(v), { size: 50, op: op(t, 0.4 + i * 0.12) }); });
          B.forEach((v, i) => { s += N(xs(i), 340, String(v), { size: 50, op: op(t, 1.2 + i * 0.12) }); });
          const common = [1, 2, 3, 6];
          A.forEach((v, i) => { if (common.includes(v)) s += circ(xs(i), 200, 40, { st: C.grn, sw: 5, op: op(t, 3.6) }); });
          B.forEach((v, i) => { if (common.includes(v)) s += circ(xs(i), 340, 40, { st: C.grn, sw: 5, op: op(t, 3.6) }); });
          s += T(640, 450, '公約数《こうやくすう》：1・2・3・6', { size: 42, c: C.grn, op: op(t, 4.4), w: 800 });
          s += circ(xs(4), 200, 46, { st: C.pen, sw: 6, op: op(t, 8.4) }) + circ(xs(3), 340, 46, { st: C.pen, sw: 6, op: op(t, 8.4) });
          s += T(1100, 270, '最大公約数《さいだいこうやくすう》 6', { size: 34, c: C.pen, op: op(t, 8.8), sc: pulse(t, 9.2), w: 380 });
          return s;
        } },
      { d: 11, cap: [],
        draw: t => memo(120, 90, 1040, 480, 'おぼえよう', ['倍数《ばいすう》：3の 倍数は 3、6、9、12 …', '約数《やくすう》：12の 約数は 1、2、3、4、6、12', '公倍数《こうばいすう》・公約数《こうやくすう》は、どちらにも ある 数', '最小《さいしょう》は いちばん 小さい、最大《さいだい》は いちばん 大きい'], t, 0.2, { lh: 88, step: 1.4, size: 36 }) },
      endScene()
    ]
  });
})();
