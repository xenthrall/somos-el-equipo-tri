import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const VALID_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const VIRTUAL_MODULE_ID = "virtual:tri-photos";
const RESOLVED_VIRTUAL_ID = "\0" + VIRTUAL_MODULE_ID;

function scanPhotos(rootDir) {
  const photosDir = path.resolve(rootDir, "fotos");
  if (!fs.existsSync(photosDir)) return [];
  return fs
    .readdirSync(photosDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && VALID_IMAGE_EXTS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
    .map((name) => `fotos/${name}`);
}

function triPhotosPlugin() {
  let rootDir = process.cwd();
  let outDir = "dist";

  return {
    name: "vite-plugin-tri-photos",
    configResolved(config) {
      rootDir = config.root;
      outDir = config.build.outDir;
    },
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) {
        return RESOLVED_VIRTUAL_ID;
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) {
        const photos = scanPhotos(rootDir);
        return `export const PHOTOS = ${JSON.stringify(photos)};\nexport default PHOTOS;\n`;
      }
      return null;
    },
    configureServer(server) {
      const photosDir = path.resolve(rootDir, "fotos");

      // Serve files from root fotos/ during dev
      server.middlewares.use("/fotos", (req, res, next) => {
        if (!req.url) return next();
        const decoded = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
        const filePath = path.resolve(photosDir, decoded);
        if (!filePath.startsWith(photosDir) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          return next();
        }
        const ext = path.extname(filePath).toLowerCase();
        const mimeTypes = {
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".png": "image/png",
          ".webp": "image/webp",
          ".gif": "image/gif",
        };
        res.setHeader("Content-Type", mimeTypes[ext] || "application/octet-stream");
        fs.createReadStream(filePath).pipe(res);
      });

      // Hot-reload when photos are added/removed in fotos/
      if (fs.existsSync(photosDir)) {
        server.watcher.add(photosDir);
        const triggerReload = (changedPath) => {
          if (changedPath.startsWith(photosDir)) {
            const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
            if (mod) {
              server.moduleGraph.invalidateModule(mod);
            }
            server.ws.send({ type: "full-reload" });
          }
        };
        server.watcher.on("add", triggerReload);
        server.watcher.on("unlink", triggerReload);
      }
    },
    closeBundle() {
      const photosDir = path.resolve(rootDir, "fotos");
      const targetDir = path.resolve(rootDir, outDir, "fotos");
      if (!fs.existsSync(photosDir)) return;

      fs.mkdirSync(targetDir, { recursive: true });
      const entries = fs.readdirSync(photosDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile() && VALID_IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
          fs.copyFileSync(path.join(photosDir, entry.name), path.join(targetDir, entry.name));
        }
      }
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), triPhotosPlugin()],
});
