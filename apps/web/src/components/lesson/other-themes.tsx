import type { ThemeJson } from "@gripstack/contract";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

import type { Change } from "@/core/changes";
import { Link } from "@/i18n/navigation";

interface OtherThemesProps {
  readonly change: Change;
  readonly themes: readonly ThemeJson[];
}

/** The other themes of a change. One without a lesson is a line and no link (NAV-3). */
export function OtherThemes({ change, themes }: OtherThemesProps): ReactElement {
  const t = useTranslations("Lesson");
  const changeName = useTranslations("Changes");

  return (
    <section aria-labelledby="other-themes" className="grid content-start gap-5">
      <h2 id="other-themes" className="text-heading">
        {t("otherThemes", { change: changeName(change) })}
      </h2>
      <ul className="grid gap-2">
        {themes.map((theme) =>
          theme.status === "ready" ? (
            <li key={theme.title}>
              <Link
                href={`/themes/${theme.slug}`}
                className="inline-flex min-h-11 items-center font-bold text-link"
              >
                {theme.title}
              </Link>
            </li>
          ) : (
            <li key={theme.title} className="text-muted-foreground">
              {t("preparingTheme", { title: theme.title })}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
