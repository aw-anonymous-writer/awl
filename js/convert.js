(() => {
  'use strict';

  // DOM要素取得
  const modeRadios = Array.from(document.querySelectorAll('input[name="convertMode"]'));
  const modeCards = Array.from(document.querySelectorAll('[data-mode-card]'));
  const barStyleSelect = document.getElementById('bar-style');
  const optAozora = document.getElementById('opt-aozora');
  const optParenRuby = document.getElementById('opt-paren-ruby');
  const optParenWrap = document.getElementById('opt-paren-wrap');
  const optRealtime = document.getElementById('opt-realtime');

  const inputText = document.getElementById('input-text');
  const outputText = document.getElementById('output-text');
  const inputCounter = document.getElementById('input-counter');
  const outputCounter = document.getElementById('output-counter');
  const sourceLabel = document.getElementById('source-label');
  const targetLabel = document.getElementById('target-label');
  const convertSummary = document.getElementById('convert-summary');

  const btnConvert = document.getElementById('btn-convert');
  const btnSample = document.getElementById('btn-sample');
  const btnClear = document.getElementById('btn-clear');
  const btnCopy = document.getElementById('btn-copy');
  const btnSwap = document.getElementById('btn-swap');
  const toastEl = document.getElementById('toast');

  // 漢字文字クラス（踊り字・〆・ヶ・〇含む）
  const KANJI_CLASS = '\\u4E00-\\u9FFF\\u3400-\\u4DBF\\uF900-\\uFAFF々ヶ〆ヵ〇';
  // 傍点として扱う中黒文字
  const BOUTEN_DOT_CLASS = '・･﹅';

  // モード別メタ情報・サンプル例文
  const MODE_META = {
    'to-kakuyomu': {
      source: 'なろう / ノベルアップ＋ / アルファポリス',
      target: 'カクヨム',
      sample: [
        '深夜二時の図書室で、青年は禁断の魔導書《グリモワール》を机に広げた。',
        '「これは|偽りの歴史《フェイク》だ。絶対に｜誰《・》｜に《・》｜も《・》｜話《・》｜す《・》｜な《・》」',
        '羊皮紙の余白には｜禁忌の記録《・・・・》と刻まれ、｜約束（ちぎり）の鐘が遠くで鳴り響く。',
        'やがて#運命__さだめ__#の歯車が、静かに音を立てて回り始めた。'
      ].join('\n')
    },
    'to-narou': {
      source: 'カクヨム',
      target: '小説家になろう',
      sample: [
        '深夜二時の図書室で、青年は禁断の魔導書《グリモワール》を机に広げた。',
        '「これは|偽りの歴史《フェイク》だ。絶対に《《誰にも話すな》》」',
        '羊皮紙の余白には《《禁忌の記録》》と刻まれ、｜約束《ちぎり》の鐘が遠くで鳴り響く。',
        'やがて｜運命《さだめ》の歯車が、静かに音を立てて回り始めた。'
      ].join('\n')
    },
    'to-novelup': {
      source: 'カクヨム',
      target: 'ノベルアップ＋',
      sample: [
        '深夜二時の図書室で、青年は禁断の魔導書《グリモワール》を机に広げた。',
        '「これは|偽りの歴史《フェイク》だ。絶対に《《誰にも話すな》》」',
        '羊皮紙の余白には《《禁忌の記録》》と刻まれ、｜約束《ちぎり》の鐘が遠くで鳴り響く。',
        'やがて｜運命《さだめ》の歯車が、静かに音を立てて回り始めた。'
      ].join('\n')
    }
  };

  let toastTimer = null;
  let copyBtnTimer = null;

  // トースト通知を表示
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  // 現在選択中のモードを取得
  function getCurrentMode() {
    const checked = modeRadios.find((r) => r.checked);
    return checked ? checked.value : 'to-kakuyomu';
  }

  // ルビ開始記号（全角｜ / 半角|）を取得
  function getBarChar() {
    return barStyleSelect.value === 'half' ? '|' : '｜';
  }

  // テキストの文字数（改行除く）と行数を更新
  function updateCounter(textarea, counterEl) {
    const val = textarea.value;
    const charCount = Array.from(val.replace(/\r?\n/g, '')).length;
    const lineCount = val.length === 0 ? 0 : val.split(/\r?\n/).length;
    counterEl.innerHTML = `<strong>${charCount.toLocaleString()}</strong> 文字（改行除く） / ${lineCount.toLocaleString()} 行`;
  }

  // 変換処理中の干渉を防ぐ一時トークン管理
  function createTokenStore(sourceText) {
    let prefix = '\uE000AWL_TOK_';
    while (sourceText.includes(prefix)) {
      prefix += '_';
    }
    const suffix = '\uE001';
    const items = [];

    return {
      push(value) {
        const idx = items.length;
        items.push(value);
        return `${prefix}${idx}${suffix}`;
      },
      restore(text) {
        const pattern = new RegExp(`${prefix}(\\d+)${suffix}`, 'g');
        return text.replace(pattern, (_, idx) => items[Number(idx)]);
      }
    };
  }

  // =========================================================
  // 変換エンジン本体
  // =========================================================
  function convertNotation(rawText, options) {
    const { mode, bar, autoAozora, convertParenRuby } = options;
    const stats = {
      ruby: 0,
      bouten: 0,
      aozora: 0,
      alpha: 0
    };

    if (!rawText) {
      return { text: '', stats };
    }

    const tokens = createTokenStore(rawText);
    let text = rawText;

    // ---------------------------------------------------------
    // MODE A: なろう・ノベルアップ＋・アルファポリス → カクヨム
    // ---------------------------------------------------------
    if (mode === 'to-kakuyomu') {
      // 1. 既存のカクヨム傍点 《《...》》 を保護
      text = text.replace(/《《([^《》\r\n]+)》》/g, (match) => {
        return tokens.push(match);
      });

      // 2. アルファポリス形式ルビ #親文字__ルビ__# → ｜親文字《ルビ》
      // （ルビが「・」のみなら後段の傍点復元ステップで自動的に《《...》》になる）
      text = text.replace(/#([^#\r\n]+?)__([^_\r\n]+?)__#/g, (_, base, ruby) => {
        stats.alpha += 1;
        return `${bar}${base}《${ruby}》`;
      });

      // 3. なろう丸括弧ルビ ｜親文字（ルビ） / |親文字(ルビ) の変換（任意オプション）
      if (convertParenRuby) {
        text = text.replace(
          /([|｜])([^|｜\r\n()（）《》]{1,30})[（(]([^()（）《》\r\n。、]{1,30})[）)]/g,
          (_, _bar, base, ruby) => {
            return `${bar}${base}《${ruby}》`;
          }
        );
      }

      // 4a. なろう形式の連続1文字傍点（例：｜強《・》｜調《・》）を 《《強調》》 へ復元
      const narouBarredBoutenRe = new RegExp(
        `(?:[|｜]([^\\r\\n|｜《》])《[${BOUTEN_DOT_CLASS}]》)+`,
        'g'
      );
      const narouBarredSingleRe = new RegExp(
        `[|｜]([^\\r\\n|｜《》])《[${BOUTEN_DOT_CLASS}]》`,
        'g'
      );
      text = text.replace(narouBarredBoutenRe, (match) => {
        let combined = '';
        match.replace(narouBarredSingleRe, (_, ch) => {
          combined += ch;
          return '';
        });
        stats.bouten += 1;
        return tokens.push(`《《${combined}》》`);
      });

      // 4b. ノベルアップ＋形式の傍点（例：｜強調《・・》 / ｜強調《・・・・》）を 《《強調》》 へ復元
      const novelupBoutenRe = new RegExp(
        `[|｜]([^\\r\\n|｜《》]+)《[${BOUTEN_DOT_CLASS}]+》`,
        'g'
      );
      text = text.replace(novelupBoutenRe, (_, base) => {
        stats.bouten += 1;
        return tokens.push(`《《${base}》》`);
      });

      // 4c. 縦棒なしの漢字1文字連続傍点（例：強《・》調《・》）を復元
      const unbarredSingleSeqRe = new RegExp(
        `(?:([${KANJI_CLASS}])《[${BOUTEN_DOT_CLASS}]》)+`,
        'g'
      );
      const unbarredSingleRe = new RegExp(
        `([${KANJI_CLASS}])《[${BOUTEN_DOT_CLASS}]》`,
        'g'
      );
      text = text.replace(unbarredSingleSeqRe, (match) => {
        let combined = '';
        match.replace(unbarredSingleRe, (_, ch) => {
          combined += ch;
          return '';
        });
        stats.bouten += 1;
        return tokens.push(`《《${combined}》》`);
      });

      // 4d. 縦棒なしの複数漢字傍点（例：強調《・・》）を復元
      const unbarredMultiBoutenRe = new RegExp(
        `([${KANJI_CLASS}]{2,})《[${BOUTEN_DOT_CLASS}]+》`,
        'g'
      );
      text = text.replace(unbarredMultiBoutenRe, (_, base) => {
        stats.bouten += 1;
        return tokens.push(`《《${base}》》`);
      });

      // 5. 縦棒付きルビの正規化（| / ｜ を指定の記号に統一）
      text = text.replace(/([|｜])([^|｜\r\n《》]+)《([^《》\r\n]+)》/g, (_, _bar, base, ruby) => {
        stats.ruby += 1;
        return tokens.push(`${bar}${base}《${ruby}》`);
      });

      // 6. 青空文庫形式（縦棒なし漢字ルビ：漢字《かんじ》）の自動補完
      if (autoAozora) {
        const aozoraRe = new RegExp(`([${KANJI_CLASS}]+)《([^《》\\r\\n]+)》`, 'g');
        text = text.replace(aozoraRe, (_, base, ruby) => {
          stats.aozora += 1;
          return tokens.push(`${bar}${base}《${ruby}》`);
        });
      }

      return { text: tokens.restore(text), stats };
    }

    // ---------------------------------------------------------
    // MODE B: カクヨム → 小説家になろう
    // MODE C: カクヨム → ノベルアップ＋
    // ---------------------------------------------------------
    // 1. カクヨム傍点 《《強調》》 の変換
    text = text.replace(/《《([^《》\r\n]+)》》/g, (_, content) => {
      stats.bouten += 1;

      if (mode === 'to-narou') {
        // 1文字ずつ ｜字《・》 に分解（空白文字はそのまま保持）
        const converted = Array.from(content)
          .map((ch) => (/\s/.test(ch) ? ch : `${bar}${ch}《・》`))
          .join('');
        return tokens.push(converted);
      }

      // ノベルアップ＋形式：｜親文字《・・》（文字数分の「・」を付与）
      const dotCount = Array.from(content).length;
      const dots = '・'.repeat(dotCount);
      return tokens.push(`${bar}${content}《${dots}》`);
    });

    // 2. 縦棒付きルビの正規化（| / ｜ を指定の記号に統一）
    text = text.replace(/([|｜])([^|｜\r\n《》]+)《([^《》\r\n]+)》/g, (_, _bar, base, ruby) => {
      stats.ruby += 1;
      return tokens.push(`${bar}${base}《${ruby}》`);
    });

    // 3. 青空文庫形式（縦棒なし漢字ルビ）の自動補完
    if (autoAozora) {
      const aozoraRe = new RegExp(`([${KANJI_CLASS}]+)《([^《》\\r\\n]+)》`, 'g');
      text = text.replace(aozoraRe, (_, base, ruby) => {
        stats.aozora += 1;
        return tokens.push(`${bar}${base}《${ruby}》`);
      });
    }

    return { text: tokens.restore(text), stats };
  }

  // 変換サマリーバッジを描画
  function renderSummary(stats, hasInput) {
    convertSummary.textContent = '';

    if (!hasInput) {
      const badge = document.createElement('span');
      badge.className = 'badge badge-indigo';
      badge.textContent = '待機中';
      convertSummary.appendChild(badge);
      return;
    }

    const items = [
      { label: `傍点 ${stats.bouten}件`, cls: stats.bouten > 0 ? 'badge-cyan' : 'badge-indigo' },
      { label: `ルビ ${stats.ruby}件`, cls: stats.ruby > 0 ? 'badge-cyan' : 'badge-indigo' }
    ];

    if (stats.aozora > 0) {
      items.push({ label: `縦棒補完 ${stats.aozora}件`, cls: 'badge-success' });
    }
    if (stats.alpha > 0) {
      items.push({ label: `アルファポリス ${stats.alpha}件`, cls: 'badge-success' });
    }

    items.forEach(({ label, cls }) => {
      const span = document.createElement('span');
      span.className = `badge ${cls}`;
      span.textContent = label;
      convertSummary.appendChild(span);
    });
  }

  // 変換実行 & 画面更新
  function runConversion(showFeedback = false) {
    const mode = getCurrentMode();
    const result = convertNotation(inputText.value, {
      mode,
      bar: getBarChar(),
      autoAozora: optAozora.checked,
      convertParenRuby: optParenRuby.checked
    });

    outputText.value = result.text;
    updateCounter(inputText, inputCounter);
    updateCounter(outputText, outputCounter);
    renderSummary(result.stats, inputText.value.length > 0);

    if (showFeedback) {
      showToast(inputText.value ? '変換が完了しました！' : '変換するテキストを入力してください');
    }
  }

  // モード切り替え時のUI状態更新
  function updateModeUI() {
    const mode = getCurrentMode();
    const meta = MODE_META[mode];

    modeCards.forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.modeCard === mode);
    });

    sourceLabel.textContent = meta.source;
    targetLabel.textContent = meta.target;

    // なろう丸括弧ルビオプションは Mode A のみ表示
    optParenWrap.style.display = mode === 'to-kakuyomu' ? 'inline-flex' : 'none';

    if (optRealtime.checked) {
      runConversion(false);
    }
  }

  // クリップボードへコピー（モダンAPI + フォールバック）
  async function copyResult() {
    const text = outputText.value;
    if (!text) {
      showToast('コピーする変換結果がありません');
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        outputText.focus();
        outputText.select();
        document.execCommand('copy');
      }

      btnCopy.textContent = '✓ コピーしました！';
      showToast('変換結果をクリップボードにコピーしました！');

      clearTimeout(copyBtnTimer);
      copyBtnTimer = setTimeout(() => {
        btnCopy.textContent = '変換結果をコピー';
      }, 1800);
    } catch (_) {
      showToast('コピーに失敗しました。手動で選択してコピーしてください');
    }
  }

  // イベント登録
  modeRadios.forEach((radio) => {
    radio.addEventListener('change', updateModeUI);
  });

  [barStyleSelect, optAozora, optParenRuby].forEach((el) => {
    el.addEventListener('change', () => {
      if (optRealtime.checked) {
        runConversion(false);
      }
    });
  });

  optRealtime.addEventListener('change', () => {
    if (optRealtime.checked) {
      runConversion(false);
    }
  });

  inputText.addEventListener('input', () => {
    updateCounter(inputText, inputCounter);
    if (optRealtime.checked) {
      runConversion(false);
    }
  });

  btnConvert.addEventListener('click', () => {
    runConversion(true);
  });

  btnSample.addEventListener('click', () => {
    const mode = getCurrentMode();
    inputText.value = MODE_META[mode].sample;
    runConversion(false);
    showToast('サンプルテキストを挿入しました');
  });

  btnClear.addEventListener('click', () => {
    inputText.value = '';
    outputText.value = '';
    updateCounter(inputText, inputCounter);
    updateCounter(outputText, outputCounter);
    renderSummary({ ruby: 0, bouten: 0, aozora: 0, alpha: 0 }, false);
    inputText.focus();
    showToast('テキストをクリアしました');
  });

  btnSwap.addEventListener('click', () => {
    if (!outputText.value) {
      showToast('反映する変換結果がありません');
      return;
    }
    inputText.value = outputText.value;
    runConversion(false);
    showToast('変換結果を入力欄へ反映しました');
  });

  btnCopy.addEventListener('click', copyResult);

  // 初期化
  updateModeUI();
  updateCounter(inputText, inputCounter);
  updateCounter(outputText, outputCounter);
})();