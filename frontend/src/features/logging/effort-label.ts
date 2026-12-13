import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { validEffort } from "@/rules/effort-scale";
import { formatDecimal } from "@/rules/logging";

/** A Set's stored effort as a caption in its own scale ("Innsats: RPE 8,5"); `undefined` when unrated or not well-formed. */
export function effortCaption(effort: unknown): string | undefined {
  if (!validEffort(effort)) return undefined;
  if (effort.scale === "light-medium-heavy") {
    return format(ui["okt.effort.lmt"], { value: ui[`logging.effort.${effort.value}`] });
  }
  return format(ui[`okt.effort.${effort.scale}`], { value: formatDecimal(effort.value) });
}
