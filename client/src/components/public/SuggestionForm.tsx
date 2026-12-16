import { useRef, useState } from "react";
import { ApiError, createResolutionSuggestion } from "../../services/reports.ts";
import { compressPhoto } from "../PhotoPicker.tsx";

type Phase = "idle" | "sending" | "sent";

// Inline "acho que já consertaram" form shown on open reports. Mobile-first:
// one textarea, one optional photo, one button — under 30 seconds to send.
export function SuggestionForm({ reportId }: { reportId: string }) {
  const [comment, setComment] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(selected: File | null) {
    if (!selected) return;
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Só são aceitas fotos JPEG, PNG ou WebP.");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError("A foto pode ter no máximo 5 MB.");
      return;
    }

    setCompressing(true);
    try {
      // Same compression as report photos: smaller payload and no EXIF.
      const compressed = await compressPhoto(selected);
      setPhoto(compressed);
      setPhotoPreview(URL.createObjectURL(compressed));
    } catch {
      setError("Não foi possível processar a foto. Tente outra imagem.");
    } finally {
      setCompressing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removePhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed && !photo) {
      setError("Escreva um comentário ou envie uma foto da solução.");
      return;
    }

    setPhase("sending");
    setError(null);
    try {
      await createResolutionSuggestion(reportId, {
        comment: trimmed || undefined,
        photo: photo ?? undefined,
      });
      setPhase("sent");
    } catch (caught: unknown) {
      setPhase("idle");
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Não foi possível enviar a sugestão. Tente novamente.",
      );
    }
  }

  if (phase === "sent") {
    return (
      <section className="mt-6 rounded-2xl bg-solved p-4 text-on-solved" role="status">
        <h2 className="font-display text-sm font-semibold">Obrigado!</h2>
        <p className="mt-1 text-sm text-on-solved/90">
          Sua sugestão foi enviada e aguarda verificação.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-2xl border border-hairline bg-surface p-4">
      <h2 className="font-display text-sm font-semibold text-ink">Acho que já consertaram</h2>
      <p className="mt-0.5 text-sm text-ink-muted">
        Avisa se esse problema já foi resolvido. Um admin vai verificar antes de fechar o
        reporte.
      </p>

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-display text-sm font-semibold text-ink-muted">
            Comentário (opcional)
          </span>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Ex.: Eles asfaltaram a rua na terça-feira."
            className="rounded-lg border border-control bg-surface px-3 py-2.5 text-sm text-ink transition-colors placeholder:text-ink-muted focus:border-brand"
          />
        </label>

        <div>
          <span className="font-display text-sm font-semibold text-ink-muted">Foto (opcional)</span>

          {photoPreview ? (
            <div className="relative mt-2 w-28">
              <img
                src={photoPreview}
                alt="Foto da solução"
                className="aspect-square w-full rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={removePhoto}
                aria-label="Remover foto"
                className="absolute -top-1.5 -right-1.5 flex size-7 items-center justify-center rounded-full bg-strong text-sm font-bold text-on-strong"
              >
                ×
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={compressing}
              className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border-2 border-dashed border-control px-3 py-2 font-display text-sm font-semibold text-ink-muted transition-colors hover:bg-paper disabled:opacity-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              >
                <path d="M3 8.5h3.5L8 6h8l1.5 2.5H21v10H3Z" />
                <circle cx="12" cy="13" r="3.2" />
              </svg>
              {compressing ? "Processando…" : "Adicionar foto"}
            </button>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
          />
        </div>

        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={phase === "sending" || compressing}
          className="min-h-12 rounded-lg bg-brand px-4 py-3 font-display text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong disabled:opacity-50"
        >
          {phase === "sending" ? "Enviando…" : "Enviar sugestão"}
        </button>
      </form>
    </section>
  );
}
