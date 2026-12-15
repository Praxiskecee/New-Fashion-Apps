import React, { useState, useEffect } from 'react';
import SecureImage from './SecureImage';
import { findSimilarClothing } from '../services/geminiService';
import { parseAndValidateSimilarItemsResponse } from '../utils/aiResponseParser';

const Home = ({ user, items, loading, onNavigate, onEdit, onDelete }) => {
  const [previewItem, setPreviewItem] = useState(null);
  const [similarItems, setSimilarItems] = useState([]);
  const [isFindingSimilar, setIsFindingSimilar] = useState(false);
  const [hasSearchedSimilar, setHasSearchedSimilar] = useState(false);
  const [similarityFeedback, setSimilarityFeedback] = useState('');

  // Reset status kemiripan saat item yang dipratinjau ditutup atau diganti
  useEffect(() => {
    setSimilarItems([]);
    setIsFindingSimilar(false);
    setHasSearchedSimilar(false);
    setSimilarityFeedback('');
  }, [previewItem]);

  const handleFindSimilar = async () => {
    if (!previewItem) return;
    const candidateItems = (items || []).filter(item => item.id !== previewItem.id);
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
      const raw = await findSimilarClothing(previewItem, candidateItems);
      const matches = parseAndValidateSimilarItemsResponse(raw, candidateItems);
      setSimilarItems(matches);
      if (matches.length === 0) {
        setSimilarityFeedback('Tidak ditemukan pakaian lain yang mirip (pakaian ini unik!).');
      }
    } catch (err) {
      console.warn('Gagal mencari kemiripan pakaian:', err);
      setSimilarityFeedback('Gagal mencari kemiripan: ' + (err.message || 'Coba lagi.'));
    } finally {
      setIsFindingSimilar(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 flex justify-center">
      <div className="w-full max-w-4xl bg-white rounded-lg shadow-md flex flex-col p-6">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button 
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            onClick={() => onNavigate('home')}
          >
            Home
          </button>
          
          <div 
            className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
            onClick={() => onNavigate('profile')}
          >
            <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt="Profile" 
                  className="w-full h-full object-cover select-none" 
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              ) : (
                <span className="text-gray-500 font-bold">{user.email?.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <span className="font-medium px-4 py-2 border border-gray-300 rounded">
              {user.displayName || 'Account Name'}
            </span>
          </div>
        </div>

        {/* Data List */}
        <div className="flex-1 border border-gray-300 rounded-lg overflow-hidden flex flex-col bg-white">
          <div className="overflow-y-auto p-4 space-y-3 min-h-90 max-h-[65vh]">
            {loading ? (
              <p className="text-center text-gray-500 mt-10">Memuat data...</p>
            ) : items.length === 0 ? (
              <p className="text-center text-gray-500 mt-10">Belum ada pakaian tersimpan.</p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors bg-white shadow-xs">
                  <div className="flex items-center gap-4">
                    {(item.storagePath || item.imageUrl) && (
                      <div className="relative group shrink-0">
                        <SecureImage 
                          storagePath={item.storagePath}
                          src={item.imageUrl} 
                          alt={item.name} 
                          className="w-14 h-14 rounded-md object-cover border shrink-0 cursor-pointer shadow-xs hover:opacity-80 transition"
                          onClick={() => setPreviewItem(item)}
                        />
                      </div>
                    )}
                    <div>
                      <h3 
                        className="font-semibold text-lg hover:text-blue-600 cursor-pointer transition-colors"
                        onClick={() => (item.storagePath || item.imageUrl) && setPreviewItem(item)}
                      >
                        {item.name || 'Data Pakaian'}
                      </h3>
                      <p className="text-sm text-gray-500">{item.category} • {item.label}</p>
                      {(item.storagePath || item.imageUrl) && (
                        <button 
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="text-xs text-blue-600 hover:text-blue-800 hover:underline mt-1 font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>🔍</span> Lihat Pratinjau
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button 
                      className="px-6 py-1.5 border border-gray-300 rounded hover:bg-gray-50 text-sm font-medium"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button 
                      className="px-6 py-1.5 border border-gray-300 rounded hover:bg-red-50 text-red-600 text-sm font-medium"
                      onClick={() => onDelete(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
            {/* Ruang bawah agar kartu terakhir tidak mepet */}
            <div className="h-2"></div>
          </div>
        </div>

        {/* Add Button */}
        <div className="mt-6 flex justify-end">
          <button 
            className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50 font-medium"
            onClick={() => onNavigate('form')}
          >
            Tambah Pakaian
          </button>
        </div>

      </div>

      {/* Modal Pratinjau Gambar Aman */}
      {previewItem && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div 
            className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
              <div>
                <h3 className="font-bold text-gray-800 text-lg">{previewItem.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{previewItem.category} • {previewItem.label}</p>
              </div>
              <button 
                onClick={() => setPreviewItem(null)}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-200 text-gray-600 font-bold transition"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            {/* Modal Image Body with Security Protection */}
            <div className="overflow-y-auto max-h-[75vh] flex flex-col">
              <div 
                className="p-4 bg-gray-100 flex items-center justify-center select-none shrink-0"
                onContextMenu={(e) => e.preventDefault()}
              >
                <SecureImage 
                  storagePath={previewItem.storagePath}
                  src={previewItem.imageUrl}
                  alt={previewItem.name}
                  adaptive
                  fit="contain"
                  className="max-w-full rounded-lg shadow-sm bg-white border border-gray-200"
                  imgClassName="max-h-[55vh]"
                />
              </div>

              {/* Bagian Pakaian yang Mirip di Lemari */}
              <div className="p-4 border-t bg-gray-50 border-gray-200">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                    <span>✨</span> Pakaian yang Mirip di Lemari
                  </h4>
                  <button
                    type="button"
                    onClick={handleFindSimilar}
                    disabled={isFindingSimilar}
                    className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 border border-blue-300 rounded-md transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <span>🔍</span>
                    {isFindingSimilar ? 'Mencari...' : (hasSearchedSimilar ? 'Cari Ulang' : 'Cari yang Mirip')}
                  </button>
                </div>

                {isFindingSimilar ? (
                  <div className="p-4 bg-white rounded-lg border border-gray-200 text-center text-xs text-blue-600 animate-pulse flex items-center justify-center gap-2">
                    <svg className="animate-spin h-3.5 w-3.5 text-blue-600" viewBox="0 0 24 24" fill="none">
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
                        className="flex items-center justify-between gap-3 p-2 bg-white rounded-lg border border-gray-200 shadow-2xs hover:border-blue-300 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <SecureImage
                            storagePath={sim.storagePath}
                            src={sim.imageUrl}
                            alt={sim.name}
                            className="w-12 h-12 rounded-md object-cover border shrink-0 bg-gray-50"
                          />
                          <div className="truncate">
                            <p className="font-semibold text-gray-900 text-xs truncate">{sim.name}</p>
                            <p className="text-[10px] text-gray-500 truncate">{sim.category} • {sim.label}</p>
                            <p className="text-[10px] text-blue-700 italic truncate mt-0.5">{sim.reason}</p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-blue-50 text-blue-700 shrink-0 border border-blue-200">
                          {sim.similarityPercentage}% Mirip
                        </span>
                      </div>
                    ))}
                  </div>
                ) : hasSearchedSimilar ? (
                  <div className="p-3 bg-white rounded-lg border border-gray-200 text-center text-xs text-gray-500">
                    {similarityFeedback || 'Tidak ditemukan pakaian lain yang mirip (pakaian ini unik!).'}
                  </div>
                ) : (
                  <div className="p-3 bg-white rounded-lg border border-dashed border-gray-300 text-center text-xs text-gray-500">
                    Klik tombol <span className="font-semibold text-blue-700">"Cari yang Mirip"</span> di atas untuk mengecek pakaian serupa di lemari.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t flex justify-end bg-white">
              <button 
                onClick={() => setPreviewItem(null)}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 text-sm font-medium transition cursor-pointer"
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

export default Home;
