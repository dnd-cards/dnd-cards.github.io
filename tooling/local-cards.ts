import { readFile, realpath } from "node:fs/promises"
import { isAbsolute, relative, resolve, sep } from "node:path"
import type { Plugin } from "vite"

import { catalogueFile, isCardAssetPath, localAssetDirectory } from "../src/features/catalogue/asset-urls.ts"

export function localCards(directory: string): Plugin {
  return {
    name: "local-card-exports",
    apply: "serve",
    configureServer(server) {
      const mount = `${server.config.base}${localAssetDirectory}`

      server.middlewares.use(mount, async (request, response) => {
        response.setHeader("Cache-Control", "no-store")
        if (request.method !== "GET" && request.method !== "HEAD") {
          response.setHeader("Allow", "GET, HEAD")
          response.writeHead(405).end()
          return
        }

        const path = (request.url ?? "").split("?", 1)[0].slice(1)
        if (path !== catalogueFile && !isCardAssetPath(path)) {
          response.writeHead(404).end()
          return
        }

        try {
          const root = await realpath(directory)
          const file = await realpath(resolve(root, path))
          const withinRoot = relative(root, file)
          if (!withinRoot || withinRoot === ".." || withinRoot.startsWith(`..${sep}`) || isAbsolute(withinRoot)) {
            response.writeHead(404).end()
            return
          }

          const content = await readFile(file)
          const type = path === catalogueFile ? "application/json" :
            path.endsWith(".pdf") ? "application/pdf" : "image/webp"
          response.writeHead(200, { "Content-Type": type, "Content-Length": content.length })
          response.end(request.method === "HEAD" ? undefined : content)
        } catch {
          response.writeHead(404).end()
        }
      })
    },
  }
}
