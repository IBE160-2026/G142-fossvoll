import { RpgBox } from "@/features/kit/RpgBox";

/** A tab view's heading card: the one `<h1>` (focus target on tab switch) and its line. */
export function TabView({ title, line }: { title: string; line: string }) {
  return (
    <RpgBox as="section" drop className="flex flex-col gap-2 px-4 py-3">
      <h1 tabIndex={-1} className="type-sheet-title">
        {title}
      </h1>
      <p>{line}</p>
    </RpgBox>
  );
}
