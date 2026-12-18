import { Link } from "react-router-dom";
import { SITE } from "../config/site.ts";

const H2_CLASS = "mt-6 font-display text-lg font-semibold text-foreground";
const P_CLASS = "mt-2 text-sm leading-relaxed text-foreground sm:text-base";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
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

      <article className="mt-3 rounded-card border border-border bg-surface p-4 shadow-card sm:p-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Política de Privacidade
        </h1>

      <p className={P_CLASS}>
        O {SITE.name} é uma iniciativa cidadã independente. Esta página explica quais dados são
        coletados, para que são usados e como pedir a correção ou a remoção de um reporte.
      </p>

      <h2 className={H2_CLASS}>Dados coletados</h2>
      <p className={P_CLASS}>
        Ao enviar um reporte, são coletados: as fotos do problema, a localização (endereço em texto
        com ponto de referência, bairro e coordenadas do ponto marcado no mapa), a descrição, a
        gravidade e a data do envio. Nome e contato de quem reporta são opcionais.
      </p>
      {/* TODO: confirmar este texto quando nome e contato passarem a ser pedidos no formulário. */}

      <h2 className={H2_CLASS}>Para que os dados são usados</h2>
      <p className={P_CLASS}>
        Os dados servem para registrar e mostrar publicamente o estado das ruas de Dourados. O
        contato informado é usado somente para falar com quem reportou, se necessário.
      </p>

      <h2 className={H2_CLASS}>O que não é exibido publicamente</h2>
      <p className={P_CLASS}>
        O nome e o contato de quem reporta nunca aparecem publicamente no site nem na API pública.
      </p>

      <h2 className={H2_CLASS}>Fotos e metadados</h2>
      <p className={P_CLASS}>
        Antes de serem guardadas, as fotos são comprimidas e processadas no aparelho, e os
        metadados são removidos, como a localização GPS e os dados do dispositivo.
      </p>

      <h2 className={H2_CLASS}>Fotos com pessoas ou placas</h2>
      <p className={P_CLASS}>
        Não envie fotos em que apareçam pessoas identificáveis ou placas de veículos. Fotos desse
        tipo podem ser removidas pela moderação.
      </p>

      <h2 className={H2_CLASS}>Correção ou remoção de dados</h2>
      <p className={P_CLASS}>
        Para pedir a correção ou a remoção de um reporte ou de dados, entre em contato:
      </p>
      {SITE.contactEmail ? (
        <p className={P_CLASS}>
          <a
            href={`mailto:${SITE.contactEmail}`}
            className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-2"
          >
            {SITE.contactEmail}
          </a>
        </p>
      ) : (
        <p className="mt-2 rounded-control border border-border bg-canvas px-3 py-2.5 text-sm text-foreground">
          {/* TODO: definir VITE_CONTACT_EMAIL e publicar aqui o e-mail de contato. */}
          TODO: informar o e-mail de contato para pedidos de correção ou remoção.
        </p>
      )}
      </article>
    </main>
  );
}
