import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, deleteUser } from 'firebase/auth';
import { ref as dbRef, query, orderByChild, equalTo, get, set, remove, push } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { auth, db, storage } from './firebase';

import Auth from './components/Auth';
import Home from './components/Home';
import Wardrobe from './components/Wardrobe';
import Profile from './components/Profile';
import ItemForm from './components/ItemForm';

import { extractStoragePath } from './components/SecureImage';

import './index.css';

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [currentView, setCurrentView] = useState('home'); 
  const [previousView, setPreviousView] = useState('home');
  const [wardrobeCategory, setWardrobeCategory] = useState('Semua');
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
        const fetchedItems = Object.keys(data)
          .map(key => ({
            id: key,
            ...data[key]
          }))
          .sort((a, b) => {
            const timeA = new Date(a.createdAt || a.updatedAt || 0).getTime();
            const timeB = new Date(b.createdAt || b.updatedAt || 0).getTime();
            return timeB - timeA;
          });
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
        for (const item of items) {
          await handleDeleteItem(item.id, false);
        }
        await deleteUser(user);
      } catch (error) {
        alert('Gagal menghapus akun: ' + error.message);
      }
    }
  };

  const handleSaveItem = async (data) => {
    try {
      const itemData = {
        userId: user.uid,
        name: data.name,
        category: data.category,
        label: data.label,
        aiAttributes: data.aiAttributes || null,
        imageEmbedding: data.imageEmbedding || null,
        storagePath: data.storagePath || '',
        imageUrl: data.imageUrl || '',
        updatedAt: new Date().toISOString()
      };

      if (editingItem) {
        await set(dbRef(db, `wardrobe/${editingItem.id}`), {
          ...editingItem,
          ...itemData
        });
      } else {
        itemData.createdAt = new Date().toISOString();
        const newItemRef = push(dbRef(db, 'wardrobe'));
        await set(newItemRef, itemData);
      }

      await fetchItems(user.uid);
      setWardrobeCategory('Semua');
      setCurrentView('wardrobe');
    } catch (error) {
      throw error;
    }
  };

  const handleSaveBatchItems = async (itemsList) => {
    try {
      for (const item of itemsList) {
        const itemData = {
          userId: user.uid,
          name: item.name,
          category: item.category,
          label: item.label,
          aiAttributes: item.aiAttributes || null,
          imageEmbedding: item.imageEmbedding || null,
          storagePath: item.storagePath || '',
          imageUrl: item.imageUrl || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        const newItemRef = push(dbRef(db, 'wardrobe'));
        await set(newItemRef, itemData);
      }
      await fetchItems(user.uid);
      setWardrobeCategory('Semua');
      setCurrentView('wardrobe');
    } catch (error) {
      console.error('Gagal menyimpan batch:', error);
      throw error;
    }
  };

  const handleDeleteItem = async (id, promptConfirm = true) => {
    if (promptConfirm) {
      const isConfirm = window.confirm("Are You Sure Want to Delete This Item?");
      if (!isConfirm) return;
    }

    try {
      const itemToDelete = items.find(item => item.id === id);
      const pathToDelete = itemToDelete?.storagePath || (itemToDelete?.imageUrl ? extractStoragePath(itemToDelete.imageUrl) : null);
      
      if (pathToDelete) {
        try {
          await deleteObject(storageRef(storage, pathToDelete));
        } catch (storageErr) {
          console.warn("Storage deletion warning (file might not exist):", storageErr);
        }
      }

      await remove(dbRef(db, `wardrobe/${id}`));
      setItems(items.filter(item => item.id !== id));
    } catch (error) {
      console.error("Gagal menghapus:", error);
      alert("Gagal menghapus: " + error.message);
    }
  };

  const handleNavigate = (view) => {
    if (view === 'form') setEditingItem(null);
    if (view === 'wardrobe') setWardrobeCategory('Semua');
    if (currentView === 'home' || currentView === 'wardrobe') {
      setPreviousView(currentView);
    }
    setCurrentView(view);
  };

  const handleOpenWardrobeCategory = (categoryName) => {
    setWardrobeCategory(categoryName || 'Semua');
    setPreviousView('home');
    setCurrentView('wardrobe');
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setPreviousView(currentView === 'wardrobe' ? 'wardrobe' : 'home');
    setCurrentView('form');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-emerald-50 via-green-50/70 to-teal-50 flex items-center justify-center text-emerald-700 font-medium">
        Memuat...
      </div>
    );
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
              onOpenWardrobeCategory={handleOpenWardrobeCategory}
            />
          )}
          {currentView === 'wardrobe' && (
            <Wardrobe 
              user={user} 
              items={items} 
              loading={dataLoading}
              onNavigate={handleNavigate}
              onEdit={handleEdit}
              onDelete={handleDeleteItem}
              initialCategory={wardrobeCategory}
            />
          )}
          {currentView === 'profile' && (
            <Profile 
              user={user} 
              onNavigate={() => handleNavigate(previousView)}
              onLogout={handleLogout}
              onRemoveAccount={handleRemoveAccount}
            />
          )}
          {currentView === 'form' && (
            <ItemForm 
              initialData={editingItem}
              onSave={handleSaveItem}
              onSaveBatch={handleSaveBatchItems}
              onCancel={() => handleNavigate(previousView)}
              user={user}
              existingItems={items}
            />
          )}
        </>
      )}
    </>
  );
}

export default App;
