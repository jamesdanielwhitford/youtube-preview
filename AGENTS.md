# Agent Guide — YouTube Thumbnail Previewer

This file helps AI agents assist users with this Chrome extension.

## What this extension does

Replaces YouTube video cards in the DOM with user-supplied preview data (thumbnail, title, channel name, avatar, views, date, duration). Supports A/B testing by letting the user place two different variants on different cards on the same page simultaneously.

## Key files

| File | Purpose |
|---|---|
| `manifest.json` | MV3 manifest. Permissions: `storage`, `scripting`, `tabs`. Host: `https://www.youtube.com/*` |
| `content.js` | Injected into YouTube. Handles selection mode (overlay + banner), card detection, and DOM injection per context |
| `popup.html` | Extension popup. A/B tabs, fields per variant, mini-preview |
| `popup.js` | Popup logic. Saves state to `chrome.storage.local`, sends messages to content script |
| `popup.css` | Popup styles. A = green accent, B = blue accent |

## How to install and test locally

1. Go to `chrome://extensions` or `brave://extensions`
2. Enable Developer mode (top-right toggle)
3. Click "Load unpacked" and select this folder
4. Open YouTube, click the extension icon, fill in details, click "Pick a card to replace"
5. After any code change: click the refresh icon on the extension card in `chrome://extensions`, then hard-reload the YouTube tab

## YouTube DOM contexts

The extension handles four card types. Selectors are stable semantic class names (not hashed).

| Context | Outer element | Page URL pattern |
|---|---|---|
| Home feed | `ytd-rich-item-renderer` | `youtube.com/` |
| Watch sidebar | `yt-lockup-view-model` (inside `#secondary`) | `youtube.com/watch` |
| Shorts shelf | `ytm-shorts-lockup-view-model-v2` | `youtube.com/` |
| Search results | `ytd-video-renderer` | `youtube.com/results` |

### Key selectors per context

**Home feed / Watch sidebar (lockup pattern):**
- Thumbnail img: `yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost`
- Title: `a.ytLockupMetadataViewModelTitle span.yt-core-attributed-string`
- Channel/views/date: `span.ytContentMetadataViewModelMetadataText` — index 0 = channel, 1 = views, 2 = date
- Avatar: `img.yt-spec-avatar-shape__image`
- Duration badge: `.yt-badge-shape__text`

**Shorts shelf:**
- Thumbnail img: `yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost`
- Title: `h3.shortsLockupViewModelHostMetadataTitle a span.yt-core-attributed-string`
- Views: `.shortsLockupViewModelHostOutsideMetadataSubhead span`
- No avatar or date on Shorts cards

**Search results (old renderer pattern):**
- Thumbnail img: `ytd-thumbnail a#thumbnail yt-image img.ytCoreImageHost`
- Title: `a#video-title`
- Channel: `ytd-channel-name#channel-name a.yt-simple-endpoint`
- Views/date: `#metadata-line span.inline-metadata-item` — index 0 = views, 1 = date
- Avatar: `#channel-thumbnail yt-img-shadow img#img`
- Description snippet: `yt-formatted-string.metadata-snippet-text span.yt-formatted-string`
- Duration badge: `.yt-badge-shape__text`

## Content script architecture

- **No Shadow DOM** on any of these elements — all accessible via standard `querySelector`
- `INJECTED_ATTR = 'data-ytp-injected'` is set on replaced cards to prevent double-injection
- `HOVER_ATTR = 'data-ytp-hover'` is set on the card currently under the cursor during selection
- Selection mode uses a fullscreen overlay div (`#ytp-selection-overlay`) to intercept clicks and a banner (`#ytp-selection-banner`) to instruct the user
- The overlay is temporarily set to `pointer-events: none` during `elementFromPoint` calls so the underlying card can be found
- `findCardFromTarget(el)` walks up from any clicked element to find the nearest matching card container

## Messaging (popup → content script)

All messages are sent via `chrome.tabs.sendMessage`. The popup calls `ensureContentScript(tabId)` first which pings the content script and injects `content.js` via `chrome.scripting.executeScript` if it doesn't respond.

| Message action | Direction | Payload |
|---|---|---|
| `ping` | popup → content | none — used to check if content script is alive |
| `startSelection` | popup → content | `data` object with all variant fields including `variant` ('A' or 'B') and `videoType` |
| `clear` | popup → content | none |
| `injected` | content → popup | `{ count: 1 }` |
| `selectionCancelled` | content → popup | none |

## State persistence

Saved to `chrome.storage.local` under key `ytpData`. Shape:
```js
{
  A: { thumbnailUrl, thumbnailDataUrl, title, channel, avatarUrl, avatarDataUrl, views, uploadDate, duration, description, videoType },
  B: { ...same },
  activeVariant: 'A' | 'B'
}
```
`thumbnailDataUrl` and `avatarDataUrl` are base64 data URLs from file uploads.

## Common issues

**"Could not reach YouTube tab"** — content script not injected yet. `ensureContentScript` handles this automatically by injecting on demand.

**Card not found during selection** — YouTube uses SPA navigation; if the page just loaded, cards may not be in the DOM yet. The user should scroll to make cards visible before selecting.

**Styles not updating after code changes** — must reload the extension in `chrome://extensions` AND hard-reload (`Cmd+Shift+R`) the YouTube tab.
