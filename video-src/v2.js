/* ② しょうすうの わりざん（小数÷小数） */
(function () {
  /* 数を 1もじずつ おく（小数点は 小さく）。chars：[文字, x]、dot：[x, 動かす量 u, 色] */
  VIDEOS.push({
    id: 'k7-2', no: '②', title: 'しょうすうの わりざん', thumb: [5, 18.5],
    scenes: [
      titleScene('②', 'しょうすうの わりざん', '7.2 ÷ 1.2 の ような けいさん'),
      { d: 6.5, cap: [[0.2, 'わる かずが 小数《しょうすう》だと、そのままでは わりにくい']],
        draw: t => T(640, 250, '7.2 ÷ 1.2', { size: 96, op: op(t, 0.2) }) +
          arrow(735, 400, 735, 318, { op: op(t, 1.6), h: 0 }) + T(735, 440, 'わる かず', { size: 40, c: C.pen, op: op(t, 1.6), w: 300 }) },
      { d: 14, cap: [[0.2, '6 ÷ 2 ＝ 3'], [3.0, 'わられる かずと わる かずを、どちらも 10ばい'], [6.4, 'もっと 10ばい'], [9.6, 'こたえは ずっと 3。かわらない！']],
        draw: t => {
          let s = '';
          const row = (y, a, b, at) => N(560, y, a, { size: 66, a: 'r', op: op(t, at) }) + N(615, y, '÷', { size: 60, op: op(t, at) }) + N(790, y, b, { size: 66, a: 'r', op: op(t, at) }) +
            N(850, y, '＝', { size: 60, op: op(t, at) }) + N(930, y, '3', { size: 66, c: t > 9.6 ? C.pen : C.ink, op: op(t, at), sc: pulse(t, 9.8) });
          s += row(170, '6', '2', 0.2) + row(290, '60', '20', 3.2) + row(410, '600', '200', 6.6);
          s += T(1110, 290, 'どちらも ×10', { size: 32, c: C.blue, op: op(t, 3.6), w: 300 }) + T(1110, 410, 'どちらも ×10', { size: 32, c: C.blue, op: op(t, 7.0), w: 300 });
          s += arrow(420, 195, 420, 268, { c: C.blue, op: op(t, 3.6) }) + arrow(420, 315, 420, 388, { c: C.blue, op: op(t, 7.0) });
          s += box(890, 120, 80, 330, { fill: 'none', st: C.pen, sw: 4, r: 20, op: op(t, 9.6) });
          return s;
        } },
      { d: 11, cap: [[0.2, 'だから、わる かずが せいすうに なるまで 10ばい する'], [2.2, '小数点《しょうすうてん》を どちらも 1つ みぎへ'], [5.4, '72 ÷ 12 ＝ 6'], [8, 'こたえは 6']],
        draw: t => {
          let s = '';
          const u = E(t, 2.4, 3.8), y = 220;
          // 7.2 → 72
          s += N(lp(365, 385, u), y, '7', { size: 96 }) + N(445, y, '2', { size: 96 });
          const dot = (x0, x1) => { const x = lp(x0, x1, u), yy = y + 28 - Math.sin(Math.PI * u) * 46; return circ(x, yy, 9, { fill: u > 0 ? C.pen : C.ink, op: 1 - E(t, 4.2, 4.8) }); };
          s += dot(407, 483);
          s += N(550, y, '÷', { size: 88 });
          s += N(lp(645, 665, u), y, '1', { size: 96 }) + N(725, y, '2', { size: 96 });
          s += dot(687, 763);
          s += T(420, 312, '×10', { size: 36, c: C.blue, op: op(t, 2.4), w: 200 }) + T(700, 312, '×10', { size: 36, c: C.blue, op: op(t, 2.4), w: 200 });
          s += N(860, y, '＝', { size: 88, op: op(t, 5.4) }) + N(950, y, '6', { size: 96, c: C.pen, op: op(t, 5.8), sc: pulse(t, 8, 0.7) });
          return s;
        } },
      { d: 7, cap: [[0.2, 'たしかめ：こたえ × わる かず ＝ わられる かず']],
        draw: t => T(600, 280, '6 × 1.2 ＝ 7.2', { size: 88, op: op(t, 0.6) }) + check(1000, 280, 50, { op: op(t, 2.0) }) },
      (function () {
        const X0 = 300, Y0 = 108, CE = 62, cx = c => X0 + (c + 0.5) * CE, cy = r => Y0 + (r + 0.5) * CE;
        const dg = (c, r, ch, at, t, o = {}) => N(cx(c), cy(r), ch, Object.assign({ size: 52, op: op(t, at) }, o));
        return { d: 19, cap: [[0.2, '3.51 ÷ 1.3 は？'], [2, 'わる かずが せいすうに なるまで、どちらも 1つ みぎへ'], [5.4, 'あとは ふつうの わりざん'], [7.4, '35 ÷ 13 ＝ 2 あまり 9'], [10.4, '1を おろして 91。91 ÷ 13 ＝ 7'], [13.6, 'こたえの 小数点《しょうすうてん》は、うごかした 小数点の まうえ'], [16.4, '3.51 ÷ 1.3 ＝ 2.7']],
          draw: t => {
            let s = '';
            s += T(960, 150, '3.51 ÷ 1.3', { size: 60, op: op(t, 0.2), w: 500 });
            s += arrow(960, 196, 960, 236, { c: C.blue, op: op(t, 2.2) });
            s += T(960, 280, '35.1 ÷ 13', { size: 60, c: C.blue, op: op(t, 2.4), w: 500 });
            s += T(960, 340, 'どちらも ×10', { size: 32, c: C.blue, op: op(t, 2.8), w: 500 });
            const u = op(t, 5.4);
            if (u > 0) {
              s += `<rect x="${X0}" y="${Y0}" width="${CE * 5}" height="${CE * 6}" fill="#fff" stroke="${C.rule}" stroke-width="2" opacity="${u.toFixed(3)}"/>`;
              for (let c = 1; c < 5; c++) s += line(X0 + c * CE, Y0, X0 + c * CE, Y0 + 6 * CE, { c: '#E6EDF5', w: 2, op: u });
              for (let r = 1; r < 6; r++) s += line(X0, Y0 + r * CE, X0 + 5 * CE, Y0 + r * CE, { c: '#E6EDF5', w: 2, op: u });
              // わる数 13 と わられる数 35.1
              s += dg(0, 1, '1', 5.4, t) + dg(1, 1, '3', 5.4, t);
              s += `<path d="M${X0 + 2 * CE} ${Y0 + CE}Q${X0 + 2 * CE + 18} ${Y0 + 1.5 * CE} ${X0 + 2 * CE} ${Y0 + 2 * CE}" fill="none" stroke="${C.ink}" stroke-width="4" opacity="${u.toFixed(3)}"/>`;
              s += line(X0 + 2 * CE, Y0 + CE, X0 + 5 * CE, Y0 + CE, { w: 4, op: u });
              s += dg(2, 1, '3', 5.4, t) + dg(3, 1, '5', 5.4, t) + dg(4, 1, '1', 5.4, t) + circ(X0 + 4 * CE, Y0 + 2 * CE - 13, 6, { fill: C.ink, op: u });
              // 1だんめ：2、26、9
              s += dg(3, 0, '2', 7.4, t, { c: C.pen }) + dg(2, 2, '2', 8.0, t) + dg(3, 2, '6', 8.0, t);
              s += line(X0 + 2 * CE + 6, Y0 + 3 * CE, X0 + 4 * CE - 6, Y0 + 3 * CE, { w: 4, op: op(t, 8.6) }) + dg(3, 3, '9', 8.8, t);
              // 1を おろす → 91、7、91、0
              s += arrow(cx(4), Y0 + 2 * CE - 2, cx(4), Y0 + 3 * CE + 10, { c: C.blue, w: 4, hs: 12, op: op(t, 10.4) * (1 - op(t, 12.6)) });
              s += dg(4, 3, '1', 10.8, t, { c: C.blue }) + dg(4, 0, '7', 11.6, t, { c: C.pen }) + dg(3, 4, '9', 12.2, t) + dg(4, 4, '1', 12.2, t);
              s += line(X0 + 3 * CE + 6, Y0 + 5 * CE, X0 + 5 * CE - 6, Y0 + 5 * CE, { w: 4, op: op(t, 12.6) }) + dg(4, 5, '0', 12.8, t);
              // こたえの 小数点
              s += line(X0 + 4 * CE, Y0 + CE - 8, X0 + 4 * CE, Y0 + 2 * CE - 22, { c: C.pen, w: 3, dash: '6 6', op: op(t, 13.8) * (1 - op(t, 16.4)) });
              s += circ(X0 + 4 * CE, Y0 + CE - 13, 7, { fill: C.pen, op: op(t, 14.4) });
              const v = op(t, 16.4, 0.5);
              s += box(800, 400, 320, 110, { fill: C.penS, st: C.pen, sw: 4, r: 24, op: v }) + T(960, 455, '2.7', { size: 66, c: C.pen, op: v, sc: pulse(t, 16.8) });
            }
            return s;
          } };
      })(),
      { d: 9.5, cap: [],
        draw: t => memo(170, 100, 940, 440, 'おぼえよう', ['① わる かずを せいすうに する', '② 2つの 小数点《しょうすうてん》を おなじだけ みぎへ', '③ こたえの 小数点は、その まうえ'], t, 0.2, { lh: 100, step: 1.4, size: 38 }) },
      endScene()
    ]
  });
})();
