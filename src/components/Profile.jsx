import React, { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';

const Profile = ({ user, onNavigate, onLogout, onRemoveAccount }) => {
  const [resetMessage, setResetMessage] = useState('');
  const [error, setError] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const handleResetPassword = async () => {
    if (!user?.email) return;
    setError('');
    setResetMessage('');
    setIsResetting(true);
    
    try {
      await sendPasswordResetEmail(auth, user.email);
      setResetMessage('Link reset password telah dikirim ke email Anda!');
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-green-50/70 to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 rounded-2xl shadow-sm border border-emerald-100 flex flex-col p-8 items-center">
        <div className="w-full flex justify-start mb-4">
          <button 
            className="text-emerald-700 hover:text-emerald-800 text-sm font-medium cursor-pointer"
            onClick={() => onNavigate('home')}
          >
            &larr; Kembali
          </button>
        </div>

        {/* Profile Picture */}
        <div 
          className="w-24 h-24 rounded-full border-2 border-emerald-200 bg-emerald-50 flex items-center justify-center mb-2 overflow-hidden select-none relative shadow-xs"
          onContextMenu={(e) => e.preventDefault()}
        >
           {user.photoURL ? (
             <>
               <img 
                 src={user.photoURL} 
                 alt="Profile" 
                 className="w-full h-full object-cover select-none pointer-events-none" 
                 draggable={false}
                 onContextMenu={(e) => e.preventDefault()}
               />
               <div className="absolute inset-0 bg-transparent select-none" onContextMenu={(e) => e.preventDefault()} />
             </>
           ) : (
             <span className="text-emerald-700 text-2xl font-bold">{user.email?.charAt(0).toUpperCase() || 'U'}</span>
           )}
        </div>
        <h2 className="text-lg font-bold text-gray-800 mb-1">{user.displayName || 'Pengguna'}</h2>
        <p className="text-xs text-emerald-700 mb-6">{user.email}</p>

        {/* Notifications */}
        {error && <div className="w-full bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl mb-4 text-sm text-center">{error}</div>}
        {resetMessage && <div className="w-full bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-xl mb-4 text-sm text-center">{resetMessage}</div>}

        {/* Form Fields */}
        <div className="w-full space-y-3 mb-6">
          <div>
            <label className="block text-xs font-semibold text-emerald-800 mb-1">Nama Pengguna</label>
            <input 
              type="text" 
              placeholder="Nama Pengguna" 
              defaultValue={user.displayName || ''}
              className="w-full p-3 border border-emerald-200 rounded-xl bg-emerald-50/30 text-gray-700 text-sm focus:outline-hidden"
              readOnly
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-emerald-800 mb-1">Email</label>
            <input 
              type="email" 
              placeholder="Email" 
              defaultValue={user.email}
              className="w-full p-3 border border-emerald-200 rounded-xl bg-emerald-50/30 text-gray-700 text-sm focus:outline-hidden"
              readOnly
            />
          </div>
          
          <button 
            onClick={handleResetPassword}
            disabled={isResetting}
            className="w-full p-3 border border-emerald-200 bg-emerald-50/60 text-emerald-800 rounded-xl text-center hover:bg-emerald-100 mt-2 disabled:opacity-50 text-sm font-medium transition cursor-pointer"
          >
            {isResetting ? 'Mengirim...' : 'Reset Password?'}
          </button>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-3">
          <button 
            className="w-full p-3 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 text-sm font-semibold transition cursor-pointer shadow-2xs"
            onClick={onLogout}
          >
            Logout
          </button>
          <button 
            className="w-full p-3 border border-red-200 rounded-xl hover:bg-red-50 text-red-600 text-sm font-medium transition cursor-pointer"
            onClick={onRemoveAccount}
          >
            Remove Account
          </button>
        </div>

      </div>
    </div>
  );
};

export default Profile;
