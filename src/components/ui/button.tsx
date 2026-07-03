import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/utils/cn";

export const buttonVariants = cva(
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200 disabled:pointer-events-none disabled:text-neutral-400 disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-primary-700 text-white-50 hover:bg-primary-600 active:bg-primary-800",
        secondary:
          "border border-neutral-300 bg-white-50 text-neutral-700 hover:border-neutral-400 hover:bg-neutral-100",
        ghost: "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
        danger: "bg-danger-600 text-white-50 hover:bg-danger-500 active:bg-danger-700"
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 px-3 text-xs",
        icon: "h-9 w-9 px-0",
        input: "h-10 w-10 px-0"
      }
    },
    defaultVariants: {
      variant: "primary",
      size: "default"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
    );
  }
);

Button.displayName = "Button";
