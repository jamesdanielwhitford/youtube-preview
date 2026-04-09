# YouTube Thumbnail Previewer

A Chrome/Brave extension that lets YouTube creators preview how their video thumbnail, title, and metadata will look in the YouTube feed — before publishing.

Supports A/B testing: load two different thumbnails/titles side by side on the same page to compare at a glance.

## Features

- Replace any video card on the page with your own thumbnail, title, channel name, avatar, view count, upload date, and duration
- A/B mode: configure two variants and place them on different cards on the same screen
- Works on the home feed, watch page sidebar, Shorts shelf, and search results
- Thumbnail and avatar can be uploaded as a file or entered as a URL
- Selection mode: click "Pick a card to replace" then click any card on the page — no bulk replacement
- Persists your entered data across sessions

## Installation (Chrome / Brave)

1. Clone or download this repository
2. Open `chrome://extensions` (or `brave://extensions`)
3. Enable **Developer mode** (toggle in the top right)
4. Click **Load unpacked**
5. Select the root folder of this repository
6. The extension icon will appear in your toolbar

## Usage

1. Navigate to YouTube
2. Click the extension icon
3. Fill in your video details under the **A** tab (and optionally **B** for A/B testing)
4. Click **Pick a card to replace (A)** — the popup closes and a coloured banner appears at the top of the YouTube page
5. Hover over any video card to highlight it, then click to replace it with your preview
6. Press **Esc** to cancel selection without replacing anything
7. Repeat for as many cards as you want, switching between A and B tabs to place both variants
8. Click **Clear all** to restore all cards to their original state

## File structure

```
manifest.json       Extension manifest (MV3)
content.js          Content script — DOM manipulation and selection mode
popup.html          Extension popup UI
popup.css           Popup styles
popup.js            Popup logic
icons/              Extension icons
```
