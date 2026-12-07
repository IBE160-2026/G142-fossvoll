import ui from "@content/ui.nb.json";

/** Document title for a screen, e.g. "Hjem – RepRoute". */
export function documentTitle(screen: string, app: string = ui["app.name"]): string {
  return `${screen} – ${app}`;
}
