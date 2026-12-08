import ui from "../../content/ui.nb.json" with { type: "json" };

/** Every shipped view, with its document title and HTTP status. */
export const VIEWS = [
  { path: "/", title: `${ui["screen.hjem.title"]} – ${ui["app.name"]}`, status: 200 },
  { path: "/plan", title: `${ui["screen.plan.title"]} – ${ui["app.name"]}`, status: 200 },
  { path: "/fremgang", title: `${ui["screen.fremgang.title"]} – ${ui["app.name"]}`, status: 200 },
  { path: "/buddy", title: `${ui["screen.buddy.title"]} – ${ui["app.name"]}`, status: 200 },
  { path: "/komponenter", title: `${ui["screen.komponenter.title"]} – ${ui["app.name"]}`, status: 200 },
  // Any unknown path: the bokmål not-found view.
  { path: "/finnes-ikke", title: `${ui["screen.not-found.title"]} – ${ui["app.name"]}`, status: 404 },
] as const;

export { ui };
