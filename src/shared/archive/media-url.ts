/**
 * Builds a same-application URL for reading one already-indexed archive media
 * asset through the privileged local protocol. It never accepts archive paths
 * or caller-supplied URL schemes.
 */
export function getArchiveMediaUrl(mediaAssetId: number): string {
  if (!Number.isSafeInteger(mediaAssetId) || mediaAssetId < 1) {
    throw new RangeError('A valid archive media asset ID is required.');
  }
  return 'archive-media://media/' + String(mediaAssetId);
}
