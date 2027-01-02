import type { ReactElement, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

const WIDE_ON_A_PHONE = "w-full wide:w-auto";

function Arrow(): ReactElement {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

interface NextButtonProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
}

/** The main button that leads on to the next step. As wide as the screen on a phone. */
export function NextButton({ children, onClick }: NextButtonProps): ReactElement {
  return (
    <Button type="button" className={WIDE_ON_A_PHONE} onClick={onClick}>
      {children}
      <Arrow />
    </Button>
  );
}

interface NextLinkProps {
  readonly children: ReactNode;
  /** The path without the language. */
  readonly href: string;
}

/** The same where the way on is another page. */
export function NextLink({ children, href }: NextLinkProps): ReactElement {
  return (
    <Button asChild className={WIDE_ON_A_PHONE}>
      <Link href={href}>
        {children}
        <Arrow />
      </Link>
    </Button>
  );
}
