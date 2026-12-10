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
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
        <p className="text-4xl">✅</p>
        <h1 className="mt-3 text-2xl font-semibold text-neutral-900">
          Reporte enviado!
        </h1>
        <p className="mt-3 text-neutral-700">
          Obrigado por ajudar. Seu reporte foi recebido e será analisado pela
          moderação antes de aparecer no mapa público.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white"
        >
          Voltar ao início
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg px-5 py-6">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">
            Dourados, MS
          </p>
          <h1 className="text-xl font-semibold text-neutral-900">Novo reporte</h1>
        </div>
        <Link to="/" className="text-sm font-medium text-neutral-600 underline">
          Cancelar
        </Link>
      </header>

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
        <PhotoPicker photos={photos} onChange={setPhotos} />

        <div>
          <label htmlFor="address" className="text-sm font-medium text-neutral-700">
            Endereço e ponto de referência *
          </label>
          <input
            id="address"
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Ex.: Rua Andrés, frente à casa amarela nº 2"
            maxLength={300}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-base focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="neighborhood" className="text-sm font-medium text-neutral-700">
            Bairro *
          </label>
          <select
            id="neighborhood"
            value={neighborhood}
            onChange={(event) => setNeighborhood(event.target.value)}
            disabled={neighborhoods.length === 0}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-base focus:border-neutral-900 focus:outline-none"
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
          <legend className="text-sm font-medium text-neutral-700">Gravidade *</legend>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {SEVERITIES.map(({ value, label }) => (
              <label
                key={value}
                className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-3 text-sm font-medium ${
                  severity === value
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-300 bg-white text-neutral-700"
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
          <label htmlFor="description" className="text-sm font-medium text-neutral-700">
            Descrição (opcional)
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Detalhes: há quanto tempo, se há risco, etc."
            maxLength={1000}
            rows={3}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-3 text-base focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <MapPicker value={pin} onChange={setPin} />

        <TurnstileField onTokenChange={setTurnstileToken} />

        {fieldError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {fieldError}
          </p>
        )}
        {submitState.kind === "error" && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {submitState.message}
          </p>
        )}

        <button
          type="submit"
          disabled={submitState.kind === "submitting"}
          className="w-full rounded-lg bg-neutral-900 px-4 py-4 text-base font-semibold text-white disabled:opacity-60"
        >
          {submitState.kind === "submitting" ? "Enviando…" : "Enviar reporte"}
        </button>
      </form>
    </main>
  );
}
