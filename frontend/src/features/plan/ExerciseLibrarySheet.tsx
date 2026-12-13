"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { MouseEvent, SyntheticEvent } from "react";
import ui from "@content/ui.nb.json";
import { content, EXERCISE_GROUPS, format } from "@/content";
import type { ExerciseGroup } from "@/content";
import { ButtonSecondary } from "@/features/kit/ButtonSecondary";
import { Chip } from "@/features/kit/Chip";
import { AlertIcon } from "@/features/kit/icons";
import { Segmented } from "@/features/kit/Segmented";
import { useStatus } from "@/features/kit/StatusRegion";
import { TextField } from "@/features/kit/TextField";
import { countText, filterLibrary, groupByFamily, isOutsideEquipment } from "@/rules/exercise-library";
import type { LibraryRow } from "@/rules/exercise-library";

const COUNT_PAUSE_MS = 600;

const equipmentLabel = (equipmentId: string) => content.equipment.find((e) => e.id === equipmentId)?.name ?? equipmentId;

interface ExerciseLibrarySheetProps {
  open: boolean;
  workoutName: string;
  /** Exercise ids already in the Workout. */
  inWorkout: readonly string[];
  /** The User's Equipment ids; `null` = no list, so no tag. */
  equipmentIds: readonly string[] | null;
  /** The id of the button focus returns to. */
  returnFocusId: string;
  /** Appends the Exercise; resolves true when written (the sheet stays open for more). */
  onAdd: (exerciseId: string) => Promise<boolean>;
  onClose: () => void;
}

/**
 * The Exercise library: a full-height native `<dialog>` with Søk, body-part Chips and result
 * rows. Legg til appends an Exercise; on a family of variants it first asks "Velg variant" in
 * place. Esc, Lukk or a tap outside closes it and focus returns to `returnFocusId`.
 */
export function ExerciseLibrarySheet({
  open,
  workoutName,
  inWorkout,
  equipmentIds,
  returnFocusId,
  onAdd,
  onClose,
}: ExerciseLibrarySheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const openRef = useRef(open);
  const wasOpen = useRef(false);
  const titleId = useId();

  useEffect(() => {
    openRef.current = open;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    } else if (!open) {
      if (dialog.open) dialog.close();
      if (wasOpen.current) document.getElementById(returnFocusId)?.focus();
    }
    wasOpen.current = open;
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

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleClick}
      className="choice-dialog px-box px-outline px-inset px-drop m-auto h-dvh max-h-dvh w-[min(40rem,100%)] max-w-none overflow-y-auto p-4"
    >
      {open && (
        <LibraryBody
          titleId={titleId}
          titleRef={titleRef}
          workoutName={workoutName}
          inWorkout={inWorkout}
          equipmentIds={equipmentIds}
          onAdd={onAdd}
          onClose={onClose}
        />
      )}
    </dialog>
  );
}

interface LibraryBodyProps {
  titleId: string;
  titleRef: React.RefObject<HTMLHeadingElement | null>;
  workoutName: string;
  inWorkout: readonly string[];
  equipmentIds: readonly string[] | null;
  onAdd: (exerciseId: string) => Promise<boolean>;
  onClose: () => void;
}

function LibraryBody({ titleId, titleRef, workoutName, inWorkout, equipmentIds, onAdd, onClose }: LibraryBodyProps) {
  const announce = useStatus();
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState<ExerciseGroup[]>([]);
  const [variantRow, setVariantRow] = useState<LibraryRow | null>(null);
  const [pick, setPick] = useState<string | undefined>(undefined);
  const [pickError, setPickError] = useState(false);
  const variantRef = useRef<HTMLDivElement>(null);
  const errorId = useId();

  const rows = useMemo(
    () => groupByFamily(filterLibrary(content.exercises, query, groups), content.families),
    [query, groups],
  );
  const countLine = countText(rows.length, { one: ui["library.count.one"], other: ui["library.count.other"] });

  // Announce the count once after typing or toggling pauses (not on open).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => announce(countLine), COUNT_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [query, groups, countLine, announce]);

  // Into the variant step: focus its first option. Back to the list: focus the title.
  const inVariantStep = useRef(false);
  useEffect(() => {
    if (variantRow) {
      inVariantStep.current = true;
      variantRef.current?.querySelector<HTMLElement>("[role=radio]")?.focus();
    } else if (inVariantStep.current) {
      inVariantStep.current = false;
      titleRef.current?.focus();
    }
  }, [variantRow, titleRef]);

  const toggle = (group: ExerciseGroup) =>
    setGroups((current) => (current.includes(group) ? current.filter((g) => g !== group) : [...current, group]));

  // The sheet stays open so several Exercises can be added; focus goes to the title (the tapped
  // button turns into "Er i økten"). Not written: the caller logs it and the next tap retries.
  const add = async (exerciseId: string) => {
    if (!(await onAdd(exerciseId))) return;
    if (variantRow) setVariantRow(null);
    else titleRef.current?.focus();
  };

  const startAdd = (row: LibraryRow) => {
    const free = row.members.filter((m) => !inWorkout.includes(m.id));
    if (free.length === 1) void add(free[0].id);
    else {
      setPick(undefined);
      setPickError(false);
      setVariantRow({ ...row, members: free });
    }
  };

  const confirmVariant = () => {
    if (!pick) {
      setPickError(true);
      announce(ui["library.variant.error"]);
      return;
    }
    void add(pick);
  };

  const outsideEquipment = (row: LibraryRow) => isOutsideEquipment(row.members, equipmentIds);

  return (
    <>
      <h2 id={titleId} ref={titleRef} tabIndex={-1} className="type-sheet-title mb-3">
        {format(ui["library.title"], { workout: workoutName })}
      </h2>
      {variantRow ? (
        <div ref={variantRef} className="flex flex-col gap-3">
          <p className="type-body font-bold break-words">{variantRow.name}</p>
          <Segmented
            label={ui["library.variant"]}
            options={variantRow.members.map((m) => ({ id: m.id, label: m.variant ?? equipmentLabel(m.equipmentId) }))}
            value={pick}
            onChange={(id) => {
              setPick(id);
              setPickError(false);
            }}
          />
          {pickError && (
            <p id={errorId} className="type-body flex items-start gap-2">
              <AlertIcon scale={2} className="mt-1 shrink-0" />
              {ui["library.variant.error"]}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <ButtonSecondary aria-describedby={pickError ? errorId : undefined} onClick={confirmVariant}>
              {ui["library.add"]}
            </ButtonSecondary>
            <ButtonSecondary onClick={() => setVariantRow(null)}>{ui["library.variant.back"]}</ButtonSecondary>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <TextField
            label={ui["library.search"]}
            value={query}
            onValueChange={setQuery}
            type="search"
            autoComplete="off"
            enterKeyHint="search"
          />
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="type-body mb-2 font-bold">{ui["library.groups.legend"]}</legend>
            <div className="flex flex-wrap gap-2">
              {EXERCISE_GROUPS.map((group) => (
                <Chip
                  key={group}
                  label={ui[`onboarding.goals.focus.${group}`]}
                  pressed={groups.includes(group)}
                  onToggle={() => toggle(group)}
                />
              ))}
            </div>
          </fieldset>
          {rows.length === 0 ? (
            <p className="type-body flex items-start gap-2">
              <AlertIcon scale={2} className="mt-1 shrink-0" />
              {ui["library.none"]}
            </p>
          ) : (
            <ul aria-label={ui["library.list"]} className="m-0 flex list-none flex-col gap-3 p-0">
              {rows.map((row) => {
                const done = row.members.every((m) => inWorkout.includes(m.id));
                const single = row.members.length === 1 ? row.members[0] : undefined;
                return (
                  <li key={row.key} className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <div className="type-body min-w-0 break-words">
                      {row.name}
                      <span className="type-caption block">
                        {single ? `${equipmentLabel(single.equipmentId)}` : format(ui["library.variants"], { n: row.members.length })}
                        {outsideEquipment(row) && (
                          <>
                            {" · "}
                            <span className="px-box px-outline px-1">{ui["library.not-in-equipment"]}</span>
                          </>
                        )}
                      </span>
                    </div>
                    {done ? (
                      <span className="type-body">{ui["library.in-workout"]}</span>
                    ) : (
                      <ButtonSecondary
                        aria-label={format(ui["library.add.item"], { exercise: row.name })}
                        onClick={() => startAdd(row)}
                      >
                        {ui["library.add"]}
                      </ButtonSecondary>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      <div className="mt-4">
        <ButtonSecondary onClick={onClose}>{ui["library.close"]}</ButtonSecondary>
      </div>
    </>
  );
}
