"use client";

import { useEffect, useId, useRef } from "react";
import type { MouseEvent, SyntheticEvent } from "react";
import ui from "@content/ui.nb.json";
import { IconButton } from "@/features/kit/IconButton";
import { CloseIcon, CursorIcon } from "@/features/kit/icons";

export interface PickerRow {
  id: string;
  name: string;
  /** The rotation's next Workout: tagged "Neste". */
  next?: boolean;
}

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

/**
 * The "Velg økt" Picker sheet: a native modal `<dialog>` with Menu rows grouped under
 * "Fra planen" and "Dine økter". Focus starts on the current choice; a row picks and closes;
 * the close icon, Esc or an outside tap change nothing. Focus returns to `returnFocusId`.
 */
export function WorkoutPickerSheet({ open, planRows, ownRows, currentId, returnFocusId, onPick, onClose }: WorkoutPickerSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  const wasOpen = useRef(false);
  const titleId = useId();

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const rows = Array.from(dialog.querySelectorAll<HTMLElement>("[data-row-id]"));
      (rows.find((r) => r.dataset.rowId === currentId) ?? rows[0])?.focus();
    } else if (!open) {
      if (dialog.open) dialog.close();
      if (wasOpen.current) document.getElementById(returnFocusId)?.focus();
    }
    wasOpen.current = open;
    // currentId only matters at the moment the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, returnFocusId]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };
  const handleClose = () => {
    if (openRef.current) onClose();
  };
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) onClose();
  };

  const group = (heading: string, rows: readonly PickerRow[]) =>
    rows.length === 0 ? null : (
      <section aria-label={heading} className="mb-4">
        <h3 className="type-pixel-label mb-2 uppercase">{heading}</h3>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                data-row-id={row.id}
                aria-current={row.id === currentId ? "true" : undefined}
                onClick={() => onPick(row.id)}
                className="choice-option type-body flex min-h-(--choice-dialog-option-min-height) w-full items-center gap-2 px-2 text-left"
              >
                <CursorIcon scale={3} className="choice-cursor shrink-0" />
                <span className="flex-1">{row.name}</span>
                {row.next && <span className="type-caption">{ui["plan.next"]}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleClick}
      className="choice-dialog px-box px-outline px-inset px-drop m-auto w-[min(28rem,calc(100%-2*var(--spacing-gutter-mobile)))] max-w-none p-4"
    >
      {open && (
        <>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id={titleId} className="type-pixel-label uppercase">
              {ui["hjem.switch.title"]}
            </h2>
            <IconButton label={ui["a11y.close"]} icon={<CloseIcon scale={3} />} onClick={onClose} />
          </div>
          {group(ui["hjem.switch.plan"], planRows)}
          {group(ui["hjem.switch.own"], ownRows)}
        </>
      )}
    </dialog>
  );
}
