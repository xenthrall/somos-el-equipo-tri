import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  Download,
  FileCode2,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Link2,
  Rows3,
  Shuffle,
  Sparkles,
  UserRound,
} from "lucide-react";
import PHOTO_LIST from "virtual:tri-photos";
import bgPixelUrl from "./assets/bg-navidad-pixel.webp";
import { TriLogo } from "./components/TriLogo";
import { PhotoPickerModal } from "./components/PhotoPickerModal";
import {
  LAYOUTS,
  MAX_POLAROIDS,
  encodeAssetPath,
  getLayoutConfig,
  loadImageElement,
  loadTriLogoImage,
  renderPoster,
} from "./utils/posterRenderer";
import { buildStandaloneSvg } from "./utils/svgExporter";
import { COMPANEROS, getScatteredWelcomeNames } from "./utils/teamNames";

const FUN_PLACEHOLDERS = [
  "¿Cómo te llamas? Ej. Papá Noel Jr. 🎅",
  "¿Cómo te llamas? Ej. El Grinch buena onda 🎄",
  "¿Cómo te llamas? Ej. Rodolfo el del café ☕",
  "¿Cómo te llamas? Ej. CEO de los buñuelos 🎄",
  "¿Cómo te llamas? Ej. Experto en natilla y deploys ✨",
];

function sanitizeFilename(name) {
  return (
    (name || "equipo-tri")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "equipo-tri"
  );
}

function pickRandomIndices(total, maxCount) {
  const count = Math.min(maxCount, total);
  const pool = Array.from({ length: total }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function launchCelebrationConfetti() {
  confetti({
    particleCount: 70,
    spread: 75,
    origin: { y: 0.62 },
    colors: ["#e5c878", "#c084fc", "#38bdf8", "#f472b6", "#4ade80"],
  });
}

export default function App() {
  const initialQueryName = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get("nombre") || "").trim();
  }, []);

  const [step, setStep] = useState(initialQueryName ? "card" : "welcome");
  const [nameInput, setNameInput] = useState(initialQueryName);
  const [name, setName] = useState(initialQueryName);
  const [layoutId, setLayoutId] = useState("strip6x1");
  const [formError, setFormError] = useState("");
  const [selectedIndices, setSelectedIndices] = useState(() =>
    pickRandomIndices(PHOTO_LIST.length, MAX_POLAROIDS)
  );
  const [baseAssetsReady, setBaseAssetsReady] = useState(false);
  const [loadedMap, setLoadedMap] = useState({});
  const [preparingCard, setPreparingCard] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [exportingSvg, setExportingSvg] = useState(false);
  const [toast, setToast] = useState("");

  const canvasRef = useRef(null);
  const bgImageRef = useRef(null);
  const logoImageRef = useRef(null);
  const loadedMapRef = useRef({});
  const hitboxesRef = useRef([]);
  const posterSizeRef = useRef({ width: 2400, height: 1920 });
  const toastTimerRef = useRef(null);

  const activeLayout = useMemo(() => getLayoutConfig(layoutId), [layoutId]);
  const maxPhotosForLayout = activeLayout.maxPhotos || MAX_POLAROIDS;
  const canChangePhotos = PHOTO_LIST.length > maxPhotosForLayout;
  const scatteredNames = useMemo(() => getScatteredWelcomeNames(COMPANEROS), []);
  const randomPlaceholder = useMemo(
    () => FUN_PLACEHOLDERS[Math.floor(Math.random() * FUN_PLACEHOLDERS.length)],
    []
  );

  const showToast = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2800);
  }, []);

  const ensurePhotosLoaded = useCallback(async (indices) => {
    const missing = indices
      .map((idx) => PHOTO_LIST[idx])
      .filter((item) => item && !loadedMapRef.current[item.src]);

    if (missing.length === 0) return;

    const results = await Promise.all(
      missing.map(async (item) => {
        const img = await loadImageElement(encodeAssetPath(item.src));
        return img ? { src: item.src, img } : null;
      })
    );

    let changed = false;
    const nextMap = { ...loadedMapRef.current };
    for (const entry of results) {
      if (entry) {
        nextMap[entry.src] = entry.img;
        changed = true;
      }
    }
    if (changed) {
      loadedMapRef.current = nextMap;
      setLoadedMap(nextMap);
    }
  }, []);

  // Load only lightweight base assets (WebP background, inline SVG logo, fonts) upfront
  useEffect(() => {
    let cancelled = false;
    async function loadBaseAssets() {
      const [bgImg, logoImg] = await Promise.all([
        loadImageElement(bgPixelUrl),
        loadTriLogoImage(),
        document.fonts ? document.fonts.ready : Promise.resolve(),
      ]);

      if (cancelled) return;
      bgImageRef.current = bgImg;
      logoImageRef.current = logoImg;
      setBaseAssetsReady(true);
    }
    loadBaseAssets();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleIndices = useMemo(
    () => selectedIndices.slice(0, maxPhotosForLayout),
    [selectedIndices, maxPhotosForLayout]
  );

  // Silently warm up the initial visible photos while the teammate types their name
  useEffect(() => {
    if (!baseAssetsReady) return;
    if (step === "welcome") {
      const timer = setTimeout(() => {
        ensurePhotosLoaded(visibleIndices);
      }, 350);
      return () => clearTimeout(timer);
    }
    ensurePhotosLoaded(visibleIndices);
  }, [baseAssetsReady, step, visibleIndices, ensurePhotosLoaded]);

  const selectedPhotos = useMemo(
    () =>
      visibleIndices
        .map((idx) => {
          const item = PHOTO_LIST[idx];
          if (!item) return null;
          return { ...item, img: loadedMap[item.src] || null };
        })
        .filter(Boolean),
    [visibleIndices, loadedMap]
  );

  // Sync URL query param smoothly
  useEffect(() => {
    if (step !== "card") return;
    try {
      const url = new URL(window.location.href);
      if (name.trim()) url.searchParams.set("nombre", name.trim());
      else url.searchParams.delete("nombre");
      window.history.replaceState({}, "", url.toString());
    } catch {
      // Ignore history restrictions
    }
  }, [name, step]);

  const allVisibleLoaded = useMemo(
    () =>
      visibleIndices.every((idx) => {
        const item = PHOTO_LIST[idx];
        return !item || Boolean(loadedMap[item.src]);
      }),
    [visibleIndices, loadedMap]
  );

  // Render Ultra-HD poster only once base assets and visible photos are ready (no placeholder flash)
  useEffect(() => {
    if (step !== "card" || !canvasRef.current || !baseAssetsReady || !allVisibleLoaded) return;
    const result = renderPoster(canvasRef.current, {
      name,
      photos: selectedPhotos,
      bgImage: bgImageRef.current,
      logoImage: logoImageRef.current,
      layoutId,
    });
    hitboxesRef.current = result.hitboxes;
    posterSizeRef.current = { width: result.width, height: result.height };
  }, [step, name, selectedPhotos, baseAssetsReady, allVisibleLoaded, layoutId]);

  const handleSubmitName = async (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setFormError("Por favor escribe tu nombre para generar tu tarjeta.");
      return;
    }
    setFormError("");
    setName(cleaned);

    // Wait briefly if any of the 6 visible photos are still finishing background preload
    if (!allVisibleLoaded) {
      setPreparingCard(true);
      await ensurePhotosLoaded(visibleIndices);
      setPreparingCard(false);
    }

    setStep("card");
    launchCelebrationConfetti();
  };

  const handleShuffle = () => {
    if (PHOTO_LIST.length <= 1) return;
    setSelectedIndices(pickRandomIndices(PHOTO_LIST.length, MAX_POLAROIDS));
    showToast("Fotos actualizadas ✨");
  };

  const handleCanvasClick = (e) => {
    if (!canChangePhotos || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * posterSizeRef.current.width) / rect.width;
    const y = ((e.clientY - rect.top) * posterSizeRef.current.height) / rect.height;

    const hit = hitboxesRef.current.find(
      (box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
    );
    if (!hit) return;

    setSelectedIndices((prev) => {
      if (maxPhotosForLayout === 1) {
        const currentIdx = prev[0] ?? 0;
        const nextFirst = (currentIdx + 1) % PHOTO_LIST.length;
        const rest = prev.filter((idx) => idx !== nextFirst);
        return [nextFirst, ...rest].slice(0, Math.min(MAX_POLAROIDS, PHOTO_LIST.length));
      }
      const currentIdx = prev[hit.slot];
      const used = new Set(prev);
      for (let offset = 1; offset <= PHOTO_LIST.length; offset++) {
        const candidate = (currentIdx + offset) % PHOTO_LIST.length;
        if (!used.has(candidate)) {
          const next = [...prev];
          next[hit.slot] = candidate;
          return next;
        }
      }
      return prev;
    });
    showToast("Foto cambiada ✨");
  };

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    renderPoster(canvasRef.current, {
      name,
      photos: selectedPhotos,
      bgImage: bgImageRef.current,
      logoImage: logoImageRef.current,
      layoutId,
    });
    const link = document.createElement("a");
    link.download = `tri-navidad-2026-${sanitizeFilename(name)}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    showToast("¡PNG Ultra-HD descargado! 🎄");
  };

  const handleDownloadSvg = () => {
    if (exportingSvg) return;
    setExportingSvg(true);
    setTimeout(() => {
      try {
        const svgMarkup = buildStandaloneSvg({
          name,
          photos: selectedPhotos,
          bgImage: bgImageRef.current,
          layoutId,
        });
        const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `tri-navidad-2026-${sanitizeFilename(name)}.svg`;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast("¡SVG vectorial descargado! ✨");
      } finally {
        setExportingSvg(false);
      }
    }, 20);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Enlace personalizado copiado 🔗");
    } catch {
      showToast("Copia el enlace desde la barra de direcciones");
    }
  };

  const handleApplyPickedPhotos = (picked) => {
    if (maxPhotosForLayout === 1) {
      const chosen = picked[0];
      const others = selectedIndices.filter((idx) => idx !== chosen);
      const fill = Array.from({ length: PHOTO_LIST.length }, (_, i) => i).filter(
        (i) => i !== chosen && !others.includes(i)
      );
      setSelectedIndices(
        [chosen, ...others, ...fill].slice(0, Math.min(MAX_POLAROIDS, PHOTO_LIST.length))
      );
      showToast("Foto seleccionada ✨");
    } else {
      setSelectedIndices(picked);
      showToast("Fotos seleccionadas ✨");
    }
    setPickerOpen(false);
  };

  return (
    <>
      <div className="snow-layer" aria-hidden="true" />

      {step === "welcome" ? (
        <main
          className="welcome-view"
          style={{ "--welcome-bg": `url(${bgPixelUrl})` }}
        >
          <div className="welcome-pixel-bg" aria-hidden="true" />
          <div className="welcome-pixel-veil" aria-hidden="true" />

          {/* Nombres de compañeros esparcidos por el cielo nocturno */}
          <div className="floating-names-layer" aria-hidden="false">
            {scatteredNames.map((item) => (
              <button
                key={item.name}
                type="button"
                className="floating-name"
                title={`Usar el nombre ${item.name}`}
                onClick={() => {
                  setNameInput(item.name);
                  setFormError("");
                }}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  color: item.color,
                  "--rot": `${item.rotate}deg`,
                  "--dur": `${item.duration}s`,
                  "--delay": `${item.delay}s`,
                  "--scale": item.scale,
                }}
              >
                <span className="floating-star" aria-hidden="true">✦</span>
                {item.name}
              </button>
            ))}
          </div>

          <section className="welcome-card">
            <span className="card-corner tl" aria-hidden="true">✦</span>
            <span className="card-corner tr" aria-hidden="true">✦</span>
            <span className="card-corner bl" aria-hidden="true">✦</span>
            <span className="card-corner br" aria-hidden="true">✦</span>

            <div className="tri-badge">
              <TriLogo width={104} height={82} />
            </div>

            <p className="eyebrow">
              TRI CONECTADOS <span>✦</span> NAVIDAD 2026
            </p>
            <h1>El poder de estar unidos</h1>
            <p className="subtitle">
              Ingresa tu nombre para generar y descargar tu recuerdo personalizado de nuestra
              celebración de fin de año en Tri.
            </p>

            <form
              className="name-form"
              onSubmit={handleSubmitName}
              autoComplete="off"
              noValidate
            >
              <label htmlFor="tri-teammate-field" className="sr-only">
                Tu nombre
              </label>
              <div className="input-wrap">
                <UserRound className="input-icon" size={18} />
                <input
                  id="tri-teammate-field"
                  name="tri-teammate-field"
                  type="search"
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder={randomPlaceholder}
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                  autoFocus
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" disabled={preparingCard}>
                <Sparkles size={18} />
                <span>{preparingCard ? "Preparando tu recuerdo..." : "Generar mi recuerdo"}</span>
              </button>
            </form>

            <p className="form-error" role="alert" aria-live="polite">
              {formError}
            </p>
          </section>
        </main>
      ) : (
        <main className="card-view">
          <header className="top-bar">
            <div className="top-bar-brand">
              <span className="sparkle">✦</span>
              <span>Tri Conectados · Navidad 2026</span>
            </div>

            <div className="top-bar-controls">
              <div className="layout-toggle" role="group" aria-label="Diseño de fotos">
                <button
                  type="button"
                  className={`toggle-pill ${layoutId === "strip6x1" ? "active" : ""}`}
                  onClick={() => setLayoutId("strip6x1")}
                >
                  <Rows3 size={15} />
                  <span>{LAYOUTS.strip6x1.label}</span>
                </button>
                <button
                  type="button"
                  className={`toggle-pill ${layoutId === "grid3x2" ? "active" : ""}`}
                  onClick={() => setLayoutId("grid3x2")}
                >
                  <LayoutGrid size={15} />
                  <span>{LAYOUTS.grid3x2.label}</span>
                </button>
                <button
                  type="button"
                  className={`toggle-pill ${layoutId === "single1x1" ? "active" : ""}`}
                  onClick={() => setLayoutId("single1x1")}
                >
                  <ImageIcon size={15} />
                  <span>{LAYOUTS.single1x1.label}</span>
                </button>
              </div>

              <div className="top-bar-edit">
                <UserRound className="edit-icon" size={16} />
                <label htmlFor="live-name-input" className="sr-only">
                  Editar nombre
                </label>
                <input
                  id="live-name-input"
                  type="text"
                  maxLength={40}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre..."
                />
              </div>
            </div>
          </header>

          <section className="canvas-stage">
            <div className="canvas-frame">
              <canvas
                ref={canvasRef}
                width={activeLayout.width}
                height={activeLayout.height}
                onClick={handleCanvasClick}
                className={canChangePhotos ? "interactive" : ""}
                aria-label="Tarjeta personalizada Tri Conectados Navidad 2026"
              />
            </div>

            {canChangePhotos && (
              <p className="photo-hint">
                {maxPhotosForLayout === 1
                  ? "Haz clic sobre la foto para ver la siguiente, o elige tu favorita con «Elegir foto»."
                  : "Haz clic sobre cualquier foto de la tarjeta para cambiarla, o elige tus 6 favoritas."}
              </p>
            )}
          </section>

          <section className="actions-bar">
            <button type="button" className="btn btn-primary" onClick={handleDownloadPng}>
              <Download size={18} />
              <span>Descargar PNG (Ultra-HD)</span>
            </button>

            <button
              type="button"
              className="btn btn-svg"
              onClick={handleDownloadSvg}
              disabled={exportingSvg}
            >
              <FileCode2 size={18} />
              <span>{exportingSvg ? "Generando SVG..." : "Descargar SVG (Vector)"}</span>
            </button>

            {canChangePhotos && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setPickerOpen(true)}
                >
                  <Images size={18} />
                  <span>
                    {maxPhotosForLayout === 1
                      ? `Elegir foto (${PHOTO_LIST.length})`
                      : `Elegir fotos (${PHOTO_LIST.length})`}
                  </span>
                </button>

                <button type="button" className="btn btn-ghost" onClick={handleShuffle}>
                  <Shuffle size={18} />
                  <span>{maxPhotosForLayout === 1 ? "Otra foto" : "Mezclar"}</span>
                </button>
              </>
            )}

            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              <Link2 size={18} />
              <span>Copiar enlace</span>
            </button>
          </section>
        </main>
      )}

      {pickerOpen && (
        <PhotoPickerModal
          allPhotos={PHOTO_LIST}
          selectedIndices={selectedIndices}
          maxSelect={maxPhotosForLayout}
          onApply={handleApplyPickedPhotos}
          onClose={() => setPickerOpen(false)}
        />
      )}

      <div className={`toast ${toast ? "visible" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
