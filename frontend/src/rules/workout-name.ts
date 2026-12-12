import type { Content } from "@/content";

/** The display name of a Workout: its own `name`, else the template its record points to. */
export function workoutName(
  workout: { templateId: string; name?: string },
  content: Pick<Content, "splits">,
): string | undefined {
  if (workout.name) return workout.name;
  for (const split of content.splits) {
    const template = split.workouts.find((w) => w.id === workout.templateId);
    if (template) return template.name;
  }
  return undefined;
}
