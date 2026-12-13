"use client";

import ui from "@content/ui.nb.json";
import { exerciseName, format, howToOf, type HowToNotes } from "@/content";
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
  const notes = howTo?.notes;
  return (
    <ChoiceDialog
      open={open}
      question={name}
      options={[
        { id: "close", label: ui["logging.how-to.close"], onSelect: onClose },
      ]}
      onCancel={onClose}
      className="how-to-dialog"
    >
      {/* The content scrolls inside the dialog, so "Lukk" (focused on open) stays in view and
          the dialog still opens at the top: the animation first. */}
      <div
        className="how-to-body"
        tabIndex={0}
        role="region"
        aria-label={format(ui["logging.how-to.content"], { exercise: name })}
      >
        {animationId ? (
          <div className="how-to-stage px-box px-outline mb-3 grid place-items-center py-2">
            <HowToAnimation
              animationId={animationId}
              label={format(ui["logging.how-to.image"], {
                exercise: name.toLocaleLowerCase("nb"),
              })}
            />
          </div>
        ) : (
          <div className="how-to-animation px-box px-outline type-body">
            {ui["logging.how-to.animation"]}
          </div>
        )}
        {notes && <HowToNotesList notes={notes} />}
        {source && (
          <p className="type-caption mb-1">
            {format(ui["logging.how-to.source"], { name: source.name })}
          </p>
        )}
        <p className="type-caption mb-4">{ui["logging.how-to.disclaimer"]}</p>
      </div>
    </ChoiceDialog>
  );
}

/** Key form notes in the source's structure: "Utgangsstilling", "Utførelse" and its warning. */
function HowToNotesList({ notes }: { notes: HowToNotes }) {
  const section = (heading: string, lines: readonly string[]) => (
    <>
      <p className="how-to-notes-heading type-body font-bold">{heading}</p>
      <ul className="how-to-notes mb-2 list-disc pl-5">
        {lines.map((line) => (
          <li key={line} className="type-body font-normal">
            {line}
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <div className="mb-2">
      {section(ui["logging.how-to.notes.start"], notes.start)}
      {section(ui["logging.how-to.notes.execution"], notes.execution)}
      {notes.warning && (
        <p className="type-body font-bold">
          {format(ui["logging.how-to.notes.warning"], { text: notes.warning })}
        </p>
      )}
    </div>
  );
}
