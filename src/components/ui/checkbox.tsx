import type { ComponentProps } from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

export function Checkbox({ className, children, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn("group/checkbox inline-flex items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
      {...props}
    >
      <span
        data-slot="checkbox-box"
        aria-hidden="true"
        className="grid size-4 shrink-0 place-content-center rounded-[4px] border border-input bg-background shadow-xs group-data-[state=checked]/checkbox:border-primary group-data-[state=checked]/checkbox:bg-primary group-data-[state=checked]/checkbox:text-primary-foreground"
      >
        <CheckboxPrimitive.Indicator data-slot="checkbox-indicator">
          <Check className="size-3.5" />
        </CheckboxPrimitive.Indicator>
      </span>
      {children}
    </CheckboxPrimitive.Root>
  )
}
