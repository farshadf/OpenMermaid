// These thumbnails are immutable on both hosts. Accept only the name
// derived from the verified digest, never an arbitrary WebP upload.
export function isThumbnail(path, sha256) {
  return path === '_assets/thumb-' + sha256.slice(0, 24) + '.webp';
}
