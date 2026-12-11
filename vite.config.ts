import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type PluginOption } from "vite"

import { localCards } from "./tooling/local-cards.ts"

const root = fileURLToPath(new URL(".", import.meta.url))

export default defineConfig(({ command, isPreview, mode }) => {
  const env = loadEnv(mode, root, ["VITE_", "DND_"])
  const base = env.VITE_BASE_PATH?.trim() || "/"
  if (!/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(base) || base.split("/").some((part) => part === "." || part === "..")) {
    throw new Error("VITE_BASE_PATH must be a URL pathname with leading and trailing slashes.")
  }

  const plugins: PluginOption[] = [react(), tailwindcss()]
  if (command === "serve" && !isPreview) {
    const fixtures = resolve(root, env.DND_LOCAL_EXPORT_DIR?.trim() || "fixtures/synthetic")
    plugins.push(localCards(fixtures))
  }

  return {
    base,
    publicDir: false,
    plugins,
    resolve: { alias: { "@": resolve(root, "src") } },
    server: { host: "127.0.0.1", fs: { allow: [root] } },
    preview: { host: "127.0.0.1" },
  }
})
