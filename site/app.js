/* Firmware picker / flasher for CRKBD and BM40.
 * Works on GitHub Pages (HTTPS). Requires a Chromium-based desktop browser
 * (Chrome, Edge, Brave, Opera, Vivaldi...) for WebUSB / WebSerial.
 */

const REPO = 'jarierca/custom_keyboards';
const RELEASE_API_URLS = [
  `https://api.github.com/repos/${REPO}/releases/latest`,
  `https://api.github.com/repos/${REPO}/releases/tags/latest`,
];

const BOARDS = {
  crkbd: {
    id: 'crkbd',
    short: 'CRKBD',
    nameKey: 'board.crkbd.name',
    subtitleKey: 'board.crkbd.subtitle',
    target: 'crkbd/rev1',
    prefix: 'crkbd_rev1',
    bootloader: 'caterina',
    flashLabelKey: 'board.crkbd.flash',
    antiafkLabelKey: 'feature.antiafk.label',
    antiafkHintKey: 'board.crkbd.antiafkHint',
    noteKeys: ['board.crkbd.note1', 'board.crkbd.note2', 'board.crkbd.note3'],
  },
  bm40: {
    id: 'bm40',
    short: 'BM40',
    nameKey: 'board.bm40.name',
    subtitleKey: 'board.bm40.subtitle',
    target: 'kprepublic/bm40hsrgb/rev2',
    prefix: 'kprepublic_bm40hsrgb_rev2',
    bootloader: 'atmel-dfu',
    flashLabelKey: 'board.bm40.flash',
    antiafkLabelKey: 'feature.antiafk.label',
    antiafkHintKey: 'board.bm40.antiafkHint',
    noteKeys: ['board.bm40.note1', 'board.bm40.note2', 'board.bm40.note3'],
  },
};

const FLASH_MAX = 28672;
const FIRMWARE_SIZES = {
  crkbd: {
    jarierca: 21810,
    jarierca_antiafk: 22018,
    jarierca_antiafk_via: 24348,
    jarierca_mouse: 23204,
    jarierca_mouse_antiafk: 23414,
    jarierca_mouse_antiafk_via: 25726,
    jarierca_mouse_via: 25500,
    jarierca_multilang: 22114,
    jarierca_multilang_antiafk: 22364,
    jarierca_multilang_antiafk_via: 24732,
    jarierca_multilang_mouse: 23516,
    jarierca_multilang_mouse_antiafk: 23758,
    jarierca_multilang_mouse_antiafk_via: 26096,
    jarierca_multilang_mouse_via: 25854,
    jarierca_multilang_via: 24488,
    jarierca_via: 24138,
  },
  bm40: {
    jarierca: 22424,
    jarierca_antiafk: 22690,
    jarierca_antiafk_via: 25298,
    jarierca_mouse: 23808,
    jarierca_mouse_antiafk: 24084,
    jarierca_mouse_antiafk_via: 26612,
    jarierca_mouse_via: 26400,
    jarierca_multilang: 22600,
    jarierca_multilang_antiafk: 22868,
    jarierca_multilang_antiafk_via: 25538,
    jarierca_multilang_mouse: 23984,
    jarierca_multilang_mouse_antiafk: 24264,
    jarierca_multilang_mouse_antiafk_via: 26852,
    jarierca_multilang_mouse_via: 26600,
    jarierca_multilang_via: 25246,
    jarierca_via: 25044,
  },
};

const FEATURE_DEFS = [
  { id: 'multilang', labelKey: 'feature.multilang.label', hintKey: 'feature.multilang.hint' },
  { id: 'mouse', labelKey: 'feature.mouse.label', hintKey: 'feature.mouse.hint' },
  { id: 'antiafk', labelKey: 'feature.antiafk.label', hintKey: 'feature.antiafk.hint' },
  { id: 'via', labelKey: 'feature.via.label', hintKey: 'feature.via.hint' },
];

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem('jarierca_lang');
    if (saved === 'es' || saved === 'en') return saved;
  } catch (_) { /* localStorage unavailable */ }
  const browser = (typeof navigator !== 'undefined' && ((navigator.languages && navigator.languages[0]) || navigator.language)) || 'es';
  return String(browser).toLowerCase().startsWith('es') ? 'es' : 'en';
}

const I18N = (typeof window !== 'undefined' && window.I18N) ? window.I18N : { es: {}, en: {} };

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('jarierca_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (_) { /* localStorage unavailable */ }
  return 'light';
}

const state = {
  lang: getInitialLanguage(),
  theme: getInitialTheme(),
  boardId: 'crkbd',
  features: { multilang: false, mouse: false, antiafk: false, via: false },
  release: { status: 'loading', assets: new Map(), error: null },
  localHexText: null,
  localFileName: '',
  busy: false,
  layer: 'base',
  view: 'map',
};

const tester = {
  downByLayer: new Map(),
  downByCode: new Map(),
  seenByLayer: new Map(),
  last: null,
};

function testerLayerKey(layerId = state.layer) {
  return `${state.boardId}:${layerId}`;
}

function testerLayerSet(map, layerId) {
  const key = testerLayerKey(layerId);
  if (!map.has(key)) map.set(key, new Set());
  return map.get(key);
}

const $ = (id) => document.getElementById(id);

function t(key, vars = {}) {
  const dict = I18N[state.lang] || {};
  const fallback = I18N.es || {};
  let value = dict[key];
  if (value == null) value = fallback[key];
  if (value == null) value = key;
  return String(value).replace(/\{(\w+)\}/g, (_, name) => (vars[name] != null ? vars[name] : `{${name}}`));
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang;
  document.title = t('meta.title');
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', t('meta.description'));
  for (const node of document.querySelectorAll('[data-i18n]')) {
    node.textContent = t(node.dataset.i18n);
  }
  for (const node of document.querySelectorAll('[data-i18n-html]')) {
    node.innerHTML = t(node.dataset.i18nHtml);
  }
  for (const node of document.querySelectorAll('[data-i18n-aria-label]')) {
    node.setAttribute('aria-label', t(node.dataset.i18nAriaLabel));
  }
  for (const node of document.querySelectorAll('[data-i18n-title]')) {
    node.setAttribute('title', t(node.dataset.i18nTitle));
  }
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.setAttribute('aria-pressed', button.dataset.lang === state.lang ? 'true' : 'false');
  }
}

function setLanguage(lang, persist = true) {
  if (lang !== 'es' && lang !== 'en') return;
  state.lang = lang;
  if (persist) {
    try { localStorage.setItem('jarierca_lang', lang); } catch (_) { /* ignore */ }
  }
  applyStaticTranslations();
  renderBoards();
  renderFeatures();
  updateBuildView();
}

function applyTheme(theme, persist = true) {
  if (theme !== 'light' && theme !== 'dark') return;
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
  if (persist) {
    try { localStorage.setItem('jarierca_theme', theme); } catch (_) { /* ignore */ }
  }
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    button.setAttribute('aria-pressed', button.dataset.themeChoice === theme ? 'true' : 'false');
  }
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function currentBoard() {
  return BOARDS[state.boardId];
}

function keymapNameFor(features) {
  let name = 'jarierca';
  if (features.multilang) name += '_multilang';
  if (features.mouse) name += '_mouse';
  if (features.antiafk) name += '_antiafk';
  if (features.via) name += '_via';
  return name;
}

function currentKeymap() {
  return keymapNameFor(state.features);
}

function formatBytes(bytes) {
  return String(Math.round(bytes)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatPercent(percent) {
  return new Intl.NumberFormat(state.lang === 'es' ? 'es-ES' : 'en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(percent);
}

function currentFileName() {
  return `${currentBoard().prefix}_${currentKeymap()}.hex`;
}

function directReleaseUrl(filename) {
  return `https://github.com/${REPO}/releases/download/latest/${filename}`;
}

function localFirmwareUrl(filename) {
  const base = new URL('firmware/', document.baseURI);
  return new URL(filename, base).href;
}

function assetFor(filename) {
  return state.release.assets.get(filename) || null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function setProgress(percent) {
  const value = Math.max(0, Math.min(100, percent));
  $('progressBar').style.width = `${value}%`;
}

function setStatus(message, kind = '') {
  const node = $('statusMessage');
  node.textContent = message;
  node.className = `status ${kind}`.trim();
}

function log(message) {
  const node = $('log');
  const stamp = new Date().toLocaleTimeString();
  node.textContent += `[${stamp}] ${message}\n`;
  node.scrollTop = node.scrollHeight;
}

function clearLog() {
  $('log').textContent = '';
}

function renderBoards() {
  const container = $('boards');
  container.replaceChildren();
  for (const board of Object.values(BOARDS)) {
    const button = el('button', {
      type: 'button',
      class: 'board-card',
      role: 'radio',
      'aria-checked': board.id === state.boardId ? 'true' : 'false',
      onclick: () => {
        state.boardId = board.id;
        state.layer = 'base';
        clearTester();
        state.localHexText = null;
        state.localFileName = '';
        $('localFile').value = '';
        renderBoards();
        renderFeatures();
        updateBuildView();
      },
    }, [
      el('span', { class: 'board-index', text: board.id === 'crkbd' ? 'A' : 'B' }),
      el('span', { class: 'board-copy' }, [
        el('strong', { text: t(board.nameKey) }),
        el('span', { class: 'board-sub', text: t(board.subtitleKey) }),
      ]),
      el('span', { class: 'board-marker' }),
    ]);
    container.append(button);
  }
}

function renderFeatures() {
  const board = currentBoard();
  const container = $('features');
  container.replaceChildren();
  for (const feature of FEATURE_DEFS) {
    const label = t(feature.labelKey);
    const hint = feature.id === 'antiafk' ? t(board.antiafkHintKey) : t(feature.hintKey);
    const input = el('input', {
      type: 'checkbox',
      checked: state.features[feature.id],
      onchange: (event) => {
        state.features[feature.id] = event.target.checked;
        updateBuildView();
      },
    });
    const wrapper = el('label', { class: 'feature' }, [
      input,
      el('span', {}, [
        el('strong', { text: label }),
        el('small', { text: hint }),
        el('small', { class: 'feature-cost', 'data-feature-cost': feature.id }),
      ]),
    ]);
    container.append(wrapper);
  }
}

function updateBuildView() {
  const board = currentBoard();
  const keymap = currentKeymap();
  const filename = currentFileName();

  document.body.dataset.board = state.boardId;
  document.body.classList.toggle('antiafk-on', state.features.antiafk);

  $('buildName').textContent = keymap;
  $('fileName').textContent = filename;
  $('targetName').textContent = board.target;

  const notes = $('boardNotes');
  notes.replaceChildren(...board.noteKeys.map((key) => el('li', { text: t(key) })));

  const download = $('downloadLink');
  const asset = assetFor(filename);
  download.href = localFirmwareUrl(filename);
  download.setAttribute('download', filename);
  download.classList.remove('disabled');

  const flashButton = $('flashButton');
  flashButton.textContent = t(board.flashLabelKey);
  flashButton.disabled = state.busy;

  const releaseNode = $('releaseStatus');
  if (state.release.status === 'loading') {
    releaseNode.textContent = t('release.loading');
    releaseNode.className = 'release-status';
  } else if (state.release.status === 'ok') {
    const assetFound = Boolean(asset);
    const releaseName = state.release.tag || 'latest';
    const published = state.release.publishedAt ? new Date(state.release.publishedAt).toLocaleString(state.lang === 'es' ? 'es-ES' : 'en-US') : '';
    releaseNode.textContent = assetFound
      ? t('release.ok', { tag: releaseName, date: published ? t('release.okDate', { date: published }) : '' })
      : t('release.missing', { tag: releaseName, filename });
    releaseNode.className = `release-status ${assetFound ? 'ok' : 'warn'}`;
  } else {
    releaseNode.textContent = t('release.error', { error: state.release.error });
    releaseNode.className = 'release-status warn';
  }

  const used = FIRMWARE_SIZES[state.boardId][keymap];
  $('flashUsage').textContent = `${formatBytes(used)} / ${formatBytes(FLASH_MAX)} B`;
  $('flashPercent').textContent = `· ${formatPercent((used / FLASH_MAX) * 100)} %`;

  for (const feature of FEATURE_DEFS) {
    const withFeature = { ...state.features, [feature.id]: true };
    const withoutFeature = { ...state.features, [feature.id]: false };
    const sizes = FIRMWARE_SIZES[state.boardId];
    const delta = sizes[keymapNameFor(withFeature)] - sizes[keymapNameFor(withoutFeature)];
    const sign = delta > 0 ? '+' : '';
    const node = document.querySelector(`[data-feature-cost="${feature.id}"]`);
    if (node) {
      node.textContent = t('feature.cost', {
        percent: `${sign}${formatPercent((delta / FLASH_MAX) * 100)}`,
        bytes: `${sign}${formatBytes(delta)}`,
      });
    }
  }

  updateLocalFileUi();
  renderPanel();
}

function updateLocalFileUi() {
  const clearButton = $('clearLocalFile');
  clearButton.hidden = !state.localHexText;
}

async function loadRelease() {
  state.release = { status: 'loading', assets: new Map(), error: null };
  updateBuildView();
  let lastError = null;
  for (const url of RELEASE_API_URLS) {
    try {
      const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        continue;
      }
      const data = await response.json();
      const assets = new Map();
      for (const asset of data.assets || []) {
        const base = String(asset.name).split('/').pop();
        assets.set(base, asset);
      }
      state.release = {
        status: 'ok',
        assets,
        tag: data.tag_name || 'latest',
        publishedAt: data.published_at || null,
        error: null,
      };
      updateBuildView();
      return;
    } catch (error) {
      lastError = error.message || String(error);
    }
  }
  state.release = { status: 'error', assets: new Map(), error: lastError || 'error desconocido' };
  updateBuildView();
}

/* ---------------------------- Intel HEX parser ---------------------------- */

function parseIntelHex(text) {
  const lines = text.split(/\r?\n/);
  let upper = 0;
  let maxAddr = 0;
  const chunks = [];
  let totalLength = 0;

  const ensureSize = (absEnd) => {
    if (absEnd > maxAddr) maxAddr = absEnd;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line[0] !== ':') throw new Error(t('hex.badStart'));
    if (line.length < 11 || line.length % 2 === 0) throw new Error(t('hex.badLength'));
    const bytes = [];
    for (let i = 1; i < line.length; i += 2) {
      const value = Number.parseInt(line.slice(i, i + 2), 16);
      if (Number.isNaN(value)) throw new Error(t('hex.badChar'));
      bytes.push(value);
    }
    const byteCount = bytes[0];
    if (bytes.length !== byteCount + 5) throw new Error(t('hex.badCount'));
    const checksum = bytes.reduce((sum, value) => (sum + value) & 0xff, 0);
    if (checksum !== 0) throw new Error(t('hex.badChecksum'));

    const address = (bytes[1] << 8) | bytes[2];
    const recordType = bytes[3];
    if (recordType === 0x00) {
      const abs = upper + address;
      const data = bytes.slice(4, 4 + byteCount);
      chunks.push({ addr: abs, data });
      ensureSize(abs + data.length);
    } else if (recordType === 0x01) {
      break;
    } else if (recordType === 0x02) {
      upper = (((bytes[4] << 8) | bytes[5]) << 4) >>> 0;
    } else if (recordType === 0x04) {
      upper = (((bytes[4] << 8) | bytes[5]) << 16) >>> 0;
    }
  }

  if (maxAddr === 0) throw new Error(t('hex.empty'));
  const paddedLength = Math.ceil(maxAddr / 128) * 128;
  if (paddedLength > 0x10000) throw new Error(t('hex.tooBig'));
  const image = new Uint8Array(paddedLength).fill(0xff);
  for (const chunk of chunks) {
    image.set(chunk.data, chunk.addr);
    totalLength = Math.max(totalLength, chunk.addr + chunk.data.length);
  }
  return { image, codeLength: totalLength };
}

async function loadHexPayload() {
  const board = currentBoard();
  const filename = currentFileName();
  if (state.localHexText) {
    log(t('log.usingLocal', { name: state.localFileName }));
    return { text: state.localHexText, filename: state.localFileName };
  }
  const localUrl = localFirmwareUrl(filename);
  const releaseUrl = assetFor(filename)?.browser_download_url || directReleaseUrl(filename);
  log(t('log.downloading', { filename }));
  setStatus(t('status.downloading'));
  let response;
  try {
    response = await fetch(localUrl, { redirect: 'follow' });
  } catch (error) {
    throw new Error(t('err.download', { filename, message: error.message }));
  }
  if (!response.ok) {
    // Same-origin firmware is the normal path; fall back to the release asset if it is missing.
    try {
      const fallback = await fetch(releaseUrl, { redirect: 'follow' });
      if (fallback.ok) response = fallback;
    } catch (_) {
      /* keep the local response status for the error message */
    }
  }
  if (!response.ok) {
    throw new Error(t('err.downloadHttp', { filename, status: response.status }));
  }
  const text = await response.text();
  if (!text.trim().startsWith(':')) {
    throw new Error(t('err.notHex'));
  }
  return { text, filename };
}

/* ------------------------------ WebUSB DFU ------------------------------ */

const DFU = {
  DNLOAD: 0x01,
  GETSTATUS: 0x03,
  CLRSTATUS: 0x04,
  STATE_DFU_IDLE: 2,
  STATE_DFU_DNLOAD_IDLE: 5,
};

async function flashAtmelDfu(hexText, onProgress) {
  if (!('usb' in navigator)) {
    throw new Error(t('err.webUsbUnsupported'));
  }
  const { image, codeLength } = parseIntelHex(hexText);
  log(t('log.hexParsed', { code: codeLength, image: image.length }));

  log(t('log.requestDfu'));
  const device = await navigator.usb.requestDevice({
    filters: [
      { vendorId: 0x03eb, productId: 0x2ff4 },
      { vendorId: 0x03eb, productId: 0x2ffb },
    ],
  });
  log(t('log.device', { manufacturer: device.manufacturerName || '', product: device.productName || '', vendor: device.vendorId.toString(16), productId: device.productId.toString(16) }));

  let interfaceNumber = null;
  let claimed = false;
  try {
    await device.open();
    if (!device.configuration) {
      await device.selectConfiguration(1);
    }
    for (const intf of device.configuration.interfaces) {
      for (const alt of intf.alternates) {
        if (alt.interfaceClass === 0xfe && alt.interfaceSubclass === 0x01) {
          interfaceNumber = intf.interfaceNumber;
          break;
        }
      }
      if (interfaceNumber != null) break;
    }
    if (interfaceNumber == null) throw new Error(t('err.dfuNoInterface'));
    log(t('log.dfuInterface', { iface: interfaceNumber }));

    await device.claimInterface(interfaceNumber);
    claimed = true;
    try {
      await device.selectAlternateInterface(interfaceNumber, 0);
    } catch (_) {
      /* algunos bootloaders no necesitan seleccionar alternate */
    }

    const out = (request, value, data) => {
      const bytes = data == null ? new Uint8Array(0) : data;
      return device.controlTransferOut({
        requestType: 'class',
        recipient: 'interface',
        request,
        value,
        index: interfaceNumber,
      }, bytes);
    };

    const getStatus = async () => {
      const result = await device.controlTransferIn({
        requestType: 'class',
        recipient: 'interface',
        request: DFU.GETSTATUS,
        value: 0,
        index: interfaceNumber,
      }, 6);
      if (result.status !== 'ok') throw new Error(t('err.dfuGetStatus', { status: result.status }));
      const view = result.data;
      return {
        status: view.getUint8(0),
        pollTimeout: view.getUint8(1) | (view.getUint8(2) << 8) | (view.getUint8(3) << 16),
        state: view.getUint8(4),
      };
    };

    const checkStatus = async (label) => {
      let st = await getStatus();
      for (let i = 0; i < 20 && st.pollTimeout > 0 && (st.state === 3 || st.state === 4); i++) {
        await sleep(st.pollTimeout);
        st = await getStatus();
      }
      if (st.status !== 0) {
        try { await out(DFU.CLRSTATUS, 0, null); } catch (_) { /* ignore */ }
        throw new Error(t('err.dfuError', { label, status: st.status, state: st.state }));
      }
      return st;
    };

    // Limpia un posible estado de error anterior.
    try {
      const initial = await getStatus();
      log(t('log.dfuReady', { state: initial.state, status: initial.status }));
      if (initial.state === 10 || initial.status !== 0) {
        await out(DFU.CLRSTATUS, 0, null);
        log(t('log.dfuErrorCleared'));
      }
    } catch (error) {
      log(t('log.dfuInitialWarn', { message: error.message }));
    }

    log(t('log.erasing'));
    setStatus(t('status.erasing'));
    await out(DFU.DNLOAD, 0, new Uint8Array([0x04, 0x00, 0xff]));
    await checkStatus('erase');
    onProgress(5);

    const BLOCK = 1024;
    let blockNum = 1;
    for (let offset = 0; offset < image.length; offset += BLOCK) {
      const length = Math.min(BLOCK, image.length - offset);
      const start = offset;
      const end = offset + length - 1;
      const message = new Uint8Array(32 + length + 16);
      message[0] = 0x01; // program start
      message[1] = 0x00; // flash
      message[2] = (start >> 8) & 0xff;
      message[3] = start & 0xff;
      message[4] = (end >> 8) & 0xff;
      message[5] = end & 0xff;
      message.set(image.subarray(offset, offset + length), 32);
      const footer = 32 + length;
      message[footer + 4] = 16; // DFU suffix size
      message[footer + 5] = 0x44; // D
      message[footer + 6] = 0x46; // F
      message[footer + 7] = 0x55; // U
      message[footer + 8] = 0x01;
      message[footer + 9] = 0x10;
      for (let i = 10; i < 16; i++) message[footer + i] = 0xff;

      await out(DFU.DNLOAD, blockNum++, message);
      await checkStatus(`program @0x${offset.toString(16)}`);
      const percent = 5 + Math.round(((offset + length) / image.length) * 90);
      onProgress(percent);
      log(t('log.written', { done: offset + length, total: image.length }));
    }

    log(t('log.leavingBootloader'));
    try {
      await out(DFU.DNLOAD, blockNum++, new Uint8Array([0x04, 0x03, 0x00]));
      await out(DFU.DNLOAD, blockNum++, new Uint8Array(0));
    } catch (error) {
      log(t('log.appStartWarn', { message: error.message }));
    }
    try { await device.close(); } catch (_) { /* ignore */ }
    onProgress(100);
    log(t('log.dfuDone'));
  } catch (error) {
    if (claimed) {
      try { await device.releaseInterface(interfaceNumber); } catch (_) { /* ignore */ }
    }
    try { if (device.opened) await device.close(); } catch (_) { /* ignore */ }
    throw error;
  }
}

/* --------------------------- WebSerial AVR109 --------------------------- */

async function flashCaterina(hexText, onLog, onProgress) {
  if (!('serial' in navigator)) {
    throw new Error(t('err.webSerialUnsupported'));
  }
  const { image, codeLength } = parseIntelHex(hexText);
  onLog(t('log.hexParsed', { code: codeLength, image: image.length }));

  onLog(t('log.choosePort'));
  const port = await navigator.serial.requestPort();
  await port.open({ baudRate: 115200 });

  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const rxBuffer = [];
  let readError = null;
  let readerDone = false;

  const pump = (async () => {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value && value.length) {
          for (const b of value) rxBuffer.push(b);
        }
      }
    } catch (error) {
      readError = error;
    } finally {
      readerDone = true;
    }
  })();

  const clearRx = () => { rxBuffer.length = 0; };

  const readExact = async (count, timeoutMs = 5000) => {
    const deadline = performance.now() + timeoutMs;
    while (rxBuffer.length < count) {
      if (readError) throw readError;
      if (readerDone) throw new Error(t('err.serialClosed'));
      if (performance.now() > deadline) throw new Error(t('err.serialTimeout', { count }));
      await sleep(5);
    }
    return Uint8Array.from(rxBuffer.splice(0, count));
  };

  const write = async (bytes) => {
    await writer.write(bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes));
  };

  const command = async (bytes, expectCount, timeoutMs = 5000) => {
    await write(bytes);
    return readExact(expectCount, timeoutMs);
  };

  const expectCR = async (bytes, timeoutMs = 5000, label = '') => {
    const result = await command(bytes, 1, timeoutMs);
    if (result[0] !== 0x0d) {
      throw new Error(t('err.unexpectedResponse', { label: label ? ` (${label})` : '', value: result[0].toString(16) }));
    }
  };

  try {
    // Sincronización AVR109: ESC + "S", respuesta de 7 bytes con el identificador.
    let synced = false;
    for (let attempt = 0; attempt < 5 && !synced; attempt++) {
      clearRx();
      await write([0x1b]);
      await sleep(50);
      clearRx();
      await write([0x53]); // 'S'
      try {
        const id = await readExact(7, 800);
        if (id[0] !== 0x3f) {
          onLog(t('log.bootloaderId', { id: Array.from(id).map((c) => String.fromCharCode(c)).join('') }));
          synced = true;
        }
      } catch (_) { /* retry */ }
    }
    if (!synced) {
      throw new Error(t('err.syncFailed'));
    }

    const version = await command([0x56], 2, 1500); // 'V'
    onLog(t('log.version', { version: Array.from(version).map((c) => String.fromCharCode(c)).join('') }));
    const programmer = await command([0x70], 1, 1500); // 'p'
    if (programmer[0] !== 0x53) onLog(t('log.programmerType', { value: programmer[0].toString(16) }));
    const blockInfo = await command([0x62], 3, 1500); // 'b'
    const pageSize = (blockInfo[1] << 8) | blockInfo[2] || 128;
    onLog(t('log.blockSupport', { supported: blockInfo[0] === 0x59 ? t('log.yes') : t('log.no'), size: pageSize }));

    await expectCR([0x54, 0x44], 1500, 'T'); // seleccionar dispositivo
    await expectCR([0x50], 1500, 'P'); // entrar en modo programación

    onLog(t('log.erasing'));
    setStatus(t('status.erasing'));
    await expectCR([0x65], 20000, 'e'); // chip erase
    onProgress(5);

    const block = Math.min(pageSize, 128);
    if (image.length % block !== 0) throw new Error(t('err.pageAlign'));
    for (let offset = 0; offset < image.length; offset += block) {
      const wordAddress = offset >> 1;
      await expectCR([0x41, (wordAddress >> 8) & 0xff, wordAddress & 0xff], 3000, 'A');
      const payload = new Uint8Array(4 + block);
      payload[0] = 0x42; // 'B'
      payload[1] = (block >> 8) & 0xff;
      payload[2] = block & 0xff;
      payload[3] = 0x46; // 'F' flash
      payload.set(image.subarray(offset, offset + block), 4);
      await expectCR(payload, 5000, 'B');
      const percent = 5 + Math.round(((offset + block) / image.length) * 90);
      onProgress(percent);
      if ((offset / block) % 16 === 0 || offset + block >= image.length) {
        onLog(t('log.written', { done: offset + block, total: image.length }));
      }
    }

    onLog('Saliendo del bootloader…');
    try { await expectCR([0x45], 1500, 'E'); } catch (error) { onLog(t('log.exitWarn', { message: error.message })); } // 'E'
    onProgress(100);
    onLog(t('log.avrDone'));
  } finally {
    try { await reader.cancel(); } catch (_) { /* ignore */ }
    try { await writer.close(); } catch (_) { /* ignore */ }
    try { await reader.releaseLock(); } catch (_) { /* ignore */ }
    try { await writer.releaseLock(); } catch (_) { /* ignore */ }
    try { await port.close(); } catch (_) { /* ignore */ }
    await pump.catch(() => {});
  }
}

/* -------------------------------- Flashear -------------------------------- */

async function handleFlash() {
  if (state.busy) return;
  const board = currentBoard();
  const filename = currentFileName();
  state.busy = true;
  updateBuildView();
  clearLog();
  setProgress(0);
  setStatus(t('status.preparing'));

  try {
    const payload = await loadHexPayload();
    log(t('log.target', { target: board.target, keymap: currentKeymap(), file: payload.filename }));
    setProgress(2);
    if (board.bootloader === 'atmel-dfu') {
      await flashAtmelDfu(payload.text, setProgress);
    } else {
      await flashCaterina(payload.text, log, setProgress);
    }
    setStatus(t('status.flashDone'), 'ok');
  } catch (error) {
    log(t('log.error', { message: error.message || String(error) }));
    setStatus(error.message || String(error), 'bad');
  } finally {
    state.busy = false;
    updateBuildView();
  }
}


/* ------------------------------- Keymaps --------------------------------- */

const KEY_LABELS = {
  KC_TAB: 'Tab', KC_BSPC: 'Bksp', KC_ESC: 'Esc', KC_CAPS: 'Caps', KC_ENT: 'Enter',
  KC_SPC: 'Space', KC_LSFT: 'Shift', KC_RSFT: 'Shift', KC_LCTL: 'Ctrl', KC_RCTL: 'Ctrl',
  KC_LGUI: 'GUI', KC_RGUI: 'GUI', KC_LALT: 'Alt', KC_RALT: 'Alt', KC_APP: 'Menu',
  KC_PAUS: 'Pause', KC_PSCR: 'PrtSc', KC_INS: 'Ins', KC_DEL: 'Del', KC_HOME: 'Home',
  KC_END: 'End', KC_PGUP: 'PgUp', KC_PGDN: 'PgDn', KC_LEFT: '←', KC_RGHT: '→',
  KC_UP: '↑', KC_DOWN: '↓', KC_MPRV: 'Prev', KC_MPLY: 'Play', KC_MNXT: 'Next',
  KC_VOLD: 'Vol-', KC_VOLU: 'Vol+', KC_MUTE: 'Mute', KC_NO: '—', XXXXXXX: '—', '_______': '—',
  TL_LOWR: 'Lower', TL_UPPR: 'Raise', 'MO(JR_MOUSE)': 'Mouse', LANG_TOGGLE: 'ESP/ENG',
  ANTIAFK_TOGGLE: 'Anti-AFK', QK_BOOT: 'Boot',
  UG_TOGG: 'RGB', UG_NEXT: 'Mode', UG_HUEU: 'Hue+', UG_HUED: 'Hue-', UG_SATU: 'Sat+',
  UG_SATD: 'Sat-', UG_VALU: 'Val+', UG_VALD: 'Val-', UG_SPDU: 'Spd+', UG_SPDD: 'Spd-',
  'LCTL(KC_C)': 'Copy', 'LCTL(KC_V)': 'Paste', 'ALGR(ES_E)': '€',
  ES_Q: 'Q', ES_W: 'W', ES_E: 'E', ES_R: 'R', ES_T: 'T', ES_Y: 'Y', ES_U: 'U', ES_I: 'I',
  ES_O: 'O', ES_P: 'P', ES_A: 'A', ES_S: 'S', ES_D: 'D', ES_F: 'F', ES_G: 'G', ES_H: 'H',
  ES_J: 'J', ES_K: 'K', ES_L: 'L', ES_Z: 'Z', ES_X: 'X', ES_C: 'C', ES_V: 'V', ES_B: 'B',
  ES_N: 'N', ES_M: 'M', ES_NTIL: 'Ñ', ES_ACUT: '´', ES_DIAE: '¨', ES_EXLM: '!',
  ES_DQUO: '"', ES_HASH: '#', ES_CIRC: '^', ES_ASTR: '*', ES_SLSH: '/', ES_QUES: '?',
  ES_LCBR: '{', ES_RCBR: '}', ES_LPRN: '(', ES_RPRN: ')', ES_LBRC: '[', ES_RBRC: ']',
  ES_LABK: '<', ES_RABK: '>', ES_EQL: '=', ES_SCLN: ';', ES_COLN: ':', ES_UNDS: '_',
  ES_PLUS: '+', ES_MINS: '-', ES_COMM: ',', ES_DOT: '.', ES_GRV: '`', ES_QUOT: "'",
  ES_MORD: 'º', ES_IEXL: '¡', ES_AT: '@', ES_DLR: '$', ES_FORD: 'ª', ES_AMPR: '&',
  ES_PIPE: '|', ES_BSLS: '\\', ES_IQUE: '¿', ES_NOT: '¬', ES_CCED: 'ç', ES_PERC: '%',
  ES_TILD: '~',
  MS_BTN1: 'LMB', MS_BTN2: 'RMB', MS_BTN3: 'MMB', MS_BTN4: 'Btn4', MS_BTN5: 'Btn5',
  MS_BTN6: 'Btn6', MS_BTN7: 'Btn7', MS_WHLU: 'Whl↑', MS_WHLD: 'Whl↓', MS_WHLL: 'Whl←',
  MS_WHLR: 'Whl→', MS_UP: '↑', MS_DOWN: '↓', MS_LEFT: '←', MS_RGHT: '→',
  MS_ACL0: 'Acc0', MS_ACL1: 'Acc1', MS_ACL2: 'Acc2',
};

function prettyKey(code) {
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (/^KC_F\d+$/.test(code)) return code.slice(3);
  return code.replace(/^(KC_|ES_)/, '');
}

function keyClass(code) {
  if (code === 'KC_NO' || code === 'XXXXXXX') return 'none';
  if (code === '_______') return 'trans';
  if (code === 'MO(JR_MOUSE)') return 'mouse';
  if (code === 'TL_LOWR' || code === 'TL_UPPR') return 'layer';
  if (code === 'LANG_TOGGLE' || code === 'ANTIAFK_TOGGLE') return 'toggle';
  if (code === 'QK_BOOT') return 'boot';
  if (code === 'KC_SPC') return 'space-key';
  if (['KC_LSFT', 'KC_RSFT', 'KC_LCTL', 'KC_RCTL', 'KC_LALT', 'KC_RALT', 'KC_LGUI', 'KC_ENT', 'KC_BSPC', 'KC_TAB', 'KC_ESC'].includes(code)) return 'mod';
  if (/^KC_F\d+$/.test(code)) return 'fn';
  return '';
}

function buildCrkbdLayers(mouse) {
  const base = [
    ['KC_TAB', 'ES_Q', 'ES_W', 'ES_E', 'ES_R', 'ES_T', 'ES_Y', 'ES_U', 'ES_I', 'ES_O', 'ES_P', 'KC_BSPC'],
    ['KC_LSFT', 'ES_A', 'ES_S', 'ES_D', 'ES_F', 'ES_G', 'ES_H', 'ES_J', 'ES_K', 'ES_L', 'ES_NTIL', 'ES_ACUT'],
    ['KC_LCTL', 'ES_Z', 'ES_X', 'ES_C', 'ES_V', 'ES_B', 'ES_N', 'ES_M', 'ES_COMM', 'ES_DOT', 'ES_MINS', 'KC_RSFT'],
    ['KC_LGUI', 'TL_LOWR', 'KC_SPC', 'KC_ENT', 'TL_UPPR', 'KC_LALT'],
  ];
  const lower = [
    ['KC_ESC', 'KC_F1', 'KC_F2', 'KC_F3', 'KC_F4', 'KC_APP', 'KC_INS', 'KC_HOME', 'KC_UP', 'KC_END', 'KC_PGUP', 'KC_BSPC'],
    ['KC_LSFT', 'KC_F5', 'KC_F6', 'KC_F7', 'KC_F8', 'KC_PSCR', 'KC_DEL', 'KC_LEFT', 'KC_DOWN', 'KC_RGHT', 'KC_PGDN', 'ES_DIAE'],
    ['KC_LCTL', 'KC_F9', 'KC_F10', 'KC_F11', 'KC_F12', 'KC_NO', 'LCTL(KC_C)', 'LCTL(KC_V)', 'ES_SCLN', 'ES_COLN', 'ES_UNDS', 'KC_RSFT'],
    ['KC_LGUI', '_______', 'KC_SPC', 'KC_ENT', '_______', 'KC_LALT'],
  ];
  const raise = [
    ['KC_CAPS', 'ES_EXLM', 'ES_DQUO', 'ES_HASH', 'ES_CIRC', 'XXXXXXX', 'ES_ASTR', 'ES_7', 'ES_8', 'ES_9', 'ES_MINS', 'KC_BSPC'],
    ['KC_LSFT', 'ES_LCBR', 'ES_RCBR', 'ES_LPRN', 'ES_RPRN', 'ES_QUES', 'ES_SLSH', 'ES_4', 'ES_5', 'ES_6', 'ES_PLUS', 'ES_QUOT'],
    ['KC_LCTL', 'ES_LBRC', 'ES_RBRC', 'ES_LABK', 'ES_RABK', 'ES_EQL', 'ES_0', 'ES_1', 'ES_2', 'ES_3', 'ES_DOT', 'KC_RSFT'],
    ['KC_LGUI', '_______', 'KC_SPC', 'KC_ENT', '_______', 'KC_LALT'],
  ];
  const extend = [
    ['ES_MORD', 'ES_IEXL', 'ES_AT', 'ALGR(ES_E)', 'ES_DLR', 'ES_GRV', 'KC_MPRV', 'KC_MPLY', 'KC_MNXT', 'KC_VOLD', 'KC_VOLU', 'KC_MUTE'],
    ['KC_LSFT', 'ES_FORD', 'ES_AMPR', 'ES_PIPE', 'ES_BSLS', 'ES_IQUE', 'UG_TOGG', 'UG_HUEU', 'UG_SATU', 'UG_VALU', 'UG_SPDU', 'XXXXXXX'],
    ['KC_LCTL', 'XXXXXXX', 'ES_NOT', 'ES_CCED', 'ES_PERC', 'ES_TILD', 'UG_NEXT', 'UG_HUED', 'UG_SATD', 'UG_VALD', 'UG_SPDD', 'QK_BOOT'],
    ['KC_LGUI', '_______', 'KC_SPC', 'KC_ENT', '_______', 'KC_LALT'],
  ];
  const layers = { base, lower, raise, extend };
  if (mouse) {
    layers.mouse = [
      ['KC_ESC', 'MS_BTN6', 'KC_NO', 'KC_NO', 'KC_NO', 'KC_NO', 'MS_WHLU', 'MS_WHLL', 'MS_UP', 'MS_WHLR', 'MS_BTN6', 'KC_NO'],
      ['KC_LSFT', 'MS_BTN5', 'MS_BTN2', 'MS_BTN3', 'MS_BTN1', 'KC_NO', 'MS_WHLD', 'MS_LEFT', 'MS_DOWN', 'MS_RGHT', 'MS_BTN5', 'KC_NO'],
      ['KC_LCTL', 'MS_BTN4', 'MS_ACL2', 'MS_ACL1', 'MS_ACL0', 'KC_NO', 'MS_BTN7', 'MS_BTN1', 'MS_BTN3', 'MS_BTN2', 'MS_BTN4', 'KC_RSFT'],
      ['KC_LGUI', '_______', 'KC_SPC', 'KC_ENT', '_______', 'KC_LALT'],
    ];
  }
  return layers;
}

function buildBm40Layers(mouse) {
  const base = [
    ['KC_TAB', 'ES_Q', 'ES_W', 'ES_E', 'ES_R', 'ES_T', 'ES_Y', 'ES_U', 'ES_I', 'ES_O', 'ES_P', 'KC_BSPC'],
    ['KC_LSFT', 'ES_A', 'ES_S', 'ES_D', 'ES_F', 'ES_G', 'ES_H', 'ES_J', 'ES_K', 'ES_L', 'ES_NTIL', 'ES_ACUT'],
    ['KC_LCTL', 'ES_Z', 'ES_X', 'ES_C', 'ES_V', 'ES_B', 'ES_N', 'ES_M', 'ES_COMM', 'ES_DOT', 'ES_MINS', 'KC_RCTL'],
    ['KC_NO', mouse ? 'MO(JR_MOUSE)' : 'KC_NO', 'KC_LGUI', 'KC_LALT', 'TL_LOWR', 'KC_SPC', 'TL_UPPR', 'KC_ENT', 'KC_RALT', 'KC_RCTL', 'KC_NO'],
  ];
  const lowerBottom = ['KC_NO', '_______', 'KC_LGUI', 'KC_LALT', '_______', 'KC_SPC', '_______', 'KC_ENT', 'KC_RALT', 'KC_RCTL', 'KC_NO'];
  const lower = [
    ['KC_ESC', 'KC_F1', 'KC_F2', 'KC_F3', 'KC_F4', 'KC_APP', 'KC_INS', 'KC_HOME', 'KC_UP', 'KC_END', 'KC_PGUP', 'KC_BSPC'],
    ['KC_LSFT', 'KC_F5', 'KC_F6', 'KC_F7', 'KC_F8', 'KC_PSCR', 'KC_DEL', 'KC_LEFT', 'KC_DOWN', 'KC_RGHT', 'KC_PGDN', 'ES_DIAE'],
    ['KC_LCTL', 'KC_F9', 'KC_F10', 'KC_F11', 'KC_F12', 'KC_NO', 'LCTL(KC_C)', 'LCTL(KC_V)', 'ES_SCLN', 'ES_COLN', 'ES_UNDS', 'KC_RSFT'],
    lowerBottom,
  ];
  const raise = [
    ['KC_CAPS', 'ES_EXLM', 'ES_DQUO', 'ES_HASH', 'ES_CIRC', 'KC_NO', 'ES_ASTR', 'ES_7', 'ES_8', 'ES_9', 'ES_MINS', 'KC_BSPC'],
    ['KC_LSFT', 'ES_LCBR', 'ES_RCBR', 'ES_LPRN', 'ES_RPRN', 'ES_QUES', 'ES_SLSH', 'ES_4', 'ES_5', 'ES_6', 'ES_PLUS', 'ES_QUOT'],
    ['KC_LCTL', 'ES_LBRC', 'ES_RBRC', 'ES_LABK', 'ES_RABK', 'ES_EQL', 'ES_0', 'ES_1', 'ES_2', 'ES_3', 'ES_DOT', 'KC_RSFT'],
    lowerBottom,
  ];
  const extend = [
    ['ES_MORD', 'ES_IEXL', 'ES_AT', 'ALGR(ES_E)', 'ES_DLR', 'ES_GRV', 'KC_MPRV', 'KC_MPLY', 'KC_MNXT', 'KC_VOLD', 'KC_VOLU', 'KC_MUTE'],
    ['KC_LSFT', 'ES_FORD', 'ES_AMPR', 'ES_PIPE', 'ES_BSLS', 'ES_IQUE', 'UG_TOGG', 'UG_HUEU', 'UG_SATU', 'UG_VALU', 'UG_SPDU', 'XXXXXXX'],
    ['KC_LCTL', 'XXXXXXX', 'ES_NOT', 'ES_CCED', 'ES_PERC', 'ES_TILD', 'UG_NEXT', 'UG_HUED', 'UG_SATD', 'UG_VALD', 'UG_SPDD', 'QK_BOOT'],
    lowerBottom,
  ];
  const layers = { base, lower, raise, extend };
  if (mouse) {
    layers.mouse = [
      ['KC_ESC', 'MS_BTN6', 'KC_NO', 'KC_NO', 'KC_NO', 'KC_NO', 'MS_WHLU', 'MS_WHLL', 'MS_UP', 'MS_WHLR', 'MS_BTN6', 'KC_NO'],
      ['KC_LSFT', 'MS_BTN5', 'MS_BTN2', 'MS_BTN3', 'MS_BTN1', 'KC_NO', 'MS_WHLD', 'MS_LEFT', 'MS_DOWN', 'MS_RGHT', 'MS_BTN5', 'KC_NO'],
      ['KC_LCTL', 'MS_BTN4', 'MS_ACL2', 'MS_ACL1', 'MS_ACL0', 'KC_NO', 'MS_BTN7', 'MS_BTN1', 'MS_BTN3', 'MS_BTN2', 'MS_BTN4', 'KC_NO'],
      lowerBottom,
    ];
  }
  return layers;
}

function getKeymapLayers() {
  const mouse = state.features.mouse;
  const layers = state.boardId === 'crkbd' ? buildCrkbdLayers(mouse) : buildBm40Layers(mouse);
  layers.extend[1][11] = state.features.multilang ? 'LANG_TOGGLE' : 'XXXXXXX';
  layers.extend[2][1] = state.features.antiafk ? 'ANTIAFK_TOGGLE' : 'XXXXXXX';
  return layers;
}

let crkbdCaseFilterId = 0;

function crkbdCaseSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const id = `kb-case-filter-${++crkbdCaseFilterId}`;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'kb-case');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  const defs = document.createElementNS(ns, 'defs');
  defs.innerHTML = `
    <filter id="${id}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="outer"/>
      <feComposite in="outer" in2="SourceAlpha" operator="out" result="ringMask"/>
      <feFlood class="kb-case-fill" result="fill"/>
      <feComposite in="fill" in2="SourceAlpha" operator="in" result="filled"/>
      <feFlood class="kb-case-stroke" result="stroke"/>
      <feComposite in="stroke" in2="ringMask" operator="in" result="ring"/>
      <feMerge>
        <feMergeNode in="filled"/>
        <feMergeNode in="ring"/>
      </feMerge>
    </filter>`;
  const group = document.createElementNS(ns, 'g');
  group.setAttribute('class', 'kb-case-shapes');
  group.setAttribute('filter', `url(#${id})`);
  svg.append(defs, group);
  return svg;
}

function keyGeometry(key, halfRect) {
  const r = key.getBoundingClientRect();
  const style = getComputedStyle(key);
  let angle = 0;
  if (style.transform && style.transform !== 'none') {
    const m = new DOMMatrixReadOnly(style.transform);
    angle = Math.atan2(m.b, m.a);
  }
  return {
    cx: r.left + r.width / 2 - halfRect.left,
    cy: r.top + r.height / 2 - halfRect.top,
    w: key.offsetWidth,
    h: key.offsetHeight,
    angle,
  };
}

function rotatedCorners(geom, expand = 0) {
  const c = Math.cos(geom.angle);
  const s = Math.sin(geom.angle);
  const hw = geom.w / 2 + expand;
  const hh = geom.h / 2 + expand;
  return [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ].map(([x, y]) => ({
    x: geom.cx + x * c - y * s,
    y: geom.cy + x * s + y * c,
  }));
}

function updateCrkbdCases(root) {
  const scope = root || document;
  const ns = 'http://www.w3.org/2000/svg';
  for (const half of scope.querySelectorAll('.kb-half')) {
    const svg = half.querySelector('.kb-case');
    const group = svg && svg.querySelector('.kb-case-shapes');
    if (!svg || !group) continue;
    const hr = half.getBoundingClientRect();
    if (!hr.width || !hr.height) continue;
    const isRight = half.classList.contains('right');
    const mainKeys = Array.from(half.querySelectorAll('.kb-grid .mkey'));
    const thumbKeys = Array.from(half.querySelectorAll('.kb-thumbs .mkey'));
    if (!mainKeys.length) continue;

    const mainRects = mainKeys.map((key) => {
      const r = key.getBoundingClientRect();
      return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height };
    });
    const keySize = mainRects[0].w;
    const keysStart = Math.min(...mainRects.map((r) => r.x));
    const keysEnd = Math.max(...mainRects.map((r) => r.x + r.w));
    const mainBottom = Math.max(...mainRects.map((r) => r.y + r.h));

    const moduleX = isRight ? keysStart - 4 - keySize : keysEnd + 4;
    const moduleY = 27;
    let stripLeft = moduleX - 8;
    let stripRight = moduleX + keySize + 8;
    const stripTop = moduleY - 8;
    let stripBottom = mainBottom + 36;

    const thumbPolygons = thumbKeys.map((key) => rotatedCorners(keyGeometry(key, hr), 8));
    const innerThumbIdx = isRight ? 0 : thumbPolygons.length - 1;
    if (thumbPolygons.length) {
      const corners = thumbPolygons[innerThumbIdx];
      // Meet the innermost thumb at its extreme corner: a single clean corner,
      // instead of a notch where the module edge and the thumb outline cross.
      const extreme = corners.reduce((best, p) => {
        if (isRight) return p.x < best.x ? p : best;
        return p.x > best.x ? p : best;
      }, corners[0]);
      if (isRight) stripLeft = Math.min(stripLeft, extreme.x);
      else stripRight = Math.max(stripRight, extreme.x);
      stripBottom = extreme.y;
    }

    const shapes = [];
    for (const key of mainKeys) {
      const corners = rotatedCorners(keyGeometry(key, hr), 8);
      const poly = document.createElementNS(ns, 'polygon');
      poly.setAttribute('points', corners.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
      shapes.push(poly);
    }
    for (const corners of thumbPolygons) {
      const poly = document.createElementNS(ns, 'polygon');
      poly.setAttribute('points', corners.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
      shapes.push(poly);
    }

    // Fill the small concave notches where adjacent rotated thumbs meet at the bottom.
    if (thumbPolygons.length > 1) {
      const ordered = isRight ? [...thumbPolygons].reverse() : thumbPolygons;
      for (let i = 0; i < ordered.length - 1; i++) {
        const prev = ordered[i];
        const next = ordered[i + 1];
        const prevInner = isRight ? prev[3] : prev[2];
        const bl = next[3];
        const br = next[2];
        const minX = Math.min(bl.x, br.x);
        const maxX = Math.max(bl.x, br.x);
        if (prevInner.x < minX - 0.5 || prevInner.x > maxX + 0.5) continue;
        const tNext = (prevInner.x - bl.x) / (br.x - bl.x);
        const yNext = bl.y + (br.y - bl.y) * tNext;
        if (yNext >= prevInner.y - 0.2) continue;
        const x1 = bl.x, y1 = bl.y, x2 = br.x, y2 = br.y;
        const x3 = prev[3].x, y3 = prev[3].y, x4 = prev[2].x, y4 = prev[2].y;
        const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
        if (Math.abs(denom) < 1e-6) continue;
        const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
        const ix = x1 + t * (x2 - x1);
        const iy = y1 + t * (y2 - y1);
        if (t < 0 || t > 1) continue;
        const bridge = document.createElementNS(ns, 'polygon');
        bridge.setAttribute('points', `${prevInner.x.toFixed(1)},${prevInner.y.toFixed(1)} ${prevInner.x.toFixed(1)},${(yNext - 1.5).toFixed(1)} ${ix.toFixed(1)},${(iy - 1.5).toFixed(1)} ${ix.toFixed(1)},${iy.toFixed(1)}`);
        shapes.push(bridge);
      }
    }

    const colXs = [...new Set(mainRects.map((r) => Math.round(r.x * 10) / 10))].sort((a, b) => a - b);
    const outerX = isRight ? keysEnd + 8 : keysStart - 8;
    const maxBottom = mainBottom + 8;
    const yUp = mainBottom - 10;
    const orderedThumbPolygons = isRight ? [...thumbPolygons].reverse() : thumbPolygons;
    if (thumbPolygons.length && colXs.length >= 4) {
      // Straight bottom on the outer columns, then a diagonal up to the outer thumb corner.
      const outerThumb = isRight ? thumbKeys[thumbKeys.length - 1] : thumbKeys[0];
      const tCorners = rotatedCorners(keyGeometry(outerThumb, hr), 8);
      const thumbCornerX = isRight
        ? Math.max(...tCorners.map((p) => p.x))
        : Math.min(...tCorners.map((p) => p.x));
      const thumbCornerY = Math.max(...tCorners.map((p) => p.y));
      const edgeStep = keySize * 0.1;
      const edgeX = isRight ? colXs[2] + keySize - edgeStep : colXs[3] + edgeStep;
      const fill = document.createElementNS(ns, 'path');
      fill.setAttribute('d', `M${outerX.toFixed(1)} ${yUp.toFixed(1)}L${thumbCornerX.toFixed(1)} ${yUp.toFixed(1)}L${thumbCornerX.toFixed(1)} ${thumbCornerY.toFixed(1)}L${edgeX.toFixed(1)} ${maxBottom.toFixed(1)}L${outerX.toFixed(1)} ${maxBottom.toFixed(1)}Z`);
      shapes.push(fill);

      // Overlap the seam between the fill polygon and the outer thumb key outline.
      const overlap = 1.5;
      const taper = (thumbCornerY - maxBottom) * overlap / Math.max(1, Math.abs(edgeX - thumbCornerX));
      const seamPts = isRight
        ? [
            [thumbCornerX - overlap, yUp],
            [thumbCornerX + overlap, yUp],
            [thumbCornerX + overlap, thumbCornerY - taper],
            [thumbCornerX, thumbCornerY],
            [thumbCornerX - overlap, thumbCornerY],
          ]
        : [
            [thumbCornerX - overlap, yUp],
            [thumbCornerX + overlap, yUp],
            [thumbCornerX + overlap, thumbCornerY],
            [thumbCornerX, thumbCornerY],
            [thumbCornerX - overlap, thumbCornerY - taper],
          ];
      const seam = document.createElementNS(ns, 'polygon');
      seam.setAttribute('points', seamPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
      shapes.push(seam);

      // Straight two-segment outer bottom: GUI -> end of Lower -> end of Space.
      if (orderedThumbPolygons.length >= 3) {
        const outerPoly = orderedThumbPolygons[0];
        const midPoly = orderedThumbPolygons[1];
        const innerPoly = orderedThumbPolygons[2];
        const p0 = isRight ? outerPoly[2] : outerPoly[3];
        const p1 = isRight ? midPoly[3] : midPoly[2];
        const p2 = isRight ? innerPoly[3] : innerPoly[2];
        const bottom = document.createElementNS(ns, 'polygon');
        bottom.setAttribute('points', [
          [p0.x, p0.y],
          [p1.x, p1.y],
          [p2.x, p2.y],
          [p2.x, yUp],
          [p0.x, yUp],
        ].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
        shapes.push(bottom);
      }

      // Solid bridge between the main body and the thumb cluster / module column.
      // Overlap adjacent shapes slightly to avoid anti-aliased seam lines.
      const innerStripEdge = isRight ? stripRight : stripLeft;
      const midLeft = Math.min(thumbCornerX, innerStripEdge) - 2;
      const midRight = Math.max(thumbCornerX, innerStripEdge) + 2;
      const midFill = document.createElementNS(ns, 'rect');
      midFill.setAttribute('x', midLeft.toFixed(1));
      midFill.setAttribute('y', yUp.toFixed(1));
      midFill.setAttribute('width', (midRight - midLeft).toFixed(1));
      midFill.setAttribute('height', (stripBottom - yUp).toFixed(1));
      shapes.push(midFill);
    }

    const strip = document.createElementNS(ns, 'rect');
    strip.setAttribute('x', stripLeft.toFixed(1));
    strip.setAttribute('y', stripTop.toFixed(1));
    strip.setAttribute('width', (stripRight - stripLeft).toFixed(1));
    strip.setAttribute('height', (stripBottom - stripTop).toFixed(1));
    shapes.push(strip);

    group.replaceChildren(...shapes);
    svg.setAttribute('viewBox', `0 0 ${hr.width.toFixed(2)} ${hr.height.toFixed(2)}`);

    const oldDeco = svg.querySelector('.kb-deco');
    if (oldDeco) oldDeco.remove();
    const deco = document.createElementNS(ns, 'g');
    deco.setAttribute('class', 'kb-deco');

    const screenW = keySize * 0.82;
    const screenH = keySize * 3.0;
    const screenX = moduleX + (keySize - screenW) / 2;
    const screenY = moduleY;
    const oled = document.createElementNS(ns, 'rect');
    oled.setAttribute('class', 'kb-oled');
    oled.setAttribute('x', screenX.toFixed(1));
    oled.setAttribute('y', screenY.toFixed(1));
    oled.setAttribute('width', screenW.toFixed(1));
    oled.setAttribute('height', screenH.toFixed(1));
    oled.setAttribute('rx', '3');
    deco.append(oled);
    for (let i = 0; i < 3; i++) {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('class', 'kb-oled-line');
      line.setAttribute('x1', (screenX + screenW * 0.22).toFixed(1));
      line.setAttribute('x2', (screenX + screenW * (i === 0 ? 0.78 : 0.66)).toFixed(1));
      line.setAttribute('y1', (screenY + screenH * (0.22 + i * 0.11)).toFixed(1));
      line.setAttribute('y2', (screenY + screenH * (0.22 + i * 0.11)).toFixed(1));
      deco.append(line);
    }
    const jack = document.createElementNS(ns, 'circle');
    jack.setAttribute('class', 'kb-jack');
    jack.setAttribute('cx', (moduleX + keySize / 2).toFixed(1));
    jack.setAttribute('cy', (mainBottom + 20).toFixed(1));
    jack.setAttribute('r', '4.5');
    deco.append(jack);
    svg.append(deco);
  }
}

function keycapEl(code) {
  const node = document.createElement('div');
  node.className = `mkey ${keyClass(code)}`.trim();
  node.title = code;
  node.textContent = prettyKey(code);
  return node;
}

const LAYER_NAMES = { base: 'Base', lower: 'Lower', raise: 'Raise', extend: 'Extend', mouse: 'Mouse' };

function renderPanel() {
  const isTest = state.view === 'test';
  const viewTabs = $('viewTabs');
  viewTabs.replaceChildren();
  for (const view of [
    { id: 'map', key: 'view.map' },
    { id: 'test', key: 'view.test' },
  ]) {
    viewTabs.append(el('button', {
      type: 'button',
      class: 'layer-tab',
      role: 'tab',
      'aria-selected': state.view === view.id ? 'true' : 'false',
      text: t(view.key),
      onclick: () => {
        if (state.view === view.id) return;
        if (state.view === 'test') {
          tester.downByLayer.clear();
          tester.downByCode.clear();
        }
        state.view = view.id;
        renderPanel();
      },
    }));
  }
  $('testerControls').hidden = !isTest;
  $('testerState').hidden = !isTest;
  $('testerPanel').hidden = !isTest;
  $('mapNote').hidden = isTest;
  const layers = getKeymapLayers();
  if (!state.layer || !layers[state.layer]) state.layer = 'base';
  renderLayerTabs(layers);
  if (isTest) {
    renderTester();
  } else {
    renderKeymap();
  }
}

function renderLayerTabs(layers) {
  const tabs = $('layerTabs');
  tabs.replaceChildren();
  for (const id of Object.keys(layers)) {
    tabs.append(el('button', {
      type: 'button',
      class: 'layer-tab',
      role: 'tab',
      'aria-selected': state.layer === id ? 'true' : 'false',
      text: t(`layer.${id}`),
      onclick: () => {
        state.layer = id;
        renderPanel();
      },
    }));
  }
}

function renderKeymap() {
  const layers = getKeymapLayers();
  const board = currentBoard();
  const layer = layers[state.layer];
  const view = $('keymapView');
  view.replaceChildren();

  if (state.boardId === 'crkbd') {
    const kbd = el('div', { class: 'kbd kbd-crkbd' });
    for (const side of [0, 1]) {
      const half = el('div', { class: `kb-half ${side ? 'right' : 'left'}` });
      const grid = el('div', { class: 'kb-grid' });
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          grid.append(keycapEl(layer[r][side * 6 + c]));
        }
      }
      const thumbs = el('div', { class: 'kb-thumbs' });
      for (let i = 0; i < 3; i++) {
        thumbs.append(keycapEl(layer[3][side * 3 + i]));
      }
      half.append(crkbdCaseSvg(), grid, thumbs);
      kbd.append(half);
    }
    view.append(kbd);
    updateCrkbdCases(view);
  } else {
    const kbd = el('div', { class: 'kbd kbd-bm40' });
    const grid = el('div', { class: 'kb-grid-12' });
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        grid.append(keycapEl(layer[r][c]));
      }
    }
    for (let i = 0; i < 11; i++) {
      const node = keycapEl(layer[3][i]);
      if (i === 5) node.classList.add('space-wide');
      grid.append(node);
    }
    kbd.append(grid);
    view.append(kbd);
  }

  const notes = [t('map.showing', { layer: t(`layer.${state.layer}`), keymap: currentKeymap() })];
  if (state.features.mouse && state.layer === 'base') notes.push(t('map.mouseAvailable'));
  if (state.features.via) notes.push(t('map.viaNote'));
  $('mapNote').textContent = notes.join(' ');
}


/* ------------------------------ Key tester ------------------------------- */

const KEYCODE_EVENT = {
  KC_TAB: 'Tab', KC_BSPC: 'Backspace', KC_ESC: 'Escape', KC_CAPS: 'CapsLock',
  KC_ENT: 'Enter', KC_SPC: 'Space', KC_LSFT: 'ShiftLeft', KC_RSFT: 'ShiftRight',
  KC_LCTL: 'ControlLeft', KC_RCTL: 'ControlRight', KC_LGUI: 'MetaLeft', KC_RGUI: 'MetaRight',
  KC_LALT: 'AltLeft', KC_RALT: 'AltRight', KC_APP: 'ContextMenu', KC_PSCR: 'PrintScreen',
  KC_PAUS: 'Pause', KC_INS: 'Insert', KC_DEL: 'Delete', KC_HOME: 'Home', KC_END: 'End',
  KC_PGUP: 'PageUp', KC_PGDN: 'PageDown', KC_LEFT: 'ArrowLeft', KC_RGHT: 'ArrowRight',
  KC_UP: 'ArrowUp', KC_DOWN: 'ArrowDown', KC_MPRV: 'MediaTrackPrevious',
  KC_MPLY: 'MediaPlayPause', KC_MNXT: 'MediaTrackNext', KC_VOLD: 'AudioVolumeDown',
  KC_VOLU: 'AudioVolumeUp', KC_MUTE: 'AudioVolumeMute',
  'LCTL(KC_C)': 'KeyC', 'LCTL(KC_V)': 'KeyV', 'ALGR(ES_E)': 'KeyE',
  ES_QUOT: 'Minus', ES_IEXL: 'Equal', ES_GRV: 'BracketLeft', ES_PLUS: 'BracketRight',
  ES_NTIL: 'Semicolon', ES_ACUT: 'Quote', ES_CCED: 'Backslash', ES_LABK: 'IntlBackslash', ES_LBRC: 'BracketLeft', ES_RBRC: 'BracketRight',
  ES_COMM: 'Comma', ES_DOT: 'Period', ES_MINS: 'Slash', ES_MORD: 'Backquote',
  ES_FORD: 'Backquote', ES_EXLM: 'Digit1', ES_DQUO: 'Digit2', ES_DLR: 'Digit4',
  ES_PERC: 'Digit5', ES_AMPR: 'Digit6', ES_SLSH: 'Digit7', ES_LPRN: 'Digit8',
  ES_RPRN: 'Digit9', ES_EQL: 'Digit0', ES_QUES: 'Minus', ES_IQUE: 'Equal',
  ES_CIRC: 'BracketLeft', ES_ASTR: 'BracketRight', ES_DIAE: 'Quote', ES_RABK: 'IntlBackslash',
  ES_SCLN: 'Comma', ES_COLN: 'Period', ES_UNDS: 'Slash', ES_AT: 'Digit2',
  ES_HASH: 'Digit3', ES_TILD: 'Digit4', ES_NOT: 'Digit6', ES_PIPE: 'Digit1',
  ES_BSLS: 'Backquote', ES_EURO: 'Digit5', ES_LCBR: 'Quote', ES_RCBR: 'Backslash',
};
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  KEYCODE_EVENT[`ES_${ch}`] = `Key${ch}`;
  KEYCODE_EVENT[`KC_${ch}`] = `Key${ch}`;
}
for (const digit of '0123456789') {
  KEYCODE_EVENT[`ES_${digit}`] = `Digit${digit}`;
  KEYCODE_EVENT[`KC_${digit}`] = `Digit${digit}`;
}
for (let i = 1; i <= 12; i++) {
  KEYCODE_EVENT[`KC_F${i}`] = `F${i}`;
}

const KEYCODE_MODS = {
  ES_EXLM: { shift: true }, ES_DQUO: { shift: true }, ES_BULT: { shift: true },
  ES_DLR: { shift: true }, ES_PERC: { shift: true }, ES_AMPR: { shift: true },
  ES_SLSH: { shift: true }, ES_LPRN: { shift: true }, ES_RPRN: { shift: true },
  ES_EQL: { shift: true }, ES_FORD: { shift: true }, ES_QUES: { shift: true },
  ES_IQUE: { shift: true }, ES_CIRC: { shift: true }, ES_ASTR: { shift: true },
  ES_DIAE: { shift: true }, ES_RABK: { shift: true }, ES_SCLN: { shift: true },
  ES_COLN: { shift: true }, ES_UNDS: { shift: true },
  ES_BSLS: { altgr: true }, ES_PIPE: { altgr: true }, ES_AT: { altgr: true },
  ES_HASH: { altgr: true }, ES_TILD: { altgr: true }, ES_EURO: { altgr: true },
  ES_NOT: { altgr: true }, ES_LBRC: { altgr: true }, ES_RBRC: { altgr: true },
  ES_LCBR: { altgr: true }, ES_RCBR: { altgr: true },
  'ALGR(ES_E)': { altgr: true },
  'LCTL(KC_C)': { ctrl: true }, 'LCTL(KC_V)': { ctrl: true },
  KC_LSFT: { shift: true }, KC_RSFT: { shift: true },
  KC_LCTL: { ctrl: true }, KC_RCTL: { ctrl: true },
  KC_LALT: { alt: true }, KC_RALT: { alt: true },
  KC_LGUI: { meta: true }, KC_RGUI: { meta: true },
};

function keycodeInfo(code) {
  if (!code) return null;
  const eventCode = KEYCODE_EVENT[code];
  if (!eventCode) return null;
  const mods = KEYCODE_MODS[code] || {};
  return {
    code: eventCode,
    shift: Boolean(mods.shift),
    ctrl: Boolean(mods.ctrl),
    alt: Boolean(mods.alt),
    altgr: Boolean(mods.altgr),
    meta: Boolean(mods.meta),
  };
}

function modifiersMatch(info, ev) {
  const altGraph = Boolean(
    (typeof ev.getModifierState === 'function' && ev.getModifierState('AltGraph')) ||
    ev.key === 'AltGraph'
  );
  if (info.shift !== Boolean(ev.shiftKey)) return false;
  if (info.meta !== Boolean(ev.metaKey)) return false;
  if (info.altgr) {
    if (!(ev.altKey || ev.ctrlKey || altGraph)) return false;
    return true;
  }
  if (altGraph) return false;
  if (info.ctrl !== Boolean(ev.ctrlKey)) return false;
  const altActive = Boolean(ev.altKey);
  if (info.alt !== altActive) return false;
  return true;
}

const MODIFIER_CODES = new Set([
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight',
]);

function isModifierEvent(ev) {
  return MODIFIER_CODES.has(ev.code) || ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'OS'].includes(ev.key);
}

function testerKeyEl(layerCode, baseCode, posId, extraClass = '') {
  const node = document.createElement('div');
  node.className = `mkey tester-key ${extraClass} ${keyClass(layerCode)}`.trim();
  node.dataset.pos = posId;

  const baseInfo = keycodeInfo(baseCode);
  let expectedInfo = null;
  if (layerCode !== 'KC_NO' && layerCode !== 'XXXXXXX') {
    const effective = layerCode === '_______' ? baseCode : layerCode;
    expectedInfo = keycodeInfo(effective);
  }
  node._testerBase = baseInfo;
  node._testerExpected = expectedInfo;

  if (baseInfo || expectedInfo) {
    const parts = [];
    if (expectedInfo) parts.push(expectedInfo.code);
    if (baseInfo && (!expectedInfo || baseInfo.code !== expectedInfo.code)) parts.push(baseInfo.code);
    node.title = t('tester.tooltipCode', { key: prettyKey(layerCode), events: parts.join(' / ') });
  } else {
    node.title = t('tester.tooltipNoCode', { key: prettyKey(layerCode) });
    node.classList.add('no-code');
  }
  node.textContent = prettyKey(layerCode);
  return node;
}

function renderTester() {
  const view = $('keymapView');
  if (!view) return;
  const layers = getKeymapLayers();
  const layer = layers[state.layer] || layers.base;
  const base = layers.base;
  view.replaceChildren();

  if (state.boardId === 'crkbd') {
    const kbd = el('div', { class: 'kbd kbd-crkbd' });
    for (const side of [0, 1]) {
      const half = el('div', { class: `kb-half ${side ? 'right' : 'left'}` });
      const grid = el('div', { class: 'kb-grid' });
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          const idx = side * 6 + c;
          grid.append(testerKeyEl(layer[r][idx], base[r][idx], `crkbd:${side ? 'R' : 'L'}:r${r}c${c}`));
        }
      }
      const thumbs = el('div', { class: 'kb-thumbs' });
      for (let i = 0; i < 3; i++) {
        const idx = side * 3 + i;
        thumbs.append(testerKeyEl(layer[3][idx], base[3][idx], `crkbd:${side ? 'R' : 'L'}:t${i}`));
      }
      half.append(crkbdCaseSvg(), grid, thumbs);
      kbd.append(half);
    }
    view.append(kbd);
    updateCrkbdCases(view);
  } else {
    const kbd = el('div', { class: 'kbd kbd-bm40' });
    const grid = el('div', { class: 'kb-grid-12' });
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        grid.append(testerKeyEl(layer[r][c], base[r][c], `bm40:r${r}c${c}`));
      }
    }
    for (let i = 0; i < 11; i++) {
      const extra = i === 5 ? 'space-wide' : '';
      grid.append(testerKeyEl(layer[3][i], base[3][i], `bm40:b${i}`, extra));
    }
    kbd.append(grid);
    view.append(kbd);
  }
  applyTesterHighlights();
}

function testerTargetsForEvent(ev) {
  const layers = getKeymapLayers();
  const targets = [];
  const seen = new Set();

  const check = (layerId, posId, code) => {
    if (code === '_______' || code === 'KC_NO' || code === 'XXXXXXX') return;
    const info = keycodeInfo(code);
    if (!info || info.code !== ev.code || !modifiersMatch(info, ev)) return;
    const uniqueKey = `${layerId}|${posId}`;
    if (seen.has(uniqueKey)) return;
    seen.add(uniqueKey);
    targets.push({ layer: layerId, pos: posId });
  };

  for (const layerId of Object.keys(layers)) {
    const layer = layers[layerId];
    if (state.boardId === 'crkbd') {
      for (const side of [0, 1]) {
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 6; c++) {
            const idx = side * 6 + c;
            check(layerId, `crkbd:${side ? 'R' : 'L'}:r${r}c${c}`, layer[r][idx]);
          }
        }
        for (let i = 0; i < 3; i++) {
          const idx = side * 3 + i;
          check(layerId, `crkbd:${side ? 'R' : 'L'}:t${i}`, layer[3][idx]);
        }
      }
    } else {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 12; c++) {
          check(layerId, `bm40:r${r}c${c}`, layer[r][c]);
        }
      }
      for (let i = 0; i < 11; i++) {
        check(layerId, `bm40:b${i}`, layer[3][i]);
      }
    }
  }
  return targets;
}

function applyTesterHighlights() {
  const view = $('keymapView');
  if (!view) return;
  const layerKey = testerLayerKey(state.layer);
  const seen = tester.seenByLayer.get(layerKey) || new Set();
  const down = tester.downByLayer.get(layerKey) || new Set();
  const lastTargets = tester.last && tester.last.targets ? tester.last.targets : [];
  for (const node of view.querySelectorAll('.mkey[data-pos]')) {
    const pos = node.dataset.pos;
    node.classList.toggle('is-down', down.has(pos));
    node.classList.toggle('is-seen', seen.has(pos));
    node.classList.toggle('is-last', Boolean(
      tester.last &&
      tester.last.boardId === state.boardId &&
      lastTargets.some((target) => target.layer === state.layer && target.pos === pos),
    ));
  }
}

function setTesterReadout(ev) {
  $('testerKey').textContent = ev.key === ' ' ? 'Space' : ev.key;
  $('testerCode').textContent = ev.code || '—';
  $('testerRawKey').textContent = JSON.stringify(ev.key);
  $('testerKeyCode').textContent = `${ev.keyCode}${ev.location ? ` · loc ${ev.location}` : ''}`;
}

function handleTesterKeyDown(ev) {
  if (state.view !== 'test') return;
  const target = ev.target;
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
  if (!isModifierEvent(ev)) ev.preventDefault();
  if (ev.repeat) return;

  const targets = testerTargetsForEvent(ev);
  tester.downByCode.set(ev.code, targets);
  for (const target of targets) {
    testerLayerSet(tester.downByLayer, target.layer).add(target.pos);
    testerLayerSet(tester.seenByLayer, target.layer).add(target.pos);
  }
  tester.last = {
    key: ev.key,
    code: ev.code,
    keyCode: ev.keyCode,
    location: ev.location,
    boardId: state.boardId,
    targets,
  };
  setTesterReadout(ev);

  const li = document.createElement('li');
  li.append(
    el('span', { text: new Date().toLocaleTimeString() }),
    el('strong', { text: ev.key === ' ' ? 'Space' : ev.key }),
    el('code', { text: ev.code || '—' }),
    el('span', { text: `keyCode ${ev.keyCode}` }),
  );
  const logNode = $('testerLog');
  logNode.prepend(li);
  while (logNode.children.length > 25) logNode.lastElementChild.remove();
  applyTesterHighlights();
}

function handleTesterKeyUp(ev) {
  if (state.view !== 'test') return;
  const target = ev.target;
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
  if (!isModifierEvent(ev)) ev.preventDefault();
  const targets = tester.downByCode.get(ev.code) || [];
  tester.downByCode.delete(ev.code);
  for (const target of targets) {
    const key = testerLayerKey(target.layer);
    const set = tester.downByLayer.get(key);
    if (set) set.delete(target.pos);
  }
  applyTesterHighlights();
}

function clearTester() {
  tester.downByLayer.clear();
  tester.downByCode.clear();
  tester.seenByLayer.clear();
  tester.last = null;
  $('testerLog').replaceChildren();
  $('testerKey').textContent = '—';
  $('testerCode').textContent = '—';
  $('testerRawKey').textContent = '—';
  $('testerKeyCode').textContent = '—';
  applyTesterHighlights();
}

/* --------------------------------- Init ---------------------------------- */

function init() {
  applyTheme(state.theme, false);
  applyStaticTranslations();
  renderBoards();
  renderFeatures();
  updateBuildView();

  for (const button of document.querySelectorAll('[data-lang]')) {
    button.addEventListener('click', () => setLanguage(button.dataset.lang));
  }
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    button.addEventListener('click', () => applyTheme(button.dataset.themeChoice));
  }

  $('flashButton').addEventListener('click', handleFlash);

  $('downloadLink').addEventListener('click', () => {
    const filename = currentFileName();
    log(t('log.downloadRequested', { filename }));
  });

  $('localFile').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      state.localHexText = null;
      state.localFileName = '';
      updateLocalFileUi();
      return;
    }
    try {
      state.localHexText = await file.text();
      state.localFileName = file.name;
      log(t('log.localLoaded', { name: file.name }));
      setStatus(t('status.localReady', { name: file.name }), 'ok');
    } catch (error) {
      state.localHexText = null;
      state.localFileName = '';
      setStatus(t('err.localRead', { message: error.message }), 'bad');
    }
    updateLocalFileUi();
  });

  $('clearLocalFile').addEventListener('click', () => {
    state.localHexText = null;
    state.localFileName = '';
    $('localFile').value = '';
    updateLocalFileUi();
    setStatus('');
  });

  $('testerClear').addEventListener('click', clearTester);
  window.addEventListener('resize', () => updateCrkbdCases($('keymapView')));
  window.addEventListener('keydown', handleTesterKeyDown);
  window.addEventListener('keyup', handleTesterKeyUp);
  window.addEventListener('blur', () => {
    tester.downByLayer.clear();
    tester.downByCode.clear();
    applyTesterHighlights();
  });

  loadRelease();
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}

// Export for potential local testing with Node.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseIntelHex, currentKeymap, currentFileName };
}
