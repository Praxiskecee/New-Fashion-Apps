import React from 'react';

const Home = ({ user, items, loading, onNavigate, onEdit, onDelete }) => {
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
                <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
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
        <div className="flex-1 border border-gray-300 rounded overflow-hidden">
          <div className="h-96 overflow-y-auto p-4 space-y-4">
            {loading ? (
              <p className="text-center text-gray-500 mt-10">Memuat data...</p>
            ) : items.length === 0 ? (
              <p className="text-center text-gray-500 mt-10">Belum ada pakaian tersimpan.</p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-4 border border-gray-300 rounded">
                  <div className="flex items-center gap-4">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt={item.name} className="w-12 h-12 rounded object-cover border" />
                    )}
                    <div>
                      <h3 className="font-semibold text-lg">{item.name || 'Data Pakaian'}</h3>
                      <p className="text-sm text-gray-500">{item.category} • {item.label}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      className="px-6 py-1 border border-gray-300 rounded hover:bg-gray-50"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button 
                      className="px-6 py-1 border border-gray-300 rounded hover:bg-red-50 text-red-600"
                      onClick={() => onDelete(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add Button */}
        <div className="mt-6 flex justify-end">
          <button 
            className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
            onClick={() => onNavigate('form')}
          >
            Tambah Pakaian
          </button>
        </div>

      </div>
    </div>
  );
};

export default Home;
