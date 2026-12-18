// Public site metadata shown in the footer and on the privacy page.
// Read from Vite env vars (see client/.env.example); these are not secrets,
// and the fallbacks keep the footer complete if a var is missing.
function readEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const repoUrl = readEnv(import.meta.env.VITE_REPO_URL) || "https://github.com/wilker31vivas/dourados-sem-buracos";
const rawLicense = readEnv(import.meta.env.VITE_LICENSE) || "MIT";
const contactEmail =
  readEnv(import.meta.env.VITE_CONTACT_EMAIL) || "contato.douradossemburacos@gmail.com";

export const SITE = {
  name: readEnv(import.meta.env.VITE_APP_NAME) || "Dourados Sem Buracos",
  contactEmail,
  githubProfile: readEnv(import.meta.env.VITE_GITHUB_PROFILE) || "https://github.com/wilker31vivas",
  repoUrl,
  // "nenhuma" / "none" / empty means no license is mentioned in the footer.
  license: /^(nenhuma|none)$/i.test(rawLicense) ? "" : rawLicense,
} as const;

export function hasValidRepoUrl(): boolean {
  return isHttpUrl(SITE.repoUrl);
}

export { isHttpUrl };
