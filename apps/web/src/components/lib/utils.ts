import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** The role tokens of `src/app/globals.css`, which Tailwind's default theme lacks. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "headline",
        "section",
        "heading",
        "cleared",
        "control",
        "body",
        "support",
        "figure",
        "note",
        "snippet",
      ],
      radius: ["control", "tests", "card", "code", "panel"],
      shadow: ["raised", "action"],
    },
  },
});

/**
 * Join class names and let the last Tailwind utility of a group win.
 *
 * @remarks
 * Every shadcn/ui component copied into `src/components/ui/` calls this, which
 * is why it sits at the path `components.json`'s `aliases.utils` names. `clsx`
 * resolves the conditional forms (an array, an object, a falsy value) into one
 * string; `twMerge` then drops the earlier of two utilities that set the same
 * property, so a `className` passed by a caller overrides the component's own
 * default instead of racing it in the stylesheet.
 *
 * A size, radius or shadow token that `twMerge` has not been told about is filed
 * with the colors: `text-figure` beside `text-muted-foreground` then silently loses
 * the size. One added to `src/app/globals.css` is added to the list above too.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
