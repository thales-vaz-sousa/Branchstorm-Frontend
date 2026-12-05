const DEFAULT_RETURN_URL = '/equipes';

/**
 * Contra open redirect: `?returnUrl=` só aceita um caminho do próprio app
 * (`/equipes/abc`), nunca `https://site-falso`, `//site-falso` ou `/\site-falso`.
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value) return DEFAULT_RETURN_URL;

  const url = value.trim();

  if (
    !url.startsWith('/') ||
    url.startsWith('//') ||
    url.startsWith('/\\') ||
    url.includes('\\') ||
    hasControlCharacter(url) ||
    url.startsWith('/entrar')
  ) {
    return DEFAULT_RETURN_URL;
  }

  try {
    // Resolver contra uma origem fictícia: se mudar de origem, não é caminho nosso.
    const resolved = new URL(url, 'https://branchstorm.invalid');
    if (resolved.origin !== 'https://branchstorm.invalid') return DEFAULT_RETURN_URL;
  } catch {
    return DEFAULT_RETURN_URL;
  }

  return url;
}

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}
