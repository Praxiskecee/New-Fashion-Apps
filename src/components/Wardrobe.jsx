import React, { useState, useEffect, useMemo } from 'react';
import Navbar from './Navbar';
import SecureImage from './SecureImage';
import { findSimilarItemsWithVision } from '../services/geminiService';

const FILTER_CATEGORIES = ['Semua', 'Baju', 'Celana', 'Jaket', 'Sepatu', 'Lainnya'];

const Wardrobe = ({ user, items, loading, onNavigate, onEdit, onDelete, initialCategory = 'Semua' }) => {
  const [previewItem, setPreviewItem] = useState(null);
  const [similarItems, setSimilarItems] = useState([]);
  const [isFindingSimilar, setIsFindingSimilar] = useState(false);
  const [hasSearchedSimilar, setHasSearchedSimilar] = useState(false);
  const [similarityFeedback, setSimilarityFeedback] = useState('');

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSelectedCategory(initialCategory || 'Semua');
  }, [initialCategory]);

  const openPreview = (item) => {
    setPreviewItem(item);
    setSimilarItems([]);
    setIsFindingSimilar(false);
    setHasSearchedSimilar(false);
    setSimilarityFeedback('');
  };

  const closePreview = () => {
    setPreviewItem(null);
    setSimilarItems([]);
    setIsFindingSimilar(false);
    setHasSearchedSimilar(false);
    setSimilarityFeedback('');
  };

  const categoryCounts = useMemo(() => {
    return items.reduce((acc, it) => {
      const cat = it.category || 'Lainnya';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Semua' ||
        (item.category || '').toLowerCase() === selectedCategory.toLowerCase();

      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.label || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q);

      return matchesCategory && matchesQuery;
    });
  }, [items, selectedCategory, searchQuery]);

  const handleFindSimilar = async (targetOverride = null) => {
    const target = targetOverride || previewItem;
    if (!target) return;
    const candidateItems = (items || []).filter(item => item.id !== target.id);
    if (candidateItems.length === 0) {
      setSimilarityFeedback('Belum ada pakaian lain di lemari untuk dibandingkan.');
      setHasSearchedSimilar(true);
      return;
    }

    setIsFindingSimilar(true);
    setSimilarItems([]);
    setSimilarityFeedback('');
    setHasSearchedSimilar(true);

    try {
      const matches = await findSimilarItemsWithVision(target, candidateItems);
      setSimilarItems(matches);
      if (matches.length === 0) {
        setSimilarityFeedback('Tidak ditemukan pakaian lain yang mirip (skor kemiripan < 50%).');
      }
    } catch (err) {
      console.warn('Gagal mencari kemiripan pakaian:', err);
      setSimilarityFeedback('Gagal mencari kemiripan: ' + (err.message || 'Coba lagi.'));
    } finally {
      setIsFindingSimilar(false);
    }
  };

  const handleOpenFindSimilar = (item) => {
    setPreviewItem(item);
    handleFindSimilar(item);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-green-50/70 to-teal-50 p-4 sm:p-6 flex justify-center">
      <div className="w-full max-w-4xl bg-white/95 rounded-2xl shadow-sm border border-emerald-100 flex flex-col p-5 sm:p-6">
        
        <Navbar user={user} activeView="wardrobe" itemCount={items.length} onNavigate={onNavigate} />

        {/* Header Halaman Lemariku */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Koleksi Lemariku</h2>
            <p className="text-xs text-emerald-700">Kelola, cari, dan pratinjau seluruh pakaianmu di sini.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('form')}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-semibold shadow-2xs transition cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>+</span> Tambah Pakaian
          </button>
        </div>

        {/* Filter Kategori & Pencarian */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat;
              const count = cat === 'Semua' ? items.length : (categoryCounts[cat] || 0);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500 text-white shadow-2xs'
                      : 'bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 border border-emerald-100'
                  }`}
                >
                  {cat} {count > 0 && <span className={`ml-0.5 ${isActive ? 'text-emerald-100' : 'text-emerald-600'}`}>({count})</span>}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pakaian..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-emerald-200 rounded-lg bg-emerald-50/30 focus:bg-white focus:border-emerald-400 focus:outline-hidden"
            />
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-emerald-600">🔍</span>
          </div>
        </div>

        {/* Daftar Pakaian Lengkap */}
        <div className="flex-1 border border-emerald-100 rounded-xl overflow-hidden flex flex-col bg-emerald-50/20">
          <div className="overflow-y-auto p-4 space-y-3 min-h-90 max-h-[60vh]">
            {loading ? (
              <p className="text-center text-emerald-700 mt-10 text-sm animate-pulse">Memuat isi lemari...</p>
            ) : items.length === 0 ? (
              <div className="text-center py-14 px-4">
                <p className="text-3xl mb-2">👕</p>
                <p className="text-gray-700 font-medium text-sm">Lemari masih kosong</p>
                <p className="text-gray-500 text-xs mt-1 mb-4">Klik "Tambah Pakaian" untuk mulai mengisi koleksimu.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('form')}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition"
                >
                  + Tambah Sekarang
                </button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-gray-500 text-sm">Tidak ada pakaian yang cocok dengan filter "{selectedCategory}".</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('Semua');
                    setSearchQuery('');
                  }}
                  className="mt-2 text-xs text-emerald-600 hover:underline font-medium cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-3.5 sm:p-4 border border-emerald-100 rounded-xl hover:border-emerald-300 transition-colors bg-white shadow-2xs">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {(item.storagePath || item.imageUrl) && (
                      <div className="relative group shrink-0">
                        <SecureImage 
                          storagePath={item.storagePath}
                          src={item.imageUrl} 
                          alt={item.name} 
                          className="w-14 h-14 rounded-lg border border-emerald-100 shrink-0 cursor-pointer shadow-2xs hover:opacity-85 transition"
                          onClick={() => openPreview(item)}
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 
                        className="font-semibold text-base text-gray-800 hover:text-emerald-600 cursor-pointer transition-colors truncate"
                        onClick={() => (item.storagePath || item.imageUrl) && openPreview(item)}
                      >
                        {item.name || 'Data Pakaian'}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {item.category || 'Lainnya'}
                        </span>
                        <span className="text-xs text-gray-500 truncate">{item.label}</span>
                      </div>
                      {(item.storagePath || item.imageUrl) && (
                        <button 
                          type="button"
                          onClick={() => openPreview(item)}
                          className="text-xs text-emerald-600 hover:text-emerald-700 hover:underline mt-1.5 font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>🔍</span> Lihat Pratinjau
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <button
                      type="button"
                      onClick={() => handleOpenFindSimilar(item)}
                      title="Cari Pakaian yang Mirip (Find Similar Items)"
                      aria-label="Cari Pakaian yang Mirip"
                      className="p-2 border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition cursor-pointer flex items-center justify-center"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </button>
                    <button 
                      className="px-3.5 sm:px-4 py-1.5 border border-emerald-200 text-emerald-700 rounded-lg hover:bg-emerald-50 text-xs sm:text-sm font-medium transition cursor-pointer"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button 
                      className="px-3.5 sm:px-4 py-1.5 border border-red-200 rounded-lg hover:bg-red-50 text-red-600 text-xs sm:text-sm font-medium transition cursor-pointer"
                      onClick={() => onDelete(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
            <div className="h-1"></div>
          </div>
        </div>

      </div>

      {/* Modal Pratinjau Gambar Aman */}
      {previewItem && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closePreview}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150 border border-emerald-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-emerald-100 flex justify-between items-center bg-emerald-50/60">
              <div>
                <h3 className="font-bold text-gray-800 text-lg">{previewItem.name}</h3>
                <p className="text-xs text-emerald-700 mt-0.5 font-medium">{previewItem.category} • {previewItem.label}</p>
              </div>
              <button 
                onClick={closePreview}
                className="w-8 h-8 rounded-full border border-emerald-200 bg-white flex items-center justify-center hover:bg-emerald-100 text-emerald-700 font-bold transition cursor-pointer"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            {/* Modal Image Body with Security Protection */}
            <div className="overflow-y-auto max-h-[75vh] flex flex-col">
              <div 
                className="p-4 bg-emerald-50/30 flex items-center justify-center select-none shrink-0"
                onContextMenu={(e) => e.preventDefault()}
              >
                <SecureImage 
                  storagePath={previewItem.storagePath}
                  src={previewItem.imageUrl}
                  alt={previewItem.name}
                  adaptive
                  fit="contain"
                  className="max-w-full rounded-lg shadow-sm bg-white border border-emerald-100"
                  imgClassName="max-h-[55vh]"
                />
              </div>

              {/* Bagian Pakaian yang Mirip di Lemari */}
              <div className="p-4 border-t border-emerald-100 bg-emerald-50/40">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <span>✨</span> Pakaian yang Mirip di Lemari
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleFindSimilar()}
                    disabled={isFindingSimilar}
                    className="px-2.5 py-1 text-xs font-medium text-white bg-emerald-500 hover:bg-emerald-600 rounded-md transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1 shrink-0 shadow-2xs"
                  >
                    <span>🔍</span>
                    {isFindingSimilar ? 'Mencari...' : (hasSearchedSimilar ? 'Cari Ulang' : 'Cari yang Mirip')}
                  </button>
                </div>

                {isFindingSimilar ? (
                  <div className="p-4 bg-white rounded-lg border border-emerald-100 text-center text-xs text-emerald-600 animate-pulse flex items-center justify-center gap-2">
                    <svg className="animate-spin h-3.5 w-3.5 text-emerald-600" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    <span>Gemini AI sedang memindai pakaian serupa di lemarimu...</span>
                  </div>
                ) : similarItems.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {similarItems.map((sim) => (
                      <div 
                        key={sim.id} 
                        className="flex items-center justify-between gap-3 p-2 bg-white rounded-lg border border-emerald-100 shadow-2xs hover:border-emerald-300 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SecureImage
                            storagePath={sim.storagePath}
                            src={sim.imageUrl}
                            alt={sim.name}
                            className="w-12 h-12 rounded-md object-cover border border-emerald-100 shrink-0 bg-gray-50"
                          />
                          <div className="truncate">
                            <p className="font-semibold text-gray-900 text-xs truncate">{sim.name}</p>
                            <p className="text-[10px] text-gray-500 truncate">{sim.category} • {sim.label}</p>
                            <p className="text-[10px] text-emerald-700 italic truncate mt-0.5">{sim.reason}</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-50 text-emerald-700 shrink-0 border border-emerald-200">
                          {sim.similarityPercentage}% Mirip
                        </span>
                      </div>
                    ))}
                  </div>
                ) : hasSearchedSimilar ? (
                  <div className="p-3 bg-white rounded-lg border border-emerald-100 text-center text-xs text-gray-500">
                    {similarityFeedback || 'Tidak ditemukan pakaian lain yang mirip (pakaian ini unik!).'}
                  </div>
                ) : (
                  <div className="p-3 bg-white rounded-lg border border-dashed border-emerald-200 text-center text-xs text-gray-500">
                    Klik tombol <span className="font-semibold text-emerald-600">"Cari yang Mirip"</span> di atas untuk mengecek pakaian serupa di lemari.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-emerald-100 flex justify-end bg-white">
              <button 
                onClick={closePreview}
                className="px-6 py-2 border border-emerald-200 text-emerald-700 rounded-lg hover:bg-emerald-50 text-sm font-medium transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Wardrobe;
