import ui from "@content/ui.nb.json";
import { content, exerciseName, format, GENERIC_SPRITE_ID } from "@/content";
import type { LoggedSet } from "@/rules/logging";
import {
  exerciseState,
  type MachineStation,
  type ProgressState,
  type StationExercise,
} from "@/rules/stations";

const LIST = new Intl.ListFormat("nb", { style: "long", type: "conjunction" });
const equipmentName = (id: string) =>
  content.equipment.find((e) => e.id === id)?.name ??
  content.sprites.find((s) => s.id === GENERIC_SPRITE_ID)?.name ??
  id;

/** A name with its state: "…, neste", "…, ferdig", or as it is (later). */
const withState = (name: string, state: ProgressState) =>
  state === "later" ? name : format(ui[state === "done" ? "rom.tag.done" : "rom.tag.next"], { name });

/**
 * A tag's accessible name: the Exercise it shows with its state ("Benkpress, øvelse 1 av 6,
 * neste" / "…, ferdig" / "Nedtrekk, øvelse 5 av 6"); a shared station adds its Equipment and
 * its other Exercises with theirs ("Knebøystativ, også Knebøy, ferdig").
 */
export function tagLabel(
  station: MachineStation,
  shown: StationExercise,
  sets: readonly LoggedSet[],
  next: number | undefined,
  total: number,
): string {
  const label = withState(
    format(ui["rom.tag.name"], { exercise: exerciseName(shown.exerciseId), n: shown.number, total }),
    exerciseState(shown, sets, next),
  );
  const others = station.exercises
    .filter((e) => e !== shown)
    .map((e) => withState(exerciseName(e.exerciseId), exerciseState(e, sets, next)));
  if (others.length > 0) {
    return format(ui["rom.tag.shared"], {
      name: label,
      equipment: equipmentName(station.equipmentId),
      others: LIST.format(others),
    });
  }
  return label;
}
