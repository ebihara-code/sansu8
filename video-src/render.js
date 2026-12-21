// 7きゅうの どうがを 写して mp4 に する。
// つかいかた：
//   node video-src/render.js                 → ぜんぶの どうが（videos/k7-*.mp4 と ポスター k7-*.jpg）
//   node video-src/render.js k7-1 k7-3        → えらんだ どうがだけ
//   node video-src/render.js k7-1 --scene 3   → その どうがの 3シーンめだけ 写しなおして つなぎなおす
//   node video-src/render.js k7-1 --stills 2:1.5,2:6 [--out dir]   → シーン2の 1.5びょう・6びょうの 絵を JPEG で
//   node video-src/render.js --thumbs          → メニューの 小さな 絵（videos/k7-*-s.jpg）だけ つくりなおす
//   node video-src/render.js --mux [k7-1 …]    → 絵は 写さず、こえだけ 入れなおす（こえの 長さが かわって いない とき）
// さきに koe.py で こえ（.check/koe/ と koe.js）を つくって おく。
// いる もの：playwright（/opt/npm-tools/node_modules/playwright）、google-chrome、ffmpeg。Noto Sans CJK JP の フォント。
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const { chromium } = require(PW);
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const SRC = __dirname, OUT = path.join(__dirname, '..', 'videos'), WORK = path.join(__dirname, '..', '.check', 'vwork'), KOEDIR = path.join(__dirname, '..', '.check', 'koe');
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
  /* こえを ならべて 1本の 音（48kHz・モノラル）に し、絵だけの 動画に 入れる。ときは 写した コマの 数で そろえる */
  function mux(v) {
    const SR = 48000, nf = v.scenes.map(d => Math.round(d * FPS)), starts = []; nf.reduce((a, n, i) => (starts[i] = a / FPS, a + n), 0);
    const total = nf.reduce((a, n) => a + n, 0) / FPS, buf = new Int16Array(Math.round(total * SR));
    let end = 0;
    v.say.map(([si, t, len], i) => ({ at: starts[si] + t, i, len })).sort((a, b) => a.at - b.at).forEach(c => {
      const w = fs.readFileSync(path.join(KOEDIR, `${v.id}_${String(c.i).padStart(2, '0')}.wav`)), k = w.indexOf('data'), n = w.readUInt32LE(k + 4) / 2, o = Math.round(c.at * SR);
      if (Math.abs(n / SR - c.len) > 0.002) throw new Error(`${v.id} ${c.i + 1} の こえの 長さが koe.js と ちがう（koe.py を うごかす）`);
      if (c.at < end + 0.2) throw new Error(`${v.id} ${c.i + 1} の こえが まえの こえと くっつく`);
      if (c.at + n / SR > total) throw new Error(`${v.id} ${c.i + 1} の こえが 動画から はみだす`);
      for (let j = 0; j < n; j++) buf[o + j] = w.readInt16LE(k + 8 + j * 2);
      end = c.at + n / SR;
    });
    const h = Buffer.alloc(44), by = buf.length * 2;
    h.write('RIFF', 0); h.writeUInt32LE(36 + by, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
    h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(by, 40);
    const wav = path.join(WORK, `${v.id}.wav`); fs.writeFileSync(wav, Buffer.concat([h, Buffer.from(buf.buffer, buf.byteOffset, by)]));
    const out = path.join(OUT, `${v.id}.mp4`), tmp = out.replace(/\.mp4$/, '.part.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(WORK, `${v.id}_silent.mp4`), '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-ac', '1',
      '-metadata', 'comment=Voice: HTS voice tohoku-f01 (c) 2015 Intelligent Communication Network (Ito-Nose) Laboratory, Tohoku University, CC BY 4.0', '-movflags', '+faststart', tmp]);
    fs.renameSync(tmp, out);
  }
  if (argv.includes('--mux')) { for (const v of pick) mux(v); console.log('こえを 入れなおした：', pick.map(v => v.id).join(' ')); await b.close(); return; }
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
    const out = path.join(OUT, `${v.id}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(WORK, `${v.id}_silent.mp4`)]);
    mux(v);
    // ポスター（タイトルが ぜんぶ 出た ところ）
    await p.evaluate(([vi]) => { CUR.sig = ''; frameO(vi, 0, 2.6); }, [vi]);
    fs.writeFileSync(path.join(OUT, `${v.id}.jpg`), await p.screenshot({ type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1280, height: 720 } }));
    await thumb(v);
    const dur = v.scenes.reduce((a, d) => a + d, 0), mb = fs.statSync(out).size / 1e6;
    console.log(`${v.id}：${dur.toFixed(1)}びょう、${total}コマ（写した ${shots}）、${mb.toFixed(2)}MB、${((Date.now() - t0) / 1000).toFixed(0)}びょう かかった`);
  }
  if (errs.length) console.log('ページの エラー：', errs.join(' | '));
  await b.close();
})();
