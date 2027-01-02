import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactElement } from "react";

import { cn } from "@/components/lib/utils";

// Copied from the shadcn/ui registry (`new-york` style) and restyled to the design
// document: `default` is the one blue button of a screen. `Slot` comes from
// `@radix-ui/react-slot` rather than the `radix-ui` umbrella. The focus ring is the
// base layer's outline, so no class here removes it.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-control font-bold whitespace-nowrap no-underline transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-action hover:bg-primary-hover disabled:shadow-none",
        outline:
          "border-2 border-input bg-card text-link hover:border-link hover:bg-muted",
        ghost: "text-link hover:bg-muted",
      },
      size: {
        default: "min-h-13.5 gap-2.5 px-7 py-3 text-control",
        sm: "min-h-11 gap-2 px-4 py-2 text-support",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

interface ButtonProps
  extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Render the single child element with the button's classes instead of a `<button>`. */
  asChild?: boolean;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps): ReactElement {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
