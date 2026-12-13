"use client";

import ui from "@content/ui.nb.json";
import { exerciseName, format, howToOf } from "@/content";
import { HowToAnimation } from "./HowToAnimation";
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
 * the entered kg, reps and Innsats stay as they were. Buddy's animation (checked against the
 * source the caption names) shows where the Exercise has one, else a placeholder line.
 */
export function HowToDialog({ open, exerciseId, onClose }: HowToDialogProps) {
  const name = exerciseName(exerciseId);
  const howTo = howToOf(exerciseId);
  const animationId = howTo?.animationId;
  const source = howTo?.source;
  return (
    <ChoiceDialog
      open={open}
      question={name}
      options={[{ id: "close", label: ui["logging.how-to.close"], onSelect: onClose }]}
      onCancel={onClose}
    >
      {animationId ? (
        <div className="how-to-stage px-box px-outline mb-3 grid place-items-center py-2">
          <HowToAnimation
            animationId={animationId}
            label={format(ui["logging.how-to.image"], { exercise: name.toLocaleLowerCase("nb") })}
          />
        </div>
      ) : (
        <div className="how-to-animation px-box px-outline type-body">{ui["logging.how-to.animation"]}</div>
      )}
      {source && <p className="type-caption mb-1">{format(ui["logging.how-to.source"], { name: source.name })}</p>}
      <p className="type-caption mb-4">{ui["logging.how-to.disclaimer"]}</p>
    </ChoiceDialog>
  );
}
