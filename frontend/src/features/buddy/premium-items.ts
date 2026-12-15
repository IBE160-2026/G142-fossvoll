import ui from "@content/ui.nb.json";

/** The Premium items shown as Swatches (mock-up: no art, nothing applies). Names are in `ui["premium.item.<id>"]`. */
export const PREMIUM_WALLS = ["tapet", "striper"] as const;
export const PREMIUM_FLOORS = ["fliser", "parkett"] as const;
export const PREMIUM_FURNITURE = ["sofa", "stol", "tv"] as const;
export const PREMIUM_CLOTHES = ["caps", "tskjorte", "hettegenser"] as const;

type ItemKey = keyof typeof ui;
export const premiumName = (id: string) => ui[`premium.item.${id}` as ItemKey] as string;

/** Where a Premium Swatch leads. */
export const PREMIUM_PATH = "/buddy/premium";
