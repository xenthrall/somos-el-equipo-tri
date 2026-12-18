import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const VALID_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const VIRTUAL_MODULE_ID = "virtual:tri-photos";
const RESOLVED_VIRTUAL_ID = "\0" + VIRTUAL_MODULE_ID;

const OPT_MAX_SIDE = 1600;
const OPT_QUALITY = 86;
const THUMB_MAX_WIDTH = 360;
const THUMB_QUALITY = 78;

function scanPhotos(rootDir) {
  const photosDir = path.resolve(rootDir, "fotos");
  if (!fs.existsSync(photosDir)) return [];

  const rawFiles = fs
    .readdirSync(photosDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && VALID_IMAGE_EXTS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "es", { numeric: true }));

  const usedSlugs = new Set();
  return rawFiles.map((fileName) => {
    const base = path.basename(fileName, path.extname(fileName));
    let slug = base;
    let counter = 2;
    while (usedSlugs.has(slug.toLowerCase())) {
      slug = `${base}-${counter++}`;
    }
    usedSlugs.add(slug.toLowerCase());

    return {
      fileName,
      slug,
      src: `fotos/opt/${slug}.webp`,
      thumb: `fotos/thumbs/${slug}.webp`,
    };
  });
}

async function optimizeBuffer(filePath, variant) {
  const pipeline = sharp(filePath).rotate();
  if (variant === "thumb") {
    return pipeline
      .resize({ width: THUMB_MAX_WIDTH, height: THUMB_MAX_WIDTH, fit: "inside", withoutEnlargement: true })
      .webp({ quality: THUMB_QUALITY, effort: 4 })
      .toBuffer();
  }
  return pipeline
    .resize({ width: OPT_MAX_SIDE, height: OPT_MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: OPT_QUALITY, effort: 5 })
    .toBuffer();
}

function triPhotosPlugin() {
  let rootDir = process.cwd();
  let outDir = "dist";
  const devCache = new Map();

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
        const photos = scanPhotos(rootDir).map(({ src, thumb, fileName }) => ({
          src,
          thumb,
          name: fileName,
        }));
        return `export const PHOTOS = ${JSON.stringify(photos)};\nexport default PHOTOS;\n`;
      }
      return null;
    },
    configureServer(server) {
      const photosDir = path.resolve(rootDir, "fotos");

      // Serve optimized WebP images & thumbnails on-the-fly during dev
      server.middlewares.use("/fotos", async (req, res, next) => {
        if (!req.url) return next();
        const reqPath = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
        const match = reqPath.match(/^(opt|thumbs)\/(.+)\.webp$/);
        if (!match) return next();

        const [, folder, slug] = match;
        const variant = folder === "thumbs" ? "thumb" : "opt";
        const entry = scanPhotos(rootDir).find((p) => p.slug === slug);
        if (!entry) return next();

        const sourcePath = path.join(photosDir, entry.fileName);
        if (!fs.existsSync(sourcePath)) return next();

        const stat = fs.statSync(sourcePath);
        const cacheKey = `${variant}:${entry.fileName}:${stat.mtimeMs}`;

        try {
          let buf = devCache.get(cacheKey);
          if (!buf) {
            buf = await optimizeBuffer(sourcePath, variant);
            devCache.set(cacheKey, buf);
          }
          res.setHeader("Content-Type", "image/webp");
          res.setHeader("Cache-Control", "public, max-age=3600");
          res.end(buf);
        } catch (err) {
          next(err);
        }
      });

      if (fs.existsSync(photosDir)) {
        server.watcher.add(photosDir);
        const triggerReload = (changedPath) => {
          if (changedPath.startsWith(photosDir)) {
            devCache.clear();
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
    async closeBundle() {
      const photosDir = path.resolve(rootDir, "fotos");
      const photos = scanPhotos(rootDir);
      if (photos.length === 0) return;

      const optDir = path.resolve(rootDir, outDir, "fotos", "opt");
      const thumbDir = path.resolve(rootDir, outDir, "fotos", "thumbs");
      fs.mkdirSync(optDir, { recursive: true });
      fs.mkdirSync(thumbDir, { recursive: true });

      await Promise.all(
        photos.map(async (item) => {
          const sourcePath = path.join(photosDir, item.fileName);
          const [optBuf, thumbBuf] = await Promise.all([
            optimizeBuffer(sourcePath, "opt"),
            optimizeBuffer(sourcePath, "thumb"),
          ]);
          fs.writeFileSync(path.join(optDir, `${item.slug}.webp`), optBuf);
          fs.writeFileSync(path.join(thumbDir, `${item.slug}.webp`), thumbBuf);
        })
      );
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), triPhotosPlugin()],
});
