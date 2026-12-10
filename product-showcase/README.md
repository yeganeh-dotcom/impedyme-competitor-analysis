# Impedyme product hotspots

An interactive product image with five numbered hotspots:

| # | Product | Where in the image | Links to |
|---|---------|--------------------|----------|
| 01 | CHP 150 (Half Cabinet) | left cabinet | https://impedyme.com/chp-series/ |
| 02 | Touch Screen Cabinet | middle cabinet (screen) | https://impedyme.com/chp-series/ |
| 03 | CHP 300 (Full Cabinet) | right cabinet | https://impedyme.com/chp-series/ |
| 04 | HIL/RCP-Box | top unit on the CHP 150 | https://impedyme.com/rcp-box/ |
| 05 | Sensor Box | unit below it, on the CHP 150 | https://impedyme.com/sensor-box/ |

| File | What it is |
|------|------------|
| `impedyme-product-hotspots.html` | **The widget.** This is what you paste into WordPress. |
| `impedyme-products-hotspots.webp` | The product image (1600 × 900, white background). Upload it to WordPress. |
| `preview.html` | A copy of the widget on a plain test page, with the image built in. Open it in a browser or on a phone to try it. |

## How it behaves

- **Desktop (mouse, widget 1024px or wider):** hovering a number opens an annotation card
  with a short description and an "Explore" button. The product gets highlighted and the rest of the
  image dims. Clicking a number keeps its card open; clicking elsewhere or pressing Esc closes it.
  Cards pick a side automatically so they never leave the image or cover another number.
- **Phones, tablets and narrower layouts:** tapping a number opens a popup in the middle of the
  screen with a zoomed product image, the description and the button. It is centred wherever the
  page is scrolled. The page behind it can't scroll while it is open. Close it with ×, by tapping
  outside, or with Esc.
- **Phones and tablets:** the image zooms in on the products (the empty white sides are trimmed).
- **Keyboard:** Tab moves through the numbers (each card opens) and into the button; Esc closes.

## Add it to WordPress

1. Go to *Media → Add New* and upload `impedyme-products-hotspots.webp`. Don't rename it.
   Uploaded in December 2026, its *File URL* is
   `https://impedyme.com/wp-content/uploads/2026/12/impedyme-products-hotspots.webp`,
   which is already in the code. If WordPress shows a different URL, paste yours into the
   `src="..."` of the `<img>` tag. It is the only place the image is referenced.
2. Open `impedyme-product-hotspots.html` and copy **everything**.
3. **Elementor:** drag an **HTML** widget into the section, paste, then click *Update*.
   **Block editor:** add a **Custom HTML** block, paste, then click *Update*.
4. Clear the site cache (and CDN cache if you use one).

Notes:
- Paste it while logged in as an **Administrator**. WordPress removes `<script>` for other roles,
  and the hotspots then won't open.
- If a speed plugin delays JavaScript (for example WP Rocket "Delay JavaScript execution",
  LiteSpeed Cache, Perfmatters), add `imp-sc` to its exclusions so the first tap works.
- For an edge-to-edge header, set the Elementor section/container to *Full width*.

## Editing

- **Texts and links:** inside each `<div class="imp-sc__card">`. They are plain HTML, so
  TranslatePress shows them for translation like any other page text.
- **Hotspot position:** `--x` / `--y` in each `imp-sc__spot` (percent of image width / height).
- **Highlight and zoom area:** `data-box="left top right bottom"` (fractions 0–1 of the image).
- **Preferred card side:** `data-place` = `left`, `right`, `top` or `bottom`. It switches
  side automatically when there isn't room.
- **Colours:** `--imp-orange`, `--imp-black`, `--imp-white` at the top of the `<style>` block.
  `--imp-photo-bg` must match the photo's background (white).
- **A sharper or different export of the same picture:** keep the same framing (16:9) and only
  change the `src`. A different picture also needs `width`, `height`, `aspect-ratio: 1600 / 900`
  in the CSS, and new hotspot positions and boxes.
