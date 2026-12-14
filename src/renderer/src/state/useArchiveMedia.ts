import { useEffect, useState } from 'react';
import type { PhotoAlbumDetailView, PhotoAlbumRecordSummary } from '../../../shared/archive/inspection';
import { getArchiveMediaUrl } from '../../../shared/archive/media-url';
import type { ArchiveMediaGalleryFilter, ArchiveMediaGalleryItem } from '../../../shared/archive/media';

type ActiveArchiveMedia = {
  id: number;
  mediaKind: string;
  relativePath: string;
  dataUrl: string | null;
  streamUrl: string | null;
  loading: boolean;
  error: string | null;
};

type ArchiveMediaSelection = {
  id: number;
  mediaKind: string;
  relativePath: string;
};

export function useArchiveMedia(onError: (message: string) => void) {
  const [mediaGallery, setMediaGallery] = useState<ArchiveMediaGalleryItem[]>([]);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(100);
  const [mediaQuery, setMediaQuery] = useState('');
  const [mediaQueryInput, setMediaQueryInput] = useState('');
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [photoAlbums, setPhotoAlbums] = useState<PhotoAlbumRecordSummary[]>([]);
  const [photoAlbumPage, setPhotoAlbumPage] = useState(1);
  const [photoAlbumTotal, setPhotoAlbumTotal] = useState(0);
  const [isLoadingPhotoAlbums, setIsLoadingPhotoAlbums] = useState(false);
  const [albumFilter, setAlbumFilter] = useState('');
  const [photoAlbumCovers, setPhotoAlbumCovers] = useState<Record<number, string>>({});
  const [photoAlbumCoverFailures, setPhotoAlbumCoverFailures] = useState<Record<number, boolean>>({});
  const [selectedPhotoAlbum, setSelectedPhotoAlbum] = useState<PhotoAlbumRecordSummary | null>(null);
  const [photoAlbumDetail, setPhotoAlbumDetail] = useState<PhotoAlbumDetailView | null>(null);
  const [isLoadingPhotoAlbum, setIsLoadingPhotoAlbum] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<ArchiveMediaGalleryFilter>('all');
  const [mediaViewMode, setMediaViewMode] = useState<'grid' | 'list'>('grid');
  const [activeMedia, setActiveMedia] = useState<ActiveArchiveMedia | null>(null);

  useEffect(() => {
    const visibleAlbums = photoAlbums.slice(0, 8);
    const pendingAlbums = visibleAlbums.filter((album) =>
      album.coverAssetId !== null &&
      !photoAlbumCovers[album.id] &&
      !photoAlbumCoverFailures[album.id]
    );
    if (pendingAlbums.length === 0) return;

    // Album covers use the same local streaming protocol as the media viewer.
    // This avoids copying large original images into base64 renderer strings.
    setPhotoAlbumCovers((current) => ({
      ...current,
      ...Object.fromEntries(pendingAlbums.map((album) => [
        album.id,
        getArchiveMediaUrl(album.coverAssetId as number)
      ]))
    }));
  }, [photoAlbums, photoAlbumCovers, photoAlbumCoverFailures]);

  async function loadPhotoAlbums(page: number, query = albumFilter) {
    setIsLoadingPhotoAlbums(true);
    try {
      const result = await window.desktopApi.listPhotoAlbumsForSelectedBackup(page, query.trim().slice(0, 180));
      setPhotoAlbums(result.items);
      setPhotoAlbumPage(result.page);
      setPhotoAlbumTotal(result.total);
      setPhotoAlbumCovers({});
      setPhotoAlbumCoverFailures({});
    } catch {
      onError('The local photo album index could not be loaded.');
    } finally {
      setIsLoadingPhotoAlbums(false);
    }
  }

  async function loadPhotoAlbumDetail(album: PhotoAlbumRecordSummary, page: number) {
    setIsLoadingPhotoAlbum(true);
    try {
      const detail = await window.desktopApi.getPhotoAlbumDetailForSelectedBackup(album.id, page);
      setPhotoAlbumDetail(detail);
    } catch {
      onError('This photo album could not be opened from the selected backup.');
    } finally {
      setIsLoadingPhotoAlbum(false);
    }
  }

  function openPhotoAlbum(album: PhotoAlbumRecordSummary) {
    setSelectedPhotoAlbum(album);
    setPhotoAlbumDetail(null);
    void loadPhotoAlbumDetail(album, 1);
  }

  function closePhotoAlbum() {
    setSelectedPhotoAlbum(null);
    setPhotoAlbumDetail(null);
    setIsLoadingPhotoAlbum(false);
  }

  async function loadMediaGallery(
    filter: ArchiveMediaGalleryFilter = mediaFilter,
    page: number = mediaPage,
    query: string = mediaQuery,
    pageSize: number = mediaPageSize
  ) {
    setIsLoadingMedia(true);
    try {
      const boundedQuery = query.trim().slice(0, 180);
      const result = await window.desktopApi.listMediaForSelectedBackup(filter, page, boundedQuery, pageSize);
      setMediaGallery(result.items);
      setMediaTotal(result.total);
      setMediaPage(result.page);
      setMediaPageSize(result.pageSize);
      setMediaFilter(filter);
      setMediaQuery(boundedQuery);
      setMediaQueryInput(boundedQuery);
    } catch {
      onError('The local media index could not be refreshed.');
    } finally {
      setIsLoadingMedia(false);
    }
  }

  async function refreshMediaGallery() {
    await loadMediaGallery(mediaFilter, mediaPage, mediaQuery);
  }

  function openMedia(media: ArchiveMediaSelection) {
    const streamableKinds = new Set(['image', 'sticker', 'video', 'audio']);
    const streamUrl = streamableKinds.has(media.mediaKind)
      ? getArchiveMediaUrl(media.id)
      : null;
    setActiveMedia({
      ...media,
      dataUrl: null,
      streamUrl,
      loading: false,
      error: streamUrl === null ? 'Preview unavailable. The file type is not supported.' : null
    });
  }

  const visibleMedia = mediaGallery;

  return {
    activeMedia,
    albumFilter,
    closePhotoAlbum,
    isLoadingMedia,
    isLoadingPhotoAlbum,
    isLoadingPhotoAlbums,
    loadMediaGallery,
    loadPhotoAlbumDetail,
    loadPhotoAlbums,
    mediaFilter,
    mediaGallery,
    mediaPage,
    mediaPageSize,
    mediaQuery,
    mediaQueryInput,
    mediaTotal,
    mediaViewMode,
    openMedia,
    openPhotoAlbum,
    photoAlbumCoverFailures,
    photoAlbumCovers,
    photoAlbumDetail,
    photoAlbumPage,
    photoAlbumTotal,
    photoAlbums,
    refreshMediaGallery,
    selectedPhotoAlbum,
    setActiveMedia,
    setAlbumFilter,
    setIsLoadingMedia,
    setIsLoadingPhotoAlbum,
    setIsLoadingPhotoAlbums,
    setMediaFilter,
    setMediaGallery,
    setMediaPage,
    setMediaPageSize,
    setMediaQuery,
    setMediaQueryInput,
    setMediaTotal,
    setMediaViewMode,
    setPhotoAlbumCoverFailures,
    setPhotoAlbumCovers,
    setPhotoAlbumDetail,
    setPhotoAlbumPage,
    setPhotoAlbumTotal,
    setPhotoAlbums,
    setSelectedPhotoAlbum,
    visibleMedia
  };
}
