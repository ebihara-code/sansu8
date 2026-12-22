/* ④ たいせき（直方体・立方体） */
(function () {
  const FC = { f: '#BCD1EE', r: '#93B1DA', t: '#E3EDF9' };
  /* ななめから 見た 立体：x よこ、y おく（たて）、z 高さ */
  const PJ = (X0, Y0, s) => (x, y, z) => [X0 + x * s + y * s * 0.5, Y0 - z * s - y * s * 0.38];
  function cube(P, x, y, z, o = {}) {
    const q = (a, b, c) => { const p = P(a, b, c); return [p[0], p[1] + (o.dy || 0)]; };
    const st = { st: C.ink, sw: o.sw ?? 2.5, op: o.op };
    return poly([q(x, y, z), q(x + 1, y, z), q(x + 1, y, z + 1), q(x, y, z + 1)], Object.assign({ fill: o.f || FC.f }, st)) +
      poly([q(x + 1, y, z), q(x + 1, y + 1, z), q(x + 1, y + 1, z + 1), q(x + 1, y, z + 1)], Object.assign({ fill: o.r || FC.r }, st)) +
      poly([q(x, y, z + 1), q(x + 1, y, z + 1), q(x + 1, y + 1, z + 1), q(x, y + 1, z + 1)], Object.assign({ fill: o.t || FC.t }, st));
  }
  /* 大きな 箱（面に ます目） */
  function bigBox(P, a, b, c, o = {}) {   // a よこ, b おく, c 高さ
    let s = '';
    const F = [P(0, 0, 0), P(a, 0, 0), P(a, 0, c), P(0, 0, c)], R = [P(a, 0, 0), P(a, b, 0), P(a, b, c), P(a, 0, c)], Tp = [P(0, 0, c), P(a, 0, c), P(a, b, c), P(0, b, c)];
    s += poly(F, { fill: FC.f, st: 'none' }) + poly(R, { fill: FC.r, st: 'none' }) + poly(Tp, { fill: FC.t, st: 'none' });
    if (o.grid) {
      const g = (p, q) => line(p[0], p[1], q[0], q[1], { c: 'rgba(41,49,58,.35)', w: 1.5 });
      for (let i = 1; i < a; i++) { s += g(P(i, 0, 0), P(i, 0, c)) + g(P(i, 0, c), P(i, b, c)); }
      for (let k = 1; k < c; k++) { s += g(P(0, 0, k), P(a, 0, k)) + g(P(a, 0, k), P(a, b, k)); }
      for (let j = 1; j < b; j++) { s += g(P(a, j, 0), P(a, j, c)) + g(P(0, j, c), P(a, j, c)); }
    }
    s += poly(F, { st: C.ink, sw: 3.5 }) + poly(R, { st: C.ink, sw: 3.5 }) + poly(Tp, { st: C.ink, sw: 3.5 });
    return s;
  }
  VIDEOS.push({
    id: 'k7-4', no: '④', title: 'たいせき', thumb: [2, 20.5],
    scenes: [
      titleScene('④', 'たいせき', '直方体《ちょくほうたい》・立方体《りっぽうたい》の 大きさ'),
      { d: 10, cap: [[0.2, '1辺《ぺん》が 1cmの 立方体《りっぽうたい》'], [3.8, 'この 大きさを 1cm³（1りっぽう センチメートル）と いう'], [7.2, 'もの の 大きさを 体積《たいせき》と いう']],
        draw: t => {
          const P = PJ(330, 420, 150); let s = cube(P, 0, 0, 0, { op: op(t, 0.2), sw: 4 });
          const u = op(t, 1.0);
          s += T(P(0.5, 0, 0)[0], P(0, 0, 0)[1] + 34, '1cm', { size: 34, op: u, w: 200 });
          s += T(P(0, 0, 0.5)[0] - 16, P(0, 0, 0.5)[1], '1cm', { size: 34, a: 'r', op: u, w: 200 });
          s += T(P(1, 0.5, 0)[0] + 18, P(1, 0.5, 0)[1] + 10, '1cm', { size: 34, a: 'l', op: u, w: 200 });
          s += box(760, 210, 380, 160, { fill: C.penS, st: C.pen, sw: 4, r: 26, op: op(t, 3.8) }) + T(950, 290, '1cm³', { size: 80, c: C.pen, op: op(t, 3.8), sc: pulse(t, 4.2) });
          return s;
        } },
      { d: 21, cap: [[0.2, '1cm³の つみきを ならべて みよう'], [5.6, '1だんめは、4 × 3 ＝ 12こ'], [8.2, '2だん つむと…'], [11, '12 × 2 ＝ 24こ。体積《たいせき》は 24cm³'], [14.2, 'たて × よこ × 高《たか》さ で もとめられる'], [17.4, '3 × 4 × 2 ＝ 24cm³']],
        draw: t => {
          const P = PJ(300, 440, 64); let s = '';
          const cubes = [];
          for (let z = 0; z < 2; z++) for (let y = 2; y >= 0; y--) for (let x = 0; x < 4; x++) {
            const k = z * 12 + (2 - y) * 4 + x, at = z === 0 ? 1.0 + k * 0.33 : 8.4 + (k - 12) * 0.16;
            cubes.push({ x, y, z, at });
          }
          cubes.sort((a, b) => (b.y - a.y) || (a.z - b.z) || (a.x - b.x));
          for (const c of cubes) { const u = op(c.at === undefined ? 0 : t, c.at, 0.3); if (u > 0) s += cube(P, c.x, c.y, c.z, { op: u, dy: -(1 - u) * 40 }); }
          s += T(1010, 200, '1だんめ 4 × 3 ＝ 12こ', { size: 38, c: C.blue, op: op(t, 5.6), w: 460 });
          s += T(1010, 270, '2だんで 12 × 2 ＝ 24こ', { size: 38, c: C.blue, op: op(t, 11), w: 460 });
          const u = op(t, 14.2);
          s += T(P(2, 0, 0)[0], P(0, 0, 0)[1] + 36, 'よこ 4cm', { size: 34, op: u, w: 300 });
          s += T(P(0, 0, 1)[0] - 16, P(0, 0, 1)[1], '高さ 2cm', { size: 34, a: 'r', op: u, w: 300 });
          s += T(P(4, 1.5, 0)[0] + 18, P(4, 1.5, 0)[1] + 12, 'たて 3cm', { size: 34, a: 'l', op: u, w: 300 });
          const v = op(t, 17.4, 0.5);
          s += box(830, 350, 360, 120, { fill: C.penS, st: C.pen, sw: 4, r: 24, op: v }) + T(1010, 410, '24cm³', { size: 64, c: C.pen, op: v, sc: pulse(t, 17.8) });
          return s;
        } },
      { d: 9, cap: [[0.2, '立方体《りっぽうたい》は、1辺 × 1辺 × 1辺'], [4.4, '5 × 5 × 5 ＝ 125cm³']],
        draw: t => {
          const P = PJ(320, 450, 50); let s = grp(bigBox(P, 5, 5, 5, { grid: true }), { op: op(t, 0.2) });
          const u = op(t, 0.8);
          s += T(P(2.5, 0, 0)[0], P(0, 0, 0)[1] + 34, '5cm', { size: 34, op: u, w: 200 }) + T(P(0, 0, 2.5)[0] - 16, P(0, 0, 2.5)[1], '5cm', { size: 34, a: 'r', op: u, w: 200 }) +
            T(P(5, 2.5, 0)[0] + 18, P(5, 2.5, 0)[1] + 12, '5cm', { size: 34, a: 'l', op: u, w: 200 });
          s += T(970, 300, '5 × 5 × 5 ＝ 125', { size: 54, op: op(t, 4.4), w: 520 }) + T(970, 380, '125cm³', { size: 60, c: C.pen, op: op(t, 5.2), sc: pulse(t, 5.6), w: 520 });
          return s;
        } },
      { d: 7.5, cap: [[0.2, 'たしざんでは ないよ。3つの 長さを かける']],
        draw: t => T(640, 220, '3 ＋ 4 ＋ 2 ＝ 9', { size: 70, c: C.muted, op: op(t, 0.4) }) + cross(1000, 220, 34, { op: op(t, 1.4) }) +
          T(640, 380, '3 × 4 × 2 ＝ 24', { size: 70, op: op(t, 2.6) }) + check(1000, 380, 52, { op: op(t, 3.4) }) },
      { d: 11, cap: [[0.2, '1辺が 10cmの 立方体の 体積は、10 × 10 × 10 ＝ 1000cm³'], [5.2, 'これが 1L（1リットル）。1L ＝ 1000cm³'], [8.4, '水そうの 水は、cm³を Lに なおす']],
        draw: t => {
          const P = PJ(330, 460, 25); let s = grp(bigBox(P, 10, 10, 10, { grid: true }), { op: op(t, 0.2) });
          const u = op(t, 0.6);
          s += T(P(5, 0, 0)[0], P(0, 0, 0)[1] + 34, '10cm', { size: 34, op: u, w: 200 }) + T(P(0, 0, 5)[0] - 16, P(0, 0, 5)[1], '10cm', { size: 34, a: 'r', op: u, w: 200 }) +
            T(P(10, 5, 0)[0] + 18, P(10, 5, 0)[1] + 12, '10cm', { size: 34, a: 'l', op: u, w: 200 });
          s += T(980, 250, '1000cm³', { size: 64, op: op(t, 1.6), w: 480 }) + T(980, 330, '＝', { size: 56, op: op(t, 5.2), w: 480 }) + T(980, 410, '1L', { size: 80, c: C.pen, op: op(t, 5.2), sc: pulse(t, 5.6), w: 480 });
          return s;
        } },
      { d: 10, cap: [],
        draw: t => memo(170, 100, 940, 440, 'おぼえよう', ['直方体《ちょくほうたい》 ＝ たて × よこ × 高《たか》さ', '立方体《りっぽうたい》 ＝ 1辺《ぺん》 × 1辺 × 1辺', '1L ＝ 1000cm³'], t, 0.2, { lh: 100, step: 1.4, size: 40 }) },
      endScene()
    ]
  });
})();
