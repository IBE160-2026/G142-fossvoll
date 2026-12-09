// Pixel art as DOM SVG: one path per colour, in art pixels, drawn with crisp edges.

/** One colour of a piece of art: a fill and its run-length rectangles. */
export interface ArtPath {
  fill: string;
  d: string;
}

/** The paths of one piece of art. `fill` may be a CSS variable (set through `style`). */
export function ArtPaths({ paths }: { paths: readonly ArtPath[] }) {
  return (
    <>
      {paths.map(({ fill, d }, i) => (
        // A `fill` presentation attribute cannot hold var(); the style property can.
        <path key={i} d={d} style={{ fill }} />
      ))}
    </>
  );
}
