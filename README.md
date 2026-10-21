# rsnandakumar-site

Design assets for [rsnandakumar.in](https://rsnandakumar.in), loaded by the WordPress pages through jsDelivr.

- `wp/rsn.css`: the stylesheet (every rule is scoped under `#rsn`, so it does not touch the Divi theme)
- `wp/rsn.js`: menu, gallery filters and lightbox, the contact letter
- `fonts/`: EB Garamond (SIL OFL), BVMatanga (Noto-based, OFL; ta_kannada.below redrawn), Belur Kannada

Devanagari text uses Noto Serif Devanagari from the Fontsource CDN.

Pages pin a commit, e.g. `https://cdn.jsdelivr.net/gh/RSNK21/rsnandakumar-site@<commit>/wp/rsn.css`,
so after changing a file here, update the commit hash in the WordPress pages.
