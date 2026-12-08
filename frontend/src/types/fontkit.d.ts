// fontkit 3 ships no type declarations; only the part the tests use.
declare module "fontkit" {
  export interface Font {
    familyName: string;
    hasGlyphForCodePoint(codePoint: number): boolean;
  }
  export function openSync(filename: string): Font;
}
