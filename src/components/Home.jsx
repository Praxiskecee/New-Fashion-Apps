import React, { useState } from 'react';
import SecureImage from './SecureImage';

const Home = ({ user, items, loading, onNavigate, onEdit, onDelete }) => {
  const [previewItem, setPreviewItem] = useState(null);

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
          <div className="overflow-y-auto p-4 space-y-3 min-h-[360px] max-h-[65vh]">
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
            <div 
              className="p-4 bg-gray-100 flex items-center justify-center min-h-[320px] max-h-[65vh] overflow-hidden select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              <SecureImage 
                storagePath={previewItem.storagePath}
                src={previewItem.imageUrl}
                alt={previewItem.name}
                className="w-full h-80 rounded-lg shadow-inner bg-white"
                imgClassName="w-full h-full object-contain"
              />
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
