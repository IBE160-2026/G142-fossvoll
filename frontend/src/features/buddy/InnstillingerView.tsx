"use client";

import ui from "@content/ui.nb.json";
import { setDeviceSetting, type WritableDeviceSettingKey } from "@/data/device-settings";
import { updateUserSettings, useEffortScale } from "@/data/user-settings";
import { configureFeedback, playCue, vibrateCue } from "@/features/app/feedback";
import {
  useAnimationsOn,
  useJoystickSide,
  useSoundOn,
  useVibrationOn,
  useVibrationSupported,
} from "@/features/app/use-feedback-settings";
import { RpgBox } from "@/features/kit/RpgBox";
import { Toggle } from "@/features/kit/Toggle";
import { KontoSection } from "./KontoSection";
import { Segmented, type SegmentedOption } from "@/features/kit/Segmented";
import { useStatus } from "@/features/kit/StatusRegion";
import { useAccount } from "@/data/account";
import type { Permission, PushSupport } from "@/features/push/push-client";
import {
  disableWeeklyGreeting,
  enableWeeklyGreeting,
  usePermission,
  usePushSupport,
  useWeeklyGreeting,
} from "@/features/push/use-weekly-greeting";
import { content } from "@/content";
import { buddyLine } from "@/rules/buddy-line";
import { format } from "@/content";
import type { JoystickSide } from "@/rules/device-feedback";
import { EFFORT_SCALES, type EffortScale } from "@/rules/effort-scale";

const OPTIONS: readonly SegmentedOption<EffortScale>[] = EFFORT_SCALES.map((id) => ({
  id,
  label: ui[`innstillinger.effort.${id}`],
}));

const SIDES: readonly JoystickSide[] = ["left", "right"];
const SIDE_OPTIONS: readonly SegmentedOption<JoystickSide>[] = SIDES.map((id) => ({
  id,
  label: ui[`innstillinger.joystick.${id}`],
}));

/**
 * Innstillinger: the Innsats-skala, the device-local choices (Lyd, Vibrasjon, Animasjoner,
 * Styrespak), Konto and a short Personvern note. A pick applies at once (no save button).
 */
export function InnstillingerView() {
  const announce = useStatus();
  const scale = useEffortScale();
  const sound = useSoundOn();
  const vibration = useVibrationOn();
  const animations = useAnimationsOn();
  const side = useJoystickSide();
  const canVibrate = useVibrationSupported();
  const greeting = useWeeklyGreeting();
  const pushSupport = usePushSupport();
  const permission = usePermission();
  const account = useAccount();

  /** Saves a device-local value on this phone only (never the outbox) and announces it once. */
  const saveDevice = async <K extends WritableDeviceSettingKey>(
    key: K,
    value: Parameters<typeof setDeviceSetting<K>>[1],
    message: string,
    apply?: () => void,
  ) => {
    try {
      await setDeviceSetting(key, value);
      apply?.();
      announce(message);
    } catch (cause: unknown) {
      console.error(`RepRoute: could not save ${key}`, cause);
      announce(ui["innstillinger.setting.failed"]);
    }
  };

  const toggle = (key: "sound" | "vibration" | "animations", name: string, next: boolean, apply?: () => void) =>
    void saveDevice(key, next, format(ui[next ? "innstillinger.setting.on" : "innstillinger.setting.off"], { name }), apply);

  const pickSide = (next: JoystickSide) =>
    void saveDevice("joystickSide", next, format(ui["innstillinger.joystick.saved"], { side: ui[`innstillinger.joystick.${next}`] }));

  /** Varsler: turning it on asks the browser from this tap; a refusal leaves it off with its sub-line. */
  const toggleGreeting = async (next: boolean) => {
    const name = ui["innstillinger.varsler.label"];
    try {
      if (!next) {
        await disableWeeklyGreeting();
        announce(format(ui["innstillinger.setting.off"], { name }));
      } else if ((await enableWeeklyGreeting()) === "on") {
        announce(format(ui["innstillinger.setting.on"], { name }));
      } else {
        announce(buddyLine(content.buddyLines, "weekly-blocked") ?? ui["innstillinger.varsler.denied"]);
      }
    } catch (cause: unknown) {
      console.error("RepRoute: could not save the Monday greeting", cause);
      announce(ui["innstillinger.varsler.failed"]);
    }
  };

  const pick = async (next: EffortScale) => {
    try {
      await updateUserSettings({ effortScale: next });
      announce(format(ui["innstillinger.effort.saved"], { scale: ui[`innstillinger.effort.${next}`] }));
    } catch (cause: unknown) {
      console.error("RepRoute: could not save the Effort scale", cause);
      announce(ui["innstillinger.effort.failed"]);
    }
  };

  return (
    <>
      <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
        <h1 tabIndex={-1} className="type-sheet-title">
          {ui["screen.innstillinger.title"]}
        </h1>
      </RpgBox>
      <RpgBox as="section" className="flex flex-col gap-3 px-4 py-3">
        {scale && (
          <Segmented label={ui["innstillinger.effort.label"]} options={OPTIONS} value={scale} onChange={(next) => void pick(next)} />
        )}
        <ul className="flex flex-col gap-1">
          {EFFORT_SCALES.map((id) => (
            <li key={id}>{ui[`innstillinger.effort.${id}.help`]}</li>
          ))}
        </ul>
        <p className="type-caption">{ui["innstillinger.effort.note"]}</p>
      </RpgBox>
      <RpgBox as="section" aria-labelledby="device-title" className="flex flex-col gap-3 px-4 py-3">
        <h2 id="device-title" className="type-body font-bold">
          {ui["innstillinger.device.title"]}
        </h2>
        <p className="type-caption">{ui["innstillinger.device.note"]}</p>
        {sound !== undefined && (
          <Toggle
            label={ui["innstillinger.sound.label"]}
            hint={ui["innstillinger.sound.hint"]}
            checked={sound}
            onChange={(next) =>
              toggle("sound", ui["innstillinger.sound.label"], next, () => {
                configureFeedback({ sound: next });
                // A sample pip, so the switch is heard (this tap has already armed the sound).
                if (next) playCue("set");
              })
            }
          />
        )}
        {canVibrate && vibration !== undefined && (
          <Toggle
            label={ui["innstillinger.vibration.label"]}
            hint={ui["innstillinger.vibration.hint"]}
            checked={vibration}
            onChange={(next) =>
              toggle("vibration", ui["innstillinger.vibration.label"], next, () => {
                configureFeedback({ vibration: next });
                if (next) vibrateCue("set");
              })
            }
          />
        )}
        {animations !== undefined && (
          <Toggle
            label={ui["innstillinger.animations.label"]}
            hint={ui["innstillinger.animations.hint"]}
            checked={animations}
            onChange={(next) => toggle("animations", ui["innstillinger.animations.label"], next)}
          />
        )}
        <Segmented label={ui["innstillinger.joystick.label"]} options={SIDE_OPTIONS} value={side} onChange={pickSide} />
        <p className="type-caption">{ui["innstillinger.joystick.note"]}</p>
      </RpgBox>
      {greeting !== undefined && (
        <RpgBox as="section" aria-labelledby="varsler-title" className="flex flex-col gap-3 px-4 py-3">
          <h2 id="varsler-title" className="type-body font-bold">
            {ui["innstillinger.varsler.title"]}
          </h2>
          <Toggle
            label={ui["innstillinger.varsler.label"]}
            hint={varslerHint(pushSupport, permission, greeting === true, account.state === "account")}
            // On only where this browser allows it: an opt-in made on another phone shows off here until it is turned on.
            checked={greeting === true && pushSupport === "ok" && permission === "granted"}
            onChange={(next) => {
              if (pushSupport !== "ok") announce(varslerHint(pushSupport, permission, false, true));
              else void toggleGreeting(next);
            }}
          />
        </RpgBox>
      )}
      <KontoSection />
      <RpgBox as="section" aria-labelledby="privacy-title" className="flex flex-col gap-2 px-4 py-3">
        <h2 id="privacy-title" className="type-body font-bold">
          {ui["innstillinger.privacy.title"]}
        </h2>
        <p>{ui["innstillinger.privacy.stored"]}</p>
        <p>{ui["innstillinger.privacy.ai"]}</p>
      </RpgBox>
    </>
  );
}

/** The sub-line under the Varsler switch: why it is off, or what it does (and what it still needs). */
function varslerHint(support: PushSupport, permission: Permission, on: boolean, signedIn: boolean): string {
  if (support === "ios-install") return ui["innstillinger.varsler.ios"];
  if (support === "unsupported") return ui["innstillinger.varsler.unsupported"];
  if (permission === "denied") return ui["innstillinger.varsler.denied"];
  const note = ui["innstillinger.varsler.hint"];
  return on && !signedIn ? `${note} ${ui["innstillinger.varsler.account"]}` : note;
}
