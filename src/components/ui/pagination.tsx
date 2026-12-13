import type { ComponentProps } from "react"
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function Pagination({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav data-slot="pagination" aria-label="Pagination" className={cn("mx-auto flex w-full justify-center", className)} {...props} />
  )
}

export function PaginationContent({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul data-slot="pagination-content" className={cn("flex flex-wrap items-center justify-center gap-1", className)} {...props} />
  )
}

export function PaginationItem(props: ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationButtonProps = Omit<ComponentProps<typeof Button>, "variant"> & { isActive?: boolean }

export function PaginationButton({ isActive, className, size = "icon", ...props }: PaginationButtonProps) {
  return (
    <Button
      type="button"
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-button"
      variant={isActive ? "outline" : "ghost"}
      size={size}
      className={cn(isActive && "border-primary text-primary", className)}
      {...props}
    />
  )
}

export function PaginationPrevious(props: PaginationButtonProps) {
  return (
    <PaginationButton aria-label="Go to previous page" size="default" className="gap-1 px-2.5" {...props}>
      <ChevronLeft aria-hidden="true" />
      <span className="hidden sm:inline">Previous</span>
    </PaginationButton>
  )
}

export function PaginationNext(props: PaginationButtonProps) {
  return (
    <PaginationButton aria-label="Go to next page" size="default" className="gap-1 px-2.5" {...props}>
      <span className="hidden sm:inline">Next</span>
      <ChevronRight aria-hidden="true" />
    </PaginationButton>
  )
}

export function PaginationEllipsis() {
  return (
    <span aria-hidden="true" data-slot="pagination-ellipsis" className="flex size-9 items-center justify-center text-muted-foreground">
      <MoreHorizontal className="size-4" />
    </span>
  )
}
