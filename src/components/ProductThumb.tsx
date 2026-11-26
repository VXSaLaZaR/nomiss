import { useEffect, useState } from 'react';
import { ImageOff, ImagePlus, Package } from 'lucide-react';
import { fetchProductPhoto } from '@/lib/missingItems';

interface ProductThumbProps {
  token: string;
  photoId: string | null;
  alt: string;
  size?: string;
}

export function ProductThumb({ token, photoId, alt, size = 'h-12 w-12' }: ProductThumbProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!photoId) {
      setSrc(null);
      setFailed(false);
      return;
    }
    let cancelled = false;
    fetchProductPhoto(token, photoId)
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [token, photoId]);

  return (
    <div className={`relative shrink-0 overflow-hidden rounded-xl border border-line/60 bg-ink/5 ${size}`}>
      {src ? (
        <img src={src} alt={alt} className="animate-fade-in h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted">
          {failed ? (
            <ImageOff className="h-4 w-4" aria-hidden="true" />
          ) : photoId ? (
            <ImagePlus className="h-4 w-4 animate-pulse" aria-hidden="true" />
          ) : (
            <Package className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
      )}
    </div>
  );
}
