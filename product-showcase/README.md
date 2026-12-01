# Impedyme product hotspots

An interactive version of the products header image
(`Products-header-scaled.webp`) with five numbered hotspots:

| # | Product | Links to |
|---|---------|----------|
| 01 | CHP 150 (Half Cabinet) | https://impedyme.com/chp-series/ |
| 02 | Touch Screen Cabinet | https://impedyme.com/chp-series/ |
| 03 | CHP 300 (Full Cabinet) | https://impedyme.com/chp-series/ |
| 04 | HIL/RCP-Box | https://impedyme.com/rcp-box/ |
| 05 | Sensor Box | https://impedyme.com/sensor-box/ |

| File | What it is |
|------|------------|
| `impedyme-product-hotspots.html` | **The widget.** This is what you paste into WordPress. |
| `preview.html` | A copy of the same widget on a plain test page. Open it in a browser or on a phone to try it. |

## How it behaves

- **Desktop (mouse, widget 1024px or wider):** hovering a number opens an annotation card
  with a short description and an "Explore" button. The product gets highlighted and the rest of the
  image dims. Clicking a number keeps its card open; clicking elsewhere or pressing Esc closes it.
  Cards pick a side automatically so they never leave the image or cover another number.
- **Phones, tablets and narrower layouts:** tapping a number opens a popup in the middle of the
  screen with a zoomed product image, the description and the button. It is centred wherever the
  page is scrolled. The page behind it can't scroll while it is open. Close it with ×, by tapping
  outside, or with Esc.
- **Phones:** the image zooms in on the products (the empty grey sides are trimmed).
- **Keyboard:** Tab moves through the numbers (each card opens) and into the button; Esc closes.

## Add it to WordPress

1. Open `impedyme-product-hotspots.html` and copy **everything**.
2. **Elementor:** drag an **HTML** widget into the section, paste, then click *Update*.
   **Block editor:** add a **Custom HTML** block, paste, then click *Update*.
3. Clear the site cache (and CDN cache if you use one).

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
- **Different image:** change the `<img>` `src`, `width` and `height`, and
  `aspect-ratio: 2560 / 885` in the CSS. Then re-check the hotspot positions and boxes.

## White background

The grey is part of the photo itself, so changing a colour in the code is not enough.
`Products-header-white.webp` is the same image (2560 × 885) with the grey studio
background replaced by pure white. The products are untouched; only the soft floor
shadows are kept.

1. In WordPress, go to *Media → Add New* and upload `Products-header-white.webp`.
   Open it and copy its *File URL*.
2. In the widget code, replace the image address in `src="..."`:
   `https://impedyme.com/wp-content/uploads/2026/02/Products-header-scaled.webp`
   with the URL you just copied.
3. At the top of the `<style>` block, change
   `--imp-photo-bg: #e5e5e5;` to `--imp-photo-bg: #ffffff;`
