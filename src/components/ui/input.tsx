import * as React from "react";

import { cn } from "@/utils/cn";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-10 w-full rounded-lg border border-neutral-300 bg-white-50 px-3 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-500 hover:border-neutral-400 focus:border-primary-600 focus:ring-2 focus:ring-primary-100 disabled:bg-neutral-100 disabled:text-neutral-400",
      className
    )}
    {...props}
  />
));

Input.displayName = "Input";
