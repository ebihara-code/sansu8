/* 7きゅうの どうが：さつえい用の しくみ
   どうが（VIDEOS）は シーンの ならび。シーンは d（びょう）と draw(t)（SVG の 文字列を かえす）と cap（[とき, 字幕]）。
   render.js が 1コマずつ frame() を よんで 写す。おなじ t なら いつも おなじ 絵に なるように かく（ランダム・時計は つかわない）。 */
const VIDEOS = [];
const C = {
  ink: '#29313A', muted: '#687480', rule: '#D4DEE9', blue: '#2A5FA6', blueD: '#1D4478', blueS: '#EAF1FA', shape: '#DAE7F7',
  pen: '#E0306C', penS: '#FDEBF1', pur: '#6A4CB8', purS: '#EFEAFB', ora: '#E8902A', oraS: '#FDF0DF', grn: '#2F9E6E', grnS: '#E3F5EC',
  yel: '#F6C343', yelS: '#FFF6D6', white: '#FFFFFF', bar: '#BCD1EE'
};
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => x * x * (3 - 2 * x);
const E = (t, a, b) => sm(cl((t - a) / (b - a)));        // a〜b で 0→1（なめらか）
const Lin = (t, a, b) => cl((t - a) / (b - a));
const lp = (a, b, u) => a + (b - a) * u;
const f1 = n => Math.round(n * 10) / 10;
const R = s => String(s).replace(/([\u4e00-\u9fff々〇]+)《([^》]+)》/g, '<ruby>$1<rt>$2</rt></ruby>');
const op = (t, a, d = 0.35) => E(t, a, a + d);              // a から あらわれる
const pulse = (t, a, d = 0.6) => (t < a || t > a + d) ? 1 : 1 + 0.18 * Math.sin(Math.PI * (t - a) / d);   // a で ぷくっと

/* 文字（HTML）。ruby が つかえる。o.a：'c' まん中・'l' 左・'r' 右、o.size、o.c 色、o.op 不透明度、o.w はば、o.bg 背景 */
function T(x, y, s, o = {}) {
  const sz = o.size || 40, w = o.w || 1000, h = o.h || Math.round(sz * 2.4), ax = o.a === 'l' ? 0 : o.a === 'r' ? w : w / 2;
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  const jc = o.a === 'l' ? 'flex-start' : o.a === 'r' ? 'flex-end' : 'center';
  const tf = o.sc && o.sc !== 1 ? ` transform="translate(${f1(x)} ${f1(y)}) scale(${o.sc.toFixed(3)}) translate(${f1(-x)} ${f1(-y)})"` : '';
  return `<g opacity="${opv.toFixed(3)}"${tf}><foreignObject x="${f1(x - ax)}" y="${f1(y - h / 2)}" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="t${o.wrap ? ' wrap' : ''}" style="font-size:${sz}px;color:${o.c || C.ink};justify-content:${jc};font-weight:${o.fw || 700}">${o.bg ? `<span style="background:${o.bg};border-radius:12px;padding:2px 14px">${R(s)}</span>` : `<span>${R(s)}</span>`}</div></foreignObject></g>`;
}
/* 数字（SVG の text。はやい） */
function N(x, y, s, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  const sz = o.size || 48, tf = o.sc && o.sc !== 1 ? ` transform="translate(${f1(x)} ${f1(y)}) scale(${o.sc.toFixed(3)}) translate(${f1(-x)} ${f1(-y)})"` : '';
  return `<text x="${f1(x)}" y="${f1(y + sz * 0.36)}" font-size="${sz}" fill="${o.c || C.ink}" text-anchor="${o.a === 'l' ? 'start' : o.a === 'r' ? 'end' : 'middle'}" opacity="${opv.toFixed(3)}"${tf}>${s}</text>`;
}
function box(x, y, w, h, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${o.r ?? 18}" fill="${o.fill || C.white}" stroke="${o.st || C.ink}" stroke-width="${o.sw ?? 3}" opacity="${opv.toFixed(3)}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
}
function line(x1, y1, x2, y2, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${o.c || C.ink}" stroke-width="${o.w ?? 3}" stroke-linecap="round" opacity="${opv.toFixed(3)}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
}
function poly(pts, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  return `<path d="M${pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}${o.open ? '' : 'Z'}" fill="${o.fill || 'none'}" stroke="${o.st || C.ink}" stroke-width="${o.sw ?? 3}" stroke-linejoin="round" opacity="${opv.toFixed(3)}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
}
function circ(x, y, r, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${o.fill || 'none'}" stroke="${o.st || 'none'}" stroke-width="${o.sw ?? 3}" opacity="${opv.toFixed(3)}"/>`;
}
/* やじるし：まっすぐ（h=0）か、まがった（h：ふくらみ） */
function arrow(x1, y1, x2, y2, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  const h = o.h || 0, c = o.c || C.pen, w = o.w ?? 4;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / L * h, cy = my + dx / L * h;
  const ang = Math.atan2(y2 - cy, x2 - cx), hs = o.hs || 14;
  const a1 = [x2 - hs * Math.cos(ang - 0.45), y2 - hs * Math.sin(ang - 0.45)], a2 = [x2 - hs * Math.cos(ang + 0.45), y2 - hs * Math.sin(ang + 0.45)];
  return `<g opacity="${opv.toFixed(3)}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${f1(x1)} ${f1(y1)}Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}"/><path d="M${f1(a1[0])} ${f1(a1[1])}L${f1(x2)} ${f1(y2)}L${f1(a2[0])} ${f1(a2[1])}"/></g>`;
}
/* 線を かくように あらわす（u：0→1） */
function drawLine(x1, y1, x2, y2, u, o = {}) { if (u <= 0) return ''; return line(x1, y1, lp(x1, x2, u), lp(y1, y2, u), o); }
function check(x, y, s, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  return `<path d="M${f1(x - s * 0.5)} ${f1(y)}L${f1(x - s * 0.12)} ${f1(y + s * 0.38)}L${f1(x + s * 0.55)} ${f1(y - s * 0.45)}" fill="none" stroke="${o.c || C.grn}" stroke-width="${o.w ?? 9}" stroke-linecap="round" stroke-linejoin="round" opacity="${opv.toFixed(3)}"/>`;
}
function cross(x, y, s, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001) return '';
  return `<g stroke="${o.c || C.pen}" stroke-width="${o.w ?? 8}" stroke-linecap="round" opacity="${opv.toFixed(3)}"><path d="M${f1(x - s)} ${f1(y - s)}L${f1(x + s)} ${f1(y + s)}M${f1(x + s)} ${f1(y - s)}L${f1(x - s)} ${f1(y + s)}"/></g>`;
}
/* 直角の しるし（かど x,y、むき dx,dy は ±1） */
function rmark(x, y, dx, dy, s = 16, o = {}) {
  return `<path d="M${f1(x + dx * s)} ${f1(y)}V${f1(y + dy * s)}H${f1(x)}" fill="none" stroke="${o.c || C.muted}" stroke-width="${o.w ?? 2.5}" opacity="${(o.op ?? 1).toFixed(3)}"/>`;
}
function grp(inner, o = {}) {
  const opv = o.op === undefined ? 1 : o.op; if (opv <= 0.001 || !inner) return '';
  const tr = [];
  if (o.tx || o.ty) tr.push(`translate(${f1(o.tx || 0)} ${f1(o.ty || 0)})`);
  if (o.rot) tr.push(`rotate(${o.rot.toFixed(2)} ${f1(o.cx || 0)} ${f1(o.cy || 0)})`);
  if (o.sc && o.sc !== 1) tr.push(`translate(${f1(o.cx || 0)} ${f1(o.cy || 0)}) scale(${o.sc.toFixed(3)}) translate(${f1(-(o.cx || 0))} ${f1(-(o.cy || 0))})`);
  return `<g${tr.length ? ` transform="${tr.join(' ')}"` : ''} opacity="${opv.toFixed(3)}">${inner}</g>`;
}
/* おぼえよう の はこ */
function memo(x, y, w, h, title, lines, t, a, o = {}) {
  const u = op(t, a, 0.5); if (u <= 0) return '';
  let s = box(x, y, w, h, { fill: o.fill || C.yelS, st: o.st || C.ora, sw: 4, r: 24, op: u });
  s += T(x + 34, y + 44, title, { a: 'l', size: 34, c: o.tc || C.ora, op: u, w: w - 60 });
  lines.forEach((L, i) => { s += T(x + 40, y + 108 + i * (o.lh || 70), L, { a: 'l', size: o.size || 38, op: op(t, a + 0.5 + i * (o.step ?? 0.9), 0.4), w: w - 70 }); });
  return s;
}
/* タイトルの シーン（どうがの はじめ） */
function titleScene(no, title, sub, d = 3.2) {
  return {
    d, cap: [], hd: false, draw: t => {
      let s = '';
      const u = op(t, 0.1, 0.5);
      s += box(250, 170, 780, 330, { fill: C.white, st: C.pur, sw: 6, r: 36, op: u });
      s += T(640, 232, `7きゅう ${no}`, { size: 34, c: '#fff', op: u, bg: C.pur, w: 400 });
      s += T(640, 330, title, { size: 64, op: op(t, 0.4, 0.5), w: 760 });
      s += T(640, 420, sub, { size: 34, c: C.muted, op: op(t, 0.8, 0.5), w: 760 });
      return s;
    }
  };
}
/* おわりの シーン。下の 小さな 字は こえの 出典（CC BY 4.0 の きまりで いる。消さない） */
const CREDIT = 'こえ：HTS voice tohoku-f01　© 2015 東北大学 伊藤・能勢研究室（CC BY 4.0）';
function endScene(text = 'もんだいを といて みよう！', d = 4) {
  return {
    d, cap: [], draw: t => {
      const u = op(t, 0.1, 0.5);
      return box(300, 230, 680, 200, { fill: C.purS, st: C.pur, sw: 5, r: 34, op: u }) + T(640, 330, text, { size: 52, c: C.pur, op: u, sc: pulse(t, 0.7, 0.8), w: 660 })
        + T(640, 662, CREDIT, { size: 22, c: C.muted, op: u, w: 1200, fw: 500 });
    }
  };
}

/* ---- さつえい ---- */
let CUR = { v: -1, sig: '' };
function setHeader(v, show) {
  const hd = document.getElementById('hd');
  hd.innerHTML = show ? `<span class="bd">7きゅう ${v.no}</span><span>${R(v.title)}</span>` : '';
}
/* ---- こえに あわせた 間（ま） ----
   動画には koe.py が つくった こえが 入る。こえが おわる まえに つぎの 字幕に ならないように、
   こえが 字幕の あいだに おさまらない ところは、つぎの 字幕の 0.25びょう まえの 絵を そのまま のばす（holds）。
   こえの 長さは koe.js（KOE。koe.py が 書きだす）。シーンの d と、draw(t)・cap・say の とき は、のばす まえの とき で 書く。 */
const KOE_GAP = 0.4;   // こえが おわってから、つぎの 字幕・こえまで（びょう）
function buildHolds() {
  for (const v of VIDEOS) {
    const say = SAY[v.id], koe = KOE[v.id];
    if (!say || !koe || say.length !== koe.length) throw new Error(v.id + ' の こえの 数が 台本と ちがう（koe.py を うごかす）');
    v.scenes.forEach(sc => { sc.holds = []; });
    const starts = []; v.scenes.reduce((a, sc, i) => (starts[i] = a, a + sc.d), 0);
    const total = v.scenes.reduce((a, sc) => a + sc.d, 0);
    const abs = say.map(([si, t], i) => ({ si, t, len: koe[i], a: starts[si] + t })).sort((x, y) => x.a - y.a);
    abs.forEach((c, i) => {
      const nxt = i + 1 < abs.length ? abs[i + 1].a : total, need = c.len + KOE_GAP, avail = nxt - c.a;
      if (need <= avail) return;
      let at = nxt - 0.25;
      let si = v.scenes.length - 1; for (let k = 0; k < v.scenes.length; k++) if (at < starts[k] + v.scenes[k].d) { si = k; break; }
      /* つぎの シーンの はじめ（まだ 絵が あらわれて いる とちゅう）に なるときは、まえの シーンの さいごの 絵で のばす */
      if (si > c.si && at - starts[si] < 0.8) { si = si - 1; at = starts[si] + v.scenes[si].d - 0.05; }
      v.scenes[si].holds.push([at - starts[si], Math.ceil((need - avail) * 30) / 30]);
    });
    v.scenes.forEach(sc => { sc.holds.sort((a, b) => a[0] - b[0]); sc.D = sc.d + sc.holds.reduce((a, h) => a + h[1], 0); });
  }
}
const warp = (sc, tau) => { let t = tau; for (const [at, h] of sc.holds || []) { if (t <= at) return t; if (t < at + h) return at; t -= h; } return t; };   // のばした とき → もとの とき
const unwarp = (sc, t) => { let tau = t; for (const [at, h] of sc.holds || []) if (t > at) tau += h; return tau; };              // もとの とき → のばした とき

/* vi 本め・si シーンめ の t びょう（のばした あとの とき）。絵が まえと おなじなら same:true */
function frameO(vi, si, t) { return frame(vi, si, unwarp(VIDEOS[vi].scenes[si], t)); }   // もとの とき で 描く（たしかめ用）
function frame(vi, si, tau) {
  const v = VIDEOS[vi], sc = v.scenes[si], t = warp(sc, tau);
  const svg = sc.draw(t) || '';
  let cap = '', cop = 1;
  if (sc.cap && sc.cap.length) {
    let k = -1; for (let i = 0; i < sc.cap.length; i++) if (sc.cap[i][0] <= t) k = i;
    if (k >= 0) { cap = sc.cap[k][1]; cop = op(t, sc.cap[k][0], 0.3); }
  }
  const hdShow = sc.hd !== false;
  const sig = svg + '|' + cap + '|' + cop.toFixed(2) + '|' + hdShow + vi;
  if (sig === CUR.sig) return { same: true };
  document.getElementById('g').innerHTML = svg;
  const ce = document.getElementById('cap');
  ce.innerHTML = cap ? R(cap) : '';
  ce.style.opacity = cop.toFixed(2);
  setHeader(v, hdShow);
  CUR.sig = sig;
  return { same: false };
}
function info() {
  buildHolds();
  return VIDEOS.map(v => ({ id: v.id, no: v.no, title: v.title, thumb: v.thumb || [0, 2.6], scenes: v.scenes.map(s => s.D), holds: v.scenes.map(s => s.holds),
    say: SAY[v.id].map(([si, t], i) => [si, Math.round(unwarp(v.scenes[si], t) * 1000) / 1000, KOE[v.id][i]]) }));
}
