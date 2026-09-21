import React from 'react';

const Profile = ({ user, onNavigate, onLogout, onRemoveAccount }) => {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-md flex flex-col p-8 items-center">
        
        {/* Back Button (Optional context based on wireframe, but good for UX) */}
        <div className="w-full flex justify-start mb-4">
          <button 
            className="text-gray-500 hover:text-gray-700"
            onClick={() => onNavigate('home')}
          >
            &larr; Back
          </button>
        </div>

        {/* Profile Picture */}
        <div className="w-24 h-24 rounded-full border border-gray-400 flex items-center justify-center mb-6 overflow-hidden">
           {user.photoURL ? (
             <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
           ) : (
             <span className="text-gray-400 text-sm">Foto Profil</span>
           )}
        </div>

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
          
          <button className="w-full p-3 border border-gray-300 rounded text-center hover:bg-gray-50 mt-2">
            Reset Password?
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
