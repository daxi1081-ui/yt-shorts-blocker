# iPhone SafariでYouTubeショート動画を完全に非表示にする最短手順書

本ガイドは、無料Safari拡張機能 **「Userscripts」** を使って、配布ファイル `youtube-hide-shorts.user.js` をiPhoneに導入する最短手順です。  
設定の所要時間は **約3分**、課金やプログラミング知識は不要です。

---

## 事前に準備するもの

- iPhone（iOS 15.4 以降推奨）
- Safari（標準ブラウザ）
- 本スクリプトファイル：`youtube-hide-shorts.user.js`

---

## 導入手順（全5ステップ）

### STEP 1：App Storeで「Userscripts」をインストール

1. App Storeを開き、**「Userscripts」**（アイコンが `</>` マークの無料アプリ）を検索してインストールします。
2. インストール後、一度アプリを開いておきます。

> 📸 **[スクリーンショット挿入①：App Storeの「Userscripts」アプリ詳細画面]**

---

### STEP 2：スクリプトファイルをiPhoneに保存する

**方法A：ダウンロード専用URLから保存する場合（おすすめ・文字化け/ソース表示なし）**
1. iPhoneのSafariで配布用ダウンロードページ（`https://daxi1081-ui.github.io/yt-shorts-blocker/`）または直接ダウンロードURL（`https://github.com/daxi1081-ui/yt-shorts-blocker/releases/latest/download/youtube-hide-shorts.user.js`）を開きます。
2. Safariに表示される確認ポップアップで **「ダウンロード」** をタップします（ソースコードが表示されず、そのまま `.user.js` ファイルとして保存されます）。
3. iPhone標準の **「ファイル」アプリ** を開き、「ダウンロード」フォルダにある `youtube-hide-shorts.user.js` を長押し → **「移動」** から、**「このiPhone内」**（または「iCloud Drive」）に作成した **`Userscripts`** フォルダへ移動します。

**方法B：購入記事（note等）からファイルをダウンロードした場合**
1. ダウンロード完了後、iPhone標準の **「ファイル」アプリ** を開きます。
2. 「ダウンロード」フォルダにある `youtube-hide-shorts.user.js` を長押し → **「移動」** を選び、作成した `Userscripts` フォルダ内へ移動します。

> 💡 **豆知識**：Raw URL（`raw.githubusercontent.com`）をSafariで開くと仕様上ソースコードがそのまま画面に表示されます。必ず上記の **ReleasesダウンロードURL** または **専用ダウンロードページ** をお使いください。
> ⚠️ **注意**：ファイル名の末尾が `.user.js.txt` になっていると動作しません。「ファイル」アプリで長押し →「名称変更」から必ず **`.user.js`** で終わる名前にしてください。

> 📸 **[スクリーンショット挿入②：「ファイル」アプリ内の `Userscripts` フォルダに `youtube-hide-shorts.user.js` が入っている画面]**

---

### STEP 3：Userscriptsアプリにフォルダを読み込ませる

1. インストールした **「Userscripts」** アプリを開きます。
2. 画面内の **「Set Userscripts Directory」** ボタンをタップします。
3. 先ほど `youtube-hide-shorts.user.js` を保存した **`Userscripts` フォルダ** を選び、右上の **「開く」** をタップします。

> 📸 **[スクリーンショット挿入③：Userscriptsアプリでフォルダ指定が完了した画面]**

---

### STEP 4：Safari拡張機能を有効化する

1. iPhoneの **「設定」** アプリを開きます。
2. **「アプリ」→「Safari」→「機能拡張」** の順にタップします（iOS 17以前の場合は「設定」→「Safari」→「機能拡張」）。
3. **「Userscripts」** をタップし、**「機能拡張を許可」** をオンにします。
4. 同じ画面の下部にある「アクセス許可」で、**`youtube.com`**（または「すべてのWebサイト」）を **「許可」** に設定します。

> 📸 **[スクリーンショット挿入④：iPhone設定画面でUserscriptsをオン・youtube.comを「許可」にした画面]**

---

### STEP 5：SafariでYouTubeを開いて動作確認

1. Safariで `https://m.youtube.com` を開きます。
2. ページが読み込まれると、以下が自動的に消えていることを確認します：
   - ホーム画面・検索結果の **ショート動画棚**
   - 画面下部バーの **「ショート」タブ**
   - タイムライン内の **ショート動画カード**
3. 念のため、共有された `/shorts/...` のURLを開いた際に、自動的に通常の横長動画プレイヤー（`/watch?v=...`）へ切り替わることも確認できます。

> 📸 **[スクリーンショット挿入⑤：Safariで `m.youtube.com` を開いたBefore / After比較画面（ショート棚と下部タブが消えている状態）]**

---

## うまく動かないときのチェックリスト

- **SafariでYouTubeを開くと公式アプリが起動してしまう**
  - リンクを長押し → **「新規タブで開く」** を選ぶとSafariのまま開けます。
  - 毎回Safariで快適に視聴したい場合は、YouTube公式アプリを削除し、Safariで `m.youtube.com` を開いて「共有」→ **「ホーム画面に追加」** しておくとアプリ感覚で使えます。
- **ショート動画がまだ表示される**
  - Safariのアドレスバー左側のアイコン（拡張機能 / `ぁあ` アイコン）→ **「Userscripts」** をタップし、`YouTube Shorts Blocker (Mobile & Desktop)` のスイッチがオンになっているか確認してください。
  - ファイル拡張子が `.user.js` になっているか（「ファイル」アプリで「すべての拡張子を表示」をオンにして確認）見直してください。
  - 最後にSafariのタブを一度リロード（再読み込み）してください。
