# さんすうけんてい 8きゅう れんしゅう（sansu8）

算数検定8級の練習アプリ。iPadのSafariで使う。GitHub Pages で公開している：https://ebihara-code.github.io/sansu8/

もとはClaudeのアーティファクト（https://claude.ai/artifact/5z2ZyJem5NQ8jNDCK8NnSg）。iPadOS 18 のiPadではアーティファクトが開けないため、ここに置いている。ページは index.html 1つで動く（ホーム画面のアイコンは apple-touch-icon.png）。

## 記録の置き場所

- Claudeの外（このGitHub Pages）で開いたときは、記録をその端末の localStorage に保存する。キー：`sansu8.db.records`（日ごとの解答）、`sansu8.db.exams`（30問モード）、`sansu8.db.timeattack`（タイムアタック）。設定は `sansu8.level`、`sansu8.hissanFrame`、`sansu8.answerMode.v2`。
- まちづくり（ごほうび）は `sansu8.town` の1つだけ（下の「まちづくり」を見る）。「きろくを すべて けす」では消えない。
- 記録は端末の中だけにある。Claudeからは直接読めないので、分析を頼まれたら、アプリの「おうちの方へ」→「きろくを 見る」の画面を見せてもらう。
- ebihara-code.github.io の下のページ（yarukoto など）は、すべて同じ localStorage を共有している。キーの頭の `sansu8.` は変えない。
- キーの名前やデータの形を変えると、それまでの記録が読めなくなる。変えるときは、古い形を読みこんで移す処理を入れる。

## 直すときの手順

1. 先に `git pull` で最新を取り込む。ブラウザからアップロードされることもある。
2. `index.html` を直す。
3. 行頭の `const APP_VER = '...';` を新しい値に変える（日付-6けたの16進数。例：`20261214-a1b2c3`）。iPadはこの値が変わったときだけ新しい版に切りかわる。

   ```
   sed -i -E "s/^const APP_VER = '[^']+';\$/const APP_VER = '$(TZ=Asia/Tokyo date +%Y%m%d)-$(openssl rand -hex 3)';/" index.html
   grep -n "^const APP_VER" index.html
   ```

   行頭（`^`）と行末（`;$`）をかならず付ける。版を読みとる側の正規表現の行も `const APP_VER = '` をふくむので、付けないとその行まで書きかわり、ページ全体が動かなくなる。版の書き方（数字8けた-16進数6けた）も変えない（読みとる側の正規表現がこの形だけを読む）。

4. ページのスクリプトがエラーなく読みこめるかを確かめる。

   ```
   node -e "const s=require('fs').readFileSync('index.html','utf8');new Function(s.slice(s.lastIndexOf('<script>')+8,s.lastIndexOf('</script>')));console.log('ok')"
   ```

5. main にコミットしてプッシュする。
6. 反映を確かめる。GitHub Pages の反映は1分ほど。

   ```
   curl -s "https://api.github.com/repos/ebihara-code/sansu8/actions/runs?per_page=1"
   ```

   `pages build and deployment` が `completed` / `success` になれば公開済み。

## iPadでの切りかわり

- 2分ごとと、アプリを開いたときに、新しい版があるかを確かめる。
- 「はじめの画面」にいて、開いてからまださわっていないか、1分さわっていないときに、自動で読みこみなおす。問題を解いている途中や結果の画面では切りかわらない。
- プッシュから数分で切りかわる。「おうちの方へ」のいちばん下に、いまの版が出る。

## まちづくり（ごほうび）

yarukoto の asobi・eigo のシール（チェックリストのカード）と同じきまりで、建物の材料カードを集めて家・塔・城を建てる。

- 正解1問ごとに材料が1枚（`afterAnswer` で `townEarn`）。その場で `sansu8.town` に記録し、回の終わりの宝箱（`townReward`）は見せるだけ。途中で「やめる」を押しても、正解した分は入っている。
- ボーナス：1回ぶんをぜんぶ正解（やりなおしの回は除く。練習・タイムアタック・けんていの あさ）でもう1枚。「本番と おなじ 30もん」で21問以上正解するとダイヤが1枚（`pass`）。
- 材料は13種類（`MATS`）：ノーマル8（わら・き・たけ・いし・レンガ・こおり・おかし・ガラス）、レア4（てつ・ぎん・きん・すいしょう、金色）、スーパーレア1（ダイヤ、にじ色）。
- 出かた（`pickMat`）は、ノーマル約80%・レア約17%・スーパーレア約3%で、10枚めごとにレア以上（ほかのアプリと同じ）。まだ持っていない材料が出やすいが、最初の家が建つまでは控えめにする。あと少しで次の建物が建つ材料も出やすい（最初の家は8〜9枚めぐらい）。
- 同じ材料が3枚で家、6枚で塔、10枚で城（`TCOST`）。数がそろうとカードや建物の影が光り、タップすると建つ（宝箱の中は `rwBuild`、まちの画面は `townBuild`）。建物は全部で39。
- 絵はすべてSVGで描いている。材料ごとに壁の模様（`tDefs` の `tx-<id>`）・屋根の形（`rs`：spire・thatch・curve・flat・dome・icing）・色が決まる。こおりの家はドーム、おかしは白いクリームとトッピング、レアは光の線、ダイヤはきらきらとうすい虹色が重なる。
- 記録 `sansu8.town` の中身：`n`（もらった枚数の合計）、`c`（材料ごとの枚数）、`r`（最近の40枚）、`b`（建てた数 0〜3）。材料の id（wa・ki・tk・is・rg・ko・ok・gl・te・gi・kn・su・dm）は記録のキーなので変えない・使い回さない。読みこむときに、知らない id やおかしな値は捨てる。
- 材料や建物を足す・変えるときは、`node town-check.js index.html` を通す（`ALL OK` と出ればよい）。種類の数を変えたら、`town-check.js` の数のきまりと「おうちの方へ」の説明も直す。
- 画面：はじめの画面の「まちづくり」（`townHome`）、けっかの画面の宝箱（`#rw`）、まちづくりの画面（`#town`）。

## 気をつけること

- `STANDALONE`（Claudeの外で開いたとき）の分岐、`localDB()`、新しい版への自動切りかえの部分は消さない。
- Claudeのアーティファクト版とは別に育っていく。アーティファクトを直しても、ここには反映されない。
