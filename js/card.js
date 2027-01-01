(() => {
  'use strict';

  // =========================================================
  // 定数・テンプレート定義
  // =========================================================
  const SIZES = {
    '16x9': { width: 1200, height: 675, label: '1200 × 675 px' },
    '4x5': { width: 1200, height: 1500, label: '1200 × 1500 px' },
    '1x1': { width: 1080, height: 1080, label: '1080 × 1080 px' }
  };

  const FONTS = {
    serif: '"Noto Serif JP", "Yu Mincho", "Hiragino Mincho ProN", serif',
    sans: '"Noto Sans JP", "Inter", "Hiragino Sans", "Yu Gothic", sans-serif'
  };

  const TEMPLATES = {
    'dark-fantasy': {
      name: '深夜の書斎',
      isLight: false,
      defaultAccent: '#d4af37',
      bgColors: ['#070b19', '#111a33', '#1c2541'],
      textPrimary: '#f8f5ec',
      textSecondary: '#d8d2c5',
      textMuted: '#a3adc2',
      badgeText: '#0b1020',
      panelBg: 'rgba(8, 13, 28, 0.72)',
      overlayColor: '#050814'
    },
    'high-fantasy': {
      name: '羊皮紙の冒険譚',
      isLight: true,
      defaultAccent: '#8b2635',
      bgColors: ['#f7eedb', '#efe0c2', '#e4cfa6'],
      textPrimary: '#2c1f16',
      textSecondary: '#4a3728',
      textMuted: '#755c47',
      badgeText: '#fff9f0',
      panelBg: 'rgba(249, 241, 224, 0.84)',
      overlayColor: '#23170d'
    },
    'youth-romcom': {
      name: '青空のページ',
      isLight: true,
      defaultAccent: '#0284c7',
      bgColors: ['#ffffff', '#e0f2fe', '#bae6fd'],
      textPrimary: '#0f172a',
      textSecondary: '#334155',
      textMuted: '#475569',
      badgeText: '#ffffff',
      panelBg: 'rgba(255, 255, 255, 0.84)',
      overlayColor: '#0c2340'
    },
    'cyber-sf': {
      name: 'ネオンHUD',
      isLight: false,
      defaultAccent: '#22d3ee',
      secondaryAccent: '#f43f5e',
      bgColors: ['#030712', '#090d1f', '#130b26'],
      textPrimary: '#f0fdfa',
      textSecondary: '#cbd5e1',
      textMuted: '#94a3b8',
      badgeText: '#04121a',
      panelBg: 'rgba(5, 11, 26, 0.76)',
      overlayColor: '#020612'
    },
    'wafu': {
      name: '和紙と朱印',
      isLight: true,
      defaultAccent: '#c0392b',
      bgColors: ['#faf6ee', '#f2eadb', '#e7dcc8'],
      textPrimary: '#1f1c18',
      textSecondary: '#433c33',
      textMuted: '#6f6557',
      badgeText: '#fffaf5',
      panelBg: 'rgba(252, 248, 240, 0.84)',
      overlayColor: '#1d1612'
    },
    'mystery-horror': {
      name: '深紅のミステリー',
      isLight: false,
      defaultAccent: '#dc2626',
      bgColors: ['#0b0a0d', '#1c0c11', '#2c0d14'],
      textPrimary: '#f5f2f3',
      textSecondary: '#d4cbd0',
      textMuted: '#9e8f96',
      badgeText: '#ffffff',
      panelBg: 'rgba(14, 9, 12, 0.78)',
      overlayColor: '#080406'
    }
  };

  // 初期表示用サンプル作品データ
  const SAMPLE_DATA = {
    title: '星降る夜の図書館で、君と最後の栞を挟む',
    subtitle: '――七日後に世界から消える物語を、もう一度だけ読み返す。',
    author: '著：匿名の作家さん',
    status: 'カクヨム連載中',
    genres: ['現代ファンタジー', '青春', 'ミステリー'],
    synopsis: '深夜零時、廃校舎の奥にだけ扉を開く『星屑図書館』。そこには誰かの忘れられた記憶が本となって眠っていた。\n司書見習いの青年・蒼真は、自分の過去が書かれた一冊を探す少女・栞と出会う。だが、その本を開けば彼女は七日後にすべての記憶を失ってしまうという――。',
    spec: '全32話 / 約9.8万文字・1話約2,500文字でサクッと読めます！',
    url: 'https://aw-anonymous-writer.github.io/index.html'
  };

  // 禁則処理用文字セット
  const NO_LINE_START = new Set(Array.from('。、，．・：；？！）」』】〕〉》ー～….,!?:;)]}'));
  const NO_LINE_END = new Set(Array.from('（「『【〔〈《([{'));

  // =========================================================
  // DOM要素取得
  // =========================================================
  const canvas = document.getElementById('card-canvas');
  const ctx = canvas.getContext('2d');

  const inputTitle = document.getElementById('input-title');
  const inputSubtitle = document.getElementById('input-subtitle');
  const inputAuthor = document.getElementById('input-author');
  const selectStatusPreset = document.getElementById('select-status-preset');
  const inputStatus = document.getElementById('input-status');
  const inputGenres = [
    document.getElementById('input-genre-1'),
    document.getElementById('input-genre-2'),
    document.getElementById('input-genre-3')
  ];
  const genrePresetBtns = Array.from(document.querySelectorAll('[data-genre]'));
  const inputSynopsis = document.getElementById('input-synopsis');
  const inputSpec = document.getElementById('input-spec');
  const inputUrl = document.getElementById('input-url');
  const optShowUrl = document.getElementById('opt-show-url');

  const inputBgFile = document.getElementById('input-bg-file');
  const uploadPreviewRow = document.getElementById('upload-preview-row');
  const uploadThumb = document.getElementById('upload-thumb');
  const uploadFilename = document.getElementById('upload-filename');
  const btnRemoveBg = document.getElementById('btn-remove-bg');

  const rangeOverlay = document.getElementById('range-overlay');
  const valOverlay = document.getElementById('val-overlay');
  const rangeBlur = document.getElementById('range-blur');
  const valBlur = document.getElementById('val-blur');
  const rangeTitleScale = document.getElementById('range-title-scale');
  const valTitleScale = document.getElementById('val-title-scale');

  const inputAccentColor = document.getElementById('input-accent-color');
  const accentHex = document.getElementById('accent-hex');
  const btnResetColor = document.getElementById('btn-reset-color');
  const optShowCredit = document.getElementById('opt-show-credit');

  const editorTabBtns = Array.from(document.querySelectorAll('[data-editor-tab]'));
  const tabPaneText = document.getElementById('tab-pane-text');
  const tabPaneDesign = document.getElementById('tab-pane-design');

  const sizeBtns = Array.from(document.querySelectorAll('[data-size]'));
  const templateBtns = Array.from(document.querySelectorAll('[data-template]'));
  const layoutBtns = Array.from(document.querySelectorAll('[data-layout]'));
  const fontBtns = Array.from(document.querySelectorAll('[data-font]'));

  const canvasResBadge = document.getElementById('canvas-resolution-badge');
  const btnDownload = document.getElementById('btn-download');
  const btnSample = document.getElementById('btn-sample');
  const btnClear = document.getElementById('btn-clear');

  const xPostOutput = document.getElementById('x-post-output');
  const xCharCounter = document.getElementById('x-char-counter');
  const btnCopyPost = document.getElementById('btn-copy-post');
  const btnRegenPost = document.getElementById('btn-regen-post');
  const btnOpenX = document.getElementById('btn-open-x');
  const toastEl = document.getElementById('toast');

  // アプリケーション状態
  const state = {
    sizeKey: '16x9',
    templateKey: 'dark-fantasy',
    layout: 'full', // 'full' | 'split'
    fontKey: 'serif', // 'serif' | 'sans'
    accentColor: TEMPLATES['dark-fantasy'].defaultAccent,
    overlayOpacity: 55,
    bgBlur: 4,
    titleScale: 100,
    showUrl: true,
    showCredit: true,
    bgImage: null,
    xPostEditedManually: false
  };

  let toastTimer = null;
  let renderQueued = false;

  // =========================================================
  // ユーティリティ関数
  // =========================================================
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  // 決定論的擬似乱数（描画のたびにノイズや星がチラつかないようにする）
  function createSeededRandom(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // HEXカラー → RGBA文字列変換
  function hexToRgba(hex, alpha) {
    const clean = (hex || '#38bdf8').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // アクセントカラーの明度からバッジ文字色（白 or 濃紺）を自動判定
  function getContrastTextColor(hex) {
    const clean = (hex || '#38bdf8').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#0f172a' : '#ffffff';
  }

  // 角丸矩形パス（全ブラウザ互換）
  function roundedRectPath(context, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + w, y, x + w, y + h, radius);
    context.arcTo(x + w, y + h, x, y + h, radius);
    context.arcTo(x, y + h, x, y, radius);
    context.arcTo(x, y, x + w, y, radius);
    context.closePath();
  }

  // 画像をアスペクト比維持でCover描画
  function drawImageCover(context, img, x, y, w, h) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let drawW, drawH, offsetX, offsetY;

    if (imgRatio > boxRatio) {
      drawH = h;
      drawW = h * imgRatio;
      offsetX = x - (drawW - w) / 2;
      offsetY = y;
    } else {
      drawW = w;
      drawH = w / imgRatio;
      offsetX = x;
      offsetY = y - (drawH - h) / 2;
    }
    context.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  // =========================================================
  // 堅牢な日本語テキスト折り返し・禁則処理・省略エンジン
  // =========================================================
  function wrapJapaneseText(context, text, maxWidth, maxLines) {
    if (!text) return [];
    const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
    const lines = [];
    let truncated = false;

    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const para = paragraphs[pIdx];
      if (para === '') {
        if (lines.length < maxLines) {
          lines.push('');
        } else {
          truncated = true;
          break;
        }
        continue;
      }

      const chars = Array.from(para);
      let current = '';

      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const testLine = current + ch;

        if (context.measureText(testLine).width > maxWidth && current.length > 0) {
          // 簡易禁則処理①：行頭禁止文字なら前の行の末尾に押し込むか、1文字繰り下げ
          if (NO_LINE_START.has(ch) && current.length > 1) {
            const curChars = Array.from(current);
            const lastCh = curChars.pop();
            if (!NO_LINE_END.has(lastCh)) {
              lines.push(curChars.join(''));
              current = lastCh + ch;
            } else {
              lines.push(current);
              current = ch;
            }
          } else {
            // 簡易禁則処理②：行末禁止文字（開き括弧）が行末に来るなら次行へ送る
            const curChars = Array.from(current);
            const tail = curChars[curChars.length - 1];
            if (curChars.length > 1 && NO_LINE_END.has(tail)) {
              curChars.pop();
              lines.push(curChars.join(''));
              current = tail + ch;
            } else {
              lines.push(current);
              current = ch;
            }
          }

          if (lines.length >= maxLines) {
            truncated = true;
            current = '';
            break;
          }
        } else {
          current = testLine;
        }
      }

      if (truncated) break;

      if (current.length > 0) {
        if (lines.length < maxLines) {
          lines.push(current);
        } else {
          truncated = true;
          break;
        }
      }
    }

    // 最大行数を超えた場合、最終行の末尾を「…」で確実に収める
    if (truncated && lines.length > 0) {
      let last = lines[lines.length - 1];
      const ellipsis = '…';
      while (last.length > 0 && context.measureText(last + ellipsis).width > maxWidth) {
        last = Array.from(last).slice(0, -1).join('');
      }
      lines[lines.length - 1] = last + ellipsis;
    }

    return lines;
  }

  // タイトルの自動サイズ調整＆折り返し
  function fitTitleLines(context, title, maxWidth, baseSize, minSize, maxLines, fontFamily) {
    const cleanTitle = (title || '無題の作品').trim();
    for (let size = Math.round(baseSize); size >= minSize; size -= 2) {
      context.font = `900 ${size}px ${fontFamily}`;
      const wrapped = wrapJapaneseText(context, cleanTitle, maxWidth, maxLines + 1);
      if (wrapped.length <= maxLines) {
        return { size, lines: wrapped };
      }
    }
    context.font = `900 ${minSize}px ${fontFamily}`;
    return {
      size: minSize,
      lines: wrapJapaneseText(context, cleanTitle, maxWidth, maxLines)
    };
  }

  // =========================================================
  // テンプレート別 背景＆装飾アートワーク描画（全6種）
  // =========================================================
  function drawTemplateBackground(context, w, h, templateKey, accent) {
    const tpl = TEMPLATES[templateKey];
    const rand = createSeededRandom(templateKey.length * 9187 + w * 13 + h);

    // ベースグラデーション
    const grad = context.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, tpl.bgColors[0]);
    grad.addColorStop(0.52, tpl.bgColors[1]);
    grad.addColorStop(1, tpl.bgColors[2]);
    context.fillStyle = grad;
    context.fillRect(0, 0, w, h);

    context.save();

    if (templateKey === 'dark-fantasy') {
      // 深夜の書斎：淡い星雲光＋魔法陣風幾何学サークル＋星屑
      const glow = context.createRadialGradient(w * 0.82, h * 0.22, 10, w * 0.82, h * 0.22, Math.max(w, h) * 0.52);
      glow.addColorStop(0, hexToRgba(accent, 0.22));
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, w, h);

      // 魔法陣風幾何学オーナメント
      const cx = w * 0.84;
      const cy = h * 0.26;
      const r = Math.min(w, h) * 0.28;
      context.strokeStyle = hexToRgba(accent, 0.16);
      context.lineWidth = 1.5;
      [r, r * 0.86, r * 0.58].forEach((rad) => {
        context.beginPath();
        context.arc(cx, cy, rad, 0, Math.PI * 2);
        context.stroke();
      });
      // 六芒星幾何学ライン
      for (let k = 0; k < 2; k++) {
        context.beginPath();
        for (let i = 0; i <= 3; i++) {
          const angle = (Math.PI * 2 * i) / 3 + (k * Math.PI) / 3 - Math.PI / 2;
          const px = cx + Math.cos(angle) * (r * 0.86);
          const py = cy + Math.sin(angle) * (r * 0.86);
          if (i === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
        context.stroke();
      }
      // 星屑パーティクル
      for (let i = 0; i < 65; i++) {
        const px = rand() * w;
        const py = rand() * h;
        const pr = rand() * 2 + 0.6;
        context.fillStyle = hexToRgba(accent, rand() * 0.45 + 0.12);
        context.beginPath();
        context.arc(px, py, pr, 0, Math.PI * 2);
        context.fill();
      }
    } else if (templateKey === 'high-fantasy') {
      // 王道ハイファンタジー：羊皮紙テクスチャ粒子＋周囲の焼き込みビネット
      for (let i = 0; i < 420; i++) {
        const px = rand() * w;
        const py = rand() * h;
        const rw = rand() * 28 + 4;
        const rh = rand() * 4 + 1;
        context.fillStyle = rand() > 0.5
          ? 'rgba(139, 102, 58, 0.045)'
          : 'rgba(255, 250, 240, 0.08)';
        context.fillRect(px, py, rw, rh);
      }
      const vignette = context.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, 'rgba(92, 62, 30, 0.24)');
      context.fillStyle = vignette;
      context.fillRect(0, 0, w, h);

      // 紋章風の薄い円環
      context.strokeStyle = hexToRgba(accent, 0.12);
      context.lineWidth = 2;
      context.beginPath();
      context.arc(w * 0.86, h * 0.82, Math.min(w, h) * 0.22, 0, Math.PI * 2);
      context.stroke();
    } else if (templateKey === 'youth-romcom') {
      // 爽やか青春ラブコメ：斜めストライプ＋水玉ボケ光
      context.save();
      context.translate(w / 2, h / 2);
      context.rotate(-Math.PI / 6);
      context.fillStyle = hexToRgba(accent, 0.055);
      const span = Math.max(w, h) * 1.5;
      for (let x = -span; x < span; x += 68) {
        context.fillRect(x, -span, 26, span * 2);
      }
      context.restore();

      for (let i = 0; i < 24; i++) {
        const px = rand() * w;
        const py = rand() * h;
        const pr = rand() * 58 + 16;
        context.fillStyle = rand() > 0.4
          ? 'rgba(255, 255, 255, 0.42)'
          : hexToRgba(accent, 0.11);
        context.beginPath();
        context.arc(px, py, pr, 0, Math.PI * 2);
        context.fill();
      }
    } else if (templateKey === 'cyber-sf') {
      // サイバーSF：ネオングリッド＋スキャンライン＋マゼンタ発光
      const subAccent = tpl.secondaryAccent || '#f43f5e';
      const glow1 = context.createRadialGradient(w * 0.15, h * 0.18, 10, w * 0.15, h * 0.18, w * 0.5);
      glow1.addColorStop(0, hexToRgba(accent, 0.18));
      glow1.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = glow1;
      context.fillRect(0, 0, w, h);

      const glow2 = context.createRadialGradient(w * 0.88, h * 0.85, 10, w * 0.88, h * 0.85, w * 0.45);
      glow2.addColorStop(0, hexToRgba(subAccent, 0.18));
      glow2.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = glow2;
      context.fillRect(0, 0, w, h);

      // グリッド線
      context.strokeStyle = hexToRgba(accent, 0.1);
      context.lineWidth = 1;
      const step = 48;
      for (let x = 0; x <= w; x += step) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, h);
        context.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(w, y);
        context.stroke();
      }
      // 微細スキャンライン
      context.fillStyle = 'rgba(255, 255, 255, 0.02)';
      for (let y = 0; y < h; y += 4) {
        context.fillRect(0, y, w, 1);
      }
    } else if (templateKey === 'wafu') {
      // 和風あやかし・歴史：和紙の繊維＋金箔散らし＋青海波風アクセント
      for (let i = 0; i < 320; i++) {
        const x1 = rand() * w;
        const y1 = rand() * h;
        const len = rand() * 34 + 10;
        const angle = rand() * Math.PI * 2;
        context.strokeStyle = rand() > 0.5
          ? 'rgba(120, 104, 82, 0.07)'
          : 'rgba(255, 255, 255, 0.25)';
        context.lineWidth = rand() * 1.4 + 0.4;
        context.beginPath();
        context.moveTo(x1, y1);
        context.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len);
        context.stroke();
      }
      // 控えめな金箔片
      for (let i = 0; i < 28; i++) {
        const gx = rand() * w;
        const gy = rand() * h;
        const gs = rand() * 7 + 3;
        context.save();
        context.translate(gx, gy);
        context.rotate(rand() * Math.PI);
        context.fillStyle = 'rgba(198, 161, 86, 0.26)';
        context.fillRect(-gs / 2, -gs / 2, gs, gs * 0.7);
        context.restore();
      }
      // 右上＆左下に和風の多重同心円（青海波モチーフ）
      context.strokeStyle = hexToRgba(accent, 0.13);
      context.lineWidth = 1.6;
      [60, 95, 130, 165].forEach((rad) => {
        context.beginPath();
        context.arc(w - 50, 50, rad, 0, Math.PI * 2);
        context.stroke();
      });
    } else if (templateKey === 'mystery-horror') {
      // ミステリー・ホラー：深紅ビネット＋シャープな斜線＋フィルムノイズ
      const crimson = context.createRadialGradient(w * 0.2, h * 0.25, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      crimson.addColorStop(0, hexToRgba(accent, 0.22));
      crimson.addColorStop(0.6, 'rgba(10, 8, 12, 0.25)');
      crimson.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
      context.fillStyle = crimson;
      context.fillRect(0, 0, w, h);

      // シャープな斜めスラッシュ装飾
      context.strokeStyle = hexToRgba(accent, 0.22);
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(w * 0.68, 0);
      context.lineTo(w * 0.56, h);
      context.moveTo(w * 0.70, 0);
      context.lineTo(w * 0.58, h);
      context.stroke();

      // フィルムグレイン風ノイズ
      for (let i = 0; i < 650; i++) {
        const nx = rand() * w;
        const ny = rand() * h;
        const ns = rand() * 2.2 + 0.8;
        context.fillStyle = rand() > 0.5
          ? 'rgba(255, 255, 255, 0.045)'
          : 'rgba(0, 0, 0, 0.14)';
        context.fillRect(nx, ny, ns, ns);
      }
    }

    context.restore();
  }

  // テンプレート別 外枠フレーム装飾
  function drawTemplateFrame(context, w, h, templateKey, accent) {
    context.save();
    const pad = Math.round(Math.min(w, h) * 0.036);

    if (templateKey === 'dark-fantasy' || templateKey === 'high-fantasy') {
      // 繊細な二重枠線＋四隅のダイヤ装飾
      context.strokeStyle = hexToRgba(accent, 0.72);
      context.lineWidth = 2.2;
      context.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      context.strokeStyle = hexToRgba(accent, 0.35);
      context.lineWidth = 1.2;
      context.strokeRect(pad + 9, pad + 9, w - (pad + 9) * 2, h - (pad + 9) * 2);

      // 四隅の小さな装飾ダイヤ
      const corners = [
        [pad, pad],
        [w - pad, pad],
        [pad, h - pad],
        [w - pad, h - pad]
      ];
      context.fillStyle = accent;
      corners.forEach(([cx, cy]) => {
        context.beginPath();
        context.moveTo(cx, cy - 7);
        context.lineTo(cx + 7, cy);
        context.lineTo(cx, cy + 7);
        context.lineTo(cx - 7, cy);
        context.closePath();
        context.fill();
      });
    } else if (templateKey === 'youth-romcom') {
      // ポップな角丸ボーダー＋上部アクセント帯
      context.fillStyle = accent;
      context.fillRect(0, 0, w, 10);
      roundedRectPath(context, pad, pad + 4, w - pad * 2, h - pad * 2 - 4, 22);
      context.strokeStyle = hexToRgba(accent, 0.35);
      context.lineWidth = 2.5;
      context.stroke();
    } else if (templateKey === 'cyber-sf') {
      // HUD風コーナーブラケット＋ステータスライン
      const len = 42;
      context.strokeStyle = accent;
      context.lineWidth = 3.5;
      const drawBracket = (x, y, dx, dy) => {
        context.beginPath();
        context.moveTo(x + dx * len, y);
        context.lineTo(x, y);
        context.lineTo(x, y + dy * len);
        context.stroke();
      };
      drawBracket(pad, pad, 1, 1);
      drawBracket(w - pad, pad, -1, 1);
      drawBracket(pad, h - pad, 1, -1);
      drawBracket(w - pad, h - pad, -1, -1);

      context.strokeStyle = hexToRgba(accent, 0.28);
      context.lineWidth = 1;
      context.strokeRect(pad + 6, pad + 6, w - (pad + 6) * 2, h - (pad + 6) * 2);

      // 右上にサイバーHUD風ラベル
      context.font = '700 13px "Inter", monospace';
      context.fillStyle = hexToRgba(accent, 0.78);
      context.textAlign = 'right';
      context.fillText('SYS // NOVEL_ARCHIVE_04', w - pad - 18, pad + 26);
      context.textAlign = 'left';
    } else if (templateKey === 'wafu') {
      // 和風：墨と朱の二重線＋右端の縦書き風アクセント印
      context.strokeStyle = 'rgba(31, 28, 24, 0.28)';
      context.lineWidth = 2;
      context.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      context.strokeStyle = hexToRgba(accent, 0.75);
      context.lineWidth = 1.5;
      context.strokeRect(pad + 7, pad + 7, w - (pad + 7) * 2, h - (pad + 7) * 2);

      // 右上に落款（朱印）風スタンプ
      const stampSize = 44;
      const sx = w - pad - stampSize - 18;
      const sy = pad + 18;
      roundedRectPath(context, sx, sy, stampSize, stampSize, 6);
      context.strokeStyle = hexToRgba(accent, 0.85);
      context.lineWidth = 2.4;
      context.stroke();
      context.font = `700 17px ${FONTS.serif}`;
      context.fillStyle = hexToRgba(accent, 0.9);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('物語', sx + stampSize / 2, sy + stampSize / 2 + 1);
      context.textAlign = 'left';
      context.textBaseline = 'alphabetic';
    } else if (templateKey === 'mystery-horror') {
      // ミステリー・ホラー：左端の太い深紅バー＋極細シャープ枠
      context.fillStyle = accent;
      context.fillRect(pad, pad, 7, h - pad * 2);
      context.strokeStyle = hexToRgba(accent, 0.42);
      context.lineWidth = 1.5;
      context.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    }

    context.restore();
  }

  // アップロード画像を全面背景に合成（ぼかし＆オーバーレイ対応）
  function drawFullUploadedBackground(context, w, h, img, templateKey) {
    const tpl = TEMPLATES[templateKey];
    const blur = state.bgBlur;
    const opacity = state.overlayOpacity / 100;

    context.save();
    if (blur > 0) {
      context.filter = `blur(${blur}px)`;
    }
    // ぼかし時の端の透過にじみを防ぐため外側に拡張して描画
    const expand = blur * 2.5;
    drawImageCover(context, img, -expand, -expand, w + expand * 2, h + expand * 2);
    context.restore();

    // 文字の視認性を守る暗さオーバーレイ
    if (opacity > 0) {
      const ovGrad = context.createLinearGradient(0, 0, 0, h);
      ovGrad.addColorStop(0, hexToRgba(tpl.overlayColor, Math.min(0.95, opacity * 0.92)));
      ovGrad.addColorStop(1, hexToRgba(tpl.overlayColor, Math.min(0.96, opacity * 1.08)));
      context.fillStyle = ovGrad;
      context.fillRect(0, 0, w, h);
    }
  }

  // 2分割モード時の左表紙枠（アップロード画像 or 生成モックアップ装丁）
  function drawCoverPanel(context, x, y, w, h, accent, tpl, fontFamily, titleText, authorText) {
    context.save();

    // ドロップシャドウ付き表紙カード
    context.shadowColor = 'rgba(0, 0, 0, 0.45)';
    context.shadowBlur = 28;
    context.shadowOffsetY = 12;
    roundedRectPath(context, x, y, w, h, 14);
    context.fillStyle = tpl.isLight ? '#1e293b' : '#090f1d';
    context.fill();

    // クリップして中身を描画
    context.shadowColor = 'transparent';
    roundedRectPath(context, x, y, w, h, 14);
    context.clip();

    if (state.bgImage) {
      drawImageCover(context, state.bgImage, x, y, w, h);
    } else {
      // 画像未選択時のスタイリッシュな装丁モックアップ
      const covGrad = context.createLinearGradient(x, y, x + w, y + h);
      covGrad.addColorStop(0, '#0f172a');
      covGrad.addColorStop(1, '#1e293b');
      context.fillStyle = covGrad;
      context.fillRect(x, y, w, h);

      // 本の背表紙風ハイライト
      context.fillStyle = 'rgba(255, 255, 255, 0.08)';
      context.fillRect(x + 12, y, 4, h);
      context.fillStyle = 'rgba(0, 0, 0, 0.25)';
      context.fillRect(x + 16, y, 3, h);

      context.strokeStyle = hexToRgba(accent, 0.6);
      context.lineWidth = 1.8;
      context.strokeRect(x + 26, y + 24, w - 46, h - 48);

      // 簡易タイトル＆案内テキスト
      context.fillStyle = hexToRgba(accent, 0.85);
      context.font = `700 14px "Inter", sans-serif`;
      context.textAlign = 'center';
      context.fillText('COVER ART', x + w / 2 + 4, y + 66);

      const mockTitle = fitTitleLines(context, titleText || '作品タイトル', w - 76, 26, 16, 4, fontFamily);
      context.fillStyle = '#f8fafc';
      context.font = `700 ${mockTitle.size}px ${fontFamily}`;
      let ty = y + h * 0.42;
      mockTitle.lines.forEach((line) => {
        context.fillText(line, x + w / 2 + 4, ty);
        ty += mockTitle.size * 1.4;
      });

      if (authorText) {
        context.fillStyle = '#cbd5e1';
        context.font = `500 15px ${fontFamily}`;
        context.fillText(authorText, x + w / 2 + 4, y + h - 62);
      }

      context.fillStyle = 'rgba(148, 163, 184, 0.72)';
      context.font = '500 12px "Noto Sans JP", sans-serif';
      context.fillText('※左パネルから表紙画像を設定可', x + w / 2 + 4, y + h - 34);
      context.textAlign = 'left';
    }

    context.restore();

    // 表紙の外枠ライン
    context.save();
    roundedRectPath(context, x, y, w, h, 14);
    context.strokeStyle = hexToRgba(accent, 0.55);
    context.lineWidth = 2;
    context.stroke();
    context.restore();
  }

  // バッジ群（ステータス＋ジャンル最大3つ）を折り返し対応で描画
  function drawBadgesRow(context, badges, startX, startY, maxWidth, accent, isDarkTextSurface, fontFamily, sizeScale) {
    let cx = startX;
    let cy = startY;
    const fontSize = Math.round(18 * sizeScale);
    const padX = Math.round(15 * sizeScale);
    const badgeH = Math.round(34 * sizeScale);
    const gapX = 10;
    const gapY = 10;

    context.font = `700 ${fontSize}px ${fontFamily}`;
    context.textBaseline = 'middle';

    badges.forEach((badge) => {
      const textW = context.measureText(badge.label).width;
      const boxW = Math.min(maxWidth, textW + padX * 2);

      if (cx + boxW > startX + maxWidth && cx > startX) {
        cx = startX;
        cy += badgeH + gapY;
      }

      roundedRectPath(context, cx, cy, boxW, badgeH, badgeH / 2);

      if (badge.isPrimary) {
        context.fillStyle = accent;
        context.fill();
        context.fillStyle = getContrastTextColor(accent);
      } else {
        context.fillStyle = isDarkTextSurface
          ? 'rgba(15, 23, 42, 0.08)'
          : 'rgba(255, 255, 255, 0.12)';
        context.fill();
        context.strokeStyle = hexToRgba(accent, 0.65);
        context.lineWidth = 1.5;
        context.stroke();
        context.fillStyle = isDarkTextSurface ? '#1e293b' : '#f1f5f9';
      }

      context.fillText(badge.label, cx + padX, cy + badgeH / 2 + 1, maxWidth - padX * 2);
      cx += boxW + gapX;
    });

    context.textBaseline = 'alphabetic';
    return cy + badgeH;
  }

  // =========================================================
  // Canvas メイン描画関数
  // =========================================================
  function renderCard() {
    const dim = SIZES[state.sizeKey];
    const w = dim.width;
    const h = dim.height;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const tpl = TEMPLATES[state.templateKey];
    const accent = state.accentColor;
    const fontFamily = FONTS[state.fontKey];

    // 入力値の取得
    const title = inputTitle.value.trim();
    const subtitle = inputSubtitle.value.trim();
    const author = inputAuthor.value.trim();
    const status = inputStatus.value.trim();
    const genres = inputGenres.map((el) => el.value.trim()).filter(Boolean);
    const synopsis = inputSynopsis.value.trim();
    const spec = inputSpec.value.trim();
    const url = inputUrl.value.trim();

    // 背景描画
    const hasFullPhotoBg = state.layout === 'full' && Boolean(state.bgImage);
    if (hasFullPhotoBg) {
      drawFullUploadedBackground(ctx, w, h, state.bgImage, state.templateKey);
    } else {
      drawTemplateBackground(ctx, w, h, state.templateKey, accent);
      // 2分割モードでも背景画像があればうっすら背景にぼかし演出を追加（高品位化）
      if (state.layout === 'split' && state.bgImage && state.overlayOpacity < 90) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.08, (90 - state.overlayOpacity) / 280);
        if (state.bgBlur > 0) {
          ctx.filter = `blur(${Math.max(8, state.bgBlur * 2)}px)`;
        }
        drawImageCover(ctx, state.bgImage, -30, -30, w + 60, h + 60);
        ctx.restore();
      }
    }

    // 全面背景画像使用時は文字色を明るい白系に自動最適化して可読性を保証
    const useDarkText = !hasFullPhotoBg && tpl.isLight;
    const colorPrimary = useDarkText ? tpl.textPrimary : '#f8fafc';
    const colorSecondary = useDarkText ? tpl.textSecondary : '#e2e8f0';
    const colorMuted = useDarkText ? tpl.textMuted : '#cbd5e1';
    const synopsisPanelFill = hasFullPhotoBg
      ? 'rgba(7, 11, 22, 0.56)'
      : tpl.panelBg;

    // 外枠フレーム装飾
    drawTemplateFrame(ctx, w, h, state.templateKey, accent);

    // バッジ一覧作成
    const badges = [];
    if (status) badges.push({ label: status, isPrimary: true });
    genres.forEach((g) => badges.push({ label: `# ${g}`, isPrimary: false }));

    const isPortrait = state.sizeKey === '4x5';
    const isSquare = state.sizeKey === '1x1';
    const outerPad = Math.round(Math.min(w, h) * 0.068);
    const scaleFactor = isPortrait ? 1.1 : isSquare ? 1.0 : 0.96;
    const titleUserScale = state.titleScale / 100;

    // フッター帯の高さ確保（スペック＋URL＋クレジット）
    const footerReserve = (spec ? 54 : 0) + (state.showUrl && url ? 34 : 0) + (state.showCredit ? 24 : 10) + 18;
    const contentTop = outerPad + 10;
    const contentBottom = h - outerPad - footerReserve;

    // =========================================================
    // レイアウト計算＆コンテンツ描画
    // =========================================================
    let textX = outerPad + 12;
    let textW = w - (outerPad + 12) * 2;
    let cursorY = contentTop;

    if (state.layout === 'split') {
      if (isPortrait) {
        // 4:5縦長の2分割：上段左に表紙画像＋上段右にタイトル＆メタ、下段全幅にあらすじ
        const coverW = 360;
        const coverH = 510;
        const coverX = outerPad + 10;
        const coverY = contentTop + 8;

        drawCoverPanel(ctx, coverX, coverY, coverW, coverH, accent, tpl, fontFamily, title, author);

        const rightX = coverX + coverW + 38;
        const rightW = w - outerPad - 10 - rightX;
        let ry = coverY + 6;

        if (badges.length > 0) {
          ry = drawBadgesRow(ctx, badges, rightX, ry, rightW, accent, useDarkText, fontFamily, 0.98) + 28;
        }

        // タイトル
        const titleFit = fitTitleLines(ctx, title, rightW, 50 * titleUserScale, 28, 4, fontFamily);
        ctx.fillStyle = colorPrimary;
        ctx.font = `900 ${titleFit.size}px ${fontFamily}`;
        ctx.textBaseline = 'top';
        titleFit.lines.forEach((line) => {
          ctx.fillText(line, rightX, ry);
          ry += titleFit.size * 1.32;
        });

        // キャッチコピー
        if (subtitle) {
          ry += 10;
          ctx.fillStyle = useDarkText ? accent : colorSecondary;
          ctx.font = `600 22px ${fontFamily}`;
          const subLines = wrapJapaneseText(ctx, subtitle, rightW, 3);
          subLines.forEach((line) => {
            ctx.fillText(line, rightX, ry);
            ry += 32;
          });
        }

        // 著者名
        if (author) {
          ry += 16;
          ctx.fillStyle = colorMuted;
          ctx.font = `600 22px ${fontFamily}`;
          ctx.fillText(author, rightX, ry);
        }

        // あらすじは表紙＋右ヘッダーの下に全幅配置
        cursorY = Math.max(coverY + coverH, ry + 34) + 34;
        textX = outerPad + 10;
        textW = w - (outerPad + 10) * 2;
      } else {
        // 16:9 / 1:1の2分割：左に表紙画像、右に全紹介テキスト
        const coverW = isSquare ? 340 : 330;
        const coverH = isSquare ? 500 : Math.min(480, h - outerPad * 2 - 24);
        const coverX = outerPad + 10;
        const coverY = Math.round((h - coverH) / 2);

        drawCoverPanel(ctx, coverX, coverY, coverW, coverH, accent, tpl, fontFamily, title, author);

        textX = coverX + coverW + 38;
        textW = w - outerPad - 14 - textX;
        cursorY = contentTop + (isSquare ? 14 : 0);
      }
    }

    // 4:5のsplit以外ではここでヘッダー群（バッジ・タイトル・コピー・著者）を描画
    if (!(state.layout === 'split' && isPortrait)) {
      if (badges.length > 0) {
        cursorY = drawBadgesRow(ctx, badges, textX, cursorY, textW, accent, useDarkText, fontFamily, scaleFactor * 0.94) + (isPortrait ? 30 : 22);
      }

      // タイトル描画（文字数に応じて自動縮小＆折り返し）
      const baseTitleSize = (isPortrait ? 60 : isSquare ? 52 : state.layout === 'split' ? 42 : 50) * titleUserScale;
      const minTitleSize = isPortrait ? 32 : 24;
      const maxTitleLines = isPortrait ? 3 : state.layout === 'split' ? 3 : 2;
      const titleFit = fitTitleLines(ctx, title, textW, baseTitleSize, minTitleSize, maxTitleLines, fontFamily);

      ctx.save();
      if (!useDarkText) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 3;
      }
      ctx.fillStyle = colorPrimary;
      ctx.font = `900 ${titleFit.size}px ${fontFamily}`;
      ctx.textBaseline = 'top';
      titleFit.lines.forEach((line) => {
        ctx.fillText(line, textX, cursorY);
        cursorY += titleFit.size * 1.3;
      });
      ctx.restore();

      // キャッチコピー
      if (subtitle) {
        cursorY += isPortrait ? 12 : 6;
        const subSize = isPortrait ? 26 : state.layout === 'split' ? 19 : 22;
        ctx.fillStyle = useDarkText ? accent : '#e0f2fe';
        ctx.font = `600 ${subSize}px ${fontFamily}`;
        ctx.textBaseline = 'top';
        const subLines = wrapJapaneseText(ctx, subtitle, textW, 2);
        subLines.forEach((line) => {
          ctx.fillText(line, textX, cursorY);
          cursorY += subSize * 1.42;
        });
      }

      // 著者名＋区切りライン
      cursorY += isPortrait ? 14 : 8;
      if (author) {
        const authSize = isPortrait ? 24 : 19;
        ctx.fillStyle = colorMuted;
        ctx.font = `600 ${authSize}px ${fontFamily}`;
        ctx.textBaseline = 'top';
        ctx.fillText(author, textX, cursorY);
        cursorY += authSize + 14;
      } else {
        cursorY += 6;
      }

      // アクセントの区切りライン
      ctx.fillStyle = hexToRgba(accent, 0.78);
      ctx.fillRect(textX, cursorY, Math.min(140, textW * 0.25), 3);
      ctx.fillStyle = hexToRgba(accent, 0.22);
      ctx.fillRect(textX + Math.min(140, textW * 0.25) + 8, cursorY + 1, textW - Math.min(140, textW * 0.25) - 8, 1);
      cursorY += isPortrait ? 28 : 18;
    }

    // =========================================================
    // あらすじ・見どころ紹介文ボックス描画
    // =========================================================
    const availHeight = contentBottom - cursorY;
    if (synopsis && availHeight >= 68) {
      const boxPadX = isPortrait ? 28 : 22;
      const boxPadY = isPortrait ? 24 : 18;
      const synFontSize = isPortrait ? 24 : isSquare ? 21 : state.layout === 'split' ? 18 : 20;
      const synLineHeight = Math.round(synFontSize * 1.65);

      ctx.font = `500 ${synFontSize}px ${fontFamily}`;
      const maxSynLines = Math.max(2, Math.floor((availHeight - boxPadY * 2) / synLineHeight));
      const synLines = wrapJapaneseText(ctx, synopsis, textW - boxPadX * 2, maxSynLines);
      const boxH = Math.min(availHeight, synLines.length * synLineHeight + boxPadY * 2);

      // あらすじ背景パネル
      ctx.save();
      roundedRectPath(ctx, textX, cursorY, textW, boxH, 12);
      ctx.fillStyle = synopsisPanelFill;
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.32);
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 左端にアクセントの縦ライン
      roundedRectPath(ctx, textX, cursorY, 5, boxH, 3);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();

      // あらすじテキスト本体
      ctx.fillStyle = colorSecondary;
      ctx.font = `500 ${synFontSize}px ${fontFamily}`;
      ctx.textBaseline = 'top';
      let sy = cursorY + boxPadY;
      synLines.forEach((line) => {
        ctx.fillText(line, textX + boxPadX, sy);
        sy += synLineHeight;
      });
    }

    // =========================================================
    // フッター帯（文字数・話数スペック / 作品URL / クレジット）
    // =========================================================
    const footerX = state.layout === 'split' && !isPortrait ? textX : outerPad + 12;
    const footerW = state.layout === 'split' && !isPortrait ? textW : w - (outerPad + 12) * 2;
    let fy = h - outerPad - 8;

    // クレジット表記（最下部右寄せ）
    if (state.showCredit) {
      ctx.save();
      ctx.font = '500 13px "Inter", "Noto Sans JP", sans-serif';
      ctx.fillStyle = useDarkText ? 'rgba(51, 65, 85, 0.65)' : 'rgba(203, 213, 225, 0.58)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText("Generated by Anonymous Writer's Lab", w - outerPad - 12, fy);
      ctx.restore();
    }

    // 作品URLテキスト（最下部左寄せ）
    if (state.showUrl && url) {
      ctx.save();
      const urlSize = isPortrait ? 18 : 14;
      ctx.font = `500 ${urlSize}px "Inter", monospace`;
      ctx.fillStyle = colorMuted;
      ctx.textBaseline = 'bottom';
      const maxUrlW = state.showCredit ? footerW - 260 : footerW;
      const urlLines = wrapJapaneseText(ctx, `URL: ${url}`, Math.max(180, maxUrlW), 1);
      ctx.fillText(urlLines[0] || '', footerX, fy);
      ctx.restore();
      fy -= urlSize + 14;
    } else if (state.showCredit) {
      fy -= 24;
    }

    // 文字数・話数スペックアピールバー
    if (spec) {
      const specH = isPortrait ? 52 : 42;
      const specY = fy - specH;
      const specFontSize = isPortrait ? 20 : 16;

      ctx.save();
      roundedRectPath(ctx, footerX, specY, footerW, specH, 10);
      ctx.fillStyle = hexToRgba(accent, useDarkText ? 0.14 : 0.22);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = colorPrimary;
      ctx.font = `700 ${specFontSize}px ${fontFamily}`;
      ctx.textBaseline = 'middle';
      const specText = wrapJapaneseText(ctx, `✦ ${spec}`, footerW - 32, 1)[0] || '';
      ctx.fillText(specText, footerX + 16, specY + specH / 2 + 1);
      ctx.restore();
    }

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }

  // 再描画リクエストをフレーム単位で最適化
  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      renderCard();
    });
  }

  // =========================================================
  // X（旧Twitter）投稿用テキスト自動生成＆文字数換算
  // =========================================================
  function buildSiteHashtags(statusText, urlText) {
    const tags = [];
    const combined = `${statusText} ${urlText}`;
    if (combined.includes('カクヨム') || combined.includes('kakuyomu.jp')) {
      tags.push('#カクヨム');
    }
    if (combined.includes('なろう') || combined.includes('syosetu.com')) {
      tags.push('#小説家になろう');
    }
    if (combined.includes('ノベルアップ') || combined.includes('novelup.plus')) {
      tags.push('#ノベルアッププラス');
    }
    if (combined.includes('アルファポリス') || combined.includes('alphapolis.co.jp')) {
      tags.push('#アルファポリス');
    }
    if (combined.includes('自主企画')) {
      tags.push('#自主企画');
    }
    tags.push('#Web小説', '#小説好きと繋がりたい');
    return Array.from(new Set(tags));
  }

  function generateXPostText() {
    const title = inputTitle.value.trim();
    const subtitle = inputSubtitle.value.trim();
    const status = inputStatus.value.trim();
    const genres = inputGenres.map((el) => el.value.trim()).filter(Boolean);
    const spec = inputSpec.value.trim();
    const url = inputUrl.value.trim();

    const parts = [];
    const head = status ? `【${status}】` : '【作品紹介】';
    if (title) {
      parts.push(`${head}『${title}』`);
    } else {
      parts.push(head);
    }

    if (subtitle) {
      parts.push(subtitle);
    }

    if (spec) {
      parts.push(`📖 ${spec}`);
    }

    if (url) {
      parts.push(`▼作品ページはこちら\n${url}`);
    }

    const siteTags = buildSiteHashtags(status, url);
    const genreTags = genres.map((g) => `#${g.replace(/[\s#＃]/g, '')}`).filter((t) => t.length > 1);
    const allTags = Array.from(new Set([...siteTags, ...genreTags])).slice(0, 6);
    if (allTags.length > 0) {
      parts.push(allTags.join(' '));
    }

    return parts.join('\n\n');
  }

  // Xの文字数仕様に準拠した換算（全角1文字・半角0.5文字・URLは11.5文字換算）
  function countXWeightedLength(text) {
    if (!text) return 0;
    const urlRe = /https?:\/\/\S+/g;
    let totalHalfUnits = 0;
    const withoutUrls = text.replace(urlRe, () => {
      totalHalfUnits += 23; // Xのt.co短縮URL固定カウント(23/280)
      return '';
    });

    for (const ch of Array.from(withoutUrls)) {
      const code = ch.codePointAt(0);
      // ASCII領域は0.5文字(1単位)、日本語・絵文字等は1文字(2単位)
      totalHalfUnits += code <= 0x007f ? 1 : 2;
    }

    return Math.ceil(totalHalfUnits / 2);
  }

  function updateXPostCounterAndLink() {
    const text = xPostOutput.value;
    const count = countXWeightedLength(text);
    xCharCounter.textContent = `${count} / 140文字`;
    xCharCounter.classList.toggle('is-over', count > 140);
    btnOpenX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  }

  function syncXPost(force = false) {
    if (force || !state.xPostEditedManually) {
      xPostOutput.value = generateXPostText();
      state.xPostEditedManually = false;
    }
    updateXPostCounterAndLink();
  }

  // ジャンルチップの選択状態表示を同期
  function syncGenrePresetChips() {
    const activeSet = new Set(inputGenres.map((el) => el.value.trim()).filter(Boolean));
    genrePresetBtns.forEach((btn) => {
      btn.classList.toggle('is-used', activeSet.has(btn.dataset.genre));
    });
  }

  // サンプルデータ投入
  function applySampleData(notify = false) {
    inputTitle.value = SAMPLE_DATA.title;
    inputSubtitle.value = SAMPLE_DATA.subtitle;
    inputAuthor.value = SAMPLE_DATA.author;
    inputStatus.value = SAMPLE_DATA.status;
    selectStatusPreset.value = SAMPLE_DATA.status;
    inputGenres.forEach((el, idx) => {
      el.value = SAMPLE_DATA.genres[idx] || '';
    });
    inputSynopsis.value = SAMPLE_DATA.synopsis;
    inputSpec.value = SAMPLE_DATA.spec;
    inputUrl.value = SAMPLE_DATA.url;

    syncGenrePresetChips();
    syncXPost(true);
    scheduleRender();

    if (notify) {
      showToast('サンプル作品データを復元しました');
    }
  }

  // 高画質PNGダウンロード（novel_card_YYYYMMDD.png）
  function downloadPng() {
    renderCard();
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const filename = `novel_card_${yyyy}${mm}${dd}.png`;

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`${filename} を保存しました！`);
    } catch (err) {
      console.error('[AWL Card] PNG保存エラー:', err);
      showToast('画像の保存に失敗しました。別のブラウザでお試しください');
    }
  }

  // =========================================================
  // イベントリスナー登録
  // =========================================================

  // 左ペインのタブ切り替え
  editorTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.editorTab;
      editorTabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      tabPaneText.classList.toggle('is-hidden', target !== 'text');
      tabPaneDesign.classList.toggle('is-hidden', target !== 'design');
    });
  });

  // テキスト系入力のリアルタイム反映
  [
    inputTitle,
    inputSubtitle,
    inputAuthor,
    inputStatus,
    ...inputGenres,
    inputSynopsis,
    inputSpec,
    inputUrl
  ].forEach((el) => {
    el.addEventListener('input', () => {
      syncGenrePresetChips();
      syncXPost(false);
      scheduleRender();
    });
  });

  // ステータスプリセット選択
  selectStatusPreset.addEventListener('change', () => {
    if (selectStatusPreset.value) {
      inputStatus.value = selectStatusPreset.value;
      syncXPost(false);
      scheduleRender();
    }
  });

  // ジャンルチップのワンクリック追加／解除
  genrePresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const genre = btn.dataset.genre;
      const existingInput = inputGenres.find((el) => el.value.trim() === genre);
      if (existingInput) {
        existingInput.value = '';
      } else {
        const emptyInput = inputGenres.find((el) => !el.value.trim());
        if (emptyInput) {
          emptyInput.value = genre;
        } else {
          inputGenres[2].value = genre;
        }
      }
      syncGenrePresetChips();
      syncXPost(false);
      scheduleRender();
    });
  });

  // チェックボックス設定
  optShowUrl.addEventListener('change', () => {
    state.showUrl = optShowUrl.checked;
    scheduleRender();
  });

  optShowCredit.addEventListener('change', () => {
    state.showCredit = optShowCredit.checked;
    scheduleRender();
  });

  // サイズ切り替え（16:9 / 4:5 / 1:1）
  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sizeKey = btn.dataset.size;
      sizeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      canvasResBadge.textContent = SIZES[state.sizeKey].label;
      scheduleRender();
    });
  });

  // デザインテンプレート切り替え（6種）
  templateBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.template;
      state.templateKey = key;
      state.accentColor = TEMPLATES[key].defaultAccent;
      inputAccentColor.value = state.accentColor;
      accentHex.textContent = state.accentColor.toUpperCase();

      templateBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      scheduleRender();
    });
  });

  // レイアウトモード切り替え（全面背景 / 2分割）
  layoutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.layout = btn.dataset.layout;
      layoutBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      scheduleRender();
    });
  });

  // フォント切り替え（明朝 / ゴシック）
  fontBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.fontKey = btn.dataset.font;
      fontBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      scheduleRender();
    });
  });

  // スライダー系コントロール
  rangeOverlay.addEventListener('input', () => {
    state.overlayOpacity = Number(rangeOverlay.value);
    valOverlay.textContent = `${state.overlayOpacity}%`;
    scheduleRender();
  });

  rangeBlur.addEventListener('input', () => {
    state.bgBlur = Number(rangeBlur.value);
    valBlur.textContent = `${state.bgBlur}px`;
    scheduleRender();
  });

  rangeTitleScale.addEventListener('input', () => {
    state.titleScale = Number(rangeTitleScale.value);
    valTitleScale.textContent = `${state.titleScale}%`;
    scheduleRender();
  });

  // アクセントカラー変更＆リセット
  inputAccentColor.addEventListener('input', () => {
    state.accentColor = inputAccentColor.value;
    accentHex.textContent = state.accentColor.toUpperCase();
    scheduleRender();
  });

  btnResetColor.addEventListener('click', () => {
    state.accentColor = TEMPLATES[state.templateKey].defaultAccent;
    inputAccentColor.value = state.accentColor;
    accentHex.textContent = state.accentColor.toUpperCase();
    scheduleRender();
    showToast('テンプレート標準カラーに戻しました');
  });

  // 背景／表紙画像のアップロード＆削除
  inputBgFile.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        state.bgImage = img;
        uploadThumb.src = ev.target.result;
        uploadFilename.textContent = file.name;
        uploadPreviewRow.classList.remove('is-hidden');
        scheduleRender();
        showToast('画像を読み込みました！');
      };
      img.onerror = () => {
        showToast('画像の読み込みに失敗しました');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  btnRemoveBg.addEventListener('click', () => {
    state.bgImage = null;
    inputBgFile.value = '';
    uploadThumb.src = '';
    uploadFilename.textContent = '';
    uploadPreviewRow.classList.add('is-hidden');
    scheduleRender();
    showToast('背景画像を削除しました');
  });

  // サンプル復元 & 全クリア
  btnSample.addEventListener('click', () => applySampleData(true));

  btnClear.addEventListener('click', () => {
    inputTitle.value = '';
    inputSubtitle.value = '';
    inputAuthor.value = '';
    inputStatus.value = '';
    selectStatusPreset.value = '';
    inputGenres.forEach((el) => { el.value = ''; });
    inputSynopsis.value = '';
    inputSpec.value = '';
    inputUrl.value = '';

    syncGenrePresetChips();
    syncXPost(true);
    scheduleRender();
    inputTitle.focus();
    showToast('すべてのテキスト入力をクリアしました');
  });

  // PNGダウンロード
  btnDownload.addEventListener('click', downloadPng);

  // X投稿テキスト編集・コピー・再生成
  xPostOutput.addEventListener('input', () => {
    state.xPostEditedManually = true;
    updateXPostCounterAndLink();
  });

  btnRegenPost.addEventListener('click', () => {
    syncXPost(true);
    showToast('現在の入力内容からポスト文を再生成しました');
  });

  btnCopyPost.addEventListener('click', async () => {
    const text = xPostOutput.value;
    if (!text) {
      showToast('コピーするポスト文がありません');
      return;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        xPostOutput.focus();
        xPostOutput.select();
        document.execCommand('copy');
      }
      showToast('X投稿用テキストをコピーしました！');
    } catch (_) {
      showToast('コピーに失敗しました。手動で選択してコピーしてください');
    }
  });

  // =========================================================
  // 初期化（サンプル投入＋Webフォント読み込み後に再描画）
  // =========================================================
  applySampleData(false);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      scheduleRender();
    });
  }
  window.addEventListener('load', scheduleRender, { once: true });
})();