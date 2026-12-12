"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { format } from "@/content";
import { FEELINGS, type Feeling } from "@/rules/finish";
import { validateEmail } from "@/rules/email";
import { parseDecimal, validKg, validReps } from "@/rules/logging";
import {
  ButtonPrimary,
  ButtonSecondary,
  Chip,
  ChoiceDialog,
  CloseIcon,
  BackIcon,
  HeaderBar,
  IconButton,
  RpgBox,
  Segmented,
  SpeechBox,
  Stepper,
  Swatch,
  TabBar,
  TextField,
  TextLink,
  Toast,
  useStatus,
  WeekStrip,
} from "@/features/kit";

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <RpgBox as="section" aria-labelledby={id} className="flex flex-col gap-4 px-4 pt-3 pb-5">
      <h2 id={id} className="type-label-caps text-ink-muted uppercase">
        {title}
      </h2>
      {children}
    </RpgBox>
  );
}

type DialogStep = "closed" | "choose" | "confirm";

/** Every kit component in its states. Pressed shows while a button is held (:active). */
export function KitDemo() {
  const announce = useStatus();
  const [dialog, setDialog] = useState<DialogStep>("closed");
  const [toastKey, setToastKey] = useState(0);
  const [kg, setKg] = useState("62,5");
  const [reps, setReps] = useState("0");
  const [feeling, setFeeling] = useState<Feeling | undefined>("passe");
  const [email, setEmail] = useState("john@");
  const [chips, setChips] = useState<string[]>(["bein"]);
  const [swatch, setSwatch] = useState<"fersken" | "lavendel">("fersken");
  const pressed = () => announce(ui["kit.button.pressed-status"]);

  const cancelDialog = () => {
    setDialog("closed");
    announce(ui["kit.dialog.status-cancel"]);
  };

  return (
    <>
      <Section title={ui["kit.section.rpg-box"]}>
        <RpgBox className="px-4 py-3">{ui["kit.rpg-box.plain"]}</RpgBox>
        <RpgBox drop className="px-4 py-3">
          {ui["kit.rpg-box.drop"]}
        </RpgBox>
      </Section>

      <Section title={ui["kit.section.speech-box"]}>
        <SpeechBox pages={[ui["kit.speech.page-1"], ui["kit.speech.page-2"]]} />
        <SpeechBox pages={[ui["kit.speech.page-2"]]} />
      </Section>

      <Section title={ui["kit.section.buttons"]}>
        <ButtonPrimary onClick={pressed}>{ui["kit.button.primary"]}</ButtonPrimary>
        <ButtonPrimary busy>{ui["kit.button.primary-busy"]}</ButtonPrimary>
        <div className="flex flex-wrap gap-4">
          <ButtonSecondary onClick={pressed}>{ui["kit.button.secondary"]}</ButtonSecondary>
          <ButtonSecondary disabled>{ui["kit.button.secondary-disabled"]}</ButtonSecondary>
        </div>
      </Section>

      <Section title={ui["kit.section.icon-button"]}>
        <div className="flex gap-4">
          <IconButton label={ui["a11y.back"]} icon={<BackIcon />} onClick={pressed} />
          <IconButton label={ui["a11y.close"]} icon={<CloseIcon />} onClick={pressed} />
        </div>
      </Section>

      <Section title={ui["kit.section.text-link"]}>
        <div>
          <TextLink href="/fremgang">{ui["kit.text-link"]}</TextLink>
        </div>
      </Section>

      <Section title={ui["kit.section.header-bar"]}>
        <HeaderBar title={ui["kit.header.title"]} sub={ui["kit.header.sub"]} onBack={pressed} />
      </Section>

      <Section title={ui["kit.section.tab-bar"]}>
        <TabBar label={ui["kit.tab-bar.label"]} current="/" className="desktop:w-rail-width" />
      </Section>

      <Section title={ui["kit.section.dialog"]}>
        <div>
          <ButtonSecondary onClick={() => setDialog("choose")}>{ui["kit.dialog.open"]}</ButtonSecondary>
        </div>
        <ChoiceDialog
          open={dialog !== "closed"}
          onCancel={cancelDialog}
          question={dialog === "confirm" ? ui["kit.dialog.confirm-question"] : ui["kit.dialog.question"]}
          options={
            dialog === "confirm"
              ? [
                  { id: "keep", label: ui["kit.dialog.keep"], onSelect: cancelDialog },
                  {
                    id: "confirm-delete",
                    label: ui["kit.dialog.confirm-delete"],
                    onSelect: () => {
                      setDialog("closed");
                      announce(ui["kit.dialog.status-delete"]);
                    },
                  },
                ]
              : [
                  { id: "cancel", label: ui["kit.dialog.cancel"], onSelect: cancelDialog },
                  {
                    id: "edit",
                    label: ui["kit.dialog.edit"],
                    onSelect: () => {
                      setDialog("closed");
                      announce(ui["kit.dialog.status-edit"]);
                    },
                  },
                  { id: "delete", label: ui["kit.dialog.delete"], onSelect: () => setDialog("confirm") },
                ]
          }
        />
      </Section>

      <Section title={ui["kit.section.toast"]}>
        <div>
          <ButtonSecondary
            onClick={() => {
              setToastKey((k) => k + 1);
              announce(ui["kit.toast.status"]);
            }}
          >
            {ui["kit.toast.show"]}
          </ButtonSecondary>
        </div>
        {toastKey > 0 && (
          <Toast key={toastKey} message={ui["kit.toast.text"]} onDismiss={() => setToastKey(0)} />
        )}
      </Section>

      <Section title={ui["kit.section.stepper"]}>
        {/* kg on a barbell (2,5 kg steps) and reps in the invalid state. */}
        <div className="stepper-container">
          <div className="stepper-pair">
            <Stepper
              label={ui["stepper.kg.label"]}
              unit={ui["stepper.kg.unit"]}
              value={kg}
              onValueChange={setKg}
              step={2.5}
              min={0}
              max={500}
              valueText={(value) => format(ui["stepper.kg.valuetext"], { value })}
              decreaseLabel={ui["stepper.kg.decrease"]}
              increaseLabel={ui["stepper.kg.increase"]}
              invalid={!validKg(parseDecimal(kg))}
              invalidText={ui["stepper.invalid"]}
            />
            <Stepper
              label={ui["stepper.reps.label"]}
              unit={ui["stepper.reps.unit"]}
              value={reps}
              onValueChange={setReps}
              step={1}
              min={1}
              valueText={(value) => format(ui["stepper.reps.valuetext"], { value })}
              decreaseLabel={ui["stepper.reps.decrease"]}
              increaseLabel={ui["stepper.reps.increase"]}
              invalid={!validReps(parseDecimal(reps))}
              invalidText={ui["stepper.invalid"]}
            />
          </div>
        </div>
      </Section>

      <Section title={ui["kit.section.text-field"]}>
        <TextField
          label={ui["kit.text-field.label"]}
          type="email"
          autoComplete="email"
          value={email}
          onValueChange={setEmail}
          error={validateEmail(email) ? ui["kit.text-field.error"] : undefined}
        />
      </Section>

      <Section title={ui["kit.section.segmented"]}>
        <Segmented
          label={ui["finish.feeling.question"]}
          options={FEELINGS.map((id) => ({ id, label: ui[`finish.feeling.${id}`] }))}
          value={feeling}
          onChange={setFeeling}
        />
      </Section>

      <Section title={ui["kit.section.chip"]}>
        <fieldset className="flex flex-col gap-2 border-0 p-0">
          <legend className="type-body mb-2 font-bold">{ui["onboarding.goals.focus.legend"]}</legend>
          <div className="flex flex-wrap gap-2">
            {["bein", "rygg", "bryst"].map((id) => (
              <Chip
                key={id}
                label={ui[`onboarding.goals.focus.${id}` as "onboarding.goals.focus.bein"]}
                pressed={chips.includes(id)}
                onToggle={() => setChips((on) => (on.includes(id) ? on.filter((c) => c !== id) : [...on, id]))}
              />
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title={ui["kit.section.week-strip"]}>
        <WeekStrip count={chips.length + 2} />
      </Section>

      <Section title={ui["kit.section.swatch"]}>
        <fieldset className="flex flex-wrap gap-2 border-0 p-0">
          <legend className="type-body mb-2 font-bold">{ui["kit.swatch.group"]}</legend>
          <Swatch
            group={ui["kit.swatch.group"]}
            name={ui["onboarding.buddy.option.fersken"]}
            colors={["#FFD9BC", "#F6B48C", "#DE8F6E"]}
            selected={swatch === "fersken"}
            onSelect={() => setSwatch("fersken")}
          />
          <Swatch
            group={ui["kit.swatch.group"]}
            name={ui["onboarding.buddy.option.lavendel"]}
            colors={["#F1EBFC", "#DCD0F5", "#B9A3E6"]}
            selected={swatch === "lavendel"}
            onSelect={() => setSwatch("lavendel")}
          />
          <Swatch
            group={ui["kit.swatch.group"]}
            name={ui["onboarding.buddy.option.kort"]}
            text={ui["onboarding.buddy.option.kort"]}
            selected={false}
            onSelect={() => undefined}
          />
        </fieldset>
      </Section>

      <Section title={ui["kit.section.status"]}>
        <div>
          <ButtonSecondary onClick={() => announce(ui["kit.status.message"])}>
            {ui["kit.status.send"]}
          </ButtonSecondary>
        </div>
      </Section>
    </>
  );
}
