const cache = new Map<string, string>()

export function thumbCacheKey(videoId: string, index: number): string {
  return `${videoId}:${index}`
}

export function getCachedThumbUrl(key: string): string | undefined {
  return cache.get(key)
}

export function setCachedThumbUrl(key: string, objectUrl: string): void {
  const previous = cache.get(key)
  if (previous && previous !== objectUrl) {
    URL.revokeObjectURL(previous)
  }
  cache.set(key, objectUrl)
}

export function clearCachedThumbsForVideo(videoId: string): void {
  const prefix = `${videoId}:`
  for (const [key, objectUrl] of cache.entries()) {
    if (!key.startsWith(prefix)) {
      continue
    }
    URL.revokeObjectURL(objectUrl)
    cache.delete(key)
  }
}
