import React, { useState, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';
import SecureImage, { extractStoragePath } from './SecureImage';
import CameraModal from './CameraModal';
import { callGeminiVision, getImageEmbedding, findSimilarItemsWithVision } from '../services/geminiService';
import { parseAndValidateClothingAiResponse } from '../utils/aiResponseParser';

const sanitizeFileName = (fileName) => {
  const extension = fileName.split('.').pop();
  const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
  const cleanName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
  return `${cleanName}-${Date.now()}.${extension}`;
};

const ItemForm = ({ initialData, onSave, onSaveBatch, onCancel, user, existingItems = [] }) => {
  // Mode Upload: 'single' (satuan) atau 'batch' (banyak foto sekaligus)
  const [uploadMode, setUploadMode] = useState('single');

  // --- State Mode Satuan ---
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [label, setLabel] = useState(initialData?.label || '');
  const [aiAttributes, setAiAttributes] = useState(initialData?.aiAttributes || null);
  const [imageEmbedding, setImageEmbedding] = useState(initialData?.imageEmbedding || null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // State Gemini AI Mode Satuan
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [aiError, setAiError] = useState('');

  // State Kemiripan Mode Satuan
  const [similarMatches, setSimilarMatches] = useState([]);
  const [isCheckingSimilarity, setIsCheckingSimilarity] = useState(false);
  const [similarityFeedback, setSimilarityFeedback] = useState('');

  // --- State Mode Banyak Foto (Batch) ---
  const [batchItems, setBatchItems] = useState([]);
  const [isBatchAnalyzing, setIsBatchAnalyzing] = useState(false);
  const [batchAnalysisProgress, setBatchAnalysisProgress] = useState({ current: 0, total: 0 });
  const [isBatchSaving, setIsBatchSaving] = useState(false);
  const [batchSavingProgress, setBatchSavingProgress] = useState({ current: 0, total: 0 });
  const [batchError, setBatchError] = useState('');

  // --- State Modal Kamera ---
  const [cameraModalMode, setCameraModalMode] = useState(null); // null | 'single' | 'batch'

  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

  // Cleanup object URLs saat komponen unmount
  useEffect(() => {
    return () => {
      batchItems.forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
    };
  }, [batchItems]);

  // ==========================================
  // HANDLERS MODE SATUAN
  // ==========================================
  const handleAnalyzeWithAi = async (targetFile) => {
    const fileToScan = targetFile || file;
    if (!fileToScan) return;

    setIsAiLoading(true);
    setAiError('');
    setAiMessage('');
    setSimilarMatches([]);
    setSimilarityFeedback('');

    try {
      const [rawAiText, embeddingVec] = await Promise.all([
        callGeminiVision(fileToScan),
        getImageEmbedding(fileToScan),
      ]);
      const result = parseAndValidateClothingAiResponse(rawAiText);

      setName(result.name);
      setCategory(result.category);
      setLabel(result.label);
      setAiAttributes(result.aiAttributes || null);
      setImageEmbedding(embeddingVec || null);
      setAiMessage('✨ Berhasil diisi otomatis oleh AI! Anda tetap dapat meninjau dan mengedit nilainya.');
    } catch (err) {
      console.warn('Gagal analisis AI:', err);
      setAiError(err.message || 'Gagal menganalisis gambar dengan AI. Silakan isi manual.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleCheckSimilarity = async () => {
    const candidateList = (existingItems || []).filter(item => item.id !== initialData?.id);
    if (candidateList.length === 0) {
      setSimilarityFeedback('Belum ada pakaian lain di lemari untuk dibandingkan.');
      return;
    }

    if (!name.trim() && !category.trim() && !label.trim()) {
      setSimilarityFeedback('Harap isi atau deteksi nama/kategori pakaian terlebih dahulu.');
      return;
    }

    setIsCheckingSimilarity(true);
    setSimilarityFeedback('');
    setSimilarMatches([]);

    try {
      const currentItemData = {
        name: name.trim(),
        category: category.trim(),
        label: label.trim(),
        aiAttributes,
        imageEmbedding,
        file,
        storagePath: initialData?.storagePath,
        imageUrl: initialData?.imageUrl,
      };
      const parsedMatches = await findSimilarItemsWithVision(currentItemData, candidateList);
      setSimilarMatches(parsedMatches);
      if (parsedMatches.length === 0) {
        setSimilarityFeedback('Tidak ditemukan pakaian serupa di lemarimu (skor kemiripan < 50%).');
      }
    } catch (simErr) {
      console.warn('Pengecekan kemiripan gagal:', simErr);
      setSimilarityFeedback('Gagal memeriksa kemiripan: ' + (simErr.message || 'Silakan coba lagi.'));
    } finally {
      setIsCheckingSimilarity(false);
    }
  };

  const handleFileChange = (e) => {
    setError('');
    setAiError('');
    setAiMessage('');
    setSimilarMatches([]);
    setSimilarityFeedback('');
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Format file tidak valid. Harap unggah .jpg atau .png');
      setFile(null);
      return;
    }

    const maxSize = 2 * 1024 * 1024;
    if (selectedFile.size > maxSize) {
      setError('Ukuran file terlalu besar. Maksimal 2MB.');
      setFile(null);
      return;
    }

    setFile(selectedFile);
    handleAnalyzeWithAi(selectedFile);
  };

  const handleCameraCaptureSingle = (capturedFile) => {
    setCameraModalMode(null);
    if (!capturedFile) return;
    setError('');
    setAiError('');
    setAiMessage('');
    setSimilarMatches([]);
    setSimilarityFeedback('');
    setFile(capturedFile);
    handleAnalyzeWithAi(capturedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCategory = category.trim();
    const cleanLabel = label.trim();

    if (!cleanName || !cleanCategory || !cleanLabel) {
      setError('Semua kolom teks harus diisi dengan benar (tidak boleh hanya spasi).');
      return;
    }

    setIsUploading(true);
    setError('');

    let storagePath = initialData?.storagePath || extractStoragePath(initialData?.imageUrl) || '';
    let imageUrl = initialData?.imageUrl || '';

    try {
      if (file) {
        const finalFileName = sanitizeFileName(file.name);
        const targetPath = `wardrobe/${user?.uid || 'guest'}/${finalFileName}`;
        const storageRef = ref(storage, targetPath);
        const snapshot = await uploadBytes(storageRef, file);
        storagePath = targetPath;
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      await onSave({ 
        name: cleanName, 
        category: cleanCategory, 
        label: cleanLabel, 
        aiAttributes,
        imageEmbedding,
        storagePath,
        imageUrl 
      });
    } catch (err) {
      setError('Gagal menyimpan: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  // ==========================================
  // HANDLERS MODE BANYAK FOTO (BATCH)
  // ==========================================
  const processBatchFiles = async (selectedFiles, append = false) => {
    setBatchError('');
    if (!selectedFiles || selectedFiles.length === 0) return;

    const currentCount = append ? batchItems.length : 0;
    if (currentCount + selectedFiles.length > 10) {
      setBatchError('Maksimal 10 foto sekaligus untuk menjaga kestabilan sistem.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const maxSize = 2 * 1024 * 1024;

    const newItems = [];
    for (const f of selectedFiles) {
      if (!validTypes.includes(f.type)) {
        setBatchError(`File "${f.name}" bukan format gambar valid (.jpg, .png).`);
        return;
      }
      if (f.size > maxSize) {
        setBatchError(`File "${f.name}" melebihi ukuran maksimal 2MB.`);
        return;
      }
      newItems.push({
        id: 'batch_' + Math.random().toString(36).substring(2, 9),
        file: f,
        previewUrl: URL.createObjectURL(f),
        name: f.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9 ]/g, ' ').trim(),
        category: 'Baju',
        label: 'Kasual',
        status: 'pending', // 'pending' | 'analyzing' | 'done' | 'error'
        errorMsg: '',
      });
    }

    if (append) {
      setBatchItems((prev) => [...prev, ...newItems]);
    } else {
      setBatchItems(newItems);
    }

    // Jalankan analisis Gemini AI untuk tiap foto baru satu demi satu
    setIsBatchAnalyzing(true);
    setBatchAnalysisProgress({ current: 0, total: newItems.length });

    for (let i = 0; i < newItems.length; i++) {
      const targetId = newItems[i].id;
      setBatchAnalysisProgress({ current: i + 1, total: newItems.length });
      setBatchItems((prev) =>
        prev.map((it) => (it.id === targetId ? { ...it, status: 'analyzing' } : it))
      );

      try {
        const [rawAi, embeddingVec] = await Promise.all([
          callGeminiVision(newItems[i].file),
          getImageEmbedding(newItems[i].file),
        ]);
        const parsed = parseAndValidateClothingAiResponse(rawAi);
        setBatchItems((prev) =>
          prev.map((it) =>
            it.id === targetId
              ? {
                  ...it,
                  name: parsed.name,
                  category: parsed.category,
                  label: parsed.label,
                  aiAttributes: parsed.aiAttributes || null,
                  imageEmbedding: embeddingVec || null,
                  status: 'done',
                }
              : it
          )
        );
      } catch (err) {
        console.warn(`Gagal AI untuk foto ${newItems[i].file.name}:`, err);
        setBatchItems((prev) =>
          prev.map((it) =>
            it.id === targetId
              ? {
                  ...it,
                  status: 'error',
                  errorMsg: 'Gagal deteksi AI, silakan isi manual',
                }
              : it
          )
        );
      }
    }

    setIsBatchAnalyzing(false);
  };

  const handleBatchFilesChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    await processBatchFiles(selectedFiles, false);
  };

  const handleCameraCaptureBatch = async (capturedFiles) => {
    setCameraModalMode(null);
    await processBatchFiles(capturedFiles, batchItems.length > 0);
  };

  const handleUpdateBatchItem = (id, field, value) => {
    setBatchItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveBatchItem = (id) => {
    setBatchItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((it) => it.id !== id);
    });
  };

  const handleSaveBatchSubmit = async (e) => {
    e.preventDefault();
    if (batchItems.length === 0) {
      setBatchError('Pilih foto pakaian terlebih dahulu.');
      return;
    }

    for (const item of batchItems) {
      if (!item.name.trim() || !item.category.trim() || !item.label.trim()) {
        setBatchError('Pastikan semua pakaian memiliki Nama, Kategori, dan Label.');
        return;
      }
    }

    setIsBatchSaving(true);
    setBatchError('');
    setBatchSavingProgress({ current: 0, total: batchItems.length });

    try {
      const preparedList = [];
      for (let i = 0; i < batchItems.length; i++) {
        setBatchSavingProgress({ current: i + 1, total: batchItems.length });
        const item = batchItems[i];

        const finalFileName = sanitizeFileName(item.file.name);
        const targetPath = `wardrobe/${user?.uid || 'guest'}/${finalFileName}`;
        const storageRefTarget = ref(storage, targetPath);
        const snapshot = await uploadBytes(storageRefTarget, item.file);
        const downloadUrl = await getDownloadURL(snapshot.ref);

        preparedList.push({
          name: item.name.trim(),
          category: item.category.trim(),
          label: item.label.trim(),
          aiAttributes: item.aiAttributes || null,
          imageEmbedding: item.imageEmbedding || null,
          storagePath: targetPath,
          imageUrl: downloadUrl,
        });
      }

      if (onSaveBatch) {
        await onSaveBatch(preparedList);
      } else {
        for (const p of preparedList) {
          await onSave(p);
        }
      }
    } catch (err) {
      console.error('Gagal menyimpan batch:', err);
      setBatchError('Gagal menyimpan pakaian: ' + err.message);
    } finally {
      setIsBatchSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-green-50/70 to-teal-50 flex items-center justify-center p-4">
      <div className={`w-full ${uploadMode === 'batch' ? 'max-w-3xl' : 'max-w-md'} bg-white/95 rounded-2xl shadow-sm border border-emerald-100 flex flex-col p-6 sm:p-8 items-center transition-all`}>
        
        {/* Back Button */}
        <div className="w-full flex justify-start mb-3">
          <button 
            className="text-emerald-700 hover:text-emerald-800 text-sm font-medium flex items-center gap-1 cursor-pointer"
            onClick={onCancel}
            type="button"
          >
            &larr; Kembali
          </button>
        </div>

        {/* Mode Selector Tab (Hanya tampil saat mode tambah, bukan edit) */}
        {!initialData && (
          <div className="w-full flex rounded-xl bg-emerald-50/80 p-1 mb-5 border border-emerald-100">
            <button
              type="button"
              onClick={() => setUploadMode('single')}
              disabled={isBatchAnalyzing || isBatchSaving || isAiLoading}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                uploadMode === 'single'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              👕 Upload Satuan
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('batch')}
              disabled={isBatchAnalyzing || isBatchSaving || isAiLoading}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                uploadMode === 'batch'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              📦 Upload Banyak Sekaligus (Batch AI)
            </button>
          </div>
        )}

        <h2 className="text-xl font-bold mb-4 w-full text-left text-gray-900">
          {initialData 
            ? 'Edit Pakaian' 
            : uploadMode === 'batch' 
              ? 'Upload Banyak Pakaian Sekaligus' 
              : 'Tambah Pakaian'}
        </h2>

        {/* ========================================================= */}
        {/* TAMPILAN MODE BANYAK FOTO (BATCH) */}
        {/* ========================================================= */}
        {uploadMode === 'batch' && !initialData ? (
          <div className="w-full space-y-4">
            
            {/* Error Batch */}
            {batchError && (
              <div className="w-full bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
                {batchError}
              </div>
            )}

            {/* Input File Multiple & Tombol Kamera Batch */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 p-5 rounded-xl bg-emerald-50/30 text-center transition-colors flex flex-col items-center justify-center">
                <input 
                  type="file" 
                  multiple
                  accept="image/jpeg, image/png, image/jpg"
                  onChange={handleBatchFilesChange}
                  disabled={isBatchAnalyzing || isBatchSaving}
                  id="batch-file-input"
                  className="hidden"
                />
                <label 
                  htmlFor="batch-file-input"
                  className="cursor-pointer flex flex-col items-center justify-center"
                >
                  <div className="w-11 h-11 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-xl mb-2">
                    🖼️
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-gray-800">
                    {batchItems.length > 0 ? 'Pilih Ulang dari Galeri' : 'Pilih Banyak Foto (Galeri)'}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Maksimal 10 foto (.jpg, .png)
                  </p>
                </label>
              </div>

              <button
                type="button"
                onClick={() => setCameraModalMode('batch')}
                disabled={isBatchAnalyzing || isBatchSaving || batchItems.length >= 10}
                className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 p-5 rounded-xl bg-emerald-50/60 hover:bg-emerald-50 text-center transition-colors flex flex-col items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <div className="w-11 h-11 bg-emerald-500 text-white rounded-full flex items-center justify-center text-xl mb-2 shadow-2xs">
                  📷
                </div>
                <p className="text-xs sm:text-sm font-semibold text-emerald-900">
                  {batchItems.length > 0 ? 'Tambah Foto via Kamera' : 'Foto Banyak via Kamera'}
                </p>
                <p className="text-[11px] text-emerald-700 mt-1">
                  Jepret pakaian satu per satu (sisa {Math.max(0, 10 - batchItems.length)} slot)
                </p>
              </button>
            </div>

            {/* Banner Status Analisis AI Batch */}
            {isBatchAnalyzing && (
              <div className="w-full bg-blue-50 border border-blue-200 text-blue-700 p-3 rounded-lg text-xs flex items-center gap-2 animate-pulse">
                <svg className="animate-spin h-4 w-4 text-blue-600 shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>
                  ✨ Gemini AI sedang menganalisis foto ke-{batchAnalysisProgress.current} dari {batchAnalysisProgress.total}...
                </span>
              </div>
            )}

            {/* Banner Status Upload / Simpan Batch */}
            {isBatchSaving && (
              <div className="w-full bg-green-50 border border-green-200 text-green-800 p-3 rounded-lg text-xs flex items-center gap-2 animate-pulse">
                <svg className="animate-spin h-4 w-4 text-green-600 shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>
                  💾 Mengunggah dan menyimpan pakaian ke-{batchSavingProgress.current} dari {batchSavingProgress.total} ke database...
                </span>
              </div>
            )}

            {/* Daftar Kartu Review Pakaian Batch */}
            {batchItems.length > 0 && (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                <div className="flex justify-between items-center px-1">
                  <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Daftar Pakaian ({batchItems.length} Foto)
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Periksa & edit data sebelum disimpan
                  </span>
                </div>

                {batchItems.map((item, index) => (
                  <div 
                    key={item.id} 
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 shadow-2xs hover:border-gray-300 transition"
                  >
                    {/* Thumbnail Foto */}
                    <div className="w-16 h-16 rounded-lg overflow-hidden border bg-gray-50 shrink-0 relative">
                      <img 
                        src={item.previewUrl} 
                        alt={`Foto ${index + 1}`} 
                        className="w-full h-full object-cover select-none pointer-events-none"
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                      />
                      <span className="absolute top-1 left-1 bg-black/60 text-white text-[9px] font-bold px-1 rounded">
                        #{index + 1}
                      </span>
                    </div>

                    {/* Form Input Ringkas per Pakaian */}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 w-full min-w-0">
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Nama Pakaian</label>
                        <input 
                          type="text" 
                          value={item.name}
                          onChange={(e) => handleUpdateBatchItem(item.id, 'name', e.target.value)}
                          placeholder="Nama pakaian"
                          disabled={isBatchAnalyzing || isBatchSaving}
                          className="w-full p-2 border border-gray-300 rounded text-xs focus:border-blue-500 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Kategori</label>
                        <select 
                          value={item.category}
                          onChange={(e) => handleUpdateBatchItem(item.id, 'category', e.target.value)}
                          disabled={isBatchAnalyzing || isBatchSaving}
                          className="w-full p-2 border border-gray-300 rounded text-xs focus:border-blue-500 focus:outline-hidden bg-white"
                        >
                          <option value="Baju">Baju</option>
                          <option value="Celana">Celana</option>
                          <option value="Jaket">Jaket</option>
                          <option value="Sepatu">Sepatu</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Label / Gaya</label>
                        <input 
                          type="text" 
                          value={item.label}
                          onChange={(e) => handleUpdateBatchItem(item.id, 'label', e.target.value)}
                          placeholder="Contoh: Casual Hitam"
                          disabled={isBatchAnalyzing || isBatchSaving}
                          className="w-full p-2 border border-gray-300 rounded text-xs focus:border-blue-500 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {/* Status AI & Tombol Hapus */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      {item.status === 'analyzing' && (
                        <span className="text-[10px] text-blue-600 font-medium animate-pulse">
                          Scanning...
                        </span>
                      )}
                      {item.status === 'done' && (
                        <span className="text-[10px] text-green-700 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded font-medium">
                          ✨ AI Siap
                        </span>
                      )}
                      {item.status === 'error' && (
                        <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded font-medium">
                          ⚠️ Manual
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveBatchItem(item.id)}
                        disabled={isBatchAnalyzing || isBatchSaving}
                        className="text-gray-400 hover:text-red-600 p-1 rounded hover:bg-gray-100 transition cursor-pointer text-xs"
                        title="Hapus pakaian ini dari daftar upload"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tombol Simpan Semua Pakaian */}
            {batchItems.length > 0 && (
              <button 
                type="button" 
                onClick={handleSaveBatchSubmit}
                disabled={isBatchSaving || isBatchAnalyzing}
                className="w-full p-3 bg-emerald-500 text-white font-semibold rounded-xl hover:bg-emerald-600 transition-colors mt-2 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
              >
                <span>💾</span>
                {isBatchSaving 
                  ? `Menyimpan ${batchSavingProgress.current}/${batchSavingProgress.total} Pakaian...` 
                  : `Simpan Semua ke Lemari (${batchItems.length} Pakaian)`}
              </button>
            )}

          </div>
        ) : (
          /* ========================================================= */
          /* TAMPILAN MODE SATUAN (DEFAULT) */
          /* ========================================================= */
          <div className="w-full space-y-4">
            
            {/* Error Umum */}
            {error && (
              <div className="w-full bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">
                {error}
              </div>
            )}

            {/* Banner Indikator AI Loading */}
            {isAiLoading && (
              <div className="w-full bg-blue-50 border border-blue-200 text-blue-700 p-3 rounded mb-4 text-sm flex items-center gap-2 animate-pulse">
                <svg className="animate-spin h-4 w-4 text-blue-600 shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                <span>✨ Gemini AI sedang menganalisis foto pakaian & mengisi kolom form...</span>
              </div>
            )}

            {/* Banner AI Sukses */}
            {aiMessage && !isAiLoading && (
              <div className="w-full bg-green-50 border border-green-200 text-green-800 p-3 rounded mb-4 text-xs flex items-center justify-between">
                <span>{aiMessage}</span>
                {file && (
                  <button 
                    type="button" 
                    onClick={() => handleAnalyzeWithAi(file)}
                    className="text-xs font-semibold underline text-green-900 hover:text-green-950 shrink-0 ml-2 cursor-pointer"
                  >
                    Scan Ulang
                  </button>
                )}
              </div>
            )}

            {/* Banner AI Gagal/Peringatan */}
            {aiError && !isAiLoading && (
              <div className="w-full bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded mb-4 text-xs flex items-center justify-between">
                <span>⚠️ {aiError}</span>
                {file && (
                  <button 
                    type="button" 
                    onClick={() => handleAnalyzeWithAi(file)}
                    className="text-xs font-semibold underline text-amber-900 hover:text-amber-950 shrink-0 ml-2 cursor-pointer"
                  >
                    Coba Lagi
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="w-full space-y-4">
              
              {/* Upload File Input & Kamera Satuan */}
              <div className="w-full border border-emerald-200 p-3.5 rounded-xl bg-emerald-50/40">
                <label className="block text-sm font-medium text-gray-800 mb-1">Foto Pakaian (Maksimal 2MB)</label>
                <p className="text-xs text-gray-500 mb-3">Pilih dari galeri atau ambil 1 foto langsung dengan kamera perangkat.</p>
                
                <div className="grid grid-cols-2 gap-2.5">
                  <label className={`px-3 py-2.5 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap ${isAiLoading || isUploading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
                    <span>🖼️</span>
                    <span>Pilih Galeri</span>
                    <input 
                      type="file" 
                      accept="image/jpeg, image/png, image/jpg"
                      onChange={handleFileChange}
                      disabled={isAiLoading || isUploading}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setCameraModalMode('single')}
                    disabled={isAiLoading || isUploading}
                    className="px-3 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap"
                  >
                    <span>📷</span>
                    <span>Buka Kamera</span>
                  </button>
                </div>
                
                {/* Pratinjau Gambar Aman */}
                {previewUrl ? (
                  <div className="mt-3 flex items-center justify-between p-2 bg-white rounded border">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-14 h-14 rounded overflow-hidden relative select-none border"
                        onContextMenu={(e) => e.preventDefault()}
                      >
                        <img 
                          src={previewUrl} 
                          alt="Preview Baru" 
                          className="w-full h-full object-cover pointer-events-none select-none"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                        />
                        <div className="absolute inset-0 bg-transparent" onContextMenu={(e) => e.preventDefault()} />
                      </div>
                      <div>
                        <p className="text-xs text-blue-600 font-medium">Foto siap dianalisis</p>
                        <p className="text-[10px] text-gray-400">{file?.name}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAnalyzeWithAi(file)}
                      disabled={isAiLoading}
                      className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                    >
                      {isAiLoading ? 'Menganalisis...' : '✨ Deteksi AI'}
                    </button>
                  </div>
                ) : (initialData?.storagePath || initialData?.imageUrl) ? (
                  <div className="mt-3 flex items-center gap-3 p-2 bg-white rounded border">
                    <SecureImage 
                      storagePath={initialData?.storagePath}
                      src={initialData?.imageUrl}
                      alt={initialData?.name || 'Pakaian'}
                      className="w-12 h-12 rounded object-cover border"
                    />
                    <p className="text-xs text-green-600 font-medium">Foto saat ini tersimpan aman</p>
                  </div>
                ) : null}
              </div>

              {/* Fitur Manual Cek Kemiripan */}
              <div className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-800">Cek Pakaian Serupa di Lemari</p>
                    <p className="text-[11px] text-gray-500">Cek apakah pakaian ini mirip dengan yang sudah ada di lemari</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckSimilarity}
                    disabled={isCheckingSimilarity || isAiLoading || (!name.trim() && !category.trim() && !file)}
                    className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0 ml-2"
                  >
                    <span>🔍</span>
                    {isCheckingSimilarity ? 'Memeriksa...' : 'Cek Kemiripan'}
                  </button>
                </div>

                {/* Status Pengecekan Kemiripan */}
                {isCheckingSimilarity && (
                  <div className="mt-2.5 bg-blue-50 border border-blue-200 text-blue-700 p-2 rounded text-xs flex items-center gap-2 animate-pulse">
                    <svg className="animate-spin h-3.5 w-3.5 text-blue-600 shrink-0" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    <span>Gemini AI sedang membandingkan dengan isi lemarimu...</span>
                  </div>
                )}

                {/* Umpan balik jika tidak ada yang mirip / feedback info */}
                {similarityFeedback && !isCheckingSimilarity && (
                  <div className="mt-2.5 p-2 bg-white rounded border border-gray-200 text-xs text-gray-600 flex items-center justify-between">
                    <span>{similarityFeedback}</span>
                    <button
                      type="button"
                      onClick={() => setSimilarityFeedback('')}
                      className="text-gray-400 hover:text-gray-600 text-xs font-bold ml-2 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Kartu Peringatan Pakaian Serupa Ditemukan */}
                {similarMatches.length > 0 && !isCheckingSimilarity && (
                  <div className="mt-2.5 bg-amber-50 border border-amber-300 rounded-lg p-2.5 text-xs">
                    <div className="flex items-center justify-between text-amber-900 font-bold mb-2">
                      <span className="flex items-center gap-1.5">
                        <span>⚠️</span> Ditemukan {similarMatches.length} Pakaian Serupa di Lemari:
                      </span>
                      <span className="text-[10px] text-amber-700 font-normal">Cek agar tidak dobel</span>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {similarMatches.map((match) => (
                        <div key={match.id} className="flex items-center justify-between gap-2.5 p-2 bg-white rounded border border-amber-200 shadow-2xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SecureImage
                              storagePath={match.storagePath}
                              src={match.imageUrl}
                              alt={match.name}
                              className="w-10 h-10 rounded object-cover border shrink-0 bg-gray-50"
                            />
                            <div className="truncate">
                              <p className="font-semibold text-gray-800 text-xs truncate">{match.name}</p>
                              <p className="text-[10px] text-gray-500 truncate">{match.category} • {match.label}</p>
                              <p className="text-[10px] text-amber-700 italic truncate">{match.reason}</p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-900 shrink-0 border border-amber-300">
                            {match.similarityPercentage}% Mirip
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nama Pakaian</label>
                <input 
                  type="text" 
                  placeholder="Contoh: Kemeja Flanel Merah" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  disabled={isAiLoading || isUploading}
                  className="w-full p-3 border border-gray-300 rounded focus:border-blue-500 focus:outline-hidden disabled:bg-gray-100 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Kategori</label>
                <select 
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  disabled={isAiLoading || isUploading}
                  className="w-full p-3 border border-gray-300 rounded focus:border-blue-500 focus:outline-hidden disabled:bg-gray-100 text-sm bg-white"
                >
                  <option value="">Pilih Kategori...</option>
                  <option value="Baju">Baju</option>
                  <option value="Celana">Celana</option>
                  <option value="Jaket">Jaket</option>
                  <option value="Sepatu">Sepatu</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Label / Gaya Pakaian</label>
                <input 
                  type="text" 
                  placeholder="Contoh: Casual Santai (Hitam Polos)" 
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                  disabled={isAiLoading || isUploading}
                  className="w-full p-3 border border-gray-300 rounded focus:border-blue-500 focus:outline-hidden disabled:bg-gray-100 text-sm"
                />
              </div>

              <button 
                type="submit" 
                disabled={isUploading || isAiLoading}
                className="w-full p-3 bg-emerald-500 text-white font-semibold rounded-xl hover:bg-emerald-600 transition-colors mt-4 disabled:opacity-50 cursor-pointer text-sm shadow-2xs"
              >
                {isUploading ? 'Menyimpan...' : (initialData ? 'Perbarui Pakaian' : 'Simpan Pakaian')}
              </button>
            </form>
          </div>
        )}

      </div>

      {/* Modal Kamera Perangkat */}
      <CameraModal
        isOpen={Boolean(cameraModalMode)}
        mode={cameraModalMode || 'single'}
        maxPhotos={cameraModalMode === 'batch' ? Math.max(1, 10 - batchItems.length) : 1}
        onCaptureSingle={handleCameraCaptureSingle}
        onCaptureBatch={handleCameraCaptureBatch}
        onClose={() => setCameraModalMode(null)}
      />
    </div>
  );
};

export default ItemForm;
