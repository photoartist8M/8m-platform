const DEFAULT_RETURN_TO = '/profile'

export function getSafeReturnTo(candidate: string | null): string {
  if (
    !candidate ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.startsWith('/\\')
  ) {
    return DEFAULT_RETURN_TO
  }

  const destination = new URL(candidate, window.location.origin)
  if (destination.origin !== window.location.origin) {
    return DEFAULT_RETURN_TO
  }

  return `${destination.pathname}${destination.search}${destination.hash}`
}
