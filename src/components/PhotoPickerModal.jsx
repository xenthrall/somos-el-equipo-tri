import React, { useState } from "react";
import { Check, Shuffle, X } from "lucide-react";
import { MAX_POLAROIDS, encodeAssetPath } from "../utils/posterRenderer";

export function PhotoPickerModal({
  allPhotos,
  selectedIndices,
  maxSelect = MAX_POLAROIDS,
  onApply,
  onClose,
}) {
  const limit = Math.min(maxSelect, allPhotos.length);
  const [draft, setDraft] = useState(() => selectedIndices.slice(0, limit));

  const toggleIndex = (idx) => {
    setDraft((prev) => {
      if (limit === 1) {
        return [idx];
      }
      if (prev.includes(idx)) {
        return prev.filter((item) => item !== idx);
      }
      if (prev.length >= limit) {
        return [...prev.slice(1), idx];
      }
      return [...prev, idx];
    });
  };

  const randomizeDraft = () => {
    const pool = allPhotos.map((_, idx) => idx);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setDraft(pool.slice(0, limit));
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Elegir fotos de la tarjeta"
    >
      <div className="modal-panel">
        <header className="modal-header">
          <div>
            <h2>
              {limit === 1
                ? "Elige tu foto favorita"
                : `Elige tus ${limit} fotos favoritas`}
            </h2>
            <p>
              {limit === 1 ? (
                <>Haz clic en la foto que quieres destacar en tu póster</>
              ) : (
                <>
                  Seleccionadas: <strong>{draft.length}</strong> de {limit}
                </>
              )}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </header>

        <div className="photo-grid">
          {allPhotos.map((photo, idx) => {
            const order = draft.indexOf(idx);
            const isSelected = order !== -1;
            return (
              <button
                key={photo.src}
                type="button"
                className={`photo-tile ${isSelected ? "selected" : ""}`}
                onClick={() => toggleIndex(idx)}
              >
                <img
                  src={encodeAssetPath(photo.thumb || photo.src)}
                  alt={`Foto ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                />
                {isSelected && (
                  <span className="photo-badge">
                    <Check size={12} /> {limit === 1 ? "Elegida" : order + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <footer className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={randomizeDraft}>
            <Shuffle size={16} />
            <span>Al azar</span>
          </button>
          <div className="modal-footer-right">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={draft.length === 0}
              onClick={() => onApply(draft)}
            >
              {limit === 1 ? "Aplicar foto" : "Aplicar fotos"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
