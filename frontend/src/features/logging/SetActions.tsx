"use client";

import { useRef, useState } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import type { SetRecord } from "@/data/db";
import { deleteSet, editSet } from "@/data/sets";
import { ChoiceDialog, type ChoiceOption } from "@/features/kit/ChoiceDialog";
import { SetSteppers, useSetFields } from "./SetFields";

/** The done pip the dialog was opened from: its number, its Set and a per-opening id. */
export interface SetActionsTarget {
  n: number;
  set: SetRecord;
  opening: number;
}

/** How the dialog ended. */
export type SetActionsOutcome =
  | { kind: "cancel" }
  | { kind: "edited"; set: SetRecord }
  | { kind: "deleted" }
  | { kind: "failed"; error: unknown };

interface SetActionsProps {
  /** Open for this pip's Set; `undefined` when closed. */
  target: SetActionsTarget | undefined;
  /** The station's Equipment (the kg step of the edit Steppers). */
  equipmentId: string;
  /** The dialog is done: the caller closes it (`target` → `undefined`), moves focus and announces. */
  onClose: (outcome: SetActionsOutcome) => void;
}

type Step = "menu" | "delete" | "edit";

/**
 * A logged Set's Choice dialog: "Hva vil du gjøre med settet?" Avbryt · Endre sett · Slett
 * sett. Slett sett asks "Slette settet?" Behold · Slett in place; Endre sett replaces the
 * content in place with "Endre sett n", kg and reps Steppers prefilled with that Set and
 * Avbryt · Lagre. Each write goes through the Set repository and ends the dialog after its
 * commit; nothing is retried.
 */
export function SetActions({ target, equipmentId, onClose }: SetActionsProps) {
  const [shown, setShown] = useState<{ opening: number; step: Step } | null>(null);
  // A new opening starts at the menu.
  if (target && shown?.opening !== target.opening) setShown({ opening: target.opening, step: "menu" });
  const step = target && shown?.opening === target.opening ? shown.step : "menu";
  const fields = useSetFields(undefined);
  // One write at a time: a double tap on Lagre or Slett writes once.
  const busy = useRef(false);

  const goTo = (next: Step) => target && setShown({ opening: target.opening, step: next });
  const cancel = () => {
    if (!busy.current) onClose({ kind: "cancel" });
  };

  const run = async (write: () => Promise<SetActionsOutcome>) => {
    if (busy.current) return;
    busy.current = true;
    let outcome: SetActionsOutcome;
    try {
      outcome = await write();
    } catch (error: unknown) {
      console.error("RepRoute: could not change the Set", error);
      outcome = { kind: "failed", error };
    }
    busy.current = false;
    onClose(outcome);
  };

  const save = () => {
    if (!target) return;
    const values = fields.check();
    if (!values) return;
    // Unchanged: nothing to write and nothing to announce.
    if (values.weightKg === target.set.weightKg && values.reps === target.set.reps) {
      if (!busy.current) onClose({ kind: "cancel" });
      return;
    }
    void run(async () => ({ kind: "edited", set: await editSet(target.set.id, values) }));
  };
  const remove = () => {
    if (!target) return;
    void run(async () => {
      await deleteSet(target.set.id);
      return { kind: "deleted" };
    });
  };

  let question = ui["logging.set.question"];
  let options: ChoiceOption[] = [
    { id: "cancel", label: ui["logging.set.cancel"], onSelect: cancel },
    {
      id: "edit",
      label: ui["logging.set.edit"],
      onSelect: () => {
        if (!target) return;
        fields.reset(target.set);
        goTo("edit");
      },
    },
    { id: "delete", label: ui["logging.set.delete"], onSelect: () => goTo("delete") },
  ];
  if (step === "delete") {
    question = ui["logging.set.delete-question"];
    options = [
      { id: "keep", label: ui["logging.set.keep"], onSelect: cancel },
      { id: "delete-confirm", label: ui["logging.set.delete-confirm"], onSelect: remove },
    ];
  } else if (step === "edit" && target) {
    question = format(ui["logging.set.edit-title"], { n: target.n });
    options = [
      { id: "edit-cancel", label: ui["logging.set.cancel"], onSelect: cancel },
      { id: "save", label: ui["logging.set.save"], onSelect: save },
    ];
  }

  return (
    <ChoiceDialog
      open={target !== undefined}
      question={question}
      options={options}
      onCancel={cancel}
      className="set-actions stepper-container"
    >
      {step === "edit" && fields.ready && (
        <div className="mb-3">
          <SetSteppers fields={fields} equipmentId={equipmentId} />
        </div>
      )}
    </ChoiceDialog>
  );
}
