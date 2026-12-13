"use client";

import ui from "@content/ui.nb.json";
import { exerciseName } from "@/content";
import { ChoiceDialog } from "@/features/kit/ChoiceDialog";

interface HowToDialogProps {
  open: boolean;
  exerciseId: string;
  onClose: () => void;
}

/**
 * How-To over the room: the Exercise name, the animation area and a form-safety disclaimer.
 * A Choice dialog with one option, "Lukk": focus starts there, Tab stays inside, Esc, "Lukk"
 * or an outside tap close it, and focus returns to the "?". It sits over the Logging sheet, so
 * the entered kg, reps and Innsats stay as they were. The animation area is a placeholder
 * until Story 5.4.
 */
export function HowToDialog({ open, exerciseId, onClose }: HowToDialogProps) {
  return (
    <ChoiceDialog
      open={open}
      question={exerciseName(exerciseId)}
      options={[{ id: "close", label: ui["logging.how-to.close"], onSelect: onClose }]}
      onCancel={onClose}
    >
      <div className="how-to-animation px-box px-outline type-body">{ui["logging.how-to.animation"]}</div>
      <p className="type-caption mb-4">{ui["logging.how-to.disclaimer"]}</p>
    </ChoiceDialog>
  );
}
