# @domestik-io/assets

Optimized logos, favicons and self-hosted fonts for Domestik.

## Files

- `logo/` : `mark.svg` (28x28) and the horizontal logo (203x44) in four variants: `logo-horizontal-color-on-light.svg`, `logo-horizontal-color-on-dark.svg`, `logo-horizontal-mono-navy.svg`, `logo-horizontal-mono-white.svg`.
- `favicon/` : `favicon.svg`, `favicon.ico` (16, 32, 48), `favicon-32.png`, `apple-touch-icon.png` (180, opaque yellow background), `icon-192.png`, `icon-512.png`.
- `fonts.css` and `fonts/` : Inter and JetBrains Mono, variable weight, `latin` and `latin-ext` subsets, woff2, with their OFL license texts.

`dist/` is built by `pnpm build` (also run on `prepack`) from the Figma exports in `src/figma/`.

## License

- Logos and favicons: brand assets, all rights reserved, see `LICENSE-BRAND`.
- Fonts: SIL Open Font License 1.1, texts in `dist/fonts/Inter-OFL.txt` and `dist/fonts/JetBrainsMono-OFL.txt`.

## Usage

```css
@import "@domestik-io/assets/fonts.css";
```

```html
<link rel="icon" href="/favicon/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png" />
```

Copy `favicon/` to your public directory, or serve it from `node_modules/@domestik-io/assets/dist/favicon/`.
