async function ensureContentScript(tabId) {
  const alive = await new Promise(resolve => {
    chrome.tabs.sendMessage(tabId, { action: 'ping' }, () => {
      resolve(!chrome.runtime.lastError);
    });
  });
  if (!alive) {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await new Promise(r => setTimeout(r, 100));
  }
}

// ---------- Per-variant state ----------

const VARIANTS = ['A', 'B'];
const thumbnailDataUrls = { A: '', B: '' };
const avatarDataUrls = { A: '', B: '' };

let activeVariant = 'A';

function fields(v) {
  return {
    thumbnailUrl: document.getElementById(`thumbnail-url-${v}`),
    thumbnailFile: document.getElementById(`thumbnail-file-${v}`),
    videoTitle: document.getElementById(`video-title-${v}`),
    channelName: document.getElementById(`channel-name-${v}`),
    avatarUrl: document.getElementById(`avatar-url-${v}`),
    avatarFile: document.getElementById(`avatar-file-${v}`),
    viewCount: document.getElementById(`view-count-${v}`),
    uploadDate: document.getElementById(`upload-date-${v}`),
    duration: document.getElementById(`duration-${v}`),
    description: document.getElementById(`description-${v}`),
    charCount: document.getElementById(`title-char-count-${v}`),
    miniPreview: document.getElementById(`mini-preview-${v}`),
    miniThumbnail: document.getElementById(`mini-thumbnail-${v}`),
    miniTitle: document.getElementById(`mini-title-${v}`),
    miniChannel: document.getElementById(`mini-channel-${v}`),
    miniViews: document.getElementById(`mini-views-${v}`),
    miniDuration: document.getElementById(`mini-duration-${v}`),
  };
}

function getVideoType(v) {
  return document.querySelector(`input[name="video-type-${v}"]:checked`).value;
}

function getThumbnailSrc(v) {
  return thumbnailDataUrls[v] || fields(v).thumbnailUrl.value.trim() || '';
}

function getAvatarSrc(v) {
  return avatarDataUrls[v] || fields(v).avatarUrl.value.trim() || '';
}

function updateCharCount(v) {
  const f = fields(v);
  const len = f.videoTitle.value.length;
  f.charCount.textContent = `${len} / 100`;
  f.charCount.style.color = len > 90 ? '#f44336' : '#666';
}

function updateMiniPreview(v) {
  const f = fields(v);
  const src = getThumbnailSrc(v);
  const isShort = getVideoType(v) === 'short';

  f.miniPreview.classList.toggle('short-mode', isShort);
  f.miniThumbnail.src = src || '';
  f.miniThumbnail.style.display = src ? 'block' : 'none';
  f.miniTitle.textContent = f.videoTitle.value || 'Video title';
  f.miniChannel.textContent = f.channelName.value || 'Channel name';
  f.miniViews.textContent = f.viewCount.value || '';
  f.miniDuration.textContent = f.duration.value || '';
  f.miniDuration.style.display = f.duration.value ? 'block' : 'none';
}

function saveState() {
  const data = {};
  for (const v of VARIANTS) {
    const f = fields(v);
    data[v] = {
      thumbnailUrl: f.thumbnailUrl.value.trim(),
      thumbnailDataUrl: thumbnailDataUrls[v],
      title: f.videoTitle.value,
      channel: f.channelName.value,
      avatarUrl: f.avatarUrl.value.trim(),
      avatarDataUrl: avatarDataUrls[v],
      views: f.viewCount.value,
      uploadDate: f.uploadDate.value,
      duration: f.duration.value,
      description: f.description.value,
      videoType: getVideoType(v),
    };
  }
  data.activeVariant = activeVariant;
  chrome.storage.local.set({ ytpData: data });
}

// ---------- Load saved state ----------

chrome.storage.local.get(['ytpData'], (result) => {
  if (!result.ytpData) return;
  const saved = result.ytpData;

  for (const v of VARIANTS) {
    if (!saved[v]) continue;
    const d = saved[v];
    const f = fields(v);
    f.thumbnailUrl.value = d.thumbnailUrl || '';
    f.videoTitle.value = d.title || '';
    f.channelName.value = d.channel || '';
    f.avatarUrl.value = d.avatarUrl || '';
    avatarDataUrls[v] = d.avatarDataUrl || '';
    f.viewCount.value = d.views || '';
    f.uploadDate.value = d.uploadDate || '';
    f.duration.value = d.duration || '';
    f.description.value = d.description || '';
    thumbnailDataUrls[v] = d.thumbnailDataUrl || '';
    const radioVal = d.videoType || 'video';
    const radio = document.querySelector(`input[name="video-type-${v}"][value="${radioVal}"]`);
    if (radio) radio.checked = true;
    updateCharCount(v);
    updateMiniPreview(v);
  }

  if (saved.activeVariant) switchVariant(saved.activeVariant, false);
});

// ---------- Wire up inputs ----------

for (const v of VARIANTS) {
  const f = fields(v);

  f.thumbnailFile.addEventListener('change', () => {
    const file = f.thumbnailFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      thumbnailDataUrls[v] = e.target.result;
      f.thumbnailUrl.value = '';
      updateMiniPreview(v);
      saveState();
    };
    reader.readAsDataURL(file);
  });

  f.thumbnailUrl.addEventListener('input', () => {
    thumbnailDataUrls[v] = '';
    updateMiniPreview(v);
    saveState();
  });

  f.avatarFile.addEventListener('change', () => {
    const file = f.avatarFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      avatarDataUrls[v] = e.target.result;
      f.avatarUrl.value = '';
      saveState();
    };
    reader.readAsDataURL(file);
  });

  f.avatarUrl.addEventListener('input', () => {
    avatarDataUrls[v] = '';
    saveState();
  });

  f.videoTitle.addEventListener('input', () => {
    updateCharCount(v);
    updateMiniPreview(v);
    saveState();
  });

  [f.channelName, f.avatarUrl, f.viewCount, f.uploadDate, f.duration, f.description].forEach(el =>
    el.addEventListener('input', () => { updateMiniPreview(v); saveState(); })
  );

  document.querySelectorAll(`input[name="video-type-${v}"]`).forEach(r =>
    r.addEventListener('change', () => { updateMiniPreview(v); saveState(); })
  );
}

// ---------- Tab switching ----------

function switchVariant(v, persist = true) {
  activeVariant = v;
  document.body.dataset.active = v;

  document.querySelectorAll('.ab-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.variant === v);
  });
  document.querySelectorAll('.variant-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `panel-${v}`);
  });

  const injectBtn = document.getElementById('inject-btn');
  injectBtn.textContent = `Pick a card to replace (${v})`;

  if (persist) saveState();
}

document.querySelectorAll('.ab-tab').forEach(tab => {
  tab.addEventListener('click', () => switchVariant(tab.dataset.variant));
});

switchVariant('A', false);

// ---------- Inject / clear ----------

function setStatus(msg, type = 'info') {
  const statusEl = document.getElementById('status');
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
}

document.getElementById('inject-btn').addEventListener('click', async () => {
  const v = activeVariant;
  const src = getThumbnailSrc(v);
  const f = fields(v);

  if (!src) { setStatus('Please add a thumbnail image first.', 'error'); return; }
  if (!f.videoTitle.value.trim()) { setStatus('Please enter a video title.', 'error'); return; }

  const data = {
    variant: v,
    thumbnailSrc: src,
    title: f.videoTitle.value.trim(),
    channel: f.channelName.value.trim(),
    avatarUrl: getAvatarSrc(v),
    views: f.viewCount.value.trim(),
    uploadDate: f.uploadDate.value.trim(),
    duration: f.duration.value.trim(),
    description: f.description.value.trim(),
    videoType: getVideoType(v),
  };

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.includes('youtube.com')) { setStatus('Please open YouTube first.', 'error'); return; }

  await ensureContentScript(tab.id);

  chrome.tabs.sendMessage(tab.id, { action: 'startSelection', data }, () => {
    if (chrome.runtime.lastError) { setStatus('Could not reach YouTube tab.', 'error'); return; }
    window.close();
  });
});

document.getElementById('clear-btn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.includes('youtube.com')) { setStatus('Please open YouTube first.', 'error'); return; }
  await ensureContentScript(tab.id);
  chrome.tabs.sendMessage(tab.id, { action: 'clear' }, () => {
    setStatus('Previews cleared.', 'info');
  });
});
