(() => {
  'use strict';

  // DOM要素
  const episodeTitleInput = document.getElementById('episode-title');
  const novelInput = document.getElementById('novel-input');
  const editorCharCount = document.getElementById('editor-char-count');
  const editorParaCount = document.getElementById('editor-para-count');

  const btnSample = document.getElementById('btn-sample');
  const btnClear = document.getElementById('btn-clear');

  // 黄金比メーター要素
  const dialoguePctEl = document.getElementById('dialogue-pct');
  const narrationPctEl = document.getElementById('narration-pct');
  const dialogueCharsEl = document.getElementById('dialogue-chars');
  const narrationCharsEl = document.getElementById('narration-chars');
  const segDialogueEl = document.getElementById('ratio-seg-dialogue');
  const segNarrationEl = document.getElementById('ratio-seg-narration');
  const ratioStatusBadge = document.getElementById('ratio-status-badge');
  const ratioAdviceBox = document.getElementById('ratio-advice');
  const ratioAdviceText = document.getElementById('ratio-advice-text');

  // プレビュー切り替え・カスタマイズ要素
  const modeBtns = Array.from(document.querySelectorAll('[data-mode]'));
  const themeBtns = Array.from(document.querySelectorAll('[data-theme]'));
  const sizeBtns = Array.from(document.querySelectorAll('[data-size]'));
  const fontBtns = Array.from(document.querySelectorAll('[data-font]'));

  const viewVertical = document.getElementById('view-vertical');
  const viewMobile = document.getElementById('view-mobile');
  const viewPc = document.getElementById('view-pc');

  const verticalBook = document.getElementById('vertical-book');
  const verticalContent = document.getElementById('vertical-content');
  const mobileScreen = document.getElementById('mobile-screen');
  const mobileAppTitle = document.getElementById('mobile-app-title');
  const mobileContent = document.getElementById('mobile-content');
  const pcReaderBody = document.getElementById('pc-reader-body');
  const pcEpisodeTitle = document.getElementById('pc-episode-title');
  const pcContent = document.getElementById('pc-content');

  const btnNextPage = document.getElementById('btn-next-page');
  const btnPrevPage = document.getElementById('btn-prev-page');
  const btnResetPage = document.getElementById('btn-reset-page');
  const verticalPageInfo = document.getElementById('vertical-page-info');

  const toastEl = document.getElementById('toast');

  const READER_SURFACES = [verticalBook, mobileScreen, pcReaderBody];

  // 漢字文字クラス（青空文庫形式の縦棒なしルビ補助用）
  const KANJI_CLASS = '\\u4E00-\\u9FFF\\u3400-\\u4DBF\\uF900-\\uFAFF々ヶ〆ヵ〇';

  // サンプル小説（ルビ・傍点・会話文・縦中横対象を含む）
  const SAMPLE_TITLE = '第一話 星降る夜の図書室';
  const SAMPLE_NOVEL = [
    ' 時計の針が23時を過ぎた頃、古い木造の扉が小さく軋んだ。',
    ' 湿った夜気とともに駆け込んできた少女は、胸元で抱えていた｜古書《グリモワール》を机の上にそっと置く。',
    '',
    '「本当に、こんな時間まで開いていたんですね！」',
    '「ここは眠れない物語が集まる場所だからね。君が来るのは10分前から分かっていたよ」',
    '',
    ' カウンターの奥から眼鏡の奥の瞳を細めると、少女は少し驚いたように息を呑んだ。窓の外では、夏の終わりを告げる流星群が淡い軌跡を描いている。',
    '',
    '「でも、どうして私の名前を知っているんですか!?」',
    '「簡単なことさ。君が落とした栞に、ちゃんと《《真実の記憶》》が綴られていたからね」',
    '',
    ' そう言って差し出した一枚の銀色の栞は、ランプの灯りを受けて静かに輝いていた。少女は震える指先でそれを受け取り、深く息を吸い込む。',
    '',
    '「……わかりました。その物語の続きを、私に聞かせてください」',
    '',
    ' こうして、二人の長い夜が幕を開けたのだった。'
  ].join('\n');

  const state = {
    mode: 'vertical',
    theme: 'cream',
    size: 17,
    font: 'serif'
  };

  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  // =========================================================
  // カクヨム記法 → 安全なDOMノード変換（XSS対策済み）
  // =========================================================

  // プレーンテキストを縦中横（tcy）対応ノード群に変換
  function appendTextWithTcy(parent, text) {
    // 2桁以下の半角英数字、または2文字の感嘆符・疑問符（!? !! ?? ?!）を縦中横対象にする
    const tcyRe = /(?<![A-Za-z0-9])([0-9]{2}|[!?]{2})(?![A-Za-z0-9])/g;
    let lastIndex = 0;
    let match;

    while ((match = tcyRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const span = document.createElement('span');
      span.className = 'tcy';
      span.textContent = match[1];
      parent.appendChild(span);
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  // 1行分のテキストからカクヨム記法（傍点・ルビ）をDOM要素へパース
  function buildLineFragment(lineText) {
    const frag = document.createDocumentFragment();

    // 優先順位：①傍点《《...》》 ②縦棒付きルビ｜親《ルビ》 ③縦棒なし漢字ルビ漢字《ルビ》
    const notationRe = new RegExp(
      `《《([^《》\\r\\n]+)》》|[|｜]([^|｜\\r\\n《》]+)《([^《》\\r\\n]+)》|([${KANJI_CLASS}]+)《([^《》\\r\\n]+)》`,
      'g'
    );

    let lastIndex = 0;
    let match;

    while ((match = notationRe.exec(lineText)) !== null) {
      if (match.index > lastIndex) {
        appendTextWithTcy(frag, lineText.slice(lastIndex, match.index));
      }

      if (match[1] !== undefined) {
        // 傍点：《《強調》》 → 1文字ずつ傍点スタイルを適用
        const boutenWrap = document.createElement('span');
        boutenWrap.className = 'aw-bouten';
        for (const ch of Array.from(match[1])) {
          if (/\s/.test(ch)) {
            boutenWrap.appendChild(document.createTextNode(ch));
          } else {
            const charSpan = document.createElement('span');
            charSpan.className = 'aw-bouten-char';
            charSpan.textContent = ch;
            boutenWrap.appendChild(charSpan);
          }
        }
        frag.appendChild(boutenWrap);
      } else {
        // ルビ：<ruby>親文字<rt>ルビ</rt></ruby>
        const baseText = match[2] !== undefined ? match[2] : match[4];
        const rubyText = match[3] !== undefined ? match[3] : match[5];

        const rubyEl = document.createElement('ruby');
        appendTextWithTcy(rubyEl, baseText);

        const rpOpen = document.createElement('rp');
        rpOpen.textContent = '（';
        const rtEl = document.createElement('rt');
        rtEl.textContent = rubyText;
        const rpClose = document.createElement('rp');
        rpClose.textContent = '）';

        rubyEl.appendChild(rpOpen);
        rubyEl.appendChild(rtEl);
        rubyEl.appendChild(rpClose);
        frag.appendChild(rubyEl);
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < lineText.length) {
      appendTextWithTcy(frag, lineText.slice(lastIndex));
    }

    return frag;
  }

  // 本文全体を段落DOMのフラグメントに変換
  function buildDocumentFragment(rawText, titleText, includeTitleInBody) {
    const frag = document.createDocumentFragment();

    if (!rawText.trim()) {
      const emptyP = document.createElement('p');
      emptyP.className = 'reader-empty-msg';
      emptyP.textContent = '左のエリアに本文を入力すると、ここに実際の読書画面が表示されます。「サンプル挿入」ボタンでルビ・傍点入りの例文もすぐに試せます。';
      frag.appendChild(emptyP);
      return frag;
    }

    if (includeTitleInBody && titleText.trim()) {
      const h = document.createElement('p');
      h.style.fontWeight = '700';
      h.style.fontSize = '1.22em';
      h.style.marginLeft = '1.2em';
      h.style.marginBottom = '1em';
      h.appendChild(buildLineFragment(titleText.trim()));
      frag.appendChild(h);
    }

    const lines = rawText.split(/\r?\n/);
    lines.forEach((line) => {
      const p = document.createElement('p');
      if (line.trim() === '') {
        p.className = 'is-blank-line';
        p.appendChild(document.createTextNode('\u00A0'));
      } else {
        p.appendChild(buildLineFragment(line));
      }
      frag.appendChild(p);
    });

    return frag;
  }

  // =========================================================
  // 黄金比チェック（会話文 vs 地の文 計算）
  // =========================================================
  function stripNotationForCount(text) {
    // 傍点記号とルビ読み仮名を除き、読者が目にする純粋な本文文字列へ正規化
    let cleaned = text.replace(/《《([^《》\r\n]+)》》/g, '$1');
    cleaned = cleaned.replace(/[|｜]([^|｜\r\n《》]+)《[^《》\r\n]+》/g, '$1');
    const aozoraRe = new RegExp(`([${KANJI_CLASS}]+)《[^《》\\r\\n]+》`, 'g');
    cleaned = cleaned.replace(aozoraRe, '$1');
    return cleaned;
  }

  function calculateDialogueRatio(rawText) {
    const plain = stripNotationForCount(rawText);
    let dialogueChars = 0;
    let narrationChars = 0;

    let singleDepth = 0; // 「」のネスト深さ
    let doubleDepth = 0; // 『』のネスト深さ

    for (const ch of Array.from(plain)) {
      if (ch === '「') {
        singleDepth++;
        dialogueChars++;
        continue;
      }
      if (ch === '」') {
        if (singleDepth > 0) {
          dialogueChars++;
          singleDepth--;
        } else {
          narrationChars++;
        }
        continue;
      }
      if (ch === '『') {
        doubleDepth++;
        dialogueChars++;
        continue;
      }
      if (ch === '』') {
        if (doubleDepth > 0) {
          dialogueChars++;
          doubleDepth--;
        } else {
          narrationChars++;
        }
        continue;
      }

      // 空白・改行は比率計算から除外
      if (/[\s\u3000]/.test(ch)) continue;

      if (singleDepth > 0 || doubleDepth > 0) {
        dialogueChars++;
      } else {
        narrationChars++;
      }
    }

    const total = dialogueChars + narrationChars;
    const dialoguePct = total === 0 ? 0 : Math.round((dialogueChars / total) * 100);
    const narrationPct = total === 0 ? 0 : 100 - dialoguePct;

    return { total, dialogueChars, narrationChars, dialoguePct, narrationPct };
  }

  function updateRatioMeter(rawText) {
    const { total, dialogueChars, narrationChars, dialoguePct, narrationPct } = calculateDialogueRatio(rawText);

    dialoguePctEl.textContent = `${dialoguePct}%`;
    narrationPctEl.textContent = `${narrationPct}%`;
    dialogueCharsEl.textContent = `（${dialogueChars.toLocaleString()} 文字）`;
    narrationCharsEl.textContent = `（${narrationChars.toLocaleString()} 文字）`;

    segDialogueEl.style.width = `${dialoguePct}%`;
    segNarrationEl.style.width = `${narrationPct}%`;

    // 段落数と本文文字数をエディタフッターへ反映
    const nonEmptyLines = rawText
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0).length;
    editorCharCount.textContent = `本文：${total.toLocaleString()} 文字（ルビ・空白除く）`;
    editorParaCount.textContent = `段落：${nonEmptyLines.toLocaleString()}`;

    // アドバイス判定
    ratioAdviceBox.classList.remove('is-ideal', 'is-warn');

    if (total === 0) {
      ratioStatusBadge.className = 'badge badge-indigo';
      ratioStatusBadge.textContent = '目安：会話文 30〜50%';
      ratioAdviceText.textContent = '本文を入力すると、会話文と地の文のバランスを自動解析してワンポイントアドバイスを表示します。';
      return;
    }

    if (dialoguePct >= 30 && dialoguePct <= 50) {
      ratioStatusBadge.className = 'badge badge-success';
      ratioStatusBadge.textContent = '黄金比バランス';
      ratioAdviceBox.classList.add('is-ideal');
      ratioAdviceText.textContent = 'テンポの良い黄金比です！会話の軽快さと情景描写の読み応えがバランスよく両立されています。';
    } else if (dialoguePct > 50 && dialoguePct <= 68) {
      ratioStatusBadge.className = 'badge badge-cyan';
      ratioStatusBadge.textContent = '会話多め・軽快';
      ratioAdviceText.textContent = '会話主体のテンポが良い構成です。スマホ読者やライトノベル層には非常に読みやすいバランスです。';
    } else if (dialoguePct > 68) {
      ratioStatusBadge.className = 'badge badge-warning';
      ratioStatusBadge.textContent = '会話が非常に多め';
      ratioAdviceBox.classList.add('is-warn');
      ratioAdviceText.textContent = '会話文がかなり多めです。合間にキャラクターの表情や周囲の空気感を1〜2行挟むと、情景がより鮮やかに伝わります。';
    } else if (dialoguePct >= 15) {
      ratioStatusBadge.className = 'badge badge-warning';
      ratioStatusBadge.textContent = '地の文やや多め';
      ratioAdviceBox.classList.add('is-warn');
      ratioAdviceText.textContent = '地の文が多めの落ち着いた文体です。スマホで読むと画面が文字で埋まりやすいので、3〜4行ごとに適度な空行を入れると読みやすくなります。';
    } else {
      ratioStatusBadge.className = 'badge badge-warning';
      ratioStatusBadge.textContent = '重厚・地の文中心';
      ratioAdviceBox.classList.add('is-warn');
      ratioAdviceText.textContent = '地の文が中心の重厚な構成です。「スマホ（375px）」モードで画面の黒さをチェックしつつ、段落分けを意識すると効果的です。';
    }
  }

  // =========================================================
  // プレビュー描画 & スタイル反映
  // =========================================================
  function renderPreviews() {
    const rawText = novelInput.value;
    const titleText = episodeTitleInput.value;

    // 縦書きプレビュー（先頭にタイトルを含める）
    verticalContent.textContent = '';
    verticalContent.appendChild(buildDocumentFragment(rawText, titleText, true));

    // スマホプレビュー
    mobileAppTitle.textContent = titleText.trim() || 'プレビュー本文';
    mobileContent.textContent = '';
    mobileContent.appendChild(buildDocumentFragment(rawText, titleText, false));

    // PCプレビュー
    if (titleText.trim()) {
      pcEpisodeTitle.textContent = titleText.trim();
      pcEpisodeTitle.classList.remove('is-hidden');
    } else {
      pcEpisodeTitle.textContent = '';
      pcEpisodeTitle.classList.add('is-hidden');
    }
    pcContent.textContent = '';
    pcContent.appendChild(buildDocumentFragment(rawText, titleText, false));

    updateRatioMeter(rawText);
    updateVerticalPageIndicator();
  }

  function applyReaderAppearance() {
    READER_SURFACES.forEach((surface) => {
      surface.dataset.theme = state.theme;
      surface.dataset.font = state.font;
      surface.style.setProperty('--reader-size', `${state.size}px`);
    });

    themeBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.theme === state.theme);
    });
    sizeBtns.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.size) === state.size);
    });
    fontBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.font === state.font);
    });
  }

  function switchPreviewMode(mode) {
    state.mode = mode;

    modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    viewVertical.classList.toggle('is-hidden', mode !== 'vertical');
    viewMobile.classList.toggle('is-hidden', mode !== 'mobile');
    viewPc.classList.toggle('is-hidden', mode !== 'pc');

    if (mode === 'vertical') {
      requestAnimationFrame(updateVerticalPageIndicator);
    }
  }

  // =========================================================
  // 縦書きページめくり制御（右→左へ進行）
  // =========================================================
  function getVerticalScrollMetrics() {
    const maxScroll = Math.max(0, verticalBook.scrollWidth - verticalBook.clientWidth);
    // 縦書き(vertical-rl)のscrollLeftはブラウザにより負値になるため絶対値で進行度を計算
    const currentOffset = Math.min(maxScroll, Math.abs(verticalBook.scrollLeft));
    return { maxScroll, currentOffset };
  }

  function updateVerticalPageIndicator() {
    const { maxScroll, currentOffset } = getVerticalScrollMetrics();
    const pageStep = Math.max(200, Math.floor(verticalBook.clientWidth * 0.85));

    if (maxScroll <= 4) {
      verticalPageInfo.textContent = '1 / 1 ページ';
      return;
    }

    const totalPages = Math.max(1, Math.ceil((maxScroll + pageStep) / pageStep));
    const currentPage = Math.min(totalPages, Math.floor(currentOffset / pageStep) + 1);
    verticalPageInfo.textContent = `${currentPage} / ${totalPages} ページ`;
  }

  function scrollVerticalByPage(direction) {
    // direction: +1 = 次のページ（左方向）, -1 = 前のページ（右方向）
    const step = Math.max(220, Math.floor(verticalBook.clientWidth * 0.85));
    verticalBook.scrollBy({
      left: direction > 0 ? -step : step,
      behavior: 'smooth'
    });
  }

  // PCマウスホイールで縦書き画面を自然に横スクロール
  verticalBook.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        // 下回転で次のページ（左方向）へ進める
        verticalBook.scrollLeft -= e.deltaY;
      }
    },
    { passive: false }
  );

  verticalBook.addEventListener('scroll', updateVerticalPageIndicator, { passive: true });
  window.addEventListener('resize', updateVerticalPageIndicator, { passive: true });

  btnNextPage.addEventListener('click', () => scrollVerticalByPage(1));
  btnPrevPage.addEventListener('click', () => scrollVerticalByPage(-1));
  btnResetPage.addEventListener('click', () => {
    verticalBook.scrollTo({ left: 0, behavior: 'smooth' });
  });

  // =========================================================
  // 各種UIイベント登録
  // =========================================================
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchPreviewMode(btn.dataset.mode));
  });

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.theme;
      applyReaderAppearance();
    });
  });

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.size = Number(btn.dataset.size);
      applyReaderAppearance();
      updateVerticalPageIndicator();
    });
  });

  fontBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.font = btn.dataset.font;
      applyReaderAppearance();
      updateVerticalPageIndicator();
    });
  });

  novelInput.addEventListener('input', renderPreviews);
  episodeTitleInput.addEventListener('input', renderPreviews);

  btnSample.addEventListener('click', () => {
    episodeTitleInput.value = SAMPLE_TITLE;
    novelInput.value = SAMPLE_NOVEL;
    renderPreviews();
    verticalBook.scrollLeft = 0;
    showToast('ルビ・傍点入りのサンプル小説を挿入しました');
  });

  btnClear.addEventListener('click', () => {
    episodeTitleInput.value = '';
    novelInput.value = '';
    renderPreviews();
    novelInput.focus();
    showToast('原稿をクリアしました');
  });

  // 初期化
  applyReaderAppearance();
  switchPreviewMode('vertical');
  renderPreviews();
})();