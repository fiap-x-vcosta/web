export function getBffBaseUrl(): string {
  const configured = import.meta.env.VITE_BFF_BASE_URL?.trim()
  if (configured) {
    return configured.replace(/\/$/, '')
  }

  return '/bff'
}
