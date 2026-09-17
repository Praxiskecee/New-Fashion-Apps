import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { ref, push, set, get, remove, query, orderByChild, equalTo } from 'firebase/database';

const categories = ['Baju', 'Celana', 'Jaket', 'Sepatu', 'Lainnya'];

const Upload = ({ user }) => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [criteria, setCriteria] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const itemsRef = query(ref(db, 'wardrobe'), orderByChild('userId'), equalTo(user.uid));
      const snapshot = await get(itemsRef);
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
      console.error("Gagal mengambil data:", error);
      alert("Error memuat data: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchItems();
    }
  }, [user]);

  const handleSave = async () => {
    if (!criteria.trim()) return;

    try {
      const newItemRef = push(ref(db, 'wardrobe'));
      const newItem = {
        userId: user.uid,
        category: selectedCategory,
        text: criteria,
        createdAt: new Date().toISOString()
      };
      
      await set(newItemRef, newItem);
      
      setItems([...items, { id: newItemRef.key, ...newItem }]);
      setCriteria('');
      setSelectedCategory(''); 
    } catch (error) {
      console.error("Gagal menyimpan data:", error);
      alert("Gagal menyimpan data: " + error.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await remove(ref(db, `wardrobe/${id}`));
      setItems(items.filter(item => item.id !== id));
    } catch (error) {
      console.error("Gagal menghapus data:", error);
      alert("Gagal menghapus data: " + error.message);
    }
  };

  return (
    <div className="upload-container">
      <h2>Lemari Pakaian</h2>
      
      {!selectedCategory ? (
        <div className="category-selection">
          <h3>Pilih Kategori Upload:</h3>
          <div className="category-buttons">
            {categories.map((cat) => (
              <button 
                key={cat} 
                className="btn-category" 
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="upload-form">
          <h3>Upload Kategori: {selectedCategory}</h3>
          <input 
            type="text" 
            placeholder="Ketik kriteria/deskripsi pakaian..." 
            value={criteria}
            onChange={(e) => setCriteria(e.target.value)}
            className="input-field"
          />
          <div className="form-actions">
            <button className="btn-save" onClick={handleSave}>Simpan</button>
            <button className="btn-cancel" onClick={() => setSelectedCategory('')}>Batal</button>
          </div>
        </div>
      )}

      <div className="wardrobe-list">
        <h3>Isi Lemari:</h3>
        {loading ? (
          <p>Memuat lemari...</p>
        ) : items.length === 0 ? (
          <p>Lemari masih kosong.</p>
        ) : (
          <ul className="item-list">
            {items.map((item) => (
              <li key={item.id} className="item-card">
                <div className="item-info">
                  <span className="item-category">[{item.category}]</span>
                  <span className="item-text">{item.text}</span>
                </div>
                <button className="btn-delete" onClick={() => handleDelete(item.id)}>Hapus</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Upload;
