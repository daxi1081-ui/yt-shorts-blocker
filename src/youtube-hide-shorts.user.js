// ==UserScript==
// @name         YouTube Shorts Blocker (Mobile & Desktop)
// @namespace    https://github.com/daxi1081-ui/yt-shorts-blocker
// @version      1.0.0
// @description  モバイル版・PC版YouTubeからショート動画（棚・下部タブ・動画カード・再生ページ）を完全に排除するユーザースクリプトです。iPhone Safari拡張「Userscripts」対応。
// @author       daxi1081-ui
// @match        https://m.youtube.com/*
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  /**
   * 挿入する <style> 要素の一意なID（二重挿入を防止するため）
   */
  const STYLE_ELEMENT_ID = 'yt-hide-shorts-style';

  /**
   * JSフォールバックで非表示マークを付与する際の data 属性名
   */
  const HIDDEN_ATTR = 'data-yt-hide-shorts';

  /**
   * CSSインジェクション用のスタイル定義
   * - ホーム画面・検索結果・おすすめ等のショート動画棚
   * - モバイル下部ナビゲーションバーおよびPCサイドバーの「ショート」タブ
   * - `/shorts/` へのリンクを含む動画カード全般
   */
  const HIDE_SHORTS_CSS = `
    /* 1. ホーム画面・検索結果・チャンネル内のショート動画棚 */
    ytm-reel-shelf-renderer,
    ytd-reel-shelf-renderer,
    ytm-rich-section-renderer:has(ytm-reel-shelf-renderer),
    ytd-rich-section-renderer:has(ytd-reel-shelf-renderer),
    ytm-item-section-renderer:has(> ytm-reel-shelf-renderer),
    ytd-item-section-renderer:has(ytd-reel-shelf-renderer),
    grid-shelf-view-model:has(a[href*="/shorts/"]),
    grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
    grid-shelf-view-model:has(ytm-shorts-lockup-view-model-v2),
    ytm-shorts-lockup-view-model,
    ytm-shorts-lockup-view-model-v2,
    reel-item-renderer,
    ytd-reel-item-renderer,

    /* 2. 画面下部ナビゲーションバー（モバイル）の「ショート」タブ */
    ytm-pivot-bar-item-renderer:has(.pivot-shorts),
    ytm-pivot-bar-item-renderer:has([class*="shorts" i]),
    ytm-pivot-bar-item-renderer:has(a[href*="/shorts"]),

    /* 2b. PC版サイドバー・ミニガイド・チャンネルタブの「ショート」 */
    ytd-guide-entry-renderer:has(a[title="Shorts"]),
    ytd-guide-entry-renderer:has(a[title="ショート"]),
    ytd-guide-entry-renderer:has(a[href*="/shorts"]),
    ytd-mini-guide-entry-renderer:has(a[title="Shorts"]),
    ytd-mini-guide-entry-renderer:has(a[title="ショート"]),
    ytd-mini-guide-entry-renderer:has(a[href*="/shorts"]),
    yt-tab-shape[tab-title="Shorts"],
    yt-tab-shape[tab-title="ショート"],

    /* 3. /shorts/ へのリンクを含む動画カード全般 */
    ytm-video-with-context-renderer:has(a[href*="/shorts/"]),
    ytm-compact-video-renderer:has(a[href*="/shorts/"]),
    ytm-rich-item-renderer:has(a[href*="/shorts/"]),
    ytm-media-item:has(a[href*="/shorts/"]),
    ytd-video-renderer:has(a[href*="/shorts/"]),
    ytd-rich-item-renderer:has(a[href*="/shorts/"]),
    ytd-grid-video-renderer:has(a[href*="/shorts/"]),
    ytd-compact-video-renderer:has(a[href*="/shorts/"]),

    /* 4. JSスキャンによるフォールバック非表示対象 */
    [${HIDDEN_ATTR}="true"] {
      display: none !important;
    }
  `;

  /**
   * `/shorts/` リンクを内包する親動画カードとして探索するセレクタ一覧
   */
  const VIDEO_CARD_SELECTORS = [
    'ytm-video-with-context-renderer',
    'ytm-compact-video-renderer',
    'ytm-rich-item-renderer',
    'ytm-media-item',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    'reel-item-renderer',
    'ytd-video-renderer',
    'ytd-rich-item-renderer',
    'ytd-grid-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-reel-item-renderer',
  ].join(', ');

  /**
   * ショート動画棚として常に非表示にするセレクタ一覧
   */
  const SHELF_SELECTORS = [
    'ytm-reel-shelf-renderer',
    'ytd-reel-shelf-renderer',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2',
    'reel-item-renderer',
    'ytd-reel-item-renderer',
  ].join(', ');

  /**
   * タブ表記として「ショート」と判定するラベル（小文字比較）
   */
  const SHORTS_TAB_LABELS = new Set(['ショート', 'shorts']);

  /**
   * `/shorts/<動画ID>` 形式のURLを通常プレイヤー `/watch?v=<動画ID>` に変換する。
   * 変換不要なURL（すでに `/watch`、トップページ、動画IDなし等）の場合は `null` を返す。
   *
   * @param {string} urlString - 判定対象のURL文字列（絶対URLまたはルート相対パス）
   * @param {string} [baseOrigin='https://m.youtube.com'] - 相対パス解決用のオリジン
   * @returns {string | null} リダイレクト先の絶対URL。不要なら null。
   */
  function convertShortsUrlToWatchUrl(urlString, baseOrigin) {
    if (!urlString || typeof urlString !== 'string') {
      return null;
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(urlString, baseOrigin || 'https://m.youtube.com');
    } catch (_error) {
      return null;
    }

    // パスが `/shorts/<videoId>` に一致するか検査（末尾スラッシュや追加セグメントにも対応）
    const match = parsedUrl.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)(?:\/.*)?$/);
    if (!match || !match[1]) {
      return null;
    }

    const videoId = match[1];
    const watchUrl = new URL('/watch', parsedUrl.origin);

    // 動画IDを先頭パラメータ `v` に設定し、既存のクエリ（t=秒数 等）は引き継ぐ
    watchUrl.searchParams.set('v', videoId);
    parsedUrl.searchParams.forEach(function (value, key) {
      if (key !== 'v') {
        watchUrl.searchParams.append(key, value);
      }
    });

    if (parsedUrl.hash) {
      watchUrl.hash = parsedUrl.hash;
    }

    return watchUrl.toString();
  }

  /**
   * 指定要素に強制非表示（data属性 + display: none !important）を適用する。
   *
   * @param {Element | null} element - 非表示にしたいDOM要素
   */
  function hideElement(element) {
    if (!element || element.nodeType !== 1) {
      return;
    }
    if (element.getAttribute(HIDDEN_ATTR) !== 'true') {
      element.setAttribute(HIDDEN_ATTR, 'true');
    }
    if (element.style && element.style.display !== 'none') {
      element.style.setProperty('display', 'none', 'important');
    }
  }

  /**
   * ページ内にショート非表示用の `<style>` タグを挿入する（重複挿入はしない）。
   * `@run-at document-start` 時点では `document.head` が未生成の場合があるため、
   * `document.head || document.documentElement` に安全に挿入する。
   *
   * @param {Document} doc - 対象ドキュメント
   * @returns {HTMLStyleElement | null} 挿入または既存の style 要素
   */
  function injectStyle(doc) {
    const targetDoc = doc || document;
    if (!targetDoc) {
      return null;
    }

    const existing = targetDoc.getElementById(STYLE_ELEMENT_ID);
    if (existing) {
      return existing;
    }

    const container = targetDoc.head || targetDoc.documentElement;
    if (!container) {
      return null;
    }

    const styleEl = targetDoc.createElement('style');
    styleEl.id = STYLE_ELEMENT_ID;
    styleEl.textContent = HIDE_SHORTS_CSS;
    container.appendChild(styleEl);
    return styleEl;
  }

  /**
   * ナビゲーションバー項目が「ショート」タブかどうかを判定する。
   * モバイル版YouTubeの `ytm-pivot-bar-item-renderer` は `href` を持たず
   * クラス名（`.pivot-shorts`）やラベル文字列（"ショート" / "Shorts"）のみで識別される場合があるため
   * 複数条件で確実に判定する。
   *
   * @param {Element} item - ナビゲーション項目要素
   * @returns {boolean} ショートタブであれば true
   */
  function isShortsNavItem(item) {
    if (!item || item.nodeType !== 1) {
      return false;
    }

    // 1. モバイル版特有のアイコンクラス（.pivot-shorts）や shorts を含むクラス
    if (item.querySelector('.pivot-shorts, [class*="pivot-shorts" i]')) {
      return true;
    }

    // 2. `/shorts` へのリンクを内包している場合
    if (item.querySelector('a[href*="/shorts"]')) {
      return true;
    }

    // 3. aria-label または title に「ショート」「Shorts」を含む場合
    const labeledNodes = [item].concat(
      Array.from(item.querySelectorAll('[aria-label], [title]'))
    );
    for (let i = 0; i < labeledNodes.length; i += 1) {
      const node = labeledNodes[i];
      const aria = (node.getAttribute('aria-label') || '').trim().toLowerCase();
      const title = (node.getAttribute('title') || '').trim().toLowerCase();
      if (SHORTS_TAB_LABELS.has(aria) || SHORTS_TAB_LABELS.has(title)) {
        return true;
      }
    }

    // 4. 表示テキストが完全に「ショート」または「Shorts」と一致する場合
    const text = (item.textContent || '').trim().toLowerCase();
    if (SHORTS_TAB_LABELS.has(text)) {
      return true;
    }

    return false;
  }

  /**
   * 指定されたDOMルート配下を走査し、ショート関連要素をすべて非表示にする。
   * CSS `:has()` 非対応環境や、テキスト判定が必要な下部ナビゲーションタブにも確実に効かせるための処理。
   *
   * @param {Document | Element} root - 走査対象のルートノード
   * @returns {number} 新たに非表示処理対象とした要素数
   */
  function hideShortsElements(root) {
    const scope = root || document;
    if (!scope || typeof scope.querySelectorAll !== 'function') {
      return 0;
    }

    let hiddenCount = 0;

    // 1. ショート動画棚・ショート専用カード要素を非表示
    const shelves = scope.querySelectorAll(SHELF_SELECTORS);
    for (let i = 0; i < shelves.length; i += 1) {
      const shelf = shelves[i];
      hideElement(shelf);
      // 棚だけを内包する外側セクションが空の余白として残らないように親セクションも非表示
      const richSection = shelf.closest('ytm-rich-section-renderer, ytd-rich-section-renderer');
      if (richSection) {
        hideElement(richSection);
      }
      hiddenCount += 1;
    }

    // 2. 画面下部ナビゲーションバー・サイドバー・チャンネルタブの「ショート」を非表示
    const navItems = scope.querySelectorAll(
      'ytm-pivot-bar-item-renderer, ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, yt-tab-shape'
    );
    for (let i = 0; i < navItems.length; i += 1) {
      const item = navItems[i];
      const tabTitle = (item.getAttribute('tab-title') || '').trim().toLowerCase();
      if (SHORTS_TAB_LABELS.has(tabTitle) || isShortsNavItem(item)) {
        hideElement(item);
        hiddenCount += 1;
      }
    }

    // 3. `/shorts/` へのリンクを含む動画カード（親コンテナ）を非表示
    const shortLinks = scope.querySelectorAll('a[href*="/shorts/"]');
    for (let i = 0; i < shortLinks.length; i += 1) {
      const link = shortLinks[i];
      const card = link.closest(VIDEO_CARD_SELECTORS);
      if (card) {
        hideElement(card);
        hiddenCount += 1;
      } else {
        // 新しいDOM構造で既知のカード親要素が見つからない場合はリンク自体または直近グリッド棚を隠す
        const gridShelf = link.closest('grid-shelf-view-model');
        hideElement(gridShelf || link);
        hiddenCount += 1;
      }

      // モバイル検索・ホームの新しいグリッド型ショート棚にも対応
      const parentGridShelf = link.closest('grid-shelf-view-model');
      if (parentGridShelf) {
        hideElement(parentGridShelf);
      }
    }

    return hiddenCount;
  }

  /**
   * 現在のURLが `/shorts/<動画ID>` であれば、通常プレイヤー `/watch?v=<動画ID>` へリダイレクトする。
   * `location.replace()` を使うことで、戻るボタン押下時にショートへ戻ってループする現象を防ぐ。
   *
   * @param {Location} [loc] - Locationオブジェクト（テスト時に差し替え可能）
   * @returns {boolean} リダイレクトを実行した場合 true
   */
  function redirectIfShortsUrl(loc) {
    const targetLocation = loc || window.location;
    if (!targetLocation || !targetLocation.href) {
      return false;
    }

    const watchUrl = convertShortsUrlToWatchUrl(targetLocation.href, targetLocation.origin);
    if (!watchUrl || watchUrl === targetLocation.href) {
      return false;
    }

    targetLocation.replace(watchUrl);
    return true;
  }

  /**
   * Userscriptのメイン初期化処理。
   * - 初回リダイレクトチェックとCSSインジェクション
   * - `MutationObserver` によるDOM監視とSPA遷移検知
   * - `popstate` / YouTubeカスタムイベント / `history` API フックによるSPA遷移監視
   *
   * @param {Window} [win] - 対象Windowオブジェクト
   * @returns {{ cleanup: () => void }} 監視解除用のハンドル
   */
  function initYouTubeShortsBlocker(win) {
    const targetWin = win || window;
    const targetDoc = targetWin.document;
    let lastCheckedHref = targetWin.location ? targetWin.location.href : '';

    // 1. まず最優先で現在のURLを確認し、ショートURLなら即リダイレクト
    if (redirectIfShortsUrl(targetWin.location)) {
      return { cleanup: function () {} };
    }

    // 2. CSSを注入し、既存DOM上のショート要素を非表示化
    injectStyle(targetDoc);
    hideShortsElements(targetDoc);

    /**
     * URL変更およびDOM更新時の共通ハンドラ
     */
    function handleNavigationOrUpdate() {
      const currentHref = targetWin.location ? targetWin.location.href : '';
      if (currentHref !== lastCheckedHref) {
        lastCheckedHref = currentHref;
        if (redirectIfShortsUrl(targetWin.location)) {
          return;
        }
      }
      injectStyle(targetDoc);
      hideShortsElements(targetDoc);
    }

    // 3. ブラウザの戻る・進む（popstate）とYouTube固有のSPAイベントを監視
    targetWin.addEventListener('popstate', handleNavigationOrUpdate);
    targetWin.addEventListener('yt-navigate-start', handleNavigationOrUpdate);
    targetWin.addEventListener('yt-navigate-finish', handleNavigationOrUpdate);
    targetWin.addEventListener('yt-page-data-updated', handleNavigationOrUpdate);

    // 4. DOMContentLoaded 完了時にも確実にスタイル適用とDOM走査を再実行
    function onDomContentLoaded() {
      injectStyle(targetDoc);
      hideShortsElements(targetDoc);
    }
    if (targetDoc.readyState === 'loading') {
      targetDoc.addEventListener('DOMContentLoaded', onDomContentLoaded, { once: true });
    }

    // 5. History API（pushState / replaceState）によるSPA遷移をフック
    const origPushState = targetWin.history && targetWin.history.pushState;
    const origReplaceState = targetWin.history && targetWin.history.replaceState;

    if (typeof origPushState === 'function') {
      targetWin.history.pushState = function () {
        const result = origPushState.apply(this, arguments);
        handleNavigationOrUpdate();
        return result;
      };
    }

    if (typeof origReplaceState === 'function') {
      targetWin.history.replaceState = function () {
        const result = origReplaceState.apply(this, arguments);
        handleNavigationOrUpdate();
        return result;
      };
    }

    // 6. MutationObserver で動的読み込みされる動画カード・ショート棚・SPA遷移を継続監視
    let observer = null;
    if (typeof targetWin.MutationObserver === 'function' && targetDoc.documentElement) {
      observer = new targetWin.MutationObserver(function (mutations) {
        // SPA遷移によりURLが変わっていないかチェック
        const currentHref = targetWin.location ? targetWin.location.href : '';
        if (currentHref !== lastCheckedHref) {
          lastCheckedHref = currentHref;
          if (redirectIfShortsUrl(targetWin.location)) {
            return;
          }
        }

        // スタイルタグがSPA再描画等で除去されていたら再挿入
        if (!targetDoc.getElementById(STYLE_ELEMENT_ID)) {
          injectStyle(targetDoc);
        }

        // 追加されたノードを中心にショート要素を非表示化
        let hasElementAdditions = false;
        for (let i = 0; i < mutations.length; i += 1) {
          const addedNodes = mutations[i].addedNodes;
          for (let j = 0; j < addedNodes.length; j += 1) {
            const node = addedNodes[j];
            if (node && node.nodeType === 1) {
              hasElementAdditions = true;
              break;
            }
          }
          if (hasElementAdditions) {
            break;
          }
        }

        if (hasElementAdditions) {
          hideShortsElements(targetDoc);
        }
      });

      observer.observe(targetDoc.documentElement, {
        childList: true,
        subtree: true,
      });
    }

    return {
      cleanup: function () {
        if (observer) {
          observer.disconnect();
        }
        targetWin.removeEventListener('popstate', handleNavigationOrUpdate);
        targetWin.removeEventListener('yt-navigate-start', handleNavigationOrUpdate);
        targetWin.removeEventListener('yt-navigate-finish', handleNavigationOrUpdate);
        targetWin.removeEventListener('yt-page-data-updated', handleNavigationOrUpdate);
        targetDoc.removeEventListener('DOMContentLoaded', onDomContentLoaded);
        if (typeof origPushState === 'function') {
          targetWin.history.pushState = origPushState;
        }
        if (typeof origReplaceState === 'function') {
          targetWin.history.replaceState = origReplaceState;
        }
      },
    };
  }

  // テスト環境（Vitest / Node）からは関数群を検証できるようにエクスポートし、
  // ブラウザ（Safari Userscripts 等）では即時自動実行する。
  const api = {
    STYLE_ELEMENT_ID,
    HIDDEN_ATTR,
    HIDE_SHORTS_CSS,
    convertShortsUrlToWatchUrl,
    injectStyle,
    isShortsNavItem,
    hideShortsElements,
    redirectIfShortsUrl,
    initYouTubeShortsBlocker,
  };

  if (typeof globalThis !== 'undefined' && globalThis.__YT_HIDE_SHORTS_TEST_MODE__) {
    globalThis.__YT_HIDE_SHORTS_API__ = api;
    return;
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    initYouTubeShortsBlocker(window);
  }
})();
