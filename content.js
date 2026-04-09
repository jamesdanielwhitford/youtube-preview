const INJECTED_ATTR = 'data-ytp-injected';
const HOVER_ATTR = 'data-ytp-hover';

// ---------- Card context detection ----------

const CARD_SELECTORS = [
  { selector: 'ytd-rich-item-renderer:not([is-shelf-item])', context: 'home' },
  { selector: 'ytm-shorts-lockup-view-model-v2', context: 'shorts' },
  { selector: '#secondary yt-lockup-view-model', context: 'sidebar' },
  { selector: 'ytd-video-renderer', context: 'search' },
];

function getCardContext(el) {
  for (const { selector, context } of CARD_SELECTORS) {
    if (el.matches(selector)) return context;
    const ancestor = el.closest(
      selector.includes(' ') ? selector.split(' ').pop() : selector
    );
    if (ancestor && ancestor.matches(selector.split(' ').pop())) return context;
  }
  return null;
}

function findCardFromTarget(target) {
  for (const { selector, context } of CARD_SELECTORS) {
    // For compound selectors like '#secondary yt-lockup-view-model', match the last part
    const leafTag = selector.split(' ').pop();
    const card = target.closest(leafTag);
    if (card && card.matches(leafTag)) {
      // Verify the scoping ancestor if needed
      if (selector.includes(' ')) {
        const scopeSelector = selector.split(' ').slice(0, -1).join(' ');
        if (!card.closest(scopeSelector.split(' ').pop())) continue;
      }
      return { card, context };
    }
  }
  return null;
}

// ---------- Inject helpers ----------

function injectLockupCard(card, data) {
  const img = card.querySelector(
    'yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost'
  );
  if (img) {
    img.src = data.thumbnailSrc;
    img.style.cssText = 'object-fit:cover;width:100%;height:100%;';
  }

  const titleEl = card.querySelector('a.ytLockupMetadataViewModelTitle span.yt-core-attributed-string');
  if (titleEl) titleEl.textContent = data.title;

  const channelEl = card.querySelector('span.ytContentMetadataViewModelMetadataText');
  if (channelEl && data.channel) {
    const link = channelEl.querySelector('a');
    if (link) link.textContent = data.channel;
    else channelEl.textContent = data.channel;
  }

  const metaSpans = card.querySelectorAll('span.ytContentMetadataViewModelMetadataText');
  if (metaSpans[1] && data.views) metaSpans[1].textContent = data.views;
  if (metaSpans[2] && data.uploadDate) metaSpans[2].textContent = data.uploadDate;

  const badge = card.querySelector('.yt-badge-shape__text');
  if (badge && data.duration) badge.textContent = data.duration;

  if (data.avatarUrl) {
    const avatar = card.querySelector('img.yt-spec-avatar-shape__image');
    if (avatar) avatar.src = data.avatarUrl;
  }
}

function injectShortsCard(card, data) {
  const img = card.querySelector('yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost');
  if (img) {
    img.src = data.thumbnailSrc;
    img.style.cssText = 'object-fit:cover;width:100%;height:100%;';
  }

  const titleSpan = card.querySelector(
    'h3.shortsLockupViewModelHostMetadataTitle a span.yt-core-attributed-string'
  );
  if (titleSpan) titleSpan.textContent = data.title;

  const viewSpan = card.querySelector('.shortsLockupViewModelHostOutsideMetadataSubhead span');
  if (viewSpan && data.views) viewSpan.textContent = data.views;
}

function injectSearchCard(card, data) {
  const img = card.querySelector('ytd-thumbnail a#thumbnail yt-image img.ytCoreImageHost');
  if (img) {
    img.src = data.thumbnailSrc;
    img.style.cssText = 'object-fit:cover;width:100%;height:100%;';
  }

  const titleEl = card.querySelector('a#video-title');
  if (titleEl) titleEl.textContent = data.title;

  const channelEl = card.querySelector('ytd-channel-name#channel-name a.yt-simple-endpoint');
  if (channelEl && data.channel) channelEl.textContent = data.channel;

  const metaItems = card.querySelectorAll('#metadata-line span.inline-metadata-item');
  if (metaItems[0] && data.views) metaItems[0].textContent = data.views;
  if (metaItems[1] && data.uploadDate) metaItems[1].textContent = data.uploadDate;

  const badge = card.querySelector('.yt-badge-shape__text');
  if (badge && data.duration) badge.textContent = data.duration;

  if (data.avatarUrl) {
    const avatar = card.querySelector('#channel-thumbnail yt-img-shadow img#img');
    if (avatar) avatar.src = data.avatarUrl;
  }

  if (data.description) {
    const snippetEl = card.querySelector('yt-formatted-string.metadata-snippet-text');
    if (snippetEl) {
      const span = snippetEl.querySelector('span.yt-formatted-string');
      if (span) span.textContent = data.description;
      else snippetEl.textContent = data.description;
    }
  }
}

function applyInjection(card, context, data) {
  card.setAttribute(INJECTED_ATTR, '1');
  card.style.cursor = '';

  if (context === 'home' || context === 'sidebar') {
    injectLockupCard(card, data);
  } else if (context === 'shorts') {
    injectShortsCard(card, data);
  } else if (context === 'search') {
    injectSearchCard(card, data);
  }
}

// ---------- Selection mode ----------

let selectionData = null;
let selectionVideoType = 'video';

const overlay = document.createElement('div');
overlay.id = 'ytp-selection-overlay';
overlay.style.cssText = `
  position: fixed; inset: 0; z-index: 99998;
  background: rgba(0,0,0,0.35);
  cursor: crosshair;
  pointer-events: none;
  display: none;
`;

const selectionBanner = document.createElement('div');
selectionBanner.id = 'ytp-selection-banner';
selectionBanner.style.cssText = `
  position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
  z-index: 99999; background: #ff0000; color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px; font-weight: 600; padding: 8px 18px;
  border-radius: 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.5);
  pointer-events: none; display: none;
`;
// Banner text set dynamically in enterSelectionMode

document.addEventListener('DOMContentLoaded', () => {
  document.body.appendChild(overlay);
  document.body.appendChild(selectionBanner);
}, { once: true });

// Append immediately if DOM already ready
if (document.body) {
  document.body.appendChild(overlay);
  document.body.appendChild(selectionBanner);
}

let hoveredCard = null;

const VARIANT_COLORS = { A: '#2e7d32', B: '#1565c0' };

function enterSelectionMode(data, videoType) {
  selectionData = data;
  selectionVideoType = videoType;

  const color = VARIANT_COLORS[data.variant] || '#ff0000';
  selectionBanner.style.background = color;
  selectionBanner.textContent = `Variant ${data.variant}: click a card to place your thumbnail — Esc to cancel`;

  overlay.style.display = 'block';
  overlay.style.pointerEvents = 'all';
  selectionBanner.style.display = 'block';

  document.addEventListener('mousemove', onSelectionMouseMove);
  document.addEventListener('click', onSelectionClick, { capture: true });
  document.addEventListener('keydown', onSelectionKeyDown);
}

function exitSelectionMode() {
  overlay.style.pointerEvents = 'none';
  overlay.style.display = 'none';
  selectionBanner.style.display = 'none';
  selectionData = null;

  document.removeEventListener('mousemove', onSelectionMouseMove);
  document.removeEventListener('click', onSelectionClick, { capture: true });
  document.removeEventListener('keydown', onSelectionKeyDown);

  clearHover();
}

function onSelectionMouseMove(e) {
  // Temporarily disable the overlay so elementFromPoint works
  overlay.style.pointerEvents = 'none';
  const el = document.elementFromPoint(e.clientX, e.clientY);
  overlay.style.pointerEvents = 'all';

  const found = el ? findCardFromTarget(el) : null;

  if (found) {
    const { card, context } = found;
    // Only highlight cards matching the video type
    const isShortCtx = context === 'shorts';
    const wantShort = selectionVideoType === 'short';
    if (isShortCtx !== wantShort) {
      clearHover();
      return;
    }
    if (card !== hoveredCard) {
      clearHover();
      hoveredCard = card;
      card.setAttribute(HOVER_ATTR, '1');
      card.style.outline = '3px solid #ff0000';
      card.style.outlineOffset = '2px';
      card.style.borderRadius = '4px';
      card.style.cursor = 'pointer';
    }
  } else {
    clearHover();
  }
}

function clearHover() {
  if (hoveredCard) {
    hoveredCard.style.outline = '';
    hoveredCard.style.outlineOffset = '';
    hoveredCard.style.borderRadius = '';
    hoveredCard.style.cursor = '';
    hoveredCard.removeAttribute(HOVER_ATTR);
    hoveredCard = null;
  }
}

function onSelectionClick(e) {
  e.preventDefault();
  e.stopPropagation();

  overlay.style.pointerEvents = 'none';
  const el = document.elementFromPoint(e.clientX, e.clientY);
  overlay.style.pointerEvents = 'all';

  const found = el ? findCardFromTarget(el) : null;

  if (found) {
    const { card, context } = found;
    const isShortCtx = context === 'shorts';
    const wantShort = selectionVideoType === 'short';
    if (isShortCtx !== wantShort) return;

    if (!card.hasAttribute(INJECTED_ATTR)) {
      applyInjection(card, context, selectionData);
    }
    exitSelectionMode();
    // Notify popup
    chrome.runtime.sendMessage({ action: 'injected', count: 1 });
  }
}

function onSelectionKeyDown(e) {
  if (e.key === 'Escape') {
    exitSelectionMode();
    chrome.runtime.sendMessage({ action: 'selectionCancelled' });
  }
}

// ---------- Clear ----------

function clearAll() {
  exitSelectionMode();
  document.querySelectorAll(`[${INJECTED_ATTR}]`).forEach(card => {
    card.removeAttribute(INJECTED_ATTR);
    card.style.cursor = '';
  });
}

// ---------- Message listener ----------

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'ping') {
    sendResponse({ ok: true });
  } else if (message.action === 'startSelection') {
    enterSelectionMode(message.data, message.data.videoType);
    sendResponse({ ok: true });
  } else if (message.action === 'clear') {
    clearAll();
    sendResponse({ ok: true });
  }
  return true;
});
