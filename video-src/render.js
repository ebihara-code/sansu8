// 7きゅうの どうがを 写して mp4 に する。
// つかいかた：
//   node video-src/render.js                 → ぜんぶの どうが（videos/k7-*.mp4 と ポスター k7-*.jpg）
//   node video-src/render.js k7-1 k7-3        → えらんだ どうがだけ
//   node video-src/render.js k7-1 --scene 3   → その どうがの 3シーンめだけ 写しなおして つなぎなおす
//   node video-src/render.js k7-1 --stills 2:1.5,2:6 [--out dir]   → シーン2の 1.5びょう・6びょうの 絵を JPEG で
//   node video-src/render.js --thumbs          → メニューの 小さな 絵（videos/k7-*-s.jpg）だけ つくりなおす
//   node video-src/render.js --say             → こえの よみ（say.js）を videos/k7-say.json に 書きだす（動画は 写さない）
// いる もの：playwright（/opt/npm-tools/node_modules/playwright）、google-chrome、ffmpeg。Noto Sans CJK JP の フォント。
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const { chromium } = require(PW);
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const SRC = __dirname, OUT = path.join(__dirname, '..', 'videos'), WORK = path.join(__dirname, '..', '.check', 'vwork');
const FPS = 30;
const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const ids = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.0', '-r', String(FPS), '-g', '60', '-an'];

function encodeScene(file, frames) {
  return new Promise((res, rej) => {
    const tmp = file.replace(/\.mp4$/, '.part.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', ...ENC, tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    ff.on('exit', code => { if (code === 0) { fs.renameSync(tmp, file); res(); } else rej(new Error('ffmpeg ' + code)); });
    frames(ff.stdin).then(() => ff.stdin.end(), rej);
  });
}
const write = (st, buf) => new Promise(r => { if (st.write(buf)) r(); else st.once('drain', r); });

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(WORK, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--font-render-hinting=none', '--disable-lcd-text'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.join(SRC, 'stage.html'));
  await p.evaluate(() => document.fonts.ready);
  const vids = await p.evaluate(() => info());
  if (errs.length) console.log('ページの エラー：', errs.join(' | '));
  const shot = () => p.screenshot({ type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: 1280, height: 720 } });
  const pick = ids.length ? vids.filter(v => ids.includes(v.id)) : vids;

  const stills = opt('--stills');
  if (stills) {
    const dir = opt('--out') || path.join(WORK, 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const v of pick) {
      const vi = vids.indexOf(v);
      for (const st of stills.split(',')) {
        const [si, t] = st.split(':').map(Number);
        await p.evaluate(([vi, si, t]) => { CUR.sig = ''; frameO(vi, si, t); }, [vi, si, t]);   // もとの とき（のばす まえ）で
        fs.writeFileSync(path.join(dir, `${v.id}_s${si}_${t}.jpg`), await shot());
      }
    }
    console.log('写した：', dir);
    await b.close(); return;
  }

  /* メニューの 小さな 絵（videos/k7-N-s.jpg、336×189）。どうがの とちゅうの 1コマ（VIDEOS の thumb） */
  async function thumb(v) {
    const vi = vids.indexOf(v), tmp = path.join(WORK, `${v.id}_thumb.jpg`);
    await p.evaluate(([vi, si, t]) => { CUR.sig = ''; frameO(vi, si, t); }, [vi, v.thumb[0], v.thumb[1]]);
    fs.writeFileSync(tmp, await shot());
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-vf', 'scale=336:189:flags=lanczos', '-q:v', '4', path.join(OUT, `${v.id}-s.jpg`)]);
  }
  /* こえ：シーンごとの とき を 動画の はじめからの とき に して 書きだす */
  function writeSay() {
    const out = {};
    for (const v of vids) {
      const starts = []; v.scenes.reduce((a, d, i) => (starts[i] = a, a + d), 0);
      const total = v.scenes.reduce((a, d) => a + d, 0);
      out[v.id] = v.say.map(([si, t, s]) => {
        if (!(si >= 0 && si < v.scenes.length) || !(t >= 0 && t < v.scenes[si])) throw new Error(`${v.id} の こえの とき が おかしい：${si} ${t}`);
        return [Math.round((starts[si] + t) * 100) / 100, s];
      }).sort((a, b) => a[0] - b[0]);
      if (out[v.id].some(c => c[0] >= total)) throw new Error(v.id + ' の こえが 動画より あと');
    }
    fs.writeFileSync(path.join(OUT, 'k7-say.json'), JSON.stringify(out, null, 0).replace(/\],\[/g, '],\n[') + '\n');
    return out;
  }
  if (argv.includes('--say')) { const o = writeSay(); console.log('こえ：', Object.entries(o).map(([k, v]) => k + ' ' + v.length).join('、')); await b.close(); return; }
  if (argv.includes('--thumbs')) { for (const v of pick) await thumb(v); console.log('小さな 絵を つくった：', pick.map(v => v.id).join(' ')); await b.close(); return; }
  const only = opt('--scene') !== null ? +opt('--scene') : null;
  for (const v of pick) {
    const vi = vids.indexOf(v), t0 = Date.now();
    let shots = 0, total = 0;
    for (let si = 0; si < v.scenes.length; si++) {
      const file = path.join(WORK, `${v.id}_${String(si).padStart(2, '0')}.mp4`);
      if (only !== null && si !== only && fs.existsSync(file)) continue;
      const n = Math.round(v.scenes[si] * FPS);
      await p.evaluate(() => { CUR.sig = ''; });
      let last = null;
      await encodeScene(file, async st => {
        for (let i = 0; i < n; i++) {
          const r = await p.evaluate(([vi, si, t]) => frame(vi, si, t), [vi, si, i / FPS]);
          if (!r.same || !last) { last = await shot(); shots++; }
          total++;
          await write(st, last);
        }
      });
    }
    const list = path.join(WORK, `${v.id}_list.txt`);
    fs.writeFileSync(list, v.scenes.map((_, si) => `file '${path.join(WORK, `${v.id}_${String(si).padStart(2, '0')}.mp4`)}'`).join('\n') + '\n');
    const out = path.join(OUT, `${v.id}.mp4`), tmp = out.replace(/\.mp4$/, '.part.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', tmp]);
    fs.renameSync(tmp, out);
    // ポスター（タイトルが ぜんぶ 出た ところ）
    await p.evaluate(([vi]) => { CUR.sig = ''; frameO(vi, 0, 2.6); }, [vi]);
    fs.writeFileSync(path.join(OUT, `${v.id}.jpg`), await p.screenshot({ type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1280, height: 720 } }));
    await thumb(v);
    const dur = v.scenes.reduce((a, d) => a + d, 0), mb = fs.statSync(out).size / 1e6;
    console.log(`${v.id}：${dur.toFixed(1)}びょう、${total}コマ（写した ${shots}）、${mb.toFixed(2)}MB、${((Date.now() - t0) / 1000).toFixed(0)}びょう かかった`);
  }
  writeSay();
  if (errs.length) console.log('ページの エラー：', errs.join(' | '));
  await b.close();
})();
