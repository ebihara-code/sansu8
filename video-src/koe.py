#!/usr/bin/env python3
"""7きゅうの どうがの こえを つくる。say.js の 台本を VOICEVOX の「VOICEVOX Nemo 男声3」で 読み、.check/koe/<動画>_<ばんごう>.wav と koe.js（こえの 長さ）を 書きだす。
つかいかた：
  python3 video-src/koe.py            … 点検して、ぜんぶの こえを つくる（7分くらい）
  python3 video-src/koe.py k7-3 …     … その 動画の こえだけ つくりなおす（ほかの 長さは koe.js に ある もの）
  python3 video-src/koe.py --check    … 読みの 点検だけ（VOICEVOX は いらない）
いる もの：numpy、node、pyopenjtalk 0.4.1（pip。文の 読みの 点検と 辞書に つかう）と、VOICEVOX の 3つ（どれも GitHub の VOICEVOX の Releases）：
  ・voicevox_core 0.16.4 の Python wheel（pip で 入れる）
  ・onnxruntime-builder の voicevox_onnxruntime-linux-x64-1.17.3.tgz → <KOE_VV>/ort/ に ひらく
  ・voicevox_vvm 0.16.4 の n0.vvm（VOICEVOX Nemo の 声）→ <KOE_VV>/vvms/ に おく
  <KOE_VV> は 環境変数 KOE_VV（はじめは /home/claude/vv）。
出典：「VOICEVOX Nemo」を かならず 出す（lib.js の CREDIT と「おうちの方へ」）。出して おけば 無料で つかえる（規約：https://voicevox.hiroshiba.jp/nemo/term/）。"""
import io, json, os, re, subprocess, sys, tempfile, wave
import numpy as np
import pyopenjtalk

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '.check', 'koe')
VV = os.environ.get('KOE_VV', '/home/claude/vv')
VVM, STYLE = 'n0.vvm', 10002    # VOICEVOX Nemo「男声3」（前の 声：四国めたん は '0.vvm', 2、はやさ 0.84）
SPEED, SR = 0.80, 48000         # はやさ：この 声は もとが はやい（1びょうに 8.4音）ので、6.7音まで ゆっくりにする
SENT_GAP = 0.32          # 文と 文の あいだ（びょう）
LIST_PAUSE = 0.62        # 「3、6、9、12…」のように みじかい ことばを 3つ いじょう ならべる ところの「、」の 間（もとの なんばい）
TARGET_RMS = 10 ** (-17.5 / 20) # 声が 出ている ところの 大きさ（7本とも およそ -18.9 LUFS モノラル＝両方の スピーカーで -15.9）
PEAK = 10 ** (-1.5 / 20)

# 機械の 辞書に ない・読みまちがえる ことば
USER = '''割る,,,1,動詞,自立,*,*,五段・ラ行,基本形,割る,ワル,ワル,0/2,*
三角形,,,1,名詞,一般,*,*,*,*,三角形,サンカクケイ,サンカクケー,3/6,*
四角形,,,1,名詞,一般,*,*,*,*,四角形,シカクケイ,シカクケー,2/5,*
'''
VOW = {'ア': 'アカサタナハマヤラワガザダバパャァヮ', 'イ': 'イキシチニヒミリギジヂビピィ', 'ウ': 'ウクスツヌフムユルグズヅブプュゥヴ',
       'エ': 'エケセテネヘメレゲゼデベペェ', 'オ': 'オコソトノホモヨロヲゴゾドボポョォ'}
MORA = re.compile(r'[^ャュョァィゥェォヮ’＼‾、。！？ ][ャュョァィゥェォヮ]?’?')
END = '。！？'

def vow(m):
    c = m.rstrip('’')[-1]
    return next((v for v, s in VOW.items() if c in s), None)

def moras(p):
    return MORA.findall(p)

def same(a, b, prev):
    """1モーラどうしが おなじ 音か（ー と 母音、ヲ と オ などは おなじと みる）"""
    a, b = a.rstrip('’'), b.rstrip('’')
    t = str.maketrans('ヂヅヲ', 'ジズオ')
    a, b = a.translate(t), b.translate(t)
    if a == b: return True
    if 'ー' in (a, b):
        o = b if a == 'ー' else a; v = vow(prev) if prev else None
        return o == v or (o == 'ウ' and v == 'オ') or (o == 'イ' and v == 'エ')
    return False

def parse(s):
    """よみと アクセント → [ {items:[(モーラ, 核) か '、'], end:'。'} … ]"""
    out, cur = [], []
    for tok in re.findall(r'[、。！？]|[^ 、。！？]+', s):
        if tok == '、': cur.append('、')
        elif tok in END: out.append({'items': cur, 'end': tok}); cur = []
        else:
            if (tok.count('＼') + tok.count('‾')) != 1: raise ValueError('アクセントの しるしは 1つ：' + tok)
            m = moras(tok); a = len(moras(tok.split('＼')[0])) if '＼' in tok else 0
            if ''.join(m) != tok.replace('＼', '').replace('‾', ''): raise ValueError('読めない 字：' + tok)
            cur.append((m, a))
    if cur:
        out.append({'items': cur, 'end': ''})
    return out

def split_text(t):
    return [x for x in re.findall(r'[^。！？]+[。！？]?', t)]

def build(text, sent):
    """文の 品詞の 情報に、台本の よみと アクセントを かさねる。文の よみが 台本と ちがえば エラー"""
    njd = [dict(n) for n in pyopenjtalk.run_frontend(text)]
    words, marks = [], []
    for n in njd:
        if n['mora_size'] == 0 or n['pos'] == '記号':
            marks.append((sum(len(w['m']) for w in words), n)); continue
        p = 'ユー' if n['string'] in ('言う', 'いう') else n['pron']
        words.append({'n': n, 'm': moras(p)})
    flat = [(m, i) for i, w in enumerate(words) for m in w['m']]
    want = [m for it in sent['items'] if it != '、' for m in it[0]]
    got = [m for m, _ in flat]
    if len(got) != len(want) or any(not same(a, b, want[i - 1] if i else None) for i, (a, b) in enumerate(zip(got, want))):
        raise ValueError(f'読みが ちがう：{text}\n   機械 {"".join(got)}\n   台本 {"".join(want)}')
    pw, k = [], 0
    for it in sent['items']:
        if it == '、': pw.append(k)
        else: k += len(it[0])
    gw = [p for p, n in marks if n['string'] in ('、', ',')]
    if pw != gw: raise ValueError(f'「、」の 場所が ちがう：{text} 台本{pw} 機械{gw}')
    out, pos, first = [], 0, True
    comma = next((n for _, n in marks if n['string'] in ('、', ',')), None)
    for it in sent['items']:
        if it == '、': out.append(dict(comma)); continue
        m, acc = it; i = 0; head = True
        while i < len(m):
            wi = flat[pos + i][1]; j = i
            while j < len(m) and flat[pos + j][1] == wi: j += 1
            pr = ''
            for a in range(i, j):
                pr += m[a].rstrip('’') + ('’' if flat[pos + a][0].endswith('’') else '')
            n = dict(words[wi]['n'])
            n.update(pron=pr, read=pr.replace('’', ''), mora_size=j - i, acc=acc if head else 0, chain_flag=(-1 if first else 0) if head else 1)
            out.append(n); head = False; first = False; i = j
        pos += len(m)
    for _, n in marks:
        if n['string'] in ('。', '！', '？', '!', '?'): out.append(dict(n))
    return out

def kana(text, sent):
    """1文 → VOICEVOX の かな記法（ショオス'ウノ/カケ'ザン）。「'」の まえで 声が 下がる。「_」は 息だけの 音（無声化）で、Open JTalk の しらべた とおりに つける"""
    flags = []
    for n in build(text, sent):
        if n['mora_size'] and n['pos'] != '記号': flags += [m.endswith('’') for m in moras(n['pron'])]
    out, sep, prev, i = '', '', None, 0
    for it in sent['items']:
        if it == '、': sep = '、'; continue
        m, a = it; a = a or len(m); out += sep; sep = '/'
        for j, x in enumerate(m):
            x = x.rstrip('’').translate(str.maketrans('ヲヂヅ', 'オジズ'))
            if x == 'ー': x = vow(prev)
            out += ('_' if flags[i] else '') + x + ("'" if j + 1 == a else ''); prev = x; i += 1
    return out + ('？' if sent['end'] == '？' else '')

def clear(k):
    """はっきり読み：算数の ことば（ひとけた・ふたけた・引く・三角形・約数・平行四辺形・直方体…）の ク・ヒ・フ・シ・チ を、息だけの 音に しない"""
    return re.sub(r"_(?=[シチ]'?/?[ヘホカ])", '', re.sub(r'_(?=[クヒフ])', '', k))

KMORA = re.compile(r"_?[^_'/、？][ャュョァィゥェォヮ]?")

def tidy(q, raw, k, short):
    """読みの はやさと 間を ととのえる：はやすぎる 文は 1びょうに 7.3音まで、はっきり読みで 声に 出した 音は 60ミリびょう いじょう、「、」の 間は 0.65びょうまで（ならべる ところ short は つめて 0.5びょうまで）"""
    ms = [m for a in q.accent_phrases for m in a.moras]
    ta, tb = KMORA.findall(raw), KMORA.findall(k)
    if not len(ta) == len(tb) == len(ms): raise SystemExit(f'音の 数が あわない：{k}')
    for m, a, b in zip(ms, ta, tb):
        if a != b: m.vowel_length = max(m.vowel_length, 0.06 * SPEED)
    q.speed_scale = SPEED * min(1, 7.3 / (len(ms) / sum((m.consonant_length or 0) + m.vowel_length for m in ms) * SPEED))
    for i, a in enumerate(q.accent_phrases):
        pm = a.pause_mora
        if pm is None: continue
        n = pm['vowel_length'] if isinstance(pm, dict) else pm.vowel_length
        n = min(n * LIST_PAUSE, 0.5 * q.speed_scale) if i in short else min(n, 0.65 * q.speed_scale)
        if isinstance(pm, dict): pm['vowel_length'] = n
        else: pm.vowel_length = n

def list_pauses(sent):
    """「、」の あとの 間を つめる アクセント句の ばんごう。5モーラまでの ことばが「、」で 3つ いじょう つづく ところ"""
    seg, n, k = [], 0, 0          # [モーラ数, その さいごの 句の ばんごう]
    for it in sent['items']:
        if it == '、': seg.append((n, k - 1)); n = 0
        else: n += len(it[0]); k += 1
    seg.append((n, k - 1)); out, i = set(), 0
    while i < len(seg):
        j = i
        while j < len(seg) and seg[j][0] <= 5: j += 1
        if j - i >= 3: out |= {seg[x][1] for x in range(i, j - 1)}
        i = max(j, i + 1)
    return out

def voicevox():
    from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
    lib = os.path.join(VV, 'ort', 'voicevox_onnxruntime-linux-x64-1.17.3', 'lib', 'libvoicevox_onnxruntime.so.1.17.3')
    d = pyopenjtalk.OPEN_JTALK_DICT_DIR
    syn = Synthesizer(Onnxruntime.load_once(filename=lib), OpenJtalk(d.decode() if isinstance(d, bytes) else str(d)))
    with VoiceModelFile.open(os.path.join(VV, 'vvms', VVM)) as m: syn.load_voice_model(m)
    return syn

_n = np.arange(-96, 97); _h = np.sinc(_n / 2 * 0.96) * 0.96 * np.kaiser(193, 9.0)
def up2(x):
    """24kHz → 48kHz（VOICEVOX の もとの 音は 24kHz）"""
    y = np.zeros(len(x) * 2); y[::2] = x
    return np.convolve(y, _h, 'same')

def limiter(x):
    """とびだした ところだけ やわらかく おさえる（音われを ふせぐ）"""
    a = np.abs(x); n = int(0.004 * SR)
    if a.max() <= PEAK: return x
    pad = np.pad(a, n, mode='edge')
    env = np.lib.stride_tricks.sliding_window_view(pad, 2 * n + 1).max(axis=1)
    g = np.minimum(1.0, PEAK / np.maximum(env, 1e-9))
    w = np.hanning(2 * n + 1); w /= w.sum()
    return x * np.convolve(np.pad(g, n, mode='edge'), w, mode='valid')

def trim(x, th=0.01, pad=0.04):
    a = np.abs(x) / np.abs(x).max(); i = np.where(a > th)[0]; p = int(pad * SR)
    s, e = max(0, i[0] - p), min(len(x), i[-1] + p)
    y = x[s:e].copy(); f = int(0.008 * SR)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y

def main():
    say = json.loads(subprocess.check_output(['node', '-e', f"process.stdout.write(JSON.stringify(require({json.dumps(os.path.join(HERE, 'say.js'))})))"]))
    with tempfile.TemporaryDirectory() as d:
        open(d + '/u.csv', 'w', encoding='utf-8').write(USER)
        pyopenjtalk.mecab_dict_index(d + '/u.csv', d + '/u.dic'); pyopenjtalk.update_global_jtalk_with_user_dict(d + '/u.dic')
        errs, plan = [], {}
        for v, cues in say.items():
            plan[v] = []
            for i, (_, _, text, acc) in enumerate(cues):
                try:
                    ts, ss = split_text(text), parse(acc)
                    if len(ts) != len(ss): raise ValueError(f'文の 数が ちがう：{text}')
                    ks = []
                    for t, s in zip(ts, ss):
                        if (t[-1] if t[-1] in END else '') != s['end']: raise ValueError(f'文の おわりが ちがう：{t}')
                        ks.append((kana(t, s), [(len(x[0]), x[1] or len(x[0])) for x in s['items'] if x != '、'], list_pauses(s)))
                    plan[v].append(ks)
                except ValueError as e: errs.append(f'{v} {i + 1}：{e}')
        n = sum(len(c) for c in say.values())
        print(f'点検：{n}か所、もんだい {len(errs)}'); [print(' ', e) for e in errs]
        if errs: sys.exit(1)
        if '--check' in sys.argv: return
        syn = voicevox(); os.makedirs(OUT, exist_ok=True); dur = {}
        pick = [a for a in sys.argv[1:] if not a.startswith('--')]
        if pick: dur = json.loads(subprocess.check_output(['node', '-e', f"process.stdout.write(JSON.stringify(require({json.dumps(os.path.join(HERE, 'koe.js'))})))"]))
        for v, cues in plan.items():
            if pick and v not in pick: continue
            dur[v] = []
            for i, ks in enumerate(cues):
                parts = []
                for raw, want, short in ks:
                    k = clear(raw); q = syn.create_audio_query_from_kana(k, STYLE)
                    got = [(len(a.moras), a.accent) for a in q.accent_phrases]
                    if got != want: raise SystemExit(f'{v} {i + 1} アクセントが 台本と ちがう：{k}\n   VOICEVOX {got}\n   台本 {want}')
                    tidy(q, raw, k, short)
                    w = wave.open(io.BytesIO(syn.synthesis(q, STYLE))); assert w.getframerate() == SR // 2 and w.getnchannels() == 1
                    x = trim(up2(np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float64) / 32768))
                    fr = x[:len(x) // 480 * 480].reshape(-1, 480); r = np.sqrt((fr ** 2).mean(1))
                    lv = np.sqrt((r[r > r.max() * 0.1] ** 2).mean()); x = x / lv * TARGET_RMS
                    if parts: parts.append(np.zeros(int(SENT_GAP * SR)))
                    parts.append(x)
                y = limiter(np.concatenate(parts))
                with wave.open(os.path.join(OUT, f'{v}_{i:02d}.wav'), 'wb') as w:
                    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
                dur[v].append(round(len(y) / SR, 3))
            print(f'{v}：{len(cues)}か所、声の 合計 {sum(dur[v]):.1f}びょう')
        with open(os.path.join(HERE, 'koe.js'), 'w', encoding='utf-8') as f:
            f.write('/* koe.py が 書きだす。say.js の じゅんの、こえの 長さ（びょう）。手で 直さない */\nconst KOE = {\n' + ',\n'.join(f"  '{v}': {json.dumps(d)}" for v, d in dur.items()) + '\n};\nif (typeof module !== \'undefined\') module.exports = KOE;\n')

main()
