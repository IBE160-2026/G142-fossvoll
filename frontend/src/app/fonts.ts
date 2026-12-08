// Pixelify Sans, self-hosted: the Fontsource stylesheet declares the @font-face and the
// bundler copies the woff2 into /_next/static/media, so the font is served from our own
// origin (never a CDN) and can be precached for offline use. Only weight 400, latin
// subset (U+0000-00FF covers æ ø å Æ Ø Å). Verdana is the fallback in every pixel
// typography token.
import "@fontsource/pixelify-sans/latin-400.css";

/** The stylesheet above, as a package path (fonts.test.ts checks the file it ships). */
export const PIXEL_FONT_STYLESHEET = "@fontsource/pixelify-sans/latin-400.css";
export const PIXEL_FONT_FAMILY = "Pixelify Sans";
