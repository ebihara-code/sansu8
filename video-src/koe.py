#!/usr/bin/env python3
"""7きゅうの どうがの こえを つくる。say.js の 台本を Open JTalk で 読み、.check/koe/<動画>_<ばんごう>.wav と koe.js（こえの 長さ）を 書きだす。
つかいかた：
  python3 video-src/koe.py            … 点検して、ぜんぶの こえを つくる
  python3 video-src/koe.py --check    … 読みと アクセントの 点検だけ
いる もの：pyopenjtalk 0.4.1（pip。辞書は はじめて うごかすとき GitHub の r9y9/open_jtalk から 入る）、numpy、node、
  東北大学の 声 tohoku-f01-happy.htsvoice（https://github.com/icn-lab/htsvoice-tohoku-f01 、CC BY 4.0）。
  声の 場所は 環境変数 KOE_VOICE（はじめは /home/claude/koe/tohoku-f01-happy.htsvoice）。
声の 設定は Σ の 動画（2026-12-03）と おなじ：happy、はやさ 0.90、高さは そのまま。"""
import json, os, re, subprocess, sys, tempfile, wave
import numpy as np
import pyopenjtalk
from pyopenjtalk import HTSEngine

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '.check', 'koe')
VOICE = os.environ.get('KOE_VOICE', '/home/claude/koe/tohoku-f01-happy.htsvoice')
SPEED, HALF_TONE, SR = 0.90, 0.0, 48000
SENT_GAP = 0.32          # 文と 文の あいだ（びょう）
TARGET_RMS = 10 ** (-17 / 20)   # 声が 出ている ところの 大きさ（7本とも およそ -19.5 LUFS モノラル＝両方の スピーカーで -16.5）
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

def label_phrases(labels):
    """できた 読み上げの 指示（ラベル）から、アクセント句の [モーラ数, 核] を 読みとる（たしかめ用）"""
    seq, last = [], None
    for L in labels:
        f = re.search(r'/F:([0-9x]+)_([0-9x]+)#([0-9x]+)_[0-9x]+@([0-9x]+)_([0-9x]+)\|', L)
        i = re.search(r'/I:([0-9x]+)-([0-9x]+)@([0-9x]+)', L)
        ph = re.search(r'-(.+?)\+', L).group(1)
        if ph in ('sil', 'pau'): last = None; continue
        key = (f.group(1), f.group(2), f.group(4), i.group(3))
        if key != last: seq.append((int(f.group(1)), int(f.group(2)), f.group(3))); last = key
    return seq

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
                    labs = []
                    for t, s in zip(ts, ss):
                        if (t[-1] if t[-1] in END else '') != s['end']: raise ValueError(f'文の おわりが ちがう：{t}')
                        L = pyopenjtalk.make_label(build(t, s)); labs.append(L)
                        a = [(x[0], x[1]) for x in label_phrases(L)]; b = [(len(x[0]), x[1] or len(x[0])) for x in s['items'] if x != '、']   # 平板は ラベルでは モーラ数と おなじ 数
                        if a != b: raise ValueError(f'アクセントが 指示に のっていない：{t}\n   ラベル {a}\n   台本 {b}')
                    plan[v].append(labs)
                except ValueError as e: errs.append(f'{v} {i + 1}：{e}')
        n = sum(len(c) for c in say.values())
        print(f'点検：{n}か所、もんだい {len(errs)}'); [print(' ', e) for e in errs]
        if errs: sys.exit(1)
        if '--check' in sys.argv: return
        eng = HTSEngine(VOICE.encode()); assert eng.get_sampling_frequency() == SR
        os.makedirs(OUT, exist_ok=True); dur = {}
        for v, cues in plan.items():
            dur[v] = []
            for i, labs in enumerate(cues):
                parts = []
                for L in labs:
                    eng.set_speed(SPEED); eng.add_half_tone(HALF_TONE)
                    x = np.asarray(eng.synthesize(L), dtype=np.float64); eng.refresh()
                    x = trim(x); fr = x[:len(x) // 480 * 480].reshape(-1, 480); r = np.sqrt((fr ** 2).mean(1))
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
