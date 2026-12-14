import {
  Backpack, BookOpen, Flame, GalleryVerticalEnd, HeartPulse, PanelLeft,
  ShieldCheck, Skull, Swords, Users, WandSparkles, X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/static-sidebar"
import { categories, type Category } from "@/features/catalogue/categories"

const categoryIcons = {
  classes: Swords,
  backgrounds: BookOpen,
  species: Users,
  feats: ShieldCheck,
  equipment: Backpack,
  spells: Flame,
  "magic-items": WandSparkles,
  conditions: HeartPulse,
  monsters: Skull,
} satisfies Record<Category["id"], typeof Swords>

type NavigationProps = {
  categoryId: Category["id"]
  browsableCategories: ReadonlySet<Category["id"]>
  onSelect: (id: Category["id"]) => void
}

export function SidebarNavigation({
  categoryId, browsableCategories, onSelect, dismissible = false,
}: NavigationProps & { dismissible?: boolean }) {
  return (
    <>
      <SidebarHeader className="h-[68px] shrink-0 flex-row items-start justify-between">
        <Button type="button" variant="ghost" aria-disabled="true" tabIndex={dismissible ? -1 : undefined} className="spells-chrome-button spells-sidebar-brand h-auto min-w-0 flex-1 justify-start p-2">
          <span className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
            <GalleryVerticalEnd className="size-4" aria-hidden="true" />
          </span>
          D&amp;D Cards
        </Button>
        {dismissible && (
          <SheetClose asChild>
            <Button type="button" variant="ghost" size="icon" aria-label="Close navigation" className="spells-chrome-button spells-drawer-close mt-2 size-8 text-primary">
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        )}
      </SidebarHeader>
      <nav className="p-2" aria-label="Card categories">
        <SidebarMenu>
          {categories.map((category) => {
            const Icon = categoryIcons[category.id]
            const enabled = category.status === "available" && browsableCategories.has(category.id)
            const button = (
              <SidebarMenuButton
                className="spells-category"
                isActive={category.id === categoryId}
                disabled={!enabled}
                onClick={() => onSelect(category.id)}
              >
                <Icon aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{category.id === "magic-items" ? "Magic items" : category.name}</span>
                {category.status === "coming-soon" && (
                  <Badge className="spells-coming-soon">
                    {category.id === "magic-items" || category.id === "monsters" ? "Not coming soon" : "Coming soon"}
                  </Badge>
                )}
              </SidebarMenuButton>
            )
            return (
              <SidebarMenuItem key={category.id}>
                {dismissible && enabled ? <SheetClose asChild>{button}</SheetClose> : button}
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </nav>
    </>
  )
}

export function MobileSidebarToggle(props: NavigationProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label="Toggle navigation" className="spells-chrome-button size-8 text-primary">
          <PanelLeft aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="spells-sidebar spells-sidebar-drawer">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <SheetDescription className="sr-only">D&amp;D Cards categories.</SheetDescription>
        <SidebarNavigation {...props} dismissible />
      </SheetContent>
    </Sheet>
  )
}
