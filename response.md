# YouTube HTML Structure Inspection — Full Findings

Here is a complete structured reference for building a Chrome extension content script to inspect and manipulate YouTube video cards across all four contexts.

---

## ✅ Global Notes (Apply to All Contexts)

**Shadow DOM:** None. No `ytd-*` or `yt-*` custom elements use Shadow DOM. All content is in the regular light DOM and fully accessible via `document.querySelector()`.

**Class name stability:** Class names are **semantic and stable** (not hashed). They follow consistent naming patterns like `ytLockupViewModelHost`, `ytContentMetadataViewModelMetadataText`, etc. They are safe to use as CSS selectors.

**`id` attributes:** `ytd-rich-item-renderer` has **no `id`**. The inner `DIV#content` has `id="content"`. The `ytd-video-renderer` (search) uses several stable `id` attributes like `#dismissible`, `#thumbnail`, `#video-title`, `#channel-name`, `#metadata-line`.

**Video ID encoding:** The video ID appears in two places — the `href` attribute of anchor tags (as `/watch?v=VIDEO_ID`) and as a class on the inner host `DIV` like `content-id-VIDEO_ID` (e.g., `content-id-1WiuxWRaQpY`).

**`data-*` attributes:** None found on any video card elements in any context.

---

## 1. Home Page Video Cards

### Outermost Repeating Element
```
ytd-rich-item-renderer
```
Its parent hierarchy:
```
ytd-browse > ytd-two-column-browse-results-renderer > ytd-rich-grid-renderer > div#contents > ytd-rich-item-renderer
```

### Key `ytd-rich-item-renderer` attributes
```html
class="style-scope ytd-rich-grid-renderer"
items-per-row="3"
lockup="true"
rendered-from-rich-grid=""
is-in-first-column=""
```

### HTML Snippet (redacted)
```html
<ytd-rich-item-renderer class="style-scope ytd-rich-grid-renderer" lockup="true">
  <div id="content" class="style-scope ytd-rich-item-renderer">
    <yt-lockup-view-model>
      <div class="ytLockupViewModelHost ytLockupViewModelVertical content-id-VIDEO_ID ytLockupViewModelRichGridLegacyMargin ytLockupViewModelFlexNone">
        <a class="ytLockupViewModelContentImage" href="/watch?v=VIDEO_ID">
          <yt-thumbnail-view-model class="ytThumbnailViewModelHost ytThumbnailViewModelAspectRatio16By9 ytThumbnailViewModelLarge">
            <div class="ytThumbnailViewModelImage">
              <img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill" alt="">
            </div>
            <yt-thumbnail-bottom-overlay-view-model class="ytThumbnailBottomOverlayViewModelHost">
              <yt-thumbnail-badge-view-model class="ytThumbnailBadgeViewModelHost">
                <badge-shape class="yt-badge-shape yt-badge-shape--thumbnail-default-redesign">
                  <div class="yt-badge-shape__text">9:50</div>
                </badge-shape>
              </yt-thumbnail-badge-view-model>
            </yt-thumbnail-bottom-overlay-view-model>
          </yt-thumbnail-view-model>
        </a>
        <div class="ytLockupViewModelMetadata">
          <yt-lockup-metadata-view-model class="ytLockupMetadataViewModelHost ytLockupMetadataViewModelVertical ytLockupMetadataViewModelRichGridLegacyTypography">
            <div class="ytLockupMetadataViewModelTextContainer">
              <h3 class="ytLockupMetadataViewModelHeadingReset">
                <a class="ytLockupMetadataViewModelTitle" href="/watch?v=VIDEO_ID">
                  <span class="yt-core-attributed-string">VIDEO TITLE</span>
                </a>
              </h3>
              <div class="ytLockupMetadataViewModelMetadata">
                <yt-content-metadata-view-model class="ytContentMetadataViewModelHost">
                  <div class="ytContentMetadataViewModelMetadataRow">
                    <!-- channel name, views, date as SPANs -->
                    <span class="yt-core-attributed-string ytContentMetadataViewModelMetadataText">
                      <a class="yt-core-attributed-string__link" href="/@CHANNEL_HANDLE">Channel Name</a>
                    </span>
                  </div>
                </yt-content-metadata-view-model>
              </div>
            </div>
          </yt-lockup-metadata-view-model>
        </div>
      </div>
    </yt-lockup-view-model>
  </div>
</ytd-rich-item-renderer>
```

### Selector Paths
| Element | Selector |
|---|---|
| Thumbnail `<img>` | `ytd-rich-item-renderer yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost` |
| Title `<a>` | `ytd-rich-item-renderer a.ytLockupMetadataViewModelTitle` |
| Title text | `ytd-rich-item-renderer h3.ytLockupMetadataViewModelHeadingReset > a.ytLockupMetadataViewModelTitle` |
| Channel name | `ytd-rich-item-renderer span.ytContentMetadataViewModelMetadataText a.yt-core-attributed-string__link` |
| View count/metadata | `ytd-rich-item-renderer span.ytContentMetadataViewModelMetadataText` (multiple — first = channel, second = views, third = date) |
| Duration badge | `ytd-rich-item-renderer .yt-badge-shape__text` |
| Video ID (from class) | `div.ytLockupViewModelHost[class*="content-id-"]` → parse `content-id-XXXX` from classList |

### Key Custom Elements Used
`ytd-rich-item-renderer` → `yt-lockup-view-model` → `yt-thumbnail-view-model` → `yt-thumbnail-bottom-overlay-view-model` → `yt-thumbnail-badge-view-model` → `badge-shape` → `yt-lockup-metadata-view-model` → `yt-content-metadata-view-model`

**Layout discriminator:** Inner host `DIV` has class `ytLockupViewModelVertical` (vertical card layout, large thumbnail).

---

## 2. "Up Next" / Recommended Sidebar (Watch Page)

### Outermost Repeating Element
```
yt-lockup-view-model
```
(Note: on the sidebar, `yt-lockup-view-model` is the **direct repeating item** — no wrapping `ytd-rich-item-renderer`)

Its parent hierarchy:
```
ytd-watch-flexy > div#columns > div#secondary > div#secondary-inner > div#related
  > ytd-watch-next-secondary-results-renderer > div#items
    > ytd-item-section-renderer > div#contents > yt-lockup-view-model
```

### HTML Snippet
```html
<yt-lockup-view-model class="ytd-item-section-renderer lockup ytLockupViewModelWrapper">
  <div class="ytLockupViewModelHost ytLockupViewModelHorizontal content-id-VIDEO_ID ytLockupViewModelCompact ytLockupViewModelFlexNone">
    <a class="ytLockupViewModelContentImage" href="/watch?v=VIDEO_ID">
      <yt-thumbnail-view-model class="ytThumbnailViewModelHost ytThumbnailViewModelAspectRatio16By9 ytThumbnailViewModelMedium">
        <div class="ytThumbnailViewModelImage">
          <img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill" alt="">
        </div>
        <yt-thumbnail-bottom-overlay-view-model ...>
          <!-- duration badge -->
        </yt-thumbnail-bottom-overlay-view-model>
      </yt-thumbnail-view-model>
    </a>
    <div class="ytLockupViewModelMetadata">
      <yt-lockup-metadata-view-model class="ytLockupMetadataViewModelHost ytLockupMetadataViewModelVertical ytLockupMetadataViewModelStandard">
        <div class="ytLockupMetadataViewModelTextContainer">
          <h3 class="ytLockupMetadataViewModelHeadingReset">
            <a class="ytLockupMetadataViewModelTitle" href="/watch?v=VIDEO_ID">
              <span class="yt-core-attributed-string">VIDEO TITLE</span>
            </a>
          </h3>
          <div class="ytLockupMetadataViewModelMetadata">
            <yt-content-metadata-view-model class="ytContentMetadataViewModelHost">
              <div class="ytContentMetadataViewModelMetadataRow">
                <span class="yt-core-attributed-string ytContentMetadataViewModelMetadataText">Channel Name</span>
                <span class="yt-core-attributed-string ytContentMetadataViewModelMetadataText">1.2M views</span>
                <span class="yt-core-attributed-string ytContentMetadataViewModelMetadataText">2 wk ago</span>
              </div>
            </yt-content-metadata-view-model>
          </div>
        </div>
      </yt-lockup-metadata-view-model>
    </div>
  </div>
</yt-lockup-view-model>
```

### Selector Paths
| Element | Selector |
|---|---|
| Thumbnail `<img>` | `#secondary yt-lockup-view-model yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost` |
| Title `<a>` | `#secondary yt-lockup-view-model a.ytLockupMetadataViewModelTitle` |
| Channel name | `#secondary yt-lockup-view-model span.ytContentMetadataViewModelMetadataText:first-of-type` |
| View count | `#secondary yt-lockup-view-model span.ytContentMetadataViewModelMetadataText:nth-of-type(2)` |
| Container element | `ytd-watch-next-secondary-results-renderer` |

**Layout discriminator vs. homepage:** Inner host `DIV` has `ytLockupViewModelHorizontal` + `ytLockupViewModelCompact` (instead of `ytLockupViewModelVertical`). Thumbnail size class is `ytThumbnailViewModelMedium` (vs `ytThumbnailViewModelLarge` on homepage).

---

## 3. Shorts Shelf on Home Page

### Container Hierarchy
```
ytd-rich-section-renderer > div#content > ytd-rich-shelf-renderer#shorts-shelf
  > div#dismissible > div#contents-container > div#contents
    > ytd-rich-item-renderer[is-shelf-item] > div#content
      > ytm-shorts-lockup-view-model-v2
        > ytm-shorts-lockup-view-model
```

### Outermost Repeating Element
```
ytm-shorts-lockup-view-model-v2
```
(wraps `ytm-shorts-lockup-view-model`)

The `ytd-rich-shelf-renderer` for Shorts is identified by the shelf title `"Shorts"` (in `h2` inside `#rich-shelf-header`).

### HTML Snippet
```html
<ytm-shorts-lockup-view-model-v2>
  <ytm-shorts-lockup-view-model class="shortsLockupViewModelHost">
    <a class="shortsLockupViewModelHostEndpoint reel-item-endpoint" href="/shorts/SHORTS_ID">
      <div class="shortsLockupViewModelHostThumbnailParentContainer shortsLockupViewModelHostThumbnailParentContainerRounded">
        <yt-thumbnail-view-model class="ytThumbnailViewModelHost ytThumbnailViewModelAspectRatio2By3 ytThumbnailViewModelMedium">
          <div class="ytThumbnailViewModelImage">
            <img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill" alt="">
          </div>
        </yt-thumbnail-view-model>
      </div>
    </a>
    <div class="shortsLockupViewModelHostOutsideMetadata shortsLockupViewModelHostMetadataRounded">
      <h3 class="shortsLockupViewModelHostMetadataTitle shortsLockupViewModelHostOutsideMetadataTitle">
        <a class="shortsLockupViewModelHostEndpoint shortsLockupViewModelHostOutsideMetadataEndpoint" href="/shorts/SHORTS_ID">
          <span class="yt-core-attributed-string">SHORTS TITLE</span>
        </a>
      </h3>
      <div class="shortsLockupViewModelHostOutsideMetadataSubhead">
        <span class="yt-core-attributed-string">1.2M views</span>
      </div>
    </div>
  </ytm-shorts-lockup-view-model>
</ytm-shorts-lockup-view-model-v2>
```

### Selector Paths
| Element | Selector |
|---|---|
| Thumbnail `<img>` | `ytm-shorts-lockup-view-model-v2 yt-thumbnail-view-model div.ytThumbnailViewModelImage img.ytCoreImageHost` |
| Title `<a>` | `ytm-shorts-lockup-view-model-v2 h3.shortsLockupViewModelHostMetadataTitle > a` |
| Title text | `ytm-shorts-lockup-view-model-v2 a.shortsLockupViewModelHostOutsideMetadataEndpoint span` |
| View count | `ytm-shorts-lockup-view-model-v2 .shortsLockupViewModelHostOutsideMetadataSubhead span` |
| Video link | `ytm-shorts-lockup-view-model-v2 a.reel-item-endpoint` → `href="/shorts/SHORTS_ID"` |

**Key difference from regular video:** Thumbnail aspect ratio is `ytThumbnailViewModelAspectRatio2By3` (2:3 portrait) vs `ytThumbnailViewModelAspectRatio16By9` (16:9 landscape). Links go to `/shorts/ID` not `/watch?v=ID`.

---

## 4. Search Results Page

### Outermost Repeating Element
```
ytd-video-renderer
```
Its parent hierarchy:
```
ytd-search > ytd-two-column-search-results-renderer > div#primary
  > ytd-section-list-renderer > div#contents
    > ytd-item-section-renderer > div#contents > ytd-video-renderer
```

**This is the "classic" renderer** — it does NOT use `yt-lockup-view-model` internally. It uses the older `ytd-thumbnail` + `yt-image` pattern for the thumbnail, and `ytd-channel-name` for the channel.

### Key `ytd-video-renderer` attributes
```html
class="style-scope ytd-item-section-renderer"
bigger-thumbs-style="BIG"
lockup="true"
is-search=""
use-search-ui=""
use-bigger-thumbs=""
```

### HTML Snippet
```html
<ytd-video-renderer lockup="true" is-search="" use-bigger-thumbs="">
  <div id="dismissible" class="ytd-video-renderer">
    <!-- LEFT: Thumbnail -->
    <ytd-thumbnail class="ytd-video-renderer" size="large">
      <a id="thumbnail" class="yt-simple-endpoint inline-block" href="/watch?v=VIDEO_ID">
        <yt-image>
          <img class="ytCoreImageHost ytCoreImageFillParentHeight ytCoreImageFillParentWidth ytCoreImageContentModeScaleAspectFill" alt="">
        </yt-image>
        <div id="overlays">
          <ytd-thumbnail-overlay-time-status-renderer>
            <div class="thumbnail-overlay-badge-shape">
              <badge-shape class="yt-badge-shape yt-badge-shape--thumbnail-default-redesign">
                <div class="yt-badge-shape__text">8:27</div>
              </badge-shape>
            </div>
          </ytd-thumbnail-overlay-time-status-renderer>
        </div>
      </a>
    </ytd-thumbnail>
    <!-- RIGHT: Text -->
    <div class="text-wrapper ytd-video-renderer">
      <div id="meta" class="ytd-video-renderer">
        <div id="title-wrapper">
          <h3 class="title-and-badge ytd-video-renderer">
            <a id="video-title" class="yt-simple-endpoint" href="/watch?v=VIDEO_ID">
              VIDEO TITLE
            </a>
          </h3>
        </div>
        <ytd-video-meta-block>
          <div id="metadata">
            <div id="byline-container">
              <ytd-channel-name id="channel-name" class="long-byline">
                <div id="container">
                  <yt-formatted-string id="text" class="complex-string">
                    <a class="yt-simple-endpoint yt-formatted-string" href="/@CHANNEL">Channel Name</a>
                  </yt-formatted-string>
                </div>
              </ytd-channel-name>
            </div>
            <div id="metadata-line">
              <span class="inline-metadata-item">726K views</span>
              <span class="inline-metadata-item">7 months ago</span>
            </div>
          </div>
        </ytd-video-meta-block>
      </div>
    </div>
  </div>
</ytd-video-renderer>
```

### Selector Paths
| Element | Selector |
|---|---|
| Thumbnail `<img>` | `ytd-video-renderer ytd-thumbnail a#thumbnail yt-image img.ytCoreImageHost` |
| Title `<a>` | `ytd-video-renderer a#video-title` |
| Channel name `<a>` | `ytd-video-renderer ytd-channel-name#channel-name a.yt-simple-endpoint` |
| View count | `ytd-video-renderer span.inline-metadata-item:first-of-type` |
| Upload date | `ytd-video-renderer span.inline-metadata-item:last-of-type` |
| Duration badge | `ytd-video-renderer .yt-badge-shape__text` |

---

## Summary Comparison Table

| Context | Outer element | Thumbnail element | Title selector | Channel selector | Thumbnail aspect class | Layout |
|---|---|---|---|---|---|---|
| Home feed | `ytd-rich-item-renderer` | `yt-thumbnail-view-model > div.ytThumbnailViewModelImage > img` | `a.ytLockupMetadataViewModelTitle` | `span.ytContentMetadataViewModelMetadataText a` | `ytThumbnailViewModelAspectRatio16By9` + `Large` | Vertical card |
| Sidebar / Up Next | `yt-lockup-view-model` | `yt-thumbnail-view-model > div.ytThumbnailViewModelImage > img` | `a.ytLockupMetadataViewModelTitle` | `span.ytContentMetadataViewModelMetadataText` (1st) | `ytThumbnailViewModelAspectRatio16By9` + `Medium` | Horizontal compact |
| Shorts shelf | `ytm-shorts-lockup-view-model-v2` | `yt-thumbnail-view-model > div.ytThumbnailViewModelImage > img` | `h3.shortsLockupViewModelHostMetadataTitle > a` | *(no channel name, just view count)* | `ytThumbnailViewModelAspectRatio2By3` + `Medium` | Vertical portrait |
| Search results | `ytd-video-renderer` | `ytd-thumbnail a#thumbnail yt-image img` | `a#video-title` | `ytd-channel-name a.yt-simple-endpoint` | *(old `ytd-thumbnail` — no aspect class)* | Horizontal large |

---

## Recommendations for Your Extension

**To detect context in a content script:**
- `window.location.pathname === '/'` → home feed → target `ytd-rich-item-renderer`
- `window.location.pathname.startsWith('/watch')` → sidebar → target `#secondary yt-lockup-view-model`
- `window.location.pathname.startsWith('/results')` → search → target `ytd-video-renderer`
- Shorts shelf is on the home page inside `ytd-rich-shelf-renderer` containing `ytm-shorts-lockup-view-model-v2`

**To get video ID from any card:**
```js
// From href
const href = el.querySelector('a[href*="/watch"]')?.getAttribute('href') || '';
const videoId = new URLSearchParams(href.split('?')[1]).get('v');

// OR from content-id class (home/sidebar only)
const contentIdClass = [...el.querySelector('.ytLockupViewModelHost')?.classList]
  .find(c => c.startsWith('content-id-'));
const videoId = contentIdClass?.replace('content-id-', '');

// For Shorts
const shortsHref = el.querySelector('a[href*="/shorts/"]')?.getAttribute('href') || '';
const shortsId = shortsHref.split('/shorts/')[1];
```

**Class name stability:** All class names are semantic and appear to be stable across page loads. There are no hashed/randomized class names. The `yt-*` prefix is used for newer view model components; `ytd-*` for older Polymer-based components. Both coexist on the same page.