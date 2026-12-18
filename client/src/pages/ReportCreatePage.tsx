import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPicker, type MapPin } from "../components/MapPicker.tsx";
import { PhotoPicker } from "../components/PhotoPicker.tsx";
import { TurnstileField } from "../components/TurnstileField.tsx";
import { getNeighborhoods } from "../services/neighborhoods.ts";
import { ApiError, createReport } from "../services/reports.ts";

type Severity = "low" | "medium" | "high";

const SEVERITIES: { value: Severity; label: string }[] = [
  { value: "low", label: "Leve" },
  { value: "medium", label: "Moderado" },
  { value: "high", label: "Grave" },
];

type SubmitState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "error"; message: string };

// Shared form vocabulary: 16px text keeps iOS from zooming on focus, 44px+
// height keeps the touch targets legal, and the focus border follows the primary.
const FIELD_CLASS =
  "mt-1.5 w-full min-h-12 rounded-control border border-border-control bg-canvas px-3 py-3 text-base text-foreground transition-colors placeholder:text-muted focus:border-primary";
const LABEL_CLASS = "font-display text-sm font-semibold text-foreground";
const ERROR_CLASS =
  "rounded-control border border-danger/40 bg-danger-bg px-3 py-2.5 font-display text-sm font-semibold text-danger";

export default function ReportCreatePage() {
  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [photos, setPhotos] = useState<File[]>([]);
  const [address, setAddress] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [severity, setSeverity] = useState<Severity | "">("");
  const [description, setDescription] = useState("");
  const [pin, setPin] = useState<MapPin | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<SubmitState>({ kind: "idle" });

  useEffect(() => {
    getNeighborhoods()
      .then(setNeighborhoods)
      .catch(() => setLoadError("Não foi possível carregar os bairros."));
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFieldError(null);

    if (photos.length === 0) {
      setFieldError("Envie ao menos uma foto do problema.");
      return;
    }
    if (!address.trim()) {
      setFieldError("Informe o endereço com um ponto de referência.");
      return;
    }
    if (!neighborhood) {
      setFieldError("Selecione o bairro.");
      return;
    }
    if (!severity) {
      setFieldError("Selecione a gravidade.");
      return;
    }
    if (!pin) {
      setFieldError("Marque o ponto no mapa ou use sua localização.");
      return;
    }

    setSubmitState({ kind: "submitting" });
    try {
      await createReport({
        address_text: address.trim(),
        neighborhood,
        severity,
        lat: pin.lat,
        lng: pin.lng,
        description: description.trim() || undefined,
        turnstile_token: turnstileToken,
        photos,
      });
      setSubmitState({ kind: "success" });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Não foi possível enviar o reporte. Verifique sua conexão e tente novamente.";
      setSubmitState({ kind: "error", message });
    }
  }

  if (submitState.kind === "success") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="rounded-hero border border-border bg-surface p-6 shadow-card sm:p-8">
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-full bg-success text-on-success"
          >
            <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 12.5 10 17.5 19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-foreground">
            Reporte enviado!
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Obrigado por ajudar. Seu reporte foi recebido e será analisado pela
            moderação antes de aparecer no mapa público.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-12 items-center justify-center rounded-control bg-primary px-4 py-3 text-center font-display font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover"
          >
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-control font-display text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
        Voltar ao início
      </Link>

      <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Novo reporte
      </h1>
      <p className="mt-2 text-sm text-muted sm:text-base">
        Registre o problema com uma foto e o ponto no mapa. Seu reporte será analisado pela
        moderação antes de aparecer publicamente.
      </p>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-5 space-y-5 rounded-card border border-border bg-surface p-4 shadow-card sm:p-6"
      >
        <PhotoPicker photos={photos} onChange={setPhotos} />

        <div>
          <label htmlFor="address" className={LABEL_CLASS}>
            Endereço e ponto de referência *
          </label>
          <input
            id="address"
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Ex.: Rua Andrés, frente à casa amarela nº 2"
            maxLength={300}
            className={FIELD_CLASS}
          />
        </div>

        <div>
          <label htmlFor="neighborhood" className={LABEL_CLASS}>
            Bairro *
          </label>
          <select
            id="neighborhood"
            value={neighborhood}
            onChange={(event) => setNeighborhood(event.target.value)}
            disabled={neighborhoods.length === 0}
            className={FIELD_CLASS}
          >
            <option value="">
              {loadError ?? (neighborhoods.length === 0 ? "Carregando bairros…" : "Selecione…")}
            </option>
            {neighborhoods.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className={LABEL_CLASS}>Gravidade *</legend>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {SEVERITIES.map(({ value, label }) => (
              <label
                key={value}
                className={`flex min-h-12 cursor-pointer items-center justify-center rounded-control border px-3 py-3 font-display text-sm font-semibold transition-colors ${
                  severity === value
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border-control bg-canvas text-foreground hover:bg-surface-raised"
                }`}
              >
                <input
                  type="radio"
                  name="severity"
                  value={value}
                  checked={severity === value}
                  onChange={() => setSeverity(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="description" className={LABEL_CLASS}>
            Descrição (opcional)
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Detalhes: há quanto tempo, se há risco, etc."
            maxLength={1000}
            rows={3}
            className={FIELD_CLASS}
          />
        </div>

        <MapPicker value={pin} onChange={setPin} />

        <TurnstileField onTokenChange={setTurnstileToken} />

        {fieldError && (
          <p className={ERROR_CLASS} role="alert">
            {fieldError}
          </p>
        )}
        {submitState.kind === "error" && (
          <p className={ERROR_CLASS} role="alert">
            {submitState.message}
          </p>
        )}

        <button
          type="submit"
          disabled={submitState.kind === "submitting"}
          className="min-h-14 w-full rounded-control bg-primary px-4 py-4 font-display text-base font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {submitState.kind === "submitting" ? "Enviando…" : "Enviar reporte"}
        </button>
      </form>
    </main>
  );
}
