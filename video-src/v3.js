/* ③ めんせき（平行四辺形・三角形・台形） */
(function () {
  const S = 52;
  const mk = (X0, Yb) => ({ X: x => X0 + x * S, Y: y => Yb - y * S, P: p => [X0 + p[0] * S, Yb - p[1] * S] });
  const fml = (t, a, lines, o = {}) => {   // 右の 式の はこ
    const u = op(t, a, 0.5); if (u <= 0) return '';
    const x = o.x || 800, y = o.y || 170, w = o.w || 430, h = o.h || 250;
    let s = box(x, y, w, h, { fill: o.fill || C.white, st: o.st || C.blue, sw: 4, r: 24, op: u });
    lines.forEach((L, i) => { s += T(x + w / 2, y + 62 + i * 76, L[0], { size: L[1] || 40, c: L[2] || C.ink, op: op(t, a + (L[3] || 0)), w: w - 20, sc: L[4] ? pulse(t, a + (L[3] || 0) + 0.2) : 1 }); });
    return s;
  };
  VIDEOS.push({
    id: 'k7-3', no: '③', title: 'めんせき', thumb: [3, 16.5],
    scenes: [
      titleScene('③', 'めんせき', '平行四辺形《へいこうしへんけい》・三角形《さんかくけい》・台形《だいけい》'),
      { d: 6.5, cap: [[0.2, '長方形《ちょうほうけい》の 面積《めんせき》は たて × よこ']],
        draw: t => {
          const m = mk(300, 430); let s = '';
          s += poly([m.P([0, 0]), m.P([6, 0]), m.P([6, 4]), m.P([0, 4])], { fill: C.shape, op: op(t, 0.2) });
          for (let i = 1; i < 6; i++) s += line(m.X(i), m.Y(0), m.X(i), m.Y(4), { c: '#98B3D6', w: 1.5, op: op(t, 0.2) });
          for (let j = 1; j < 4; j++) s += line(m.X(0), m.Y(j), m.X(6), m.Y(j), { c: '#98B3D6', w: 1.5, op: op(t, 0.2) });
          s += T(m.X(3), m.Y(0) + 34, 'よこ 6cm', { size: 34, op: op(t, 0.6), w: 300 }) + T(m.X(0) - 16, m.Y(2), 'たて 4cm', { size: 34, a: 'r', op: op(t, 0.6), w: 300 });
          s += fml(t, 2.2, [['4 × 6 ＝ 24', 44], ['24cm²', 48, C.pen, 0.6]], { y: 200, h: 200 });
          return s;
        } },
      { d: 22, cap: [[0.2, '平行四辺形《へいこうしへんけい》'], [1.8, '下の 辺《へん》を 底辺《ていへん》と いう'], [4.6, '底辺から まっすぐ 上までの 長さが 高《たか》さ'], [7.8, 'ななめの 辺（5cm）は 高さでは ない'], [10.6, 'はしを 切《き》って、うごかすと…'], [14.4, '長方形《ちょうほうけい》に なった！'], [16.6, '面積《めんせき》 ＝ 底辺 × 高さ']],
        draw: t => {
          const m = mk(170, 440); let s = '';
          const A = [0, 0], B = [6, 0], Cc = [9, 4], D = [3, 4], F = [3, 0];
          const cut = t >= 11.2, mv = E(t, 11.8, 14.0);
          if (!cut) s += poly([A, B, Cc, D].map(m.P), { fill: C.shape, op: op(t, 0.2) });
          else {
            s += poly([F, B, Cc, D].map(m.P), { fill: C.shape });
            s += grp(poly([A, F, D].map(m.P), { fill: '#F8C9D8', st: C.pen }), { tx: mv * 6 * S });
          }
          if (t >= 14.4) s += poly([F, [9, 0], Cc, D].map(m.P), { fill: 'none', st: C.grn, sw: 5, op: op(t, 14.4) });
          s += line(m.X(0), m.Y(0), m.X(6), m.Y(0), { c: C.blue, w: 7, op: op(t, 1.8) * (1 - E(t, 10.6, 11)) });
          s += T(m.X(3), m.Y(0) + 36, '底辺《ていへん》 6cm', { size: 34, c: C.blue, op: op(t, 2.0) * (1 - E(t, 10.6, 11)), w: 400 });
          s += T(m.X(6), m.Y(0) + 36, '底辺 6cm', { size: 34, c: C.blue, op: op(t, 14.4), w: 400 });
          s += line(m.X(3), m.Y(4), m.X(3), m.Y(0), { c: C.pen, w: 4, dash: '10 8', op: op(t, 4.6) });
          s += rmark(m.X(3), m.Y(0), 1, -1, 16, { op: op(t, 4.6) * (1 - E(t, 10.6, 11)) });
          s += T(m.X(3) + 16, m.Y(2), '高《たか》さ 4cm', { size: 34, c: C.pen, a: 'l', op: op(t, 4.9) * (1 - E(t, 10.6, 11)), w: 300 });
          s += T(m.X(9) + 16, m.Y(2), '高さ 4cm', { size: 34, c: C.pen, a: 'l', op: op(t, 14.4), w: 300 });
          const k = op(t, 7.8) * (1 - E(t, 10.6, 11));
          s += line(m.X(6), m.Y(0), m.X(9), m.Y(4), { c: C.ora, w: 7, op: k });
          s += T(m.X(7.5) + 24, m.Y(2) + 4, '5cm', { size: 34, a: 'l', c: C.ora, op: k, w: 200 }) + cross(m.X(7.5) + 132, m.Y(2) + 4, 18, { op: k });
          s += fml(t, 16.6, [['底辺 × 高さ', 40, C.ink], ['6 × 4 ＝ 24', 44, C.ink, 0.8], ['24cm²', 48, C.pen, 1.6, true]], { x: 850, y: 140, w: 400 });
          return s;
        } },
      { d: 17, cap: [[0.2, '三角形《さんかくけい》は？'], [3, 'おなじ 三角形を もう1つ もってきて…'], [7.2, 'くっつけると 平行四辺形《へいこうしへんけい》'], [10, '三角形は その はんぶん'], [12.6, '面積 ＝ 底辺 × 高さ ÷ 2']],
        draw: t => {
          const m = mk(300, 440); let s = '';
          const tri = [[0, 0], [6, 0], [2, 4]];
          s += poly(tri.map(m.P), { fill: C.shape, op: op(t, 0.2), sw: t > 10 ? 5 : 3, st: t > 10 ? C.blue : C.ink });
          s += line(m.X(2), m.Y(4), m.X(2), m.Y(0), { c: C.pen, w: 4, dash: '10 8', op: op(t, 0.6) }) + rmark(m.X(2), m.Y(0), 1, -1, 16, { op: op(t, 0.6) });
          s += T(m.X(3), m.Y(0) + 36, '底辺 6cm', { size: 34, c: C.blue, op: op(t, 0.8), w: 400 }) + T(m.X(2) + 12, m.Y(1.3), '4cm', { size: 32, c: C.pen, a: 'l', op: op(t, 0.8), w: 200 });
          const r = E(t, 4.2, 6.8), u = op(t, 3.0);
          if (u > 0) s += grp(poly(tri.map(m.P), { fill: 'rgba(224,48,108,.28)', st: C.pen, sw: 3 }), { rot: 180 * r, cx: m.X(4), cy: m.Y(2), op: u });
          if (t >= 7.2) s += poly([[0, 0], [6, 0], [8, 4], [2, 4]].map(m.P), { fill: 'none', st: C.grn, sw: 5, op: op(t, 7.2) * (1 - op(t, 10)) });
          s += fml(t, 12.6, [['底辺 × 高さ ÷ 2', 40], ['6 × 4 ÷ 2 ＝ 12', 42, C.ink, 0.8], ['12cm²', 48, C.pen, 1.6, true]], { x: 820, y: 140 });
          return s;
        } },
      { d: 20, cap: [[0.2, '台形《だいけい》'], [1.6, '上の 辺が 上底《じょうてい》、下の 辺が 下底《かてい》'], [5, 'これも、おなじ 形を もう1つ くっつけると…'], [9, '底辺が 3 ＋ 6 ＝ 9cmの 平行四辺形'], [12, '台形は その はんぶん'], [14.4, '面積 ＝ （上底 ＋ 下底）× 高さ ÷ 2']],
        draw: t => {
          const m = mk(210, 440); let s = '';
          const tr = [[0, 0], [6, 0], [4, 4], [1, 4]];
          s += poly(tr.map(m.P), { fill: C.shape, op: op(t, 0.2), sw: t > 12 ? 5 : 3, st: t > 12 ? C.blue : C.ink });
          s += line(m.X(1), m.Y(4), m.X(1), m.Y(0), { c: C.pen, w: 4, dash: '10 8', op: op(t, 0.6) }) + rmark(m.X(1), m.Y(0), 1, -1, 16, { op: op(t, 0.6) });
          s += T(m.X(1) + 14, m.Y(2), '高さ 4cm', { size: 32, c: C.pen, a: 'l', op: op(t, 0.8), w: 300 });
          s += T(m.X(2.5), m.Y(4) - 30, '上底《じょうてい》 3cm', { size: 32, c: C.ora, op: op(t, 1.6), w: 400 });
          s += T(m.X(3), m.Y(0) + 36, '下底《かてい》 6cm', { size: 32, c: C.blue, op: op(t, 1.6) * (1 - op(t, 9)), w: 400 });
          const r = E(t, 5.6, 8.4), u = op(t, 5.0);
          if (u > 0) s += grp(poly(tr.map(m.P), { fill: 'rgba(224,48,108,.28)', st: C.pen, sw: 3 }), { rot: 180 * r, cx: m.X(5), cy: m.Y(2), op: u });
          if (t >= 9) {
            const v = op(t, 9);
            s += poly([[0, 0], [9, 0], [10, 4], [1, 4]].map(m.P), { fill: 'none', st: C.grn, sw: 5, op: v * (1 - op(t, 12)) });
            s += line(m.X(0), m.Y(0) + 16, m.X(6), m.Y(0) + 16, { c: C.blue, w: 5, op: v }) + line(m.X(6), m.Y(0) + 16, m.X(9), m.Y(0) + 16, { c: C.ora, w: 5, op: v });
            s += T(m.X(4.5), m.Y(0) + 52, '6 ＋ 3 ＝ 9cm', { size: 34, op: v, w: 400 });
          }
          s += fml(t, 14.4, [['(上底 ＋ 下底) × 高さ ÷ 2', 32], ['(3 ＋ 6) × 4 ÷ 2 ＝ 18', 34, C.ink, 0.8], ['18cm²', 48, C.pen, 1.6, true]], { x: 790, y: 140, w: 460 });
          return s;
        } },
      { d: 11, cap: [],
        draw: t => memo(150, 96, 980, 460, 'おぼえよう', ['平行四辺形《へいこうしへんけい》 ＝ 底辺《ていへん》 × 高《たか》さ', '三角形《さんかくけい》 ＝ 底辺 × 高さ ÷ 2', '台形《だいけい》 ＝ (上底《じょうてい》 ＋ 下底《かてい》) × 高さ ÷ 2', '高さは、底辺と 直角《ちょっかく》の 点線《てんせん》の 長さ'], t, 0.2, { lh: 88, step: 1.4, size: 38 }) },
      endScene()
    ]
  });
})();
