import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Modal Kamera Perangkat untuk Mode Satuan (1 foto) dan Mode Batch (banyak foto)
 */
const CameraModal = ({
  isOpen,
  mode = 'single',
  maxPhotos = 10,
  onCaptureSingle,
  onCaptureBatch,
  onClose,
}) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [capturedBatch, setCapturedBatch] = useState([]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraReady(false);
  }, []);

  // Cleanup preview URLs untuk batch capture saat modal ditutup/unmount
  const clearBatchPreviews = useCallback((list) => {
    list.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      return;
    }

    let isCancelled = false;
    setCameraError('');
    setIsCameraReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser atau perangkat ini tidak mendukung akses kamera.');
      return;
    }

    const startCamera = async () => {
      stopCameraStream();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        if (isCancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            if (!isCancelled) {
              setIsCameraReady(true);
            }
          };
        }
      } catch (err) {
        if (isCancelled) return;
        console.warn('Gagal mengakses kamera:', err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraError('Izin kamera ditolak. Harap izinkan akses kamera di pengaturan browser Anda.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setCameraError('Kamera tidak ditemukan pada perangkat ini.');
        } else {
          setCameraError('Tidak dapat membuka kamera: ' + (err.message || 'Terjadi kesalahan.'));
        }
      }
    };

    startCamera();

    return () => {
      isCancelled = true;
      stopCameraStream();
    };
  }, [isOpen, facingMode, stopCameraStream]);

  const handleClose = () => {
    stopCameraStream();
    clearBatchPreviews(capturedBatch);
    setCapturedBatch([]);
    onClose();
  };

  const captureFrameAsFile = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return Promise.resolve(null);

    const maxDim = 1280;
    let targetW = video.videoWidth;
    let targetH = video.videoHeight;

    if (targetW > maxDim || targetH > maxDim) {
      if (targetW >= targetH) {
        targetH = Math.round((targetH * maxDim) / targetW);
        targetW = maxDim;
      } else {
        targetW = Math.round((targetW * maxDim) / targetH);
        targetH = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, targetW, targetH);

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          const fileName = `kamera-pakaian-${Date.now()}.jpg`;
          const file = new File([blob], fileName, { type: 'image/jpeg' });
          resolve(file);
        },
        'image/jpeg',
        0.85
      );
    });
  };

  const handleSnap = async () => {
    if (!isCameraReady) return;
    if (mode === 'batch' && capturedBatch.length >= maxPhotos) return;

    const file = await captureFrameAsFile();
    if (!file) return;

    if (mode === 'single') {
      stopCameraStream();
      onCaptureSingle(file);
    } else {
      const previewUrl = URL.createObjectURL(file);
      setCapturedBatch((prev) => [
        ...prev,
        {
          id: 'cam_' + Math.random().toString(36).substring(2, 9),
          file,
          previewUrl,
        },
      ]);
    }
  };

  const handleRemoveSnap = (id) => {
    setCapturedBatch((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.id !== id);
    });
  };

  const handleFinishBatch = () => {
    if (capturedBatch.length === 0) return;
    const files = capturedBatch.map((it) => it.file);
    stopCameraStream();
    clearBatchPreviews(capturedBatch);
    setCapturedBatch([]);
    onCaptureBatch(files);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col border border-emerald-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal Kamera */}
        <div className="p-4 border-b border-emerald-100 bg-emerald-50/70 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-gray-800 text-base flex items-center gap-1.5">
              <span>📷</span>
              {mode === 'batch' ? 'Kamera Upload Banyak Pakaian' : 'Ambil Foto Pakaian'}
            </h3>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              {mode === 'batch'
                ? `Jepret satu per satu pakaianmu (${capturedBatch.length}/${maxPhotos} foto)`
                : 'Arahkan kamera ke pakaian lalu tekan Ambil Foto'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full border border-emerald-200 bg-white flex items-center justify-center hover:bg-emerald-100 text-emerald-700 font-bold transition cursor-pointer"
            aria-label="Tutup Kamera"
          >
            ✕
          </button>
        </div>

        {/* Area Live Video */}
        <div className="bg-black relative flex items-center justify-center min-h-64 max-h-[55vh] overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center text-white space-y-2">
              <p className="text-2xl">🚫</p>
              <p className="text-sm font-medium text-red-300">{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full max-h-[55vh] object-contain"
              />
              {!isCameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white text-xs animate-pulse">
                  Menyiapkan kamera...
                </div>
              )}
            </>
          )}
        </div>

        {/* Strip Pratinjau Jepretan (Khusus Mode Batch) */}
        {mode === 'batch' && capturedBatch.length > 0 && (
          <div className="p-3 bg-emerald-50/40 border-t border-emerald-100">
            <p className="text-[11px] font-semibold text-emerald-800 mb-2">
              Hasil Jepretan ({capturedBatch.length} Foto):
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {capturedBatch.map((snap, idx) => (
                <div key={snap.id} className="relative w-14 h-14 rounded-lg overflow-hidden border border-emerald-200 shrink-0 bg-white">
                  <img
                    src={snap.previewUrl}
                    alt={`Jepretan ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0.5 left-0.5 bg-black/60 text-white text-[9px] px-1 rounded">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSnap(snap.id)}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center hover:bg-red-600 cursor-pointer"
                    title="Hapus foto ini"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tombol Kontrol Kamera */}
        <div className="p-4 border-t border-emerald-100 bg-white flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
            disabled={!!cameraError}
            className="px-3 py-2 border border-emerald-200 text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 rounded-xl text-xs font-medium transition cursor-pointer disabled:opacity-50"
          >
            🔄 Ganti Kamera
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleSnap}
              disabled={!isCameraReady || !!cameraError || (mode === 'batch' && capturedBatch.length >= maxPhotos)}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50 shadow-2xs"
            >
              {mode === 'batch'
                ? capturedBatch.length >= maxPhotos
                  ? 'Maksimal Tercapai'
                  : '📸 Jepret Foto'
                : '📸 Ambil Foto'}
            </button>

            {mode === 'batch' && capturedBatch.length > 0 && (
              <button
                type="button"
                onClick={handleFinishBatch}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer shadow-2xs"
              >
                ✨ Selesai ({capturedBatch.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraModal;
