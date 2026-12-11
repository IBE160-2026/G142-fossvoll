"use client";

import { useEffect, useId, useRef } from "react";
import type { MouseEvent, ReactNode, SyntheticEvent } from "react";
import { cx } from "./cx";
import { CursorIcon } from "./icons";

export interface ChoiceOption {
  id: string;
  label: string;
  onSelect: () => void;
}

interface ChoiceDialogProps {
  open: boolean;
  question: string;
  /** The first option is always the safe one (cancel / keep). */
  options: ChoiceOption[];
  /** An optional body between the question and the options (e.g. Steppers for an edit). */
  children?: ReactNode;
  /** Esc, a tap outside or the native close: same as choosing the safe option. */
  onCancel: () => void;
  className?: string;
}

/**
 * Modal choice: native `<dialog>` opened with showModal(). The safe first option has
 * the ▶ cursor and initial focus; focus returns to the invoker on close. To confirm,
 * the caller swaps `question` and `options` while it stays open (never a second dialog);
 * focus then moves to the new safe option. An optional body sits between the question and
 * the options; the focus rules stay the same.
 */
export function ChoiceDialog({ open, question, options, children, onCancel, className }: ChoiceDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const safeRef = useRef<HTMLButtonElement>(null);
  const invokerRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  const questionId = useId();

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      invokerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      safeRef.current?.focus();
    } else if (!open) {
      if (dialog.open) dialog.close();
      invokerRef.current?.focus();
      invokerRef.current = null;
    }
  }, [open]);

  // Content replaced in place: focus the new safe option.
  const contentKey = `${question}\u0000${options.map((o) => o.id).join("\u0000")}`;
  useEffect(() => {
    if (openRef.current) safeRef.current?.focus();
  }, [contentKey]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onCancel();
  };

  // The browser may close the dialog itself (e.g. a repeated Esc); keep state in step.
  const handleClose = () => {
    if (openRef.current) onCancel();
  };

  // A click on the backdrop targets the dialog element itself, outside its box.
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (!inside) onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={questionId}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleClick}
      className={cx(
        "choice-dialog px-box px-outline px-inset px-drop",
        "m-auto w-[min(28rem,calc(100%-2*var(--spacing-gutter-mobile)))] max-w-none p-5",
        className,
      )}
    >
      <p id={questionId} className="type-body mb-4">
        {question}
      </p>
      {children}
      <div className="choice-options flex flex-col gap-2">
        {options.map((option, i) => (
          <button
            key={option.id}
            ref={i === 0 ? safeRef : undefined}
            type="button"
            onClick={option.onSelect}
            className="choice-option type-body flex min-h-(--choice-dialog-option-min-height) items-center gap-2 px-2 text-left"
          >
            <CursorIcon scale={3} className="choice-cursor shrink-0" />
            {option.label}
          </button>
        ))}
      </div>
    </dialog>
  );
}
