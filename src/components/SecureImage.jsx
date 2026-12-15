import React, { useEffect, useState } from 'react';
import { ref, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

export const extractStoragePath = (url) => {
  if (!url || typeof url !== 'string') return null;
  if (!url.includes('firebasestorage.googleapis.com')) return null;
  try {
    const parts = url.split('/o/');
    if (parts.length < 2) return null;
    const encodedPath = parts[1].split('?')[0];
    return decodeURIComponent(encodedPath);
  } catch (err) {
    console.warn('Gagal mem-parse storage path dari URL:', err);
    return null;
  }
};

const SecureImage = ({
  storagePath,
  src,
  alt = 'Pakaian',
  className = '',
  imgClassName = '',
  fit = 'cover',
  adaptive = false,
  onClick = null
}) => {
  const [resolvedUrl, setResolvedUrl] = useState(src || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    if (src) {
      setResolvedUrl(src);
      setError(false);
      return;
    }

    if (storagePath) {
      setLoading(true);
      setError(false);

      const targetRef = ref(storage, storagePath);
      getDownloadURL(targetRef)
        .then((url) => {
          if (isMounted) {
            setResolvedUrl(url);
          }
        })
        .catch((err) => {
          console.warn('Gagal mengambil url gambar dari storagePath:', err);
          if (isMounted) {
            setError(true);
            setLoading(false);
          }
        });
    } else {
      setLoading(false);
      setError(true);
    }

    return () => {
      isMounted = false;
    };
  }, [storagePath, src]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        setLoading(false);
      }
    }, 3500);

    return () => clearTimeout(timeout);
  }, [loading]);

  const blockInteraction = (e) => {
    e.preventDefault();
    e.stopPropagation();
    return false;
  };

  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <div 
      className={`relative overflow-hidden select-none inline-flex items-center justify-center bg-gray-100 ${adaptive && loading && !error ? 'min-w-40 min-h-40' : ''} ${onClick ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''} ${className}`}
      onContextMenu={blockInteraction}
      onClick={handleClick}
    >
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-200 animate-pulse text-[11px] text-gray-500 z-10">
          Memuat...
        </div>
      )}

      {error ? (
        <div className={`flex flex-col items-center justify-center bg-gray-100 text-gray-400 p-2 text-center text-[10px] ${adaptive ? 'min-w-40 min-h-40' : 'w-full h-full'}`}>
          <span>Gagal memuat</span>
        </div>
      ) : (
        resolvedUrl && (
          <>
            <img
              src={resolvedUrl}
              alt={alt}
              draggable={false}
              onContextMenu={blockInteraction}
              onDragStart={blockInteraction}
              onLoad={() => setLoading(false)}
              onError={() => {
                setLoading(false);
                setError(true);
              }}
              className={`${adaptive ? 'w-auto h-auto max-w-full' : 'w-full h-full'} ${fit === 'contain' ? 'object-contain' : 'object-cover'} pointer-events-none select-none ${imgClassName}`}
              style={{
                WebkitTouchCallout: 'none',
                WebkitUserSelect: 'none',
                userSelect: 'none'
              }}
            />
            {/* Lapisan pelindung transparan di atas gambar */}
            <div 
              className={`absolute inset-0 bg-transparent select-none z-20 ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
              onContextMenu={blockInteraction}
              onDragStart={blockInteraction}
              onClick={handleClick}
            />
          </>
        )
      )}
    </div>
  );
};

export default SecureImage;
