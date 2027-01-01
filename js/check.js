(() => {
  'use strict';

  // DOM要素
  const manuscriptInput = document.getElementById('manuscript-input');
  const resultPreview = document.getElementById('result-preview');
  const wordRankingList = document.getElementById('word-ranking-list');
  const issueSummaryList = document.getElementById('issue-summary-list');
  const issueTotalBadge = document.getElementById('issue-total-badge');

  const statCharsClean = document.getElementById('stat-chars-clean');
  const statCharsRaw = document.getElementById('stat-chars-raw');
  const statManuscript = document.getElementById('stat-manuscript');
  const statLines = document.getElementById('stat-lines');
  const statReadtime = document.getElementById('stat-readtime');
  const statEndingCount = document.getElementById('stat-ending-count');
  const statLongCount = document.getElementById('stat-long-count');
  const statSymbolCount = document.getElementById('stat-symbol-count');

  const endingBtns = Array.from(document.querySelectorAll('[data-ending-min]'));
  const endingThresholdInput = document.getElementById('ending-threshold');
  const endingThresholdLabel = document.getElementById('ending-threshold-label');
  const longRange = document.getElementById('long-threshold-range');
  const longNum = document.getElementById('long-threshold-num');
  const longThresholdLabel = document.getElementById('long-threshold-label');

  const chkEnding = document.getElementById('chk-ending');
  const chkLong = document.getElementById('chk-long');
  const chkSymbol = document.getElementById('chk-symbol');
  const chkQuotePeriod = document.getElementById('chk-quote-period');
  const optRealtime = document.getElementById('opt-realtime');

  const btnAnalyze = document.getElementById('btn-analyze');
  const btnSample = document.getElementById('btn-sample');
  const btnClear = document.getElementById('btn-clear');
  const btnClearWord = document.getElementById('btn-clear-word');
  const tooltipEl = document.getElementById('check-tooltip');
  const toastEl = document.getElementById('toast');

  // 接続詞・指示語の監視リスト（長い語を優先マッチさせるため後でソート）
  const TARGET_WORDS = [
    'しかしながら', 'それにもかかわらず', 'それにしても', 'それなのに', 'それゆえ',
    'そのため', 'それとも', 'それでも', 'それから', 'それでは',
    'ところが', 'ところで', 'なぜなら', 'すなわち', 'したがって',
    'けれども', 'あるいは', 'ところが', 'というか',
    'しかし', 'そして', 'だから', 'なので', 'しかも', 'つまり',
    'すると', 'または', 'けれど', 'ただし', 'けれど',
    'だが', 'また', 'なお', 'ただ', 'でも', 'さて',
    'それ', 'これ', 'あれ', 'その', 'この', 'あの',
    'そこ', 'ここ', 'そう', 'こう'
  ];

  // 重複排除して文字数の長い順にソート
  const UNIQUE_TARGET_WORDS = Array.from(new Set(TARGET_WORDS)).sort((a, b) => b.length - a.length);
  const TARGET_WORD_RE = new RegExp(
    UNIQUE_TARGET_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
    'g'
  );

  // 代表的な文末パターン（長いものを優先して自然な語尾を抽出）
  const ENDING_PATTERNS = [
    'なかった', 'しまった', 'していた', 'している', 'であった', 'ではない',
    'だった', 'ている', 'ていた', 'である', 'だろう', 'しまう', 'ました', 'でした',
    'ない', 'ます', 'です', 'のだ', 'んだ', 'った', 'いた', 'えた', 'きた', 'れた',
    'た', 'だ', 'る', 'い', 'う', 'く', 'す', 'つ', 'ぬ', 'む'
  ];

  // わざと文章クセを仕込んだ推敲練習用サンプル小説
  const SAMPLE_MANUSCRIPT = [
    '夜の雨は、まだ止む気配を見せなかった。街灯の淡い光が濡れたアスファルトに反射していた。私は傘を握り直し、駅の改札へと急いだ。ポケットの中のスマートフォンが震えた。',
    '',
    '「もうすぐ着くから、そこで待っていてね。」',
    '',
    'しかし、約束の時刻はすでに十分も過ぎており、さらに冷たい北風が吹き抜ける駅前ロータリーで傘を差したまま立ち尽くしていた私は、このまま待ち続けるべきなのか、それとも一度近くの喫茶店に入って温かい珈琲でも飲みながら連絡を待つべきなのかを延々と悩み続けていた。',
    '',
    '「えっと…本当にこっちで合ってるのかな―――」',
    '',
    'そう呟いて腕時計を覗き込む。しかし、画面にはまだ既読すらついていない。そのため、私は再び歩き出すことにした。そして、路地裏の角を曲がったところで、それは突然現れた。',
    '黒猫がこちらをじっと見つめていた。首輪には小さな銀の鈴がついていた。雨粒を弾く毛並みが月光に光っていた。'
  ].join('\n');

  let selectedRankingWord = null;
  let toastTimer = null;
  let activeTooltipTarget = null;
  let debounceTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  // テキストを行→文へ分解（元のインデックス範囲を正確に保持）
  function extractSentences(text) {
    const sentences = [];
    const lineRe = /[^\n]+/g;
    let lineMatch;

    while ((lineMatch = lineRe.exec(text)) !== null) {
      const lineStr = lineMatch[0];
      const lineStart = lineMatch.index;

      // 空白のみの行は段落区切りとして扱う
      if (!lineStr.trim()) continue;

      let cursor = 0;
      let bracketDepth = 0;

      for (let i = 0; i < lineStr.length; i++) {
        const ch = lineStr[i];
        if (ch === '「' || ch === '『') bracketDepth++;
        if ((ch === '」' || ch === '』') && bracketDepth > 0) bracketDepth--;

        // カギ括弧外の「。」「！」「？」で文を区切る
        const isTerminal = (ch === '。' || ch === '！' || ch === '？' || ch === '!' || ch === '?') && bracketDepth === 0;
        if (isTerminal) {
          // 連続する感嘆符・疑問符・閉じ括弧を含める
          while (
            i + 1 < lineStr.length &&
            /[。！？!?」』）)]/.test(lineStr[i + 1])
          ) {
            i++;
          }
          const segStart = lineStart + cursor;
          const segEnd = lineStart + i + 1;
          pushSentence(sentences, text, segStart, segEnd);
          cursor = i + 1;
        }
      }

      // 行末に残ったテキスト
      if (cursor < lineStr.length) {
        pushSentence(sentences, text, lineStart + cursor, lineStart + lineStr.length);
      }
    }

    return sentences;
  }

  function pushSentence(list, fullText, start, end) {
    const raw = fullText.slice(start, end);
    const trimmedStartOffset = raw.search(/\S/);
    if (trimmedStartOffset === -1) return;

    const trimmedEndLen = raw.trimEnd().length;
    const cleanStart = start + trimmedStartOffset;
    const cleanEnd = start + trimmedEndLen;
    const content = fullText.slice(cleanStart, cleanEnd);

    // 会話文単独行かどうか（先頭が「または『で末尾が」または』）
    const isDialogue = /^[「『].*[」』]$/.test(content);

    list.push({
      start: cleanStart,
      end: cleanEnd,
      text: content,
      isDialogue
    });
  }

  // 文末の語尾キーとハイライト範囲を抽出
  function parseSentenceEnding(sentence) {
    // 会話文単体は地の文の語尾連続から除外（連続をリセットする役割）
    if (sentence.isDialogue) return null;

    const s = sentence.text;
    // 末尾が句点・閉じ括弧・三点リーダー等で終わる場合は句点のみ取り除いて語尾を見る
    const hasPeriod = s.endsWith('。');
    const body = hasPeriod ? s.slice(0, -1) : s;
    if (!body || /[」』…―！？!?]$/.test(body)) return null;

    let matchedEnding = null;
    for (const pat of ENDING_PATTERNS) {
      if (body.endsWith(pat)) {
        matchedEnding = pat;
        break;
      }
    }

    if (!matchedEnding) {
      // パターン外は末尾2文字（1文字しかない場合は1文字）
      const chars = Array.from(body);
      matchedEnding = chars.slice(-Math.min(2, chars.length)).join('');
    }

    const displayEnding = hasPeriod ? `${matchedEnding}。` : matchedEnding;
    const highlightLen = displayEnding.length;
    const hlStart = Math.max(sentence.start, sentence.end - highlightLen);

    return {
      key: displayEnding,
      start: hlStart,
      end: sentence.end
    };
  }

  // =========================================================
  // メイン解析ロジック
  // =========================================================
  function analyzeManuscript(text) {
    const endingMin = Number(endingThresholdInput.value) || 3;
    const longThreshold = Number(longNum.value) || 80;

    const annotations = [];
    const issueSummary = [];

    // 基本統計
    const rawChars = Array.from(text).length;
    const cleanChars = Array.from(text.replace(/[\s\u3000]/g, '')).length;
    const lineCount = text.length === 0 ? 0 : text.split(/\r?\n/).length;

    const sentences = extractSentences(text);

    // -------------------------------------------------------
    // ① 同じ文末（語尾）の連続検出
    // -------------------------------------------------------
    let endingAlertCount = 0;
    let streak = [];

    const flushStreak = () => {
      if (streak.length >= endingMin) {
        endingAlertCount += 1;
        const key = streak[0].ending.key;
        const total = streak.length;

        issueSummary.push({
          type: 'ending',
          text: `文末「〜${key}」が ${total} 回連続しています`
        });

        if (chkEnding.checked) {
          streak.forEach((item, idx) => {
            annotations.push({
              start: item.ending.start,
              end: item.ending.end,
              type: 'ending',
              reason: `文末連続：「〜${key}」が ${total} 回連続しています（${idx + 1}/${total}回目）`
            });
          });
        }
      }
      streak = [];
    };

    for (let i = 0; i < sentences.length; i++) {
      const current = sentences[i];
      // 直前の文との間に空行（改行2つ以上）があれば連続をリセット
      if (streak.length > 0) {
        const prev = streak[streak.length - 1].sentence;
        const between = text.slice(prev.end, current.start);
        if (/\n\s*\n/.test(between)) {
          flushStreak();
        }
      }

      const ending = parseSentenceEnding(current);
      if (!ending) {
        flushStreak();
        continue;
      }

      if (streak.length === 0 || streak[0].ending.key === ending.key) {
        streak.push({ sentence: current, ending });
      } else {
        flushStreak();
        streak.push({ sentence: current, ending });
      }
    }
    flushStreak();

    // -------------------------------------------------------
    // ② 長すぎる一文（悪文アラート）
    // -------------------------------------------------------
    let longAlertCount = 0;
    sentences.forEach((sentence) => {
      const len = Array.from(sentence.text.replace(/[\s\u3000]/g, '')).length;
      if (len >= longThreshold) {
        longAlertCount += 1;
        const snippet = sentence.text.length > 18 ? `${sentence.text.slice(0, 18)}…` : sentence.text;

        issueSummary.push({
          type: 'long',
          text: `長すぎる一文（${len}文字）：「${snippet}」`
        });

        if (chkLong.checked) {
          annotations.push({
            start: sentence.start,
            end: sentence.end,
            type: 'long',
            reason: `長すぎる一文：${len} 文字あります（設定しきい値：${longThreshold}文字以上）。読点や文分割を検討してください`
          });
        }
      }
    });

    // -------------------------------------------------------
    // ③ 表記揺れ・記号のルール違反チェック
    // -------------------------------------------------------
    let symbolAlertCount = 0;

    // 三点リーダー（…）の奇数個連続
    const ellipsisRe = /…+/g;
    let m;
    while ((m = ellipsisRe.exec(text)) !== null) {
      const count = Array.from(m[0]).length;
      if (count % 2 !== 0) {
        symbolAlertCount += 1;
        issueSummary.push({
          type: 'symbol',
          text: `三点リーダー「…」（${count}個）が奇数個になっています`
        });
        if (chkSymbol.checked) {
          annotations.push({
            start: m.index,
            end: m.index + m[0].length,
            type: 'symbol',
            reason: `記号ルール：三点リーダー「…」が奇数個（${count}個）です。小説では2の倍数（……）が一般的です`
          });
        }
      }
    }

    // ダッシュ（― / — / ─）の奇数個連続
    const dashRe = /[―—─]+/g;
    while ((m = dashRe.exec(text)) !== null) {
      const count = Array.from(m[0]).length;
      if (count % 2 !== 0) {
        symbolAlertCount += 1;
        issueSummary.push({
          type: 'symbol',
          text: `ダッシュ「${m[0][0]}」（${count}個）が奇数個になっています`
        });
        if (chkSymbol.checked) {
          annotations.push({
            start: m.index,
            end: m.index + m[0].length,
            type: 'symbol',
            reason: `記号ルール：ダッシュが奇数個（${count}個）です。2文字連続（――）に揃えるのが一般的です`
          });
        }
      }
    }

    // 閉じカッコ前の句点（。」 / 。』）
    if (chkQuotePeriod.checked) {
      const quotePeriodRe = /。[」』]/g;
      while ((m = quotePeriodRe.exec(text)) !== null) {
        symbolAlertCount += 1;
        issueSummary.push({
          type: 'symbol',
          text: `閉じカッコ直前に句点「${m[0]}」があります`
        });
        annotations.push({
          start: m.index,
          end: m.index + m[0].length,
          type: 'symbol',
          reason: `句点ルール：閉じカッコ直前の句点「${m[0]}」です。小説では句点を省くのが一般的です`
        });
      }
    }

    // -------------------------------------------------------
    // ④ 頻出 接続詞・指示語カウント（トップ5）
    // -------------------------------------------------------
    const wordCounts = new Map();
    const wordPositions = new Map();
    TARGET_WORD_RE.lastIndex = 0;

    while ((m = TARGET_WORD_RE.exec(text)) !== null) {
      const word = m[0];
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
      if (!wordPositions.has(word)) {
        wordPositions.set(word, []);
      }
      wordPositions.get(word).push({ start: m.index, end: m.index + word.length });
    }

    const ranking = Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
      .slice(0, 5)
      .map(([word, count]) => ({ word, count }));

    // 選択中の頻出語がテキストから消えていたら選択解除
    if (selectedRankingWord && !wordPositions.has(selectedRankingWord)) {
      selectedRankingWord = null;
    }

    if (selectedRankingWord && wordPositions.has(selectedRankingWord)) {
      const total = wordCounts.get(selectedRankingWord);
      wordPositions.get(selectedRankingWord).forEach((pos) => {
        annotations.push({
          start: pos.start,
          end: pos.end,
          type: 'word',
          reason: `頻出語チェック：「${selectedRankingWord}」が原稿全体で ${total} 回使われています`
        });
      });
    }

    return {
      stats: {
        rawChars,
        cleanChars,
        lineCount,
        endingAlertCount,
        longAlertCount,
        symbolAlertCount
      },
      annotations,
      ranking,
      issueSummary
    };
  }

  // 予想読了時間を整形（550文字/分）
  function formatReadTime(cleanChars) {
    if (cleanChars === 0) return '0 秒';
    const totalSeconds = Math.max(1, Math.round((cleanChars / 550) * 60));
    if (totalSeconds < 60) {
      return `約 ${totalSeconds} 秒`;
    }
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return secs === 0 ? `約 ${mins} 分` : `約 ${mins} 分 ${secs} 秒`;
  }

  // アノテーション配列を文字境界で分割し、安全にDOM描画（重複区間も破綻なし）
  function renderHighlightedPreview(text, annotations) {
    resultPreview.textContent = '';

    if (!text) {
      const empty = document.createElement('span');
      empty.className = 'check-empty';
      empty.textContent = '原稿を入力すると、ここに色分けされた推敲結果が表示されます。';
      resultPreview.appendChild(empty);
      return;
    }

    if (annotations.length === 0) {
      resultPreview.textContent = text;
      return;
    }

    // 分割境界ポイント収集
    const boundarySet = new Set([0, text.length]);
    annotations.forEach((ann) => {
      if (ann.start >= 0 && ann.end <= text.length && ann.start < ann.end) {
        boundarySet.add(ann.start);
        boundarySet.add(ann.end);
      }
    });

    const boundaries = Array.from(boundarySet).sort((a, b) => a - b);
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < boundaries.length - 1; i++) {
      const segStart = boundaries[i];
      const segEnd = boundaries[i + 1];
      const slice = text.slice(segStart, segEnd);

      const active = annotations.filter((ann) => ann.start <= segStart && ann.end >= segEnd);
      if (active.length === 0) {
        fragment.appendChild(document.createTextNode(slice));
        continue;
      }

      const mark = document.createElement('mark');
      const types = Array.from(new Set(active.map((a) => a.type)));
      const classes = ['chk-mark'];

      if (types.length > 1) {
        classes.push('chk-mark--multi');
      } else {
        classes.push(`chk-mark--${types[0]}`);
      }

      mark.className = classes.join(' ');
      mark.tabIndex = 0;
      mark.textContent = slice;

      // ツールチップ表示用の理由リストをJSONで保持
      const uniqueReasons = [];
      const seenReason = new Set();
      active.forEach((a) => {
        if (!seenReason.has(a.reason)) {
          seenReason.add(a.reason);
          uniqueReasons.push({ type: a.type, reason: a.reason });
        }
      });
      mark.dataset.reasons = JSON.stringify(uniqueReasons);
      fragment.appendChild(mark);
    }

    resultPreview.appendChild(fragment);
  }

  // 統計カード更新
  function renderStats(stats) {
    statCharsClean.textContent = stats.cleanChars.toLocaleString();
    statCharsRaw.textContent = `すべて含む：${stats.rawChars.toLocaleString()} 文字`;

    const pages = (stats.cleanChars / 400).toFixed(1);
    statManuscript.textContent = `${pages} 枚`;
    statLines.textContent = `行数：${stats.lineCount.toLocaleString()} 行`;

    statReadtime.textContent = formatReadTime(stats.cleanChars);
    statEndingCount.textContent = `${stats.endingAlertCount} 件`;
    statLongCount.textContent = `${stats.longAlertCount} 件`;
    statSymbolCount.textContent = `${stats.symbolAlertCount} 件`;
  }

  // 頻出語トップ5描画
  function renderWordRanking(ranking, hasText) {
    wordRankingList.textContent = '';
    btnClearWord.style.display = selectedRankingWord ? 'inline-flex' : 'none';

    if (!hasText) {
      const li = document.createElement('li');
      li.className = 'text-muted text-sm';
      li.textContent = '原稿を入力すると、頻出語のトップ5が表示されます。';
      wordRankingList.appendChild(li);
      return;
    }

    if (ranking.length === 0) {
      const li = document.createElement('li');
      li.className = 'text-muted text-sm';
      li.textContent = '対象の接続詞・指示語は検出されませんでした。';
      wordRankingList.appendChild(li);
      return;
    }

    const maxCount = ranking[0].count || 1;
    ranking.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'ranking-item';
      if (selectedRankingWord === item.word) {
        li.classList.add('is-selected');
      }
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-pressed', String(selectedRankingWord === item.word));

      const top = document.createElement('div');
      top.className = 'ranking-top';

      const left = document.createElement('span');
      const rankBadge = document.createElement('span');
      rankBadge.className = 'ranking-rank';
      rankBadge.textContent = String(index + 1);
      const wordSpan = document.createElement('span');
      wordSpan.className = 'ranking-word';
      wordSpan.textContent = `「${item.word}」`;
      left.appendChild(rankBadge);
      left.appendChild(wordSpan);

      const countSpan = document.createElement('span');
      countSpan.className = 'ranking-count';
      countSpan.textContent = `${item.count} 回`;

      top.appendChild(left);
      top.appendChild(countSpan);

      const barBg = document.createElement('div');
      barBg.className = 'ranking-bar-bg';
      const barFill = document.createElement('div');
      barFill.className = 'ranking-bar-fill';
      barFill.style.width = `${Math.max(12, Math.round((item.count / maxCount) * 100))}%`;
      barBg.appendChild(barFill);

      li.appendChild(top);
      li.appendChild(barBg);

      const toggleSelect = () => {
        selectedRankingWord = selectedRankingWord === item.word ? null : item.word;
        runAnalysis(false);
        if (selectedRankingWord) {
          showToast(`「${selectedRankingWord}」の出現箇所を強調表示しました`);
        }
      };

      li.addEventListener('click', toggleSelect);
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleSelect();
        }
      });

      wordRankingList.appendChild(li);
    });
  }

  // 指摘サマリー一覧描画
  function renderIssueSummary(issueSummary, hasText) {
    issueSummaryList.textContent = '';
    issueTotalBadge.textContent = `${issueSummary.length}件`;
    issueTotalBadge.className = issueSummary.length > 0 ? 'badge badge-warning' : 'badge badge-success';

    if (!hasText) {
      issueTotalBadge.className = 'badge badge-indigo';
      const li = document.createElement('li');
      li.className = 'text-muted text-sm';
      li.textContent = '原稿を入力すると、ここに検出された指摘の一覧が表示されます。';
      issueSummaryList.appendChild(li);
      return;
    }

    if (issueSummary.length === 0) {
      const li = document.createElement('li');
      li.className = 'text-muted text-sm';
      li.textContent = '素晴らしいです！設定条件に該当するアラートは見つかりませんでした。';
      issueSummaryList.appendChild(li);
      return;
    }

    issueSummary.forEach((issue) => {
      const li = document.createElement('li');
      li.className = 'issue-item';

      const dot = document.createElement('span');
      dot.className = `legend-dot legend-dot--${issue.type}`;
      dot.style.marginTop = '5px';

      const txt = document.createElement('span');
      txt.textContent = issue.text;

      li.appendChild(dot);
      li.appendChild(txt);
      issueSummaryList.appendChild(li);
    });
  }

  // 解析一括実行
  function runAnalysis(showFeedback = false) {
    hideTooltip();
    const text = manuscriptInput.value;
    const result = analyzeManuscript(text);

    renderStats(result.stats);
    renderHighlightedPreview(text, result.annotations);
    renderWordRanking(result.ranking, text.length > 0);
    renderIssueSummary(result.issueSummary, text.length > 0);

    if (showFeedback) {
      if (!text) {
        showToast('解析する原稿テキストを入力してください');
      } else {
        showToast(`推敲チェック完了：${result.issueSummary.length} 件のポイントを検出しました`);
      }
    }
  }

  // =========================================================
  // フローティングツールチップ制御（PCホバー＆スマホタップ）
  // =========================================================
  function showTooltipForMark(markEl) {
    const raw = markEl.dataset.reasons;
    if (!raw) return;

    let reasons;
    try {
      reasons = JSON.parse(raw);
    } catch (_) {
      return;
    }

    tooltipEl.textContent = '';
    const ul = document.createElement('ul');
    ul.className = 'check-tooltip-list';

    reasons.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'check-tooltip-item';

      const dot = document.createElement('span');
      dot.className = `legend-dot legend-dot--${item.type}`;

      const span = document.createElement('span');
      span.textContent = item.reason;

      li.appendChild(dot);
      li.appendChild(span);
      ul.appendChild(li);
    });

    tooltipEl.appendChild(ul);
    tooltipEl.classList.add('is-visible');
    tooltipEl.setAttribute('aria-hidden', 'false');
    activeTooltipTarget = markEl;

    // 画面端からはみ出さない座標を計算
    const rect = markEl.getBoundingClientRect();
    const tipRect = tooltipEl.getBoundingClientRect();
    const margin = 10;

    let top = rect.top - tipRect.height - 10;
    if (top < margin) {
      top = rect.bottom + 10;
    }
    if (top + tipRect.height > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - tipRect.height - margin);
    }

    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tipRect.width - margin));

    tooltipEl.style.top = `${top}px`;
    tooltipEl.style.left = `${left}px`;
  }

  function hideTooltip() {
    tooltipEl.classList.remove('is-visible');
    tooltipEl.setAttribute('aria-hidden', 'true');
    activeTooltipTarget = null;
  }

  // イベント委譲でハイライト要素のホバー／フォーカス／クリックに対応
  resultPreview.addEventListener('mouseover', (e) => {
    const mark = e.target.closest('.chk-mark');
    if (mark) {
      showTooltipForMark(mark);
    }
  });

  resultPreview.addEventListener('mouseout', (e) => {
    const mark = e.target.closest('.chk-mark');
    if (mark && !mark.contains(e.relatedTarget)) {
      hideTooltip();
    }
  });

  resultPreview.addEventListener('focusin', (e) => {
    const mark = e.target.closest('.chk-mark');
    if (mark) {
      showTooltipForMark(mark);
    }
  });

  resultPreview.addEventListener('focusout', () => {
    hideTooltip();
  });

  resultPreview.addEventListener('click', (e) => {
    const mark = e.target.closest('.chk-mark');
    if (mark) {
      if (activeTooltipTarget === mark) {
        hideTooltip();
      } else {
        showTooltipForMark(mark);
      }
    } else {
      hideTooltip();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.chk-mark')) {
      hideTooltip();
    }
  });

  window.addEventListener('scroll', hideTooltip, { passive: true });
  resultPreview.addEventListener('scroll', hideTooltip, { passive: true });

  // =========================================================
  // 各種コントロールのイベント設定
  // =========================================================
  endingBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.endingMin;
      endingThresholdInput.value = val;
      endingThresholdLabel.textContent = `${val}回連続以上`;
      endingBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (optRealtime.checked) runAnalysis(false);
    });
  });

  function syncLongThreshold(val) {
    const clamped = Math.max(60, Math.min(150, Number(val) || 80));
    longRange.value = String(clamped);
    longNum.value = String(clamped);
    longThresholdLabel.textContent = `${clamped}文字以上`;
    if (optRealtime.checked) runAnalysis(false);
  }

  longRange.addEventListener('input', () => syncLongThreshold(longRange.value));
  longNum.addEventListener('change', () => syncLongThreshold(longNum.value));

  [chkEnding, chkLong, chkSymbol, chkQuotePeriod, optRealtime].forEach((el) => {
    el.addEventListener('change', () => {
      if (optRealtime.checked || el !== optRealtime) {
        runAnalysis(false);
      }
    });
  });

  manuscriptInput.addEventListener('input', () => {
    if (!optRealtime.checked) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      runAnalysis(false);
    }, 120);
  });

  btnAnalyze.addEventListener('click', () => {
    runAnalysis(true);
  });

  btnSample.addEventListener('click', () => {
    manuscriptInput.value = SAMPLE_MANUSCRIPT;
    selectedRankingWord = null;
    runAnalysis(false);
    showToast('推敲練習用のサンプル原稿を挿入しました');
  });

  btnClear.addEventListener('click', () => {
    manuscriptInput.value = '';
    selectedRankingWord = null;
    runAnalysis(false);
    manuscriptInput.focus();
    showToast('原稿をクリアしました');
  });

  btnClearWord.addEventListener('click', () => {
    selectedRankingWord = null;
    runAnalysis(false);
    showToast('頻出語の強調表示を解除しました');
  });

  // 初期化
  runAnalysis(false);
})();