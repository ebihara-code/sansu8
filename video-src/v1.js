/* ① しょうすうの かけざん（小数×小数） */
(function () {
  const X0 = 360, Y0 = 100, CE = 70;                 // ひっさんの ます
  const cx = c => X0 + (c + 0.5) * CE, cy = r => Y0 + (r + 0.5) * CE;
  function grid() {
    let s = '';
    s += `<rect x="${X0 + CE}" y="${Y0}" width="${CE * 4}" height="${CE * 5}" fill="#fff" stroke="${C.rule}" stroke-width="2"/>`;
    for (let c = 2; c < 5; c++) s += line(X0 + c * CE, Y0, X0 + c * CE, Y0 + 5 * CE, { c: '#E6EDF5', w: 2 });
    for (let r = 1; r < 5; r++) s += line(X0 + CE, Y0 + r * CE, X0 + 5 * CE, Y0 + r * CE, { c: '#E6EDF5', w: 2 });
    return s;
  }
  const dig = (c, r, ch, o = {}) => N(cx(c), cy(r), ch, Object.assign({ size: 58 }, o));
  const dot = (cb, r, o = {}) => circ(X0 + cb * CE, Y0 + (r + 1) * CE - 14, 6, { fill: o.c || C.ink, op: o.op });
  /* 2.3 × 1.4 の ひっさん。st：どこまで かくか */
  function hissan(t, st) {
    let s = grid();
    const dop = st.dotOp ?? 1, dc = st.dotC || C.ink;
    s += dig(3, 0, '2') + dig(4, 0, '3', { c: st.h1 ? C.pen : C.ink }) + dot(4, 0, { op: dop, c: dc });
    s += N(cx(2), cy(1), '×', { size: 50 }) + dig(3, 1, '1') + dig(4, 1, '4', { c: st.h2 ? C.pen : C.ink }) + dot(4, 1, { op: dop, c: dc });
    s += line(X0 + CE * 1.2, Y0 + 2 * CE, X0 + CE * 4.9, Y0 + 2 * CE, { w: 4 });
    if (st.r2) s += dig(3, 2, '9', { op: st.r2 }) + dig(4, 2, '2', { op: st.r2 });
    if (st.r3) s += dig(2, 3, '2', { op: st.r3 }) + dig(3, 3, '3', { op: st.r3 });
    if (st.r4) s += line(X0 + CE * 1.2, Y0 + 4 * CE, X0 + CE * 4.9, Y0 + 4 * CE, { w: 4, op: st.r4 }) + dig(2, 4, '3', { op: st.r4 }) + dig(3, 4, '2', { op: st.r4 }) + dig(4, 4, '2', { op: st.r4 });
    return s;
  }
  VIDEOS.push({
    id: 'k7-1', no: '①', title: 'しょうすうの かけざん', thumb: [3, 15],
    scenes: [
      titleScene('①', 'しょうすうの かけざん', '2.3 × 1.4 の ような けいさん'),
      { d: 8, cap: [[0.2, '8きゅうでは「しょうすう × せいすう」を やったね'], [4, 'きょうは、かける かずも しょうすう！']],
        draw: t => T(640, 230, '2.3 × 4 ＝ 9.2', { size: 84, op: op(t, 0.4) }) +
          T(640, 400, '2.3 × 1.4 ＝ <span style="color:#E0306C">？</span>', { size: 84, op: op(t, 4.2), sc: pulse(t, 4.6) }) },
      { d: 15, cap: [[0.2, 'ひっさんは、みぎの はしを そろえて かく'], [3.4, '小数点《しょうすうてん》は ないと おもって、23 × 14 を けいさん'], [6.6, '23 × 4 ＝ 92'], [9, '23 × 1 ＝ 23　ひとつ ひだりに ずらして かく'], [11.6, 'たして 322']],
        draw: t => {
          let s = hissan(t, { dotOp: lp(1, 0.18, E(t, 3.4, 4.2)), r2: op(t, 6.6), r3: op(t, 9), r4: op(t, 11.6) });
          s += T(980, 170, '2.3 → 23', { size: 44, c: C.blue, op: op(t, 3.8) }) + T(980, 240, '1.4 → 14', { size: 44, c: C.blue, op: op(t, 4.2) });
          return s;
        } },
      { d: 15.5, cap: [[0.2, 'こたえの 小数点《しょうすうてん》は どこ？'], [1.8, '2.3 は、小数点の したが 1けた'], [4.2, '1.4 も、小数点の したが 1けた'], [6.6, 'あわせて 2けた'], [8.8, 'こたえの みぎから 2けた かぞえて、小数点を うつ'], [12.2, '2.3 × 1.4 ＝ 3.22']],
        draw: t => {
          let s = hissan(t, { r2: 1, r3: 1, r4: 1, h1: t > 1.8, h2: t > 4.2 });
          s += circ(cx(4), cy(0), 36, { st: C.pen, sw: 4, op: op(t, 1.8) }) + T(X0 + 5 * CE + 30, cy(0), '1けた', { a: 'l', size: 40, c: C.pen, op: op(t, 2.1), w: 300 });
          s += circ(cx(4), cy(1), 36, { st: C.pen, sw: 4, op: op(t, 4.2) }) + T(X0 + 5 * CE + 30, cy(1), '1けた', { a: 'l', size: 40, c: C.pen, op: op(t, 4.5), w: 300 });
          s += T(X0 + 5 * CE + 30, cy(2) + 10, 'あわせて 2けた', { a: 'l', size: 40, c: C.pen, op: op(t, 6.6), w: 400 });
          const ya = Y0 + 5 * CE + 14;   // 322 の 下を、みぎから 1けたずつ
          s += arrow(X0 + 5 * CE - 4, ya, X0 + 4 * CE + 4, ya, { h: -26, w: 5, op: op(t, 9.0) }) + N(X0 + 4.5 * CE, ya + 44, '1', { size: 34, c: C.pen, op: op(t, 9.0) });
          s += arrow(X0 + 4 * CE - 4, ya, X0 + 3 * CE + 4, ya, { h: -26, w: 5, op: op(t, 9.8) }) + N(X0 + 3.5 * CE, ya + 44, '2', { size: 34, c: C.pen, op: op(t, 9.8) });
          s += circ(X0 + 3 * CE, Y0 + 5 * CE - 14, 8, { fill: C.pen, op: op(t, 10.8) });
          const u = op(t, 12.2, 0.5);
          s += box(860, 360, 340, 120, { fill: C.penS, st: C.pen, sw: 4, r: 24, op: u }) + T(1030, 420, '3.22', { size: 72, c: C.pen, op: u, sc: pulse(t, 12.6) });
          return s;
        } },
      { d: 12.5, cap: [[0.2, '0.3 × 0.2 は？'], [2, '小数点《しょうすうてん》を とると 3 × 2 ＝ 6'], [4.6, '小数点の したは 1けた ＋ 1けた ＝ 2けた'], [7.2, 'けたが たりない ときは 0を かいて、0.06']],
        draw: t => {
          let s = T(640, 165, '0.3 × 0.2', { size: 80, op: op(t, 0.2) });
          s += T(640, 265, '3 × 2 ＝ 6', { size: 60, c: C.blue, op: op(t, 2.2) });
          s += T(640, 350, '1けた ＋ 1けた ＝ 2けた', { size: 46, c: C.pen, op: op(t, 4.8) });
          const y = 465;
          s += N(700, y, '6', { size: 92, op: op(t, 7.2) });
          s += N(644, y, '0', { size: 92, c: C.pen, op: op(t, 8.0), sc: pulse(t, 8.0) });
          s += N(578, y, '0', { size: 92, c: C.pen, op: op(t, 8.8), sc: pulse(t, 8.8) }) + circ(612, y + 26, 7, { fill: C.pen, op: op(t, 8.8) });
          s += check(800, y, 40, { op: op(t, 10) });
          return s;
        } },
      { d: 9.5, cap: [],
        draw: t => memo(170, 100, 940, 440, 'おぼえよう', ['① 小数点《しょうすうてん》を とって かけざん', '② 小数点の したの けたの かずを たす', '③ こたえの みぎから かぞえて 小数点を うつ'], t, 0.2, { lh: 100, step: 1.4, size: 38 }) },
      endScene()
    ]
  });
})();
