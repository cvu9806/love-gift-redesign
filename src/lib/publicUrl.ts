/**
 * Builds an absolute shareable URL that works seamlessly on both:
 * - Local / custom domain root (BrowserRouter): https://lovegift.app/g/slug
 * - GitHub Pages subpath (HashRouter): https://user.github.io/love-gift/#/g/slug
 */
export function isHashRoutingEnabled(): boolean {
  const base = import.meta.env.BASE_URL || '/';
  return base !== '/';
}

export function buildShareUrl(routePath: string): string {
  const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (typeof window === 'undefined') return cleanPath;
  const origin = window.location.origin;
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  if (isHashRoutingEnabled()) {
    return `${origin}${base}/#${cleanPath}`;
  }
  return `${origin}${cleanPath}`;
}
