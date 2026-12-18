# FrameGrid 0.3.0 Animations and Overlays Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add entrance styles, stagger, animated filtering, lightbox grow/slide motion, four overlay styles with color and opacity, and title-plus-caption text.

**Architecture:** Settings flow through the shared renderer (`framegrid_defaults/choices/normalize` and the template in `includes/gallery.php`), which emits classes and CSS variables; CSS does overlays and entrance styles; `assets/framegrid.js` does filter FLIP and lightbox motion with the Web Animations API.

**Tech Stack:** WordPress PHP 7.4+, plain ES5 front-end script, Gutenberg block (no build), Divi 5 module (webpack build), WordPress Playground for testing.

**Spec:** `docs/superpowers/specs/2026-12-18-animations-overlays-design.md`

## Global Constraints

- Requires WordPress 6.6, PHP 7.4. No new dependencies in shipped code.
- Existing galleries render identically except lightbox and filter motion.
- Everything that moves checks `prefers-reduced-motion: reduce` and does nothing when it is set.
- Without JavaScript, all images stay visible.
- Version 0.3.0 in `framegrid.php`, `readme.txt` stable tag and changelog, `block/block.json`, `divi/visual-builder/package.json`.

## Review Focus

- Rapid repeated filter clicks: no image left hidden-but-should-show or stuck at partial opacity.
- Lightbox opened from a thumbnail scrolled offscreen or filtered out on close: falls back to a fade, no fly to a wrong spot.
- Overlay color input that isn't a color (shortcode `overlay_color="red;background:url(x)"`): dropped, never printed into `style`.
- Divi global color (`$variable({...gcid...})$`): resolved to a real color or dropped.
- Images with no caption in `tint`/`center` styles: wash and icon still show; no empty `figcaption`.

---

### Task 1: Renderer settings and markup (`includes/gallery.php`)

**Files:** Modify `includes/gallery.php`. Test: `$SCRATCH/tests/render-test.php` (run inside Playground).

**Produces:** classes `framegrid--overlay-{gradient|tint|center|panel}`, `framegrid--stagger`, `framegrid--anim-{zoom|blur}`; CSS vars `--fg-overlay` (only when a color is set) and `--fg-overlay-o` (0 to 1); caption markup `<span class="framegrid__title">` + `<span class="framegrid__text">` when source is `both`; decorative `<span class="framegrid__caption" aria-hidden="true">` when an overlay wash/icon is needed and there's no text; icon `<span class="framegrid__icon">` (zoom for lightbox/file, arrow for attachment/custom) inside the caption in `center` style for linked images; function `framegrid_sanitize_color( $value ): string`.

- [ ] Write `render-test.php` asserting: default render has `framegrid--overlay-gradient` and no `--fg-overlay:`; `overlayColor => 'red;x:y'` prints no `--fg-overlay`; `'#ff0000'` and `'rgba(0,0,0,.5)'` print; `overlayOpacity => 150` clamps to `--fg-overlay-o:1`; `captionSource => both` gives both spans and lightbox `data-fg-caption` "Title\nCaption"; `center` style with an uncaptioned linked image gives an aria-hidden span with an icon and no `<figcaption>`; shortcode `overlay="tint" stagger="true" animation="blur"` maps correctly.
- [ ] Run it, see it fail.
- [ ] Implement: new defaults/choices/int range/boolean, shortcode map, `framegrid_sanitize_color` (hex 3/4/6/8, `rgb[a]()`/`hsl[a]()` with digits, `.`, `%`, `,`, spaces, `/`, `deg`; resolve `$variable(` via `ET\Builder\Packages\StyleLibrary\Utils\Utils::resolve_global_color_to_value` when that class exists), `prepare_items` keeps title and caption separately.
- [ ] Run it, see it pass. Commit.

### Task 2: Stylesheet (`assets/framegrid.css`)

- [ ] Entrance `zoom` (scale .92) and `blur` (blur 12px) states; `filter` added to the item transition.
- [ ] Overlay styles: tint/center wash on the caption at `inset:0` using `--fg-overlay`, falling back to `--fg-accent`, then `#111827`, at `--fg-overlay-o`; gradient uses `--fg-overlay`, falling back to `#000`; panel solid bar with `clip-path` wipe in hover mode; center flex column with icon; `--fg-overlay-text` (default `#fff`); title bold; lift-hover keeps the caption aligned with the lifted link.
- [ ] `.framegrid__items { position: relative }` for leaving items; lightbox caption `white-space: pre-line`.
- [ ] Reduced-motion block covers the new states. Verify visually in Playground (Task 5).

### Task 3: Script (`assets/framegrid.js`)

**Interfaces:** `motionOK(): boolean`; `applyFilter( gallery, filter )`; lightbox `show( index, dir )` where `dir` is -1, 0 or 1; `requestClose()`.

- [ ] Stagger: in the observer callback, items entering in one batch get `transition-delay` `i * 80ms` (cap 8), cleared after 1 s.
- [ ] Filter FLIP: measure visible items, take leaving items out of flow (`fg-leaving`, absolute at their offsets), unhide entering, relayout justified (skip `fg-leaving`), animate staying from old rect, entering 0 to 1 opacity and .85 to 1 scale, leaving out then `hidden`. A new click first calls `finish()` on running animations. Revealed items get `fg-in` with transitions suppressed.
- [ ] Lightbox: target rect computed from `data-fg-width/height` fitted in the stage (no upscaling); a ghost of `thumb.currentSrc` flies from a crop-transform (uniform scale plus `clip-path: inset(... round r)`) to the target, then hands off to the real image on load; close reverses it on the real image when the current thumbnail is visible on screen, otherwise fades; Esc goes through `cancel` to `requestClose()`; prev/next/swipe slide 40 px with a fade.
- [ ] Gate everything on the script running only when needed: also enqueue the script when overlays need nothing extra (no change); enqueue rule unchanged.
- [ ] Measure the gzipped size; update the readme claim if it's over 4 KB.

### Task 4: Editors (block and Divi 5)

- [ ] `block/block.json` new attributes; `block/index.js`: entrance options, Stagger toggle (when animation is not none), Caption text "Title and caption", and, when the caption style is overlay or hover: Overlay style, Overlay color (`ColorPalette` with the theme palette from `useSettings('color.palette')`), Overlay opacity range.
- [ ] Divi `src/module.json`: new options and fields (`divi/toggle`, `divi/select`, `divi/color-picker`, `divi/range` 0 to 100 `%`); `index.jsx` TOGGLES plus `stagger`, INTEGERS plus `overlayOpacity`; `divi/server/index.php` toggles plus `stagger`. `npm install && npm run build`.

### Task 5: Verify end to end, docs, version

- [ ] Playground with the plugin mounted (and Divi from the sandbox if it boots): pages for each overlay style, both hover and always, filters, lightbox; Playwright screenshots and checks (computed styles, animations run, reduced-motion emulation, no console errors, filtering clicked fast five times ends with the right images visible).
- [ ] Readme: features, shortcode attributes, FAQ for `--fg-overlay-text`, changelog 0.3.0; version bumps. Commit.
