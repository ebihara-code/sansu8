# さんすうけんてい 8きゅう れんしゅう（sansu8）

算数検定8級の練習アプリ。iPadのSafariで使う。GitHub Pages で公開している：https://ebihara-code.github.io/sansu8/

もとはClaudeのアーティファクト（https://claude.ai/artifact/5z2ZyJem5NQ8jNDCK8NnSg）。iPadOS 18 のiPadではアーティファクトが開けないため、ここに置いている。ページは index.html 1つで動く（ホーム画面のアイコンは apple-touch-icon.png）。

## 記録の置き場所

- Claudeの外（このGitHub Pages）で開いたときは、記録をその端末の localStorage に保存する。キー：`sansu8.db.records`（日ごとの解答）、`sansu8.db.exams`（30問モード）、`sansu8.db.timeattack`（タイムアタック）。設定は `sansu8.level`、`sansu8.hissanFrame`、`sansu8.answerMode.v2`。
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

## 気をつけること

- `STANDALONE`（Claudeの外で開いたとき）の分岐、`localDB()`、新しい版への自動切りかえの部分は消さない。
- Claudeのアーティファクト版とは別に育っていく。アーティファクトを直しても、ここには反映されない。
