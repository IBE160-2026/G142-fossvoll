"use client";

import ui from "@content/ui.nb.json";
import { PickerSheet, type PickerRow } from "@/features/kit/PickerSheet";

export type { PickerRow };

interface WorkoutPickerSheetProps {
  open: boolean;
  /** "Fra planen", in rotation order. */
  planRows: readonly PickerRow[];
  /** "Dine økter"; the group is left out when empty. */
  ownRows: readonly PickerRow[];
  /** The id of the current choice: focus starts on its row. */
  currentId: string | undefined;
  /** The id of the button focus returns to. */
  returnFocusId: string;
  onPick: (workoutId: string) => void;
  /** Close icon, Esc or a tap outside: changes nothing. */
  onClose: () => void;
}

/** The "Velg økt" Picker sheet: the Workouts "Fra planen" and "Dine økter". */
export function WorkoutPickerSheet({ planRows, ownRows, ...rest }: WorkoutPickerSheetProps) {
  return (
    <PickerSheet
      {...rest}
      title={ui["hjem.switch.title"]}
      groups={[
        { heading: ui["hjem.switch.plan"], rows: planRows },
        { heading: ui["hjem.switch.own"], rows: ownRows },
      ]}
    />
  );
}
