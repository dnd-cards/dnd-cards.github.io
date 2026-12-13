import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

export function InputGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        "relative flex h-9 w-full min-w-0 items-center rounded-md border border-input shadow-xs outline-none has-[[data-slot=input-group-control]:focus-visible]:border-ring",
        className,
      )}
      {...props}
    />
  )
}

export function InputGroupInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input-group-control"
      className={cn("h-full min-w-0 flex-1 border-0 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground", className)}
      {...props}
    />
  )
}

export function InputGroupAddon({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group-addon"
      data-align="inline-end"
      className={cn("order-last flex shrink-0 items-center justify-center pr-3 text-muted-foreground [&>svg]:size-4", className)}
      {...props}
    />
  )
}
