/**
 * Validates if a URL is a SoundCloud URL.
 */
export function isSoundCloudUrl(url: string): boolean {
  if (!url) return false;
  const regex = /^(https?:\/\/)?(www\.)?(m\.)?soundcloud\.com\/[\w-]+\/[\w-]+/i;
  return regex.test(url);
}
