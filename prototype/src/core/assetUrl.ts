/**
 * Resolves static assets placed under `prototype/public/` cleanly whether the
 * active HTML document is served at `/` (`CEG/`) or `/demo/` (`CEG/demo/`).
 */
export function resolvePublicAsset(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname || '';
    if (/(?:^|\/)demo(?:\/|\/index\.html)?$/i.test(pathname)) {
      return `../${clean}`;
    }
  }
  return `./${clean}`;
}
