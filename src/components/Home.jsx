import React, { useMemo } from 'react';
import Navbar from './Navbar';
import SecureImage from './SecureImage';

const CATEGORY_LIST = [
  { name: 'Baju', icon: '👕' },
  { name: 'Celana', icon: '👖' },
  { name: 'Jaket', icon: '🧥' },
  { name: 'Sepatu', icon: '👟' },
  { name: 'Lainnya', icon: '🧢' },
];

const Home = ({ user, items, loading, onNavigate, onOpenWardrobeCategory }) => {
  const stats = useMemo(() => {
    const total = items.length;
    const withPhoto = items.filter(it => it.storagePath || it.imageUrl).length;

    const categoryCounts = items.reduce((acc, it) => {
      const cat = it.category || 'Lainnya';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});

    let topCategory = '-';
    let topCount = 0;
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      if (count > topCount) {
        topCategory = cat;
        topCount = count;
      }
    });

    return {
      total,
      withPhoto,
      topCategory: topCount > 0 ? `${topCategory} (${topCount})` : '-',
      categoryCounts,
    };
  }, [items]);

  // 4 pakaian terbaru untuk pratinjau cepat di Dashboard
  const recentItems = useMemo(() => {
    return [...items].reverse().slice(0, 4);
  }, [items]);

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-green-50/70 to-teal-50 p-4 sm:p-6 flex justify-center">
      <div className="w-full max-w-4xl bg-white/95 rounded-2xl shadow-sm border border-emerald-100 flex flex-col p-5 sm:p-6">
        
        <Navbar user={user} activeView="home" itemCount={items.length} onNavigate={onNavigate} />

        {/* Banner Sapaan Dashboard */}
        <div className="mb-6 p-5 sm:p-6 rounded-2xl bg-linear-to-r from-emerald-500 to-teal-500 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div>
            <p className="text-xs font-medium text-emerald-50 uppercase tracking-wider">Dashboard Utama</p>
            <h2 className="text-xl sm:text-2xl font-bold mt-0.5">
              Halo, {user.displayName || user.email?.split('@')[0] || 'Pengguna'}! 👋
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50 mt-1 max-w-md">
              {stats.total === 0
                ? 'Lemarimu masih kosong. Yuk mulai unggah foto pakaianmu dan biarkan Gemini AI melabelinya secara otomatis.'
                : `Kamu memiliki ${stats.total} pakaian tersimpan di lemari. Kelola koleksi atau cek kemiripan pakaian dengan AI.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button 
              className="px-4 py-2.5 bg-white text-emerald-700 hover:bg-emerald-50 rounded-xl font-semibold text-sm shadow-xs transition cursor-pointer inline-flex items-center gap-1.5"
              onClick={() => onNavigate('wardrobe')}
            >
              <span>👕</span> Buka Lemariku
            </button>
            <button 
              className="px-4 py-2.5 bg-emerald-600/40 hover:bg-emerald-600/60 text-white border border-white/30 rounded-xl font-semibold text-sm transition cursor-pointer inline-flex items-center gap-1.5"
              onClick={() => onNavigate('form')}
            >
              <span>+</span> Tambah Pakaian
            </button>
          </div>
        </div>

        {/* Kartu Ringkasan Statistik */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-700">Total Pakaian</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{stats.total}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl">
              👚
            </div>
          </div>

          <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-100 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-medium text-teal-700">Kategori Terbanyak</p>
              <p className="text-lg font-bold text-gray-800 mt-1.5 truncate">{stats.topCategory}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center text-xl shrink-0">
              📊
            </div>
          </div>

          <div className="p-4 rounded-xl bg-green-50/70 border border-green-100 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-green-700">Foto Tersimpan</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{stats.withPhoto}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center text-xl">
              📸
            </div>
          </div>
        </div>

        {/* Ringkasan Kategori (Pintasan ke Lemariku) */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-800">Jelajahi Berdasarkan Kategori</h3>
            <button
              type="button"
              onClick={() => onNavigate('wardrobe')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
            >
              Lihat Semua &rarr;
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {CATEGORY_LIST.map((cat) => {
              const count = stats.categoryCounts[cat.name] || 0;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => onOpenWardrobeCategory(cat.name)}
                  className="p-3 rounded-xl border border-emerald-100 bg-emerald-50/30 hover:bg-emerald-50 hover:border-emerald-300 transition flex flex-col items-center text-center cursor-pointer group"
                >
                  <span className="text-2xl mb-1 group-hover:scale-110 transition-transform">{cat.icon}</span>
                  <span className="text-xs font-semibold text-gray-800">{cat.name}</span>
                  <span className="text-[11px] text-emerald-700 font-medium mt-0.5">{count} item</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pakaian Terbaru */}
        <div className="border border-emerald-100 rounded-xl p-4 bg-emerald-50/20">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-800">Baru Ditambahkan</h3>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('wardrobe')}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
              >
                Buka Lemariku ({items.length}) &rarr;
              </button>
            )}
          </div>

          {loading ? (
            <p className="text-center text-emerald-700 py-8 text-sm animate-pulse">Memuat data lemari...</p>
          ) : recentItems.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl border border-dashed border-emerald-200">
              <p className="text-gray-600 text-sm font-medium">Belum ada pakaian di lemarimu.</p>
              <button
                type="button"
                onClick={() => onNavigate('form')}
                className="mt-3 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition"
              >
                + Tambah Pakaian Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recentItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onNavigate('wardrobe')}
                  className="flex items-center gap-3 p-3 bg-white rounded-xl border border-emerald-100 hover:border-emerald-300 transition cursor-pointer shadow-2xs"
                >
                  {(item.storagePath || item.imageUrl) ? (
                    <SecureImage
                      storagePath={item.storagePath}
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg border border-emerald-100 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-lg shrink-0">
                      👕
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-gray-800 truncate">{item.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="px-1.5 py-0.2 text-[10px] font-medium rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {item.category || 'Lainnya'}
                      </span>
                      <span className="text-[11px] text-gray-500 truncate">{item.label}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Home;
