import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { BackIcon, RightIcon } from "@/features/kit/icons";
import { EDGE_CHIP_ROW } from "./room-layout";

/**
 * The Edge chips are tappable (pointer only): Buddy walks to the nearest station past that
 * edge. Not buttons, so they stay out of the tab order and the accessibility tree.
 */
export function EdgeChips({
  edges,
  scale,
  cameraY,
  onWalkPast,
}: {
  edges: { start: number; end: number };
  scale: number;
  cameraY: number;
  onWalkPast: (edge: "start" | "end") => void;
}) {
  const top = Math.max(8, EDGE_CHIP_ROW * scale - cameraY);
  return (
    <>
      {edges.start > 0 && (
        <span
          className="edge-chip edge-chip-start px-box px-outline absolute flex items-center gap-2 px-3"
          style={{ top }}
          aria-hidden="true"
          onClick={() => onWalkPast("start")}
        >
          <BackIcon scale={2} />
          {format(ui["rom.edge-chip"], { n: edges.start })}
        </span>
      )}
      {edges.end > 0 && (
        <span
          className="edge-chip edge-chip-end px-box px-outline absolute flex items-center gap-2 px-3"
          style={{ top }}
          aria-hidden="true"
          onClick={() => onWalkPast("end")}
        >
          {format(ui["rom.edge-chip"], { n: edges.end })}
          <RightIcon scale={2} />
        </span>
      )}
    </>
  );
}
