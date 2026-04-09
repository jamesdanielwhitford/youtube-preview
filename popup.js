async function ensureContentScript(tabId) {
  // Ping the content script; if it doesn't respond, inject it.
  const alive = await new Promise(resolve => {
    chrome.tabs.sendMessage(tabId, { action: 'ping' }, () => {
      resolve(!chrome.runtime.lastError);
    });
  });
  if (!alive) {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    // Small wait for the script to initialise
    await new Promise(r => setTimeout(r, 100));
  }
}

const thumbnailUrlInput = document.getElementById('thumbnail-url');
const thumbnailFileInput = document.getElementById('thumbnail-file');
const videoTitleInput = document.getElementById('video-title');
const channelNameInput = document.getElementById('channel-name');
const viewCountInput = document.getElementById('view-count');
const durationInput = document.getElementById('duration');
const injectBtn = document.getElementById('inject-btn');
const clearBtn = document.getElementById('clear-btn');
const statusEl = document.getElementById('status');
const titleCharCount = document.getElementById('title-char-count');
const miniPreview = document.getElementById('mini-preview');
const miniThumbnail = document.getElementById('mini-thumbnail');
const miniTitle = document.getElementById('mini-title');
const miniChannel = document.getElementById('mini-channel');
const miniViews = document.getElementById('mini-views');
const miniDuration = document.getElementById('mini-duration');

let thumbnailDataUrl = '';

// Load saved state
chrome.storage.local.get(['ytpData'], (result) => {
  if (result.ytpData) {
    const d = result.ytpData;
    thumbnailUrlInput.value = d.thumbnailUrl || '';
    videoTitleInput.value = d.title || '';
    channelNameInput.value = d.channel || '';
    viewCountInput.value = d.views || '';
    durationInput.value = d.duration || '';
    thumbnailDataUrl = d.thumbnailDataUrl || '';
    document.querySelector(`input[name="video-type"][value="${d.videoType || 'video'}"]`).checked = true;
    updateCharCount();
    updateMiniPreview();
  }
});

thumbnailFileInput.addEventListener('change', () => {
  const file = thumbnailFileInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    thumbnailDataUrl = e.target.result;
    thumbnailUrlInput.value = '';
    updateMiniPreview();
    saveState();
  };
  reader.readAsDataURL(file);
});

thumbnailUrlInput.addEventListener('input', () => {
  thumbnailDataUrl = '';
  updateMiniPreview();
  saveState();
});

videoTitleInput.addEventListener('input', () => {
  updateCharCount();
  updateMiniPreview();
  saveState();
});

[channelNameInput, viewCountInput, durationInput].forEach(el =>
  el.addEventListener('input', () => { updateMiniPreview(); saveState(); })
);

document.querySelectorAll('input[name="video-type"]').forEach(r =>
  r.addEventListener('change', () => { updateMiniPreview(); saveState(); })
);

function updateCharCount() {
  const len = videoTitleInput.value.length;
  titleCharCount.textContent = `${len} / 100`;
  titleCharCount.style.color = len > 90 ? '#f44336' : '#666';
}

function getVideoType() {
  return document.querySelector('input[name="video-type"]:checked').value;
}

function getThumbnailSrc() {
  return thumbnailDataUrl || thumbnailUrlInput.value.trim() || '';
}

function updateMiniPreview() {
  const src = getThumbnailSrc();
  const isShort = getVideoType() === 'short';

  miniPreview.classList.toggle('short-mode', isShort);
  miniThumbnail.src = src || '';
  miniThumbnail.style.display = src ? 'block' : 'none';
  miniTitle.textContent = videoTitleInput.value || 'Video title';
  miniChannel.textContent = channelNameInput.value || 'Channel name';
  miniViews.textContent = viewCountInput.value || '';
  miniDuration.textContent = durationInput.value || '';
  miniDuration.style.display = durationInput.value ? 'block' : 'none';
}

function saveState() {
  chrome.storage.local.set({
    ytpData: {
      thumbnailUrl: thumbnailUrlInput.value.trim(),
      thumbnailDataUrl,
      title: videoTitleInput.value,
      channel: channelNameInput.value,
      views: viewCountInput.value,
      duration: durationInput.value,
      videoType: getVideoType(),
    }
  });
}

function setStatus(msg, type = 'info') {
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
}

injectBtn.addEventListener('click', async () => {
  const src = getThumbnailSrc();
  if (!src) {
    setStatus('Please add a thumbnail image first.', 'error');
    return;
  }
  if (!videoTitleInput.value.trim()) {
    setStatus('Please enter a video title.', 'error');
    return;
  }

  const data = {
    thumbnailSrc: src,
    title: videoTitleInput.value.trim(),
    channel: channelNameInput.value.trim(),
    views: viewCountInput.value.trim(),
    duration: durationInput.value.trim(),
    videoType: getVideoType(),
  };

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.includes('youtube.com')) {
    setStatus('Please open YouTube first.', 'error');
    return;
  }

  await ensureContentScript(tab.id);

  chrome.tabs.sendMessage(tab.id, { action: 'startSelection', data }, (response) => {
    if (chrome.runtime.lastError) {
      setStatus('Could not reach YouTube tab.', 'error');
      return;
    }
    setStatus('Click a card on the page...', 'info');
    window.close();
  });
});

// Listen for result messages from content script
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'injected') {
    setStatus('Preview applied!', 'success');
  } else if (message.action === 'selectionCancelled') {
    setStatus('Selection cancelled.', 'info');
  }
});

clearBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.includes('youtube.com')) {
    setStatus('Please open YouTube first.', 'error');
    return;
  }
  await ensureContentScript(tab.id);
  chrome.tabs.sendMessage(tab.id, { action: 'clear' }, () => {
    setStatus('Previews cleared.', 'info');
  });
});
