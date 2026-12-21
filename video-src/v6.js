/* ⑥ へいきん */
(function () {
  const BS = 44, BY = 470, XS = [380, 520, 660, 800], COLS = ['#F49AB8', '#8DB4EA', '#8ED6B1', '#F6C77A'], NM = ['Aさん', 'Bさん', 'Cさん', 'Dさん'];
  const H0 = [4, 7, 5, 8];
  /* うごく ブロック：[もとの 山, もとの だん, いく 山, いく だん, はじまり] */
  const MOVES = [[1, 6, 0, 4, 5.0], [3, 7, 0, 5, 6.5], [3, 6, 2, 5, 8.0]];
  const bxy = (k, lv) => [XS[k] - BS / 2, BY - (lv + 1) * BS];
  function block(x, y, col, o = {}) { return `<rect x="${f1(x + 2)}" y="${f1(y + 2)}" width="${BS - 4}" height="${BS - 4}" rx="7" fill="${col}" stroke="${C.ink}" stroke-width="2.5" opacity="${(o.op ?? 1).toFixed(3)}"/>`; }
  function stacks(t, showCnt) {
    let s = '';
    for (let k = 0; k < 4; k++) {
      for (let lv = 0; lv < H0[k]; lv++) {
        const mv = MOVES.find(m => m[0] === k && m[1] === lv);
        if (!mv) { const [x, y] = bxy(k, lv); s += block(x, y, COLS[k]); continue; }
        const u = E(t, mv[4], mv[4] + 1.2), [x0, y0] = bxy(k, lv), [x1, y1] = bxy(mv[2], mv[3]);
        s += block(lp(x0, x1, u), lp(y0, y1, u) - Math.sin(Math.PI * u) * 48, COLS[k]);
      }
      s += T(XS[k], BY + 32, NM[k], { size: 30, c: C.muted, w: 200 });
    }
    s += line(300, BY, 880, BY, { w: 4 });
    if (showCnt) {
      const after = t > 9.6;
      for (let k = 0; k < 4; k++) {
        const h = after ? 6 : H0[k];
        s += T(XS[k], BY - h * BS - 28, `${h}こ`, { size: 32, c: after ? C.pen : C.ink, op: after ? op(t, 9.6) : op(t, 0.8) * (1 - E(t, 4.4, 4.8)), w: 200 });
      }
    }
    return s;
  }
  VIDEOS.push({
    id: 'k7-6', no: '⑥', title: 'へいきん', thumb: [1, 14.5],
    scenes: [
      titleScene('⑥', 'へいきん', 'でこぼこを ならして おなじに する'),
      { d: 15, cap: [[0.2, '4人が もっている あめの かず'], [3.4, 'でこぼこを ならして、みんな おなじに すると…'], [9.6, 'みんな 6こに なった'], [12, 'この 6を 平均《へいきん》と いう']],
        draw: t => {
          let s = stacks(t, true);
          s += line(300, BY - 6 * BS, 880, BY - 6 * BS, { c: C.pen, w: 4, dash: '12 9', op: op(t, 9.6) });
          s += T(1040, 280, '平均《へいきん》', { size: 52, c: C.pen, op: op(t, 12), w: 360 }) + T(1040, 360, '6こ', { size: 64, c: C.pen, op: op(t, 12), sc: pulse(t, 12.4), w: 360 });
          return s;
        } },
      { d: 12, cap: [[0.2, '計算《けいさん》では、ぜんぶ あわせた 数（合計《ごうけい》）を'], [3.4, '人数で わる'], [6.6, '平均 ＝ 合計 ÷ こすう']],
        draw: t => T(640, 170, '4 ＋ 7 ＋ 5 ＋ 8 ＝ 24', { size: 62, op: op(t, 0.6) }) + T(640, 280, '24 ÷ 4 ＝ 6', { size: 62, c: C.blue, op: op(t, 3.4) }) +
          box(300, 360, 680, 120, { fill: C.yelS, st: C.ora, sw: 4, r: 24, op: op(t, 6.6) }) + T(640, 420, '平均《へいきん》 ＝ 合計《ごうけい》 ÷ こすう', { size: 50, op: op(t, 6.6), sc: pulse(t, 7), w: 680 }) },
      { d: 12.5, cap: [[0.2, '5回の テストの 点数《てんすう》の 平均は？'], [3, '合計は 400点'], [6.4, '400 ÷ 5 ＝ 80'], [9, '平均は 80点']],
        draw: t => {
          let s = '';
          [72, 85, 90, 78, 75].forEach((v, i) => {
            const x = 240 + i * 200, u = op(t, 0.4 + i * 0.25);
            s += box(x - 80, 120, 160, 130, { fill: '#fff', st: C.ink, sw: 3, r: 18, op: u }) + T(x, 155, `${i + 1}回め`, { size: 28, c: C.muted, op: u, w: 160 }) + T(x, 210, `${v}点`, { size: 44, op: u, w: 160 });
          });
          s += T(640, 330, '72 ＋ 85 ＋ 90 ＋ 78 ＋ 75 ＝ 400', { size: 50, op: op(t, 3) });
          s += T(640, 430, '400 ÷ 5 ＝ <span style="color:#E0306C">80</span>', { size: 60, op: op(t, 6.4), sc: pulse(t, 9) });
          return s;
        } },
      { d: 15, cap: [[0.2, '3回の 平均が 70点。4回めで 平均を 72点に するには？'], [3.8, '合計 ＝ 平均 × 回数《かいすう》'], [6.4, '4回の 合計を 288点に すれば いい'], [9.6, 'ちがいの 78点を 4回めで とれば いい']],
        draw: t => T(640, 170, 'これまで：70 × 3 ＝ 210点', { size: 50, op: op(t, 3.8) }) + T(640, 270, '4回で：72 × 4 ＝ 288点', { size: 50, op: op(t, 6.4) }) +
          T(640, 390, '288 − 210 ＝ <span style="color:#E0306C">78点</span>', { size: 60, op: op(t, 9.6), sc: pulse(t, 10) }) },
      { d: 8.5, cap: [],
        draw: t => memo(170, 120, 940, 380, 'おぼえよう', ['平均《へいきん》 ＝ 合計《ごうけい》 ÷ こすう', '合計 ＝ 平均 × こすう'], t, 0.2, { lh: 110, step: 1.4, size: 44 }) },
      endScene()
    ]
  });
})();
