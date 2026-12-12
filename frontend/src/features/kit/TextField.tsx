"use client";

import { useId } from "react";
import type { ChangeEvent, ComponentPropsWithoutRef, Ref } from "react";
import { cx } from "./cx";
import { AlertIcon } from "./icons";

interface TextFieldProps extends Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "onChange" | "aria-invalid" | "aria-describedby" | "className"
> {
  /** The visible label, always shown over the field. */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Shows "!" + this line under the field and sets `aria-invalid`; `undefined` = valid. */
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

/**
 * Pikselstua Text field: a visible label, a cream well with a 16 px input (iOS never zooms),
 * and an ink error line with "!" (never colour alone, never red text) wired with
 * `aria-invalid` and `aria-describedby`. Validate on blur in the caller (`onBlur`). Paste and
 * password managers are never blocked; pass `autoComplete` for the field's token.
 */
export function TextField({ label, value, onValueChange, error, inputRef, className, ...rest }: TextFieldProps) {
  const inputId = useId();
  const errorId = useId();
  return (
    <div className={cx("text-field min-w-0", className)}>
      <label htmlFor={inputId} className="text-field-label block">
        {label}
      </label>
      <div className="text-field-well px-box px-outline px-inset mt-1 flex items-center px-3">
        <input
          {...rest}
          id={inputId}
          ref={inputRef}
          className="text-field-input"
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onValueChange(event.target.value)}
        />
      </div>
      {error && (
        <p id={errorId} className="text-field-error mt-2 flex items-center gap-2">
          <AlertIcon scale={2} className="text-field-error-icon shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
