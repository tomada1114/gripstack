import type { ReactElement, ReactNode } from "react";

import { Button } from "@/components/ui/button";

interface NextButtonProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
}

/** The main button that leads on to the next step. As wide as the screen on a phone. */
export function NextButton({ children, onClick }: NextButtonProps): ReactElement {
  return (
    <Button type="button" className="w-full wide:w-auto" onClick={onClick}>
      {children}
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
    </Button>
  );
}
