import React from 'react';

const Navbar = ({ user, activeView, itemCount = 0, onNavigate }) => {
  return (
    <div className="flex flex-wrap justify-between items-center gap-3 mb-5 pb-4 border-b border-emerald-100">
      {/* Brand */}
      <div 
        className="flex items-center gap-2.5 cursor-pointer"
        onClick={() => onNavigate('home')}
      >
        <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-lg shadow-xs">
          🌿
        </div>
        <div>
          <h1 className="font-bold text-gray-800 text-base sm:text-lg leading-tight">Lemari Pintar</h1>
          <p className="text-[11px] text-emerald-600 font-medium">AI Wardrobe</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 bg-emerald-50/80 p-1 rounded-xl border border-emerald-100">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
            activeView === 'home'
              ? 'bg-emerald-500 text-white shadow-2xs'
              : 'text-emerald-800 hover:bg-emerald-100/70'
          }`}
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wardrobe')}
          className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center gap-1.5 ${
            activeView === 'wardrobe'
              ? 'bg-emerald-500 text-white shadow-2xs'
              : 'text-emerald-800 hover:bg-emerald-100/70'
          }`}
        >
          <span>👕 Lemariku</span>
          <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${
            activeView === 'wardrobe' ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-700'
          }`}>
            {itemCount}
          </span>
        </button>
      </div>

      {/* Profile Pill */}
      <div 
        className="flex items-center gap-2 cursor-pointer hover:bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-100 transition-colors"
        onClick={() => onNavigate('profile')}
      >
        <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-emerald-200">
          {user.photoURL ? (
            <img 
              src={user.photoURL} 
              alt="Profile" 
              className="w-full h-full object-cover select-none" 
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : (
            <span className="text-emerald-700 text-sm font-bold">{user.email?.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <span className="font-medium text-sm text-gray-700 hidden md:inline">
          {user.displayName || 'Akun Saya'}
        </span>
      </div>
    </div>
  );
};

export default Navbar;
