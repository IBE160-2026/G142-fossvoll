import ui from "@content/ui.nb.json";

export default function HjemPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-3xl font-bold">{ui["screen.hjem.title"]}</h1>
      <p>{ui["screen.hjem.placeholder"]}</p>
    </main>
  );
}
