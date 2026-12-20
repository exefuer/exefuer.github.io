# Miuix Console (vendored components)

These files are selected, unmodified components from **Miuix Console**:

- Repository: <https://github.com/bmbxwbh/miuix-console>
- Revision: `e7b5807ae7d4e4045b3fd8ec31b0499459476822`
- License: Apache License 2.0 (as stated in the Miuix Console README; the Apache 2.0 text from the upstream Miuix project is included in `LICENSE.txt`)

## Included files

- `core/tokens.css`
- `core/animations.css`
- `components/button.css`
- `components/card.css`
- `components/tag.css`
- `components/avatar.css`
- `utils/ripple.js`

## Page-level customization

The vendored files are loaded before the site's own `assets/css/tokens.css` and
`assets/css/main.css`. The site-level styles override a small number of Miuix
custom properties (notably accessible primary colors and host fonts), add layout
rules around the components, and combine `mx-btn`, `mx-card`, `mx-tag`,
`mx-avatar-img` and `data-ripple` with the page's own class names. No vendored
file was edited.

Miuix Console is an independent Web port of the Miuix design language; the
upstream design system lives at <https://github.com/compose-miuix-ui/miuix>.
