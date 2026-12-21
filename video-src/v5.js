/* ⑤ かくの おおきさ（三角形・四角形の 角の 和） */
(function () {
  const RAD = Math.PI / 180;
  /* 内角 angs から 形を つくる（四角形は L1 を きめて のこりを 計算）。かえす 点は 数学の むき（y が 上） */
  function shape(angs, L1r = 0.8) {
    if (angs.length === 3) { const [A, B, Cc] = angs, L = 10, s = L * Math.sin(B * RAD) / Math.sin(Cc * RAD); return [[0, 0], [L, 0], [s * Math.cos(A * RAD), s * Math.sin(A * RAD)]]; }
    const L0 = 10, dirs = [0]; let th = 0; for (let i = 1; i < 4; i++) { th += 180 - angs[i]; dirs.push(th); }
    const P = [[0, 0], [L0, 0]]; P.push([L0 + L0 * L1r * Math.cos(dirs[1] * RAD), L0 * L1r * Math.sin(dirs[1] * RAD)]);
    const e2 = [Math.cos(dirs[2] * RAD), Math.sin(dirs[2] * RAD)], e3 = [Math.cos(dirs[3] * RAD), Math.sin(dirs[3] * RAD)], r = [-P[2][0], -P[2][1]];
    const det = e2[0] * e3[1] - e2[1] * e3[0], L2 = (r[0] * e3[1] - r[1] * e3[0]) / det;
    P.push([P[2][0] + L2 * e2[0], P[2][1] + L2 * e2[1]]);
    return P;
  }
  /* 数学の 点 → 画面（cx,cy の まわりに、はば w・高さ h に おさめる） */
  function fit(P, cx, cy, w, h) {
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
    const k = Math.min(w / (mxx - mnx), h / (mxy - mny));
    return P.map(p => [cx + (p[0] - (mnx + mxx) / 2) * k, cy - (p[1] - (mny + mxy) / 2) * k]);
  }
  const dirOf = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / RAD;   // 画面の 点から 数学の むき（度）
  function span(Q, i) {   // 内角の はじまりの むき と 大きさ（反時計まわり）
    const n = Q.length, v = Q[i], nx = Q[(i + 1) % n], pv = Q[(i + n - 1) % n];
    let a0 = dirOf(v, nx), a1 = dirOf(v, pv); let d = a1 - a0; while (d < 0) d += 360; while (d >= 360) d -= 360;
    return [a0, d];
  }
  /* おうぎ形（かなめ 0,0、a0 から d 度、半径 r）を 画面の パスに */
  function sector(a0, d, r) {
    const p = a => [r * Math.cos(a * RAD), -r * Math.sin(a * RAD)];
    const s = p(a0), e = p(a0 + d);
    return `M0 0L${f1(s[0])} ${f1(s[1])}A${r} ${r} 0 ${d > 180 ? 1 : 0} 0 ${f1(e[0])} ${f1(e[1])}Z`;
  }
  function labels(Q, angs, lab, o = {}) {
    let s = '';
    Q.forEach((v, i) => {
      const [a0, d] = span(Q, i), mid = (a0 + d / 2) * RAD, sz = o.size || 36, hw = lab[i].length * sz * 0.3 + 4, hh = sz * 0.42;
      const bx = Math.cos(mid), by = -Math.sin(mid), n = Q.length, nb = [Q[(i + 1) % n], Q[(i + n - 1) % n]];
      /* 文字の はこが となりの 2つの 辺に かからない ところまで はなす */
      let dist = Math.max(46, 30 / Math.sin(d * RAD / 2));
      for (let k = 0; k < 40; k++) {
        const cx = v[0] + bx * dist, cy = v[1] + by * dist, b = { x1: cx - hw - 6, x2: cx + hw + 6, y1: cy - hh - 6, y2: cy + hh + 6 };
        if (!nb.some(q => segBox(v, q, b)) && Math.hypot(Math.max(b.x1 - v[0], 0, v[0] - b.x2), Math.max(b.y1 - v[1], 0, v[1] - b.y2)) > 30) break;
        dist += 4;
      }
      s += `<path d="${sector(a0, d, 26).replace(/^M0 0L/, 'M').replace(/Z$/, '')}" transform="translate(${f1(v[0])} ${f1(v[1])})" fill="none" stroke="${C.muted}" stroke-width="2.5"/>`;
      s += T(v[0] + bx * dist, v[1] + by * dist, lab[i], { size: sz, c: lab[i] === '㋐' ? C.pen : C.ink, w: 200, op: o.op });
    });
    return s;
  }
  function segBox(p, q, b) {
    const inb = (x, y) => x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2;
    if (inb(p[0], p[1]) || inb(q[0], q[1])) return true;
    const cr = (a, c, e) => (c[0] - a[0]) * (e[1] - a[1]) - (c[1] - a[1]) * (e[0] - a[0]);
    const E4 = [[[b.x1, b.y1], [b.x2, b.y1]], [[b.x2, b.y1], [b.x2, b.y2]], [[b.x2, b.y2], [b.x1, b.y2]], [[b.x1, b.y2], [b.x1, b.y1]]];
    return E4.some(([r, w]) => ((cr(p, q, r) > 0) !== (cr(p, q, w) > 0)) && ((cr(r, w, p) > 0) !== (cr(r, w, q) > 0)));
  }
  const COL = ['#F49AB8', '#8DB4EA', '#8ED6B1', '#F6C77A'];
  VIDEOS.push({
    id: 'k7-5', no: '⑤', title: 'かくの おおきさ', thumb: [1, 20.5],
    scenes: [
      titleScene('⑤', 'かくの おおきさ', '三角形《さんかくけい》・四角形《しかくけい》の 角《かく》'),
      { d: 21, cap: [[0.2, '三角形《さんかくけい》の 3つの 角《かく》'], [2.6, 'この 3つを ちぎって、あつめて みると…'], [8.4, 'まっすぐ（一直線《いっちょくせん》）に なった！'], [11.6, '一直線は 180°。だから 3つの 角を たすと 180°']],
        draw: t => {
          const angs = [50, 60, 70], Q = fit(shape(angs), 520, 215, 440, 230);
          let s = poly(Q, { fill: '#fff', sw: 4, op: op(t, 0.2) });
          const Pt = [640, 500], R0 = 64;
          s += line(380, 500, 900, 500, { w: 5, op: op(t, 7.8) });
          const target = [0, angs[0], angs[0] + angs[1]];
          Q.forEach((v, i) => {
            const [a0, d] = span(Q, i), u = E(t, 3.4 + i * 1.2, 5.6 + i * 1.2);
            const x = lp(v[0], Pt[0], u), y = lp(v[1], Pt[1], u);
            let rot = target[i] - a0; while (rot > 180) rot -= 360; while (rot < -180) rot += 360;
            s += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(-rot * u)})" opacity="${op(t, 0.8 + i * 0.3).toFixed(3)}"><path d="${sector(a0, d, R0)}" fill="${COL[i]}" stroke="${C.ink}" stroke-width="2"/></g>`;
            if (u < 0.05) s += T(v[0] + Math.cos((a0 + d / 2) * RAD) * 96, v[1] - Math.sin((a0 + d / 2) * RAD) * 96, angs[i] + '°', { size: 36, op: op(t, 1.2 + i * 0.3) * (1 - E(t, 3.2, 3.4)), w: 200 });
          });
          s += `<path d="M${Pt[0] - 96} ${Pt[1]}A96 96 0 0 1 ${Pt[0] + 96} ${Pt[1]}" fill="none" stroke="${C.pen}" stroke-width="5" opacity="${op(t, 8.4).toFixed(3)}"/>`;
          s += T(Pt[0] + 120, Pt[1] - 70, '180°', { size: 48, c: C.pen, a: 'l', op: op(t, 8.6), sc: pulse(t, 9), w: 200 });
          s += T(1040, 300, '50° ＋ 60° ＋ 70°', { size: 38, op: op(t, 11.6), w: 420 }) + T(1040, 370, '＝ 180°', { size: 48, c: C.pen, op: op(t, 12.4), w: 420 });
          return s;
        } },
      { d: 12, cap: [[0.2, '㋐の 角《かく》は 何度《なんど》？'], [3.2, '180 − 70 − 50 ＝ 60'], [7, '㋐は 60°']],
        draw: t => {
          const angs = [70, 50, 60], Q = fit(shape(angs), 470, 300, 520, 330);
          let s = poly(Q, { fill: C.shape, sw: 4, op: op(t, 0.2) }) + labels(Q, angs, ['70°', '50°', t > 7 ? '60°' : '㋐'], { op: op(t, 0.4) });
          s += T(1000, 280, '180 − 70 − 50', { size: 46, op: op(t, 3.2), w: 460 }) + T(1000, 360, '＝ 60', { size: 56, c: C.pen, op: op(t, 4.4), sc: pulse(t, 7), w: 460 });
          return s;
        } },
      { d: 16, cap: [[0.2, '四角形《しかくけい》の 4つの 角《かく》を たすと？'], [2.8, 'ななめに 線を ひくと、三角形《さんかくけい》が 2つ'], [6.6, '三角形 1つで 180°。2つで 180 × 2 ＝ 360°'], [11, '四角形の 4つの 角を たすと 360°']],
        draw: t => {
          const Q = fit(shape([80, 95, 110, 75], 0.8), 470, 300, 500, 330);
          let s = '';
          const u = op(t, 4.2);
          s += poly([Q[0], Q[1], Q[2]], { fill: COL[0], st: 'none', op: u * 0.8 }) + poly([Q[0], Q[2], Q[3]], { fill: COL[1], st: 'none', op: u * 0.8 });
          s += poly(Q, { fill: 'none', sw: 4, op: op(t, 0.2) });
          s += drawLine(Q[0][0], Q[0][1], Q[2][0], Q[2][1], E(t, 2.8, 3.8), { c: C.pen, w: 5, dash: '12 9' });
          s += T(1000, 260, '180° × 2', { size: 50, op: op(t, 6.6), w: 460 }) + T(1000, 340, '＝ 360°', { size: 56, c: C.pen, op: op(t, 7.6), sc: pulse(t, 11), w: 460 });
          return s;
        } },
      { d: 12, cap: [[0.2, '㋐の 角《かく》は 何度《なんど》？'], [3.2, '360 − 80 − 95 − 110 ＝ 75'], [7, '㋐は 75°']],
        draw: t => {
          const angs = [80, 95, 110, 75], Q = fit(shape(angs, 0.8), 460, 300, 500, 330);
          let s = poly(Q, { fill: C.shape, sw: 4, op: op(t, 0.2) }) + labels(Q, angs, ['80°', '95°', '110°', t > 7 ? '75°' : '㋐'], { op: op(t, 0.4) });
          s += T(1000, 280, '360 − 80 − 95 − 110', { size: 42, op: op(t, 3.2), w: 480 }) + T(1000, 360, '＝ 75', { size: 56, c: C.pen, op: op(t, 4.4), sc: pulse(t, 7), w: 480 });
          return s;
        } },
      { d: 8.5, cap: [],
        draw: t => memo(170, 120, 940, 380, 'おぼえよう', ['三角形《さんかくけい》の 3つの 角《かく》を たすと 180°', '四角形《しかくけい》の 4つの 角を たすと 360°'], t, 0.2, { lh: 110, step: 1.4, size: 40 }) },
      endScene()
    ]
  });
})();
