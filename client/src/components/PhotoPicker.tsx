import imageCompression from "browser-image-compression";
import { useRef, useState } from "react";

export const MAX_PHOTOS = 3;

// Compresses and re-encodes the photo on a canvas before upload: smaller
// payloads for street users on mobile data, and the re-encode drops EXIF
// metadata (GPS, device info) as a side effect. Exported for the resolution
// suggestion form, which uploads a single photo.
export async function compressPhoto(file: File): Promise<File> {
  return imageCompression(file, {
    maxSizeMB: 1.5,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    initialQuality: 0.8,
  });
}

type PhotoPickerProps = {
  photos: File[];
  onChange: (photos: File[]) => void;
};

export function PhotoPicker({ photos, onChange }: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  async function handleFiles(selected: FileList | null) {
    if (!selected || selected.length === 0) return;
    setError(null);

    const room = MAX_PHOTOS - photos.length;
    const incoming = Array.from(selected).slice(0, room);
    if (incoming.length === 0) {
      setError(`Máximo de ${MAX_PHOTOS} fotos.`);
      return;
    }

    const valid: File[] = [];
    for (const file of incoming) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError("Só são aceitas fotos JPEG, PNG ou WebP.");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("Cada foto pode ter no máximo 5 MB.");
        continue;
      }
      valid.push(file);
    }

    setCompressing(true);
    try {
      const compressed = await Promise.all(valid.map(compressPhoto));
      onChange([...photos, ...compressed]);
    } catch {
      setError("Não foi possível processar a foto. Tente outra imagem.");
    } finally {
      setCompressing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removePhoto(index: number) {
    onChange(photos.filter((_, i) => i !== index));
  }

  return (
    <div>
      <span className="font-display text-sm font-semibold text-foreground">Fotos *</span>
      <p className="mt-0.5 text-sm text-muted">
        Até {MAX_PHOTOS} fotos, a primeira é a principal.
      </p>

      <div className="mt-2 grid grid-cols-3 gap-2">
        {photos.map((photo, index) => (
          <div key={`${photo.name}-${index}`} className="relative">
            <img
              src={URL.createObjectURL(photo)}
              alt={`Foto ${index + 1} do problema`}
              className="aspect-square w-full rounded-control object-cover"
            />
            <button
              type="button"
              onClick={() => removePhoto(index)}
              aria-label={`Remover foto ${index + 1}`}
              className="absolute -top-1.5 -right-1.5 flex size-7 items-center justify-center rounded-full bg-inverse text-sm font-bold text-on-inverse"
            >
              ×
            </button>
          </div>
        ))}

        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-control border-2 border-dashed border-border-control font-display text-muted transition-colors hover:bg-surface-raised disabled:opacity-50"
            disabled={compressing}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            >
              <path d="M3 8.5h3.5L8 6h8l1.5 2.5H21v10H3Z" />
              <circle cx="12" cy="13" r="3.2" />
            </svg>
            <span className="text-xs">{compressing ? "Processando…" : "Adicionar"}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />

      {error && (
        <p className="mt-1.5 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
