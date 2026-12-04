# yt-shorts-blocker

iPhoneのSafari拡張機能 **「Userscripts」** で動作する、モバイル版（`m.youtube.com`）・PC版（`www.youtube.com`）YouTubeからショート動画を完全に排除するバニラJavaScript製ユーザースクリプトです。

## 主な機能

- **ショート動画棚の完全非表示**：ホーム画面・検索結果などの `ytm-reel-shelf-renderer` / `ytd-reel-shelf-renderer` / `grid-shelf-view-model` 等をCSSインジェクション＋JSフォールバックで非表示
- **下部ナビゲーション「ショート」タブの非表示**：モバイル下部バー（`ytm-pivot-bar-item-renderer`）およびPCサイドバーのショート導線を削除
- **ショート動画カードの非表示**：`a[href*="/shorts/"]` を含む動画カード全般を非表示（通常動画は維持）
- **自動リダイレクト**：誤って `/shorts/<動画ID>` を開いた場合、`MutationObserver` / `popstate` / History APIフックにより通常プレイヤー `/watch?v=<動画ID>` へ自動リダイレクト（SPA遷移完全対応）
- **外部ライブラリ不要**：バニラJS 1ファイル完結・`@run-at document-start` 対応

## ディレクトリ構成

- `src/youtube-hide-shorts.user.js` — ユーザースクリプト本体（日本語コメント付き）
- `tests/youtube-hide-shorts.test.js` — Vitest単体テスト（URL変換・CSS注入・DOM非表示・SPA監視）
- `release-assets/youtube-hide-shorts.user.js` — iPhone転送・配布用スクリプト
- `release-assets/iphone-setup-guide.md` — iPhone Safari「Userscripts」導入最短手順書
- `release-assets/note-article.md` — SEO対策済みnote配布・販売用記事原稿

## テスト実行

```bash
npm install
npm test
```
