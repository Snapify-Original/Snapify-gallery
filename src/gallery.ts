// What the page needs to know about a gallery, kept apart from the screen so it
// can be checked without a browser.

export interface GalleryPhoto {
  id: string;
  /** Public address of the picture, used to show it. */
  public_url: string;
  /** Path inside the photobooth-photos bucket, used to download it. */
  storage_path: string;
  filename: string;
  created_at: string;
}

export interface Gallery {
  session: { created_at: string };
  photos: GalleryPhoto[];
}

/**
 * The database function get_session_gallery(p_share_token) answers with the
 * gallery as JSON, and with null for a token that does not exist or has expired
 * (galleries last 24 hours; the database decides, not this page). It has come back
 * both as an object and as a JSON string, so both are taken.
 */
export function parseGallery(payload: unknown): Gallery | null {
  if (payload == null) return null;
  let data: any = payload;
  if (typeof payload === 'string') {
    try {
      data = JSON.parse(payload);
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== 'object' || !data.session) return null;
  // A photo with no picture address cannot be shown, so it is not counted either.
  const photos: GalleryPhoto[] = Array.isArray(data.photos)
    ? data.photos.filter((p: any) => p && typeof p.public_url === 'string' && p.public_url)
    : [];
  return { session: data.session, photos };
}

export const downloadName = (photo: GalleryPhoto, index: number) =>
  photo.filename || `snapify-photo-${index + 1}.jpg`;

export const formatLongDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
