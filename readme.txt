=== FrameGrid ===
Contributors: sbinternet
Tags: gallery, image gallery, masonry, lightbox, photo gallery
Requires at least: 6.6
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 0.3.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Lightweight image galleries with grid, masonry and justified layouts, hover effects, overlays, animations, filters and a built-in lightbox.

== Description ==

FrameGrid adds a gallery block, a native Divi 5 module, saved galleries, and a `[framegrid]` shortcode. It is built to stay small: the three layouts are pure CSS, and the only script (about 6 KB gzipped, no jQuery) is loaded only on pages whose galleries use the lightbox, filters, entrance animations or justified rows.

Features:

* Grid, masonry and justified-row layouts
* Separate column counts for desktop, tablet and mobile
* Grid crop shapes: square, 4:3, 3:2, 16:9, 3:4, 2:3 or original
* Adjustable spacing and corner radius
* Hover effects: zoom, lift, grayscale to color, dim
* Soft or strong shadows
* Captions below the image, as an overlay, or as an overlay on hover, showing the image caption, title, or both
* Overlay styles: gradient, tint, centered with a zoom or link icon, or a panel that slides up, in any color and opacity
* Fade, rise, zoom or blur entrance animations, optionally staggered so images arrive one after another
* Built-in lightbox that grows out of the clicked image and slides between images, with keyboard, swipe, captions, a counter and preloading of the next and previous images
* Filter buttons built from per-image tags; images glide into their new places as you filter
* All motion is skipped for visitors who prefer reduced motion
* Per-image custom links
* Optional shuffled order
* Responsive `srcset` and native lazy loading from WordPress core
* Native Divi 5 module with a live Visual Builder preview
* Saved galleries under **Galleries** in wp-admin, placed anywhere with a short `[framegrid id="…"]` code
* No settings page, no custom tables, no external services

Native Divi 5 integration is included. Find **FrameGrid Gallery** in the Divi 5 module library; it has the same options as the block, with images chosen in Divi's own gallery picker. The builder preview is rendered by the same code as the published page. Justified rows use the CSS-only layout in the builder and are fine-tuned on the published page.

== Installation ==

1. Upload the `framegrid` folder to `/wp-content/plugins/`, or install the ZIP through Plugins > Add Plugin > Upload Plugin.
2. Activate FrameGrid.
3. Edit a post or page and add the **FrameGrid Gallery** block, or add the **FrameGrid Gallery** module in the Divi 5 Visual Builder.
4. Pick images, then set the layout, effects, captions, links and filters in the block sidebar or module settings.

For Divi 4, other page builders, widgets or the classic editor, go to **Galleries > Add New Gallery**, build the gallery, publish it, and paste its shortcode (shown in the sidebar and in the Galleries list) wherever you want it.

== Shortcode ==

Use the shortcode in classic content, widgets, Divi 4, or another page builder's text or code module.

The easiest way is a saved gallery. Create it under **Galleries**, then paste its shortcode:

`[framegrid id="42"]`

Editing the gallery updates every page that uses it. Only published galleries are shown to visitors; drafts are visible only to people who can edit them, so you can preview a draft inside your page builder.

You can also build a gallery inline, without saving it first:

`[framegrid ids="12,15,18,21" layout="masonry" columns="4" hover="grayscale" captions="hover"]`

Inline attributes and their defaults:

* `ids`: comma-separated attachment IDs (required)
* `layout`: `grid`, `masonry` or `justified` (default `grid`)
* `columns`, `columns_tablet`, `columns_mobile`: `3`, `2`, `1`
* `aspect_ratio`: `1/1`, `4/3`, `3/2`, `16/9`, `3/4`, `2/3` or `original` (grid layout only; default `1/1`)
* `row_height`: target row height in px for the justified layout (default `240`)
* `gap`: spacing in px (default `12`)
* `radius`: corner radius in px (default `4`)
* `image_size`: any registered image size (default `large`)
* `hover`: `zoom`, `lift`, `grayscale`, `dim` or `none` (default `zoom`)
* `captions`: `none`, `below`, `overlay` or `hover` (default `none`)
* `caption_source`: `caption`, `title` or `both` (default `caption`)
* `overlay`: overlay caption style, `gradient`, `tint`, `center` or `panel` (default `gradient`)
* `overlay_color`: overlay color as hex, `rgb()` or `hsl()` (default: the accent color, see the FAQ)
* `overlay_opacity`: `0` to `100` (default `70`)
* `link`: `lightbox`, `file`, `attachment`, `custom` or `none` (default `lightbox`)
* `lightbox_captions`: `true` or `false` (default `true`)
* `new_tab`: open file, attachment and custom links in a new tab (default `false`)
* `filters`: show filter buttons (default `false`)
* `filter_all_label`: label for the "All" button
* `shadow`: `none`, `soft` or `strong` (default `none`)
* `animation`: `none`, `fade`, `rise`, `zoom` or `blur` (default `none`)
* `stagger`: images entering together appear one after another (default `false`)
* `random`: shuffle order on each page load (default `false`)

== Frequently Asked Questions ==

= How do I set a custom link or filter tags for an image? =

Open the image in the Media Library (or in the block's "Edit images" window) and fill in **Gallery link** and **Gallery filters**. Filters are comma-separated, e.g. "Weddings, Portraits". Both are saved on the image, so they apply in every gallery that uses it.

= Does it work without JavaScript? =

Yes. Layouts, hover effects and captions are CSS. Without JavaScript, lightbox images open as plain image files and filter buttons stay hidden.

= Does shuffled order work with page caching? =

The order is shuffled when the page is generated, so a cached page shows the same order until the cache is cleared.

= Why do masonry images run down the columns? =

Masonry uses CSS columns so it needs no layout script and doesn't jump around while images load. Images fill the first column top to bottom, then the next. Use the justified layout if you need left-to-right order.

= How do I change the colour of the active filter button? =

Set `--fg-accent` (background) and `--fg-accent-text` (text) on `.framegrid` in your theme CSS.

= What colour are overlays if I don't pick one? =

Tint, centered and panel overlays use `--fg-accent` (near-black unless your theme sets it); the gradient overlay uses black. Overlay text is white; set `--fg-overlay-text` on `.framegrid` to change it, for example when you pick a light overlay color.

= Can I turn off the lightbox and filter animations? =

They follow each visitor's reduced-motion setting, so anyone who asked their device for less motion doesn't get them. There is no per-gallery switch.

= Where is the build source? =

The Divi 5 Visual Builder bundle is built from editable source shipped in the plugin itself: `divi/visual-builder/src/` plus `package.json` and `webpack.config.js` in `divi/visual-builder/`. Run `npm install && npm run build` there to regenerate `divi/visual-builder/build/`. The Gutenberg block and front-end files (`block/index.js`, `assets/framegrid.js`) need no build step; edit them directly.

== Changelog ==

= 0.3.0 =
* Overlay styles for overlay captions: gradient, tint, centered with a zoom or link icon, and a panel that slides up on hover, with overlay color and opacity settings.
* Captions can show the image title and caption together, in the gallery and the lightbox.
* Zoom and blur entrance animations, and a stagger option.
* Filtering animates: images fade out and in, and the rest glide into place.
* The lightbox grows out of the clicked image, shrinks back on close, and slides between images.
* Overlay captions now move with the image on the lift hover effect.

= 0.2.0 =
* Saved galleries: a Galleries screen in wp-admin with the full block editor and live preview, and a short `[framegrid id="…"]` code for Divi 4, other page builders, widgets and the classic editor.
* Gallery screens always use the block editor, even when Divi's Classic Editor setting is on.
* Stylesheet loads in the page head on pages using the shortcode, and in the Divi 4 Visual Builder.

= 0.1.0 =
* Initial release: Gutenberg block, native Divi 5 module and `[framegrid]` shortcode.
