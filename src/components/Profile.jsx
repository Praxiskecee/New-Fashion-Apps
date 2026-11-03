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
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-md flex flex-col p-8 items-center">
        <div className="w-full flex justify-start mb-4">
          <button 
            className="text-gray-500 hover:text-gray-700"
            onClick={() => onNavigate('home')}
          >
            &larr; Back
          </button>
        </div>

        {/* Profile Picture */}
        <div 
          className="w-24 h-24 rounded-full border border-gray-400 flex items-center justify-center mb-6 overflow-hidden select-none relative"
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
             <span className="text-gray-400 text-sm">Foto Profil</span>
           )}
        </div>

        {/* Notifications */}
        {error && <div className="w-full bg-red-100 text-red-700 p-3 rounded mb-4 text-sm text-center">{error}</div>}
        {resetMessage && <div className="w-full bg-green-100 text-green-700 p-3 rounded mb-4 text-sm text-center">{resetMessage}</div>}

        {/* Form Fields */}
        <div className="w-full space-y-4 mb-6">
          <input 
            type="text" 
            placeholder="Nama Pengguna" 
            defaultValue={user.displayName || ''}
            className="w-full p-3 border border-gray-300 rounded"
            readOnly
          />
          <input 
            type="text" 
            placeholder="Username" 
            className="w-full p-3 border border-gray-300 rounded"
            readOnly
          />
          <input 
            type="email" 
            placeholder="Email" 
            defaultValue={user.email}
            className="w-full p-3 border border-gray-300 rounded"
            readOnly
          />
          
          <button 
            onClick={handleResetPassword}
            disabled={isResetting}
            className="w-full p-3 border border-gray-300 rounded text-center hover:bg-gray-50 mt-2 disabled:opacity-50"
          >
            {isResetting ? 'Mengirim...' : 'Reset Password?'}
          </button>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-3">
          <button 
            className="w-full p-3 border border-gray-300 rounded hover:bg-gray-50"
            onClick={onLogout}
          >
            Logout
          </button>
          <button 
            className="w-full p-3 border border-gray-300 rounded hover:bg-red-50 text-red-600"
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
