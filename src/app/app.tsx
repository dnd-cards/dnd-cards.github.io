import { BookOpen, Printer } from "lucide-react"
import { Link, NavLink, Route, Routes } from "react-router"

import { Button } from "@/components/ui/button"
import { CataloguePage } from "@/features/catalogue/catalogue-page"
import { categories } from "@/features/catalogue/categories"
import { useCatalogue } from "@/features/catalogue/use-catalogue"
import { PrintBuilderPage } from "@/features/print-builder/print-builder-page"

export function App() {
  const catalogue = useCatalogue()

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Button asChild variant="link" className="px-0 text-base">
          <NavLink to="/" end><BookOpen aria-hidden="true" /> D&amp;D Cards</NavLink>
        </Button>
        <nav aria-label="Print tools">
          <Button asChild variant="outline">
            <NavLink to="/print-builder"><Printer aria-hidden="true" /> Print Builder</NavLink>
          </Button>
        </nav>
      </header>
      <div className="grid gap-6 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Card categories">
          <ul className="flex flex-wrap gap-x-4 gap-y-2 sm:flex-col sm:gap-1">
            {categories.map((category) => (
              <li key={category.id}>
                <NavLink className="inline-block py-1 underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline" to={`/${category.id}`}>
                  {category.name}
                  {category.status === "coming-soon" && (
                    <span className="ml-1 text-xs text-muted-foreground">(Coming soon)</span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main className="space-y-3 [&_h1]:text-2xl [&_h1]:font-semibold">
          <Routes>
            <Route index element={<><h1>Overview</h1><p>Choose a category to browse the catalogue.</p></>} />
            {categories.map((category) => (
              <Route key={category.id} path={category.id} element={<CataloguePage category={category} state={catalogue} />} />
            ))}
            <Route path="print-builder" element={<PrintBuilderPage />} />
            <Route path="*" element={<><h1>Page unavailable</h1><Link className="underline" to="/">Back to overview</Link></>} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
