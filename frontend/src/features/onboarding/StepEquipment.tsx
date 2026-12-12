"use client";

import { saveEquipmentDraft, saveEquipmentStep } from "@/data/onboarding";
import { EquipmentForm } from "./EquipmentForm";

/**
 * Step 4 Utstyr: the Equipment form with its ticks kept as a draft on this device (resume
 * after a reload or Back). NESTE stores the ticks; "Hopp over" stores no filter.
 */
export function StepEquipment({ initialIds }: { initialIds: string[] }) {
  return (
    <EquipmentForm
      initialIds={initialIds}
      onChange={(ids) =>
        saveEquipmentDraft(ids).catch((cause: unknown) => console.error("RepRoute: could not keep the equipment draft", cause))
      }
      onSubmit={saveEquipmentStep}
      onSkip={() => saveEquipmentStep([])}
    />
  );
}
