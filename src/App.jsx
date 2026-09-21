import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, deleteUser } from 'firebase/auth';
import { ref as dbRef, query, orderByChild, equalTo, get, set, remove, push } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { auth, db, storage } from './firebase';

import Auth from './components/Auth';
import Home from './components/Home';
import Profile from './components/Profile';
import ItemForm from './components/ItemForm';

import './index.css';

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // App State
  const [currentView, setCurrentView] = useState('home'); // 'home', 'profile', 'form'
  const [items, setItems] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        setCurrentView('home');
        fetchItems(currentUser.uid);
      } else {
        setItems([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchItems = async (uid) => {
    try {
      setDataLoading(true);
      const itemsQuery = query(dbRef(db, 'wardrobe'), orderByChild('userId'), equalTo(uid));
      const snapshot = await get(itemsQuery);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const fetchedItems = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setItems(fetchedItems);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("Gagal memuat data:", error);
    } finally {
      setDataLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleRemoveAccount = async () => {
    const confirmInput = prompt('Are you sure want to delete this account? Type "delete" to confirm:');
    if (confirmInput === 'delete') {
      try {
        // Hapus semua item user terlebih dahulu
        for (const item of items) {
          await handleDeleteItem(item.id, false); // false agar tidak prompt berkali-kali
        }
        await deleteUser(user);
      } catch (error) {
        alert('Gagal menghapus akun: ' + error.message);
      }
    }
  };

  const handleSaveItem = async (data) => {
    try {
      let imageUrl = editingItem?.imageUrl || '';
      
      // Jika ada file gambar baru yang diunggah
      if (data.file) {
        const fileRef = storageRef(storage, `wardrobe/${user.uid}/${Date.now()}_${data.file.name}`);
        await uploadBytes(fileRef, data.file);
        imageUrl = await getDownloadURL(fileRef);
      }

      const itemData = {
        userId: user.uid,
        name: data.name,
        category: data.category,
        label: data.label,
        imageUrl: imageUrl,
        updatedAt: new Date().toISOString()
      };

      if (editingItem) {
        // Edit
        await set(dbRef(db, `wardrobe/${editingItem.id}`), {
          ...editingItem,
          ...itemData
        });
      } else {
        // Tambah Baru
        itemData.createdAt = new Date().toISOString();
        const newItemRef = push(dbRef(db, 'wardrobe'));
        await set(newItemRef, itemData);
      }

      await fetchItems(user.uid);
      setCurrentView('home');
    } catch (error) {
      throw error;
    }
  };

  const handleDeleteItem = async (id, promptConfirm = true) => {
    if (promptConfirm) {
      const isConfirm = window.confirm("Are You Sure Want to Delete This Item?");
      if (!isConfirm) return;
    }

    try {
      // Hapus data dari Realtime Database
      await remove(dbRef(db, `wardrobe/${id}`));
      
      // (Opsional) Hapus foto dari Storage jika ada imageUrl
      const itemToDelete = items.find(item => item.id === id);
      if (itemToDelete?.imageUrl) {
        // Cukup rumit menghapus by URL di web client Firebase SDK tanpa reference asli
        // Tapi kita biarkan dulu atau tangkap errornya
      }
      
      setItems(items.filter(item => item.id !== id));
    } catch (error) {
      console.error("Gagal menghapus:", error);
      alert("Gagal menghapus: " + error.message);
    }
  };

  const handleNavigate = (view) => {
    if (view === 'form') setEditingItem(null);
    setCurrentView(view);
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setCurrentView('form');
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Memuat...</div>;
  }

  return (
    <>
      {!user ? (
        <Auth />
      ) : (
        <>
          {currentView === 'home' && (
            <Home 
              user={user} 
              items={items} 
              loading={dataLoading}
              onNavigate={handleNavigate}
              onEdit={handleEdit}
              onDelete={handleDeleteItem}
            />
          )}
          {currentView === 'profile' && (
            <Profile 
              user={user} 
              onNavigate={handleNavigate}
              onLogout={handleLogout}
              onRemoveAccount={handleRemoveAccount}
            />
          )}
          {currentView === 'form' && (
            <ItemForm 
              initialData={editingItem}
              onSave={handleSaveItem}
              onCancel={() => handleNavigate('home')}
            />
          )}
        </>
      )}
    </>
  );
}

export default App;
