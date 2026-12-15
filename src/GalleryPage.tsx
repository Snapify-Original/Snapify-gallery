import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PHOTO_BUCKET, SNOW } from './config';
import { downloadName, formatLongDate, formatTime, parseGallery, type Gallery, type GalleryPhoto } from './gallery';
import { isConfigured, supabase } from './supabase';
import { useToasts } from './toast';

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; gallery: Gallery }
  | { kind: 'notfound' }
  | { kind: 'error' };

function Snow() {
  // Generated once, so the flakes do not jump on every render.
  const flakes = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 14 + Math.random() * 14,
        duration: 9 + Math.random() * 10,
        delay: -Math.random() * 18,
      })),
    []
  );
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          style={{ left: `${f.left}%`, fontSize: f.size, animationDuration: `${f.duration}s`, animationDelay: `${f.delay}s` }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function GalleryPage() {
  const { token } = useParams();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [open, setOpen] = useState<GalleryPhoto | null>(null);
  const toasts = useToasts();
  const { push } = toasts;

  const load = useCallback(async () => {
    if (!token) {
      setState({ kind: 'notfound' });
      return;
    }
    if (!isConfigured) {
      setState({ kind: 'error' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const { data, error } = await supabase.rpc('get_session_gallery', { p_share_token: token });
      if (error) {
        setState({ kind: 'error' });
        return;
      }
      const gallery = parseGallery(data);
      setState(gallery ? { kind: 'ready', gallery } : { kind: 'notfound' });
    } catch {
      setState({ kind: 'error' });
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(
    async (photo: GalleryPhoto, index: number) => {
      const name = downloadName(photo, index);
      try {
        const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(photo.storage_path);
        if (error || !data) throw error ?? new Error('empty');
        saveBlob(data, name);
      } catch {
        // The bucket is public, so the picture's own address works when the download call does not.
        try {
          const res = await fetch(photo.public_url);
          if (!res.ok) throw new Error(String(res.status));
          saveBlob(await res.blob(), name);
        } catch {
          push('Download failed', true);
        }
      }
    },
    [push]
  );

  const share = useCallback(async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Snapify Photo Gallery', url });
      } catch {
        /* the visitor closed the share sheet */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      push('Gallery link copied to clipboard!');
    } catch {
      push('Could not copy the link', true);
    }
  }, [push]);

  if (state.kind === 'loading') {
    return (
      <div className="center-screen">
        <div className="spinner" aria-label="Loading" />
      </div>
    );
  }

  if (state.kind === 'notfound' || state.kind === 'error') {
    const notFound = state.kind === 'notfound';
    return (
      <div className="center-screen soft">
        <div className="card message">
          <h1>{notFound ? 'Session Not Found' : 'Could not load your photos'}</h1>
          <p>
            {notFound
              ? 'This gallery is not available. Galleries stay open for 24 hours after your session, so it may have expired.'
              : 'Please check your connection and try again.'}
          </p>
          {!notFound && (
            <button className="btn" onClick={() => void load()}>
              Try again
            </button>
          )}
        </div>
        {toasts.view}
      </div>
    );
  }

  const { gallery } = state;
  const photos = gallery.photos;

  const downloadAll = async () => {
    push(`Starting download of ${photos.length} photos...`);
    for (let i = 0; i < photos.length; i++) {
      await save(photos[i], i);
      await new Promise((r) => setTimeout(r, 500)); // browsers refuse a burst of downloads
    }
  };

  return (
    <div className="page">
      <div className="bg-glow" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>
      {SNOW && <Snow />}

      <header className="top">
        <img className="logo" src="/snapify-white.png" alt="Snapify" />
        <div className="meta">
          <p className="date">{formatLongDate(gallery.session.created_at)}</p>
          <p className="count">{photos.length} Captured Moments</p>
        </div>
        <div className="actions">
          <button className="btn btn-outline" onClick={() => void share()}>
            Share
          </button>
          <button className="btn btn-primary" onClick={() => void downloadAll()} disabled={photos.length === 0}>
            Download All
          </button>
        </div>
      </header>

      <main className="grid-wrap">
        {photos.length === 0 ? (
          <h2 className="empty">No Photos Found</h2>
        ) : (
          <div className="grid">
            {photos.map((photo, i) => (
              <article key={photo.id} className="tile" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="frame">
                  <img
                    src={photo.public_url}
                    alt={`Photo ${i + 1}`}
                    loading="lazy"
                    onClick={() => setOpen(photo)}
                  />
                  <div className="hover">
                    <button
                      className="btn btn-light"
                      onClick={(e) => {
                        e.stopPropagation();
                        void save(photo, i);
                      }}
                    >
                      Save
                    </button>
                  </div>
                </div>
                <p className="caption">Captured at {formatTime(photo.created_at)}</p>
              </article>
            ))}
          </div>
        )}
      </main>

      {open && (
        <div className="lightbox" onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <img src={open.public_url} alt="" onClick={(e) => e.stopPropagation()} />
          <button className="close" onClick={() => setOpen(null)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
      {toasts.view}
    </div>
  );
}
