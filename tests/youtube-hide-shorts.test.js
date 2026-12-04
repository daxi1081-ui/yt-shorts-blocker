import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SCRIPT_PATH = resolve(process.cwd(), 'src/youtube-hide-shorts.user.js');
const SCRIPT_SOURCE = readFileSync(SCRIPT_PATH, 'utf8');

/**
 * Userscriptをテストモードで読み込み、内部APIを取得するヘルパー
 */
function loadUserscriptApi() {
  globalThis.__YT_HIDE_SHORTS_TEST_MODE__ = true;
  delete globalThis.__YT_HIDE_SHORTS_API__;
  // バニラJSのIIFEをそのまま評価してエクスポートされたAPIを取得
  new Function(SCRIPT_SOURCE)();
  const api = globalThis.__YT_HIDE_SHORTS_API__;
  delete globalThis.__YT_HIDE_SHORTS_TEST_MODE__;
  delete globalThis.__YT_HIDE_SHORTS_API__;
  return api;
}

describe('Userscript ヘッダー検証', () => {
  it('正しい ==UserScript== メタデータと @match ルールを含む', () => {
    expect(SCRIPT_SOURCE).toContain('// ==UserScript==');
    expect(SCRIPT_SOURCE).toContain('// ==/UserScript==');
    expect(SCRIPT_SOURCE).toContain('@match        https://m.youtube.com/*');
    expect(SCRIPT_SOURCE).toContain('@match        https://www.youtube.com/*');
    expect(SCRIPT_SOURCE).toContain('@run-at       document-start');
    expect(SCRIPT_SOURCE).toContain('@grant        none');
  });
});

describe('URLリダイレクト変換ロジック (convertShortsUrlToWatchUrl)', () => {
  const api = loadUserscriptApi();

  it('モバイル版 /shorts/<動画ID> を /watch?v=<動画ID> に変換する', () => {
    expect(
      api.convertShortsUrlToWatchUrl('https://m.youtube.com/shorts/dQw4w9WgXcQ')
    ).toBe('https://m.youtube.com/watch?v=dQw4w9WgXcQ');
  });

  it('PC版 /shorts/<動画ID> を /watch?v=<動画ID> に変換する', () => {
    expect(
      api.convertShortsUrlToWatchUrl('https://www.youtube.com/shorts/abc_123-XYZ')
    ).toBe('https://www.youtube.com/watch?v=abc_123-XYZ');
  });

  it('末尾スラッシュ・クエリパラメータ・ハッシュを保持したまま変換する', () => {
    expect(
      api.convertShortsUrlToWatchUrl(
        'https://m.youtube.com/shorts/dQw4w9WgXcQ/?feature=share&t=42#section'
      )
    ).toBe('https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share&t=42#section');
  });

  it('相対パス /shorts/<動画ID> もオリジン指定で正しく変換する', () => {
    expect(
      api.convertShortsUrlToWatchUrl('/shorts/testVideo01', 'https://m.youtube.com')
    ).toBe('https://m.youtube.com/watch?v=testVideo01');
  });

  it('すでに通常プレイヤーURL・ホーム画面・動画IDなしの /shorts/ は変換しない (null)', () => {
    expect(
      api.convertShortsUrlToWatchUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ')
    ).toBeNull();
    expect(api.convertShortsUrlToWatchUrl('https://m.youtube.com/')).toBeNull();
    expect(api.convertShortsUrlToWatchUrl('https://m.youtube.com/shorts/')).toBeNull();
    expect(api.convertShortsUrlToWatchUrl('https://m.youtube.com/shorts')).toBeNull();
    expect(api.convertShortsUrlToWatchUrl('')).toBeNull();
  });
});

describe('CSSインジェクションとDOM要素の非表示化', () => {
  const api = loadUserscriptApi();

  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it('injectStyle で重複せず <style> タグを挿入し、必要なCSSセレクタを含む', () => {
    const style1 = api.injectStyle(document);
    const style2 = api.injectStyle(document);

    expect(style1).not.toBeNull();
    expect(style1).toBe(style2);
    expect(document.querySelectorAll(`#${api.STYLE_ELEMENT_ID}`).length).toBe(1);
    expect(style1.textContent).toContain('ytm-reel-shelf-renderer');
    expect(style1.textContent).toContain('ytd-reel-shelf-renderer');
    expect(style1.textContent).toContain('ytm-pivot-bar-item-renderer');
    expect(style1.textContent).toContain('a[href*="/shorts/"]');
    expect(style1.textContent).toContain('display: none !important;');
  });

  it('ショート動画棚・下部ナビのショートタブ・/shorts/リンク付き動画カードを非表示にし、通常動画は残す', () => {
    document.body.innerHTML = `
      <main>
        <ytm-rich-section-renderer id="shorts-section">
          <ytm-reel-shelf-renderer id="mobile-shelf">ショート棚</ytm-reel-shelf-renderer>
        </ytm-rich-section-renderer>

        <ytd-reel-shelf-renderer id="desktop-shelf">PCショート棚</ytd-reel-shelf-renderer>

        <ytm-video-with-context-renderer id="short-card">
          <a href="/shorts/shortId1234">ショート動画カード</a>
        </ytm-video-with-context-renderer>

        <ytm-video-with-context-renderer id="normal-card">
          <a href="/watch?v=normalId999">通常動画カード</a>
        </ytm-video-with-context-renderer>

        <ytm-pivot-bar-renderer>
          <ytm-pivot-bar-item-renderer id="nav-home">
            <div class="pivot-w2w">ホーム</div>
          </ytm-pivot-bar-item-renderer>
          <ytm-pivot-bar-item-renderer id="nav-shorts-class">
            <div class="pivot-shorts">ショート</div>
          </ytm-pivot-bar-item-renderer>
          <ytm-pivot-bar-item-renderer id="nav-shorts-text">
            <div aria-label="Shorts">Shorts</div>
          </ytm-pivot-bar-item-renderer>
          <ytm-pivot-bar-item-renderer id="nav-subs">
            <div class="pivot-subs">登録チャンネル</div>
          </ytm-pivot-bar-item-renderer>
        </ytm-pivot-bar-renderer>
      </main>
    `;

    api.hideShortsElements(document);

    // ショート要素はすべて display: none かつ data属性付与
    expect(document.getElementById('mobile-shelf').style.display).toBe('none');
    expect(document.getElementById('shorts-section').style.display).toBe('none');
    expect(document.getElementById('desktop-shelf').style.display).toBe('none');
    expect(document.getElementById('short-card').style.display).toBe('none');
    expect(document.getElementById('nav-shorts-class').style.display).toBe('none');
    expect(document.getElementById('nav-shorts-text').style.display).toBe('none');

    // 通常動画カードと他のナビゲーションタブは影響を受けない
    expect(document.getElementById('normal-card').style.display).not.toBe('none');
    expect(document.getElementById('nav-home').style.display).not.toBe('none');
    expect(document.getElementById('nav-subs').style.display).not.toBe('none');
  });
});

describe('SPA遷移監視と動的DOM追加の自動検知', () => {
  const api = loadUserscriptApi();
  let cleanup = null;

  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  afterEach(() => {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
  });

  it('初期表示が /shorts/ URLの場合、即座に location.replace で /watch?v= へリダイレクトする', () => {
    const replaceSpy = vi.fn();
    const fakeWin = {
      location: {
        href: 'https://m.youtube.com/shorts/Instant1234',
        origin: 'https://m.youtube.com',
        replace: replaceSpy,
      },
      document,
      history: window.history,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      MutationObserver: window.MutationObserver,
    };

    const handle = api.initYouTubeShortsBlocker(fakeWin);
    cleanup = handle.cleanup;

    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(replaceSpy).toHaveBeenCalledWith('https://m.youtube.com/watch?v=Instant1234');
  });

  it('popstate によるSPA遷移で /shorts/ に移動した場合にリダイレクトする', () => {
    const replaceSpy = vi.fn();
    const listeners = new Map();
    const fakeLocation = {
      href: 'https://m.youtube.com/',
      origin: 'https://m.youtube.com',
      replace: replaceSpy,
    };
    const fakeWin = {
      location: fakeLocation,
      document,
      history: {
        pushState: vi.fn(),
        replaceState: vi.fn(),
      },
      addEventListener: (event, fn) => listeners.set(event, fn),
      removeEventListener: (event) => listeners.delete(event),
      MutationObserver: window.MutationObserver,
    };

    const handle = api.initYouTubeShortsBlocker(fakeWin);
    cleanup = handle.cleanup;

    expect(replaceSpy).not.toHaveBeenCalled();

    // SPA遷移（戻る・進む）で /shorts/ URLになったケースをシミュレート
    fakeLocation.href = 'https://m.youtube.com/shorts/PopState999';
    listeners.get('popstate')();

    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(replaceSpy).toHaveBeenCalledWith('https://m.youtube.com/watch?v=PopState999');
  });

  it('MutationObserver が動的に追加されたショート動画棚およびURL変更を検知して処理する', async () => {
    const replaceSpy = vi.fn();
    const fakeLocation = {
      href: 'https://m.youtube.com/',
      origin: 'https://m.youtube.com',
      replace: replaceSpy,
    };
    const fakeWin = {
      location: fakeLocation,
      document,
      history: {
        pushState: vi.fn(),
        replaceState: vi.fn(),
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      MutationObserver: window.MutationObserver,
    };

    const handle = api.initYouTubeShortsBlocker(fakeWin);
    cleanup = handle.cleanup;

    // 1. 動的にショート棚とショート動画カードを追加
    const dynamicShelf = document.createElement('ytm-reel-shelf-renderer');
    dynamicShelf.id = 'late-shelf';
    document.body.appendChild(dynamicShelf);

    const dynamicCard = document.createElement('ytm-compact-video-renderer');
    dynamicCard.id = 'late-card';
    dynamicCard.innerHTML = '<a href="/shorts/LateAdded11">遅れて追加されたショート</a>';
    document.body.appendChild(dynamicCard);

    // MutationObserverのマイクロタスク完了を待機
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));

    expect(dynamicShelf.style.display).toBe('none');
    expect(dynamicCard.style.display).toBe('none');

    // 2. DOM変化と同時にSPAで /shorts/ へ遷移した場合も検知してリダイレクト
    fakeLocation.href = 'https://m.youtube.com/shorts/SpaMutated7';
    const triggerNode = document.createElement('div');
    document.body.appendChild(triggerNode);

    await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));

    expect(replaceSpy).toHaveBeenCalledWith('https://m.youtube.com/watch?v=SpaMutated7');
  });
});
