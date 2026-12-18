# FrameGrid 0.3.0: animations and overlays (short design)

Approved by Shannon 2026-12-18 ("sounds right, run with it").

## Intent

FrameGrid's motion and overlays are thin: two entrance styles, filters that pop, a lightbox that only fades, and one overlay look (black gradient, caption or title only). Add more motion and real overlay styles without breaking the plugin's promises: CSS-first, tiny script, reduced motion respected, the same options in the block, the Divi 5 module and the shortcode.

## Goals

- Entrance animations: add **zoom-in** and **blur-in**; add a **stagger** toggle (items entering together come in one after another).
- **Animated filtering**: leaving images fade and shrink out, staying images glide to their new spots, new ones fade and grow in. No setting; on whenever the script runs.
- **Lightbox motion**: opens by growing out of the clicked thumbnail, shrinks back on close, slides between images. No setting.
- **Overlay style** for overlay captions: `gradient` (today's look, default), `tint` (full color wash), `center` (wash, centered text, zoom or link icon), `panel` (solid bar at the bottom; wipes up on hover).
- **Overlay color** (default: `--fg-accent`, then near-black) and **overlay opacity** (0 to 100, default 70).
- **Caption text: title and caption** together, in the grid and the lightbox.

## Non-goals and anti-goals

- No settings page, no new libraries, no jQuery.
- Existing galleries must look the same after updating, except the lightbox and filter motion (that's the point of the change).
- Anti-goal: anything that moves for visitors who prefer reduced motion, or that hides images when the script fails.

## Constraints

- Every new option goes in four places: renderer defaults and validation (`includes/gallery.php`), block (`block/block.json`, `block/index.js`), Divi 5 module (`divi/visual-builder/src/module.json`, `index.jsx`, `divi/server/index.php`, rebuilt bundle), and the shortcode map and readme.
- Divi color fields can save global color references (`$variable(...)$`); the renderer resolves them with Divi's own helper when Divi is loaded.
- Script stays small. If it goes over the readme's 4 KB gzipped claim, update the claim honestly.

## Approaches

1. **Web Animations API in the existing script, CSS for overlays (picked).** Filter and lightbox motion use `element.animate()`, which doesn't fight the stylesheet's own transitions and needs no extra CSS states. Overlays and entrance styles are pure CSS classes.
2. CSS classes and transitions only. Smaller script, but filter reflow (FLIP) and grow-from-thumbnail can't be done without measuring in JS anyway, and juggling transition states between entrance and filter animations is fragile.
3. Add a small animation library. Rejected: against the plugin's size promise.

## Decided

- New block attributes: `stagger` (bool, false), `overlayStyle` (`gradient|tint|center|panel`), `overlayColor` (CSS color string, empty = accent), `overlayOpacity` (int 0 to 100, 70). `animation` gains `zoom` and `blur`; `captionSource` gains `both`.
- Shortcode: `stagger`, `overlay`, `overlay_color`, `overlay_opacity`; existing `animation` and `caption_source` gain the new values.
- Lightbox and filter motion are not settings (my call: fewer knobs, matches the plugin's style).
- Overlay text color is a CSS variable only (`--fg-overlay-text`, default white), like `--fg-accent-text`.
- Release as 0.3.0.

## Left to the builder

Easing and durations, icon artwork, exact overlay padding and type sizes, how rapid repeated filter clicks are handled (must not leave images stuck hidden or half-faded).
