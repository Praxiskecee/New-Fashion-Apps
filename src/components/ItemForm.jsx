import React, { useState } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

const sanitizeFileName = (fileName) => {
  const extension = fileName.split('.').pop();
  const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
  const cleanName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
  return `${cleanName}-${Date.now()}.${extension}`;
};

const ItemForm = ({ initialData, onSave, onCancel, user }) => {
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [label, setLabel] = useState(initialData?.label || '');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e) => {
    setError('');
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Format file tidak valid. Harap unggah .jpg atau .png');
      setFile(null);
      return;
    }

    const maxSize = 2 * 1024 * 1024;
    if (selectedFile.size > maxSize) {
      setError('Ukuran file terlalu besar. Maksimal 2MB.');
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCategory = category.trim();
    const cleanLabel = label.trim();

    if (!cleanName || !cleanCategory || !cleanLabel) {
      setError('Semua kolom teks harus diisi dengan benar (tidak boleh hanya spasi).');
      return;
    }

    setIsUploading(true);
    setError('');

    let imageUrl = initialData?.imageUrl || '';

    try {
      if (file) {
        const finalFileName = sanitizeFileName(file.name);
        const storageRef = ref(storage, `wardrobe/${user?.uid || 'guest'}/${finalFileName}`);
        const snapshot = await uploadBytes(storageRef, file);
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      await onSave({ 
        name: cleanName, 
        category: cleanCategory, 
        label: cleanLabel, 
        imageUrl 
      });
    } catch (err) {
      setError('Gagal menyimpan: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-md flex flex-col p-8 items-center">
        
        {/* Back Button */}
        <div className="w-full flex justify-start mb-4">
          <button 
            className="text-gray-500 hover:text-gray-700"
            onClick={onCancel}
            type="button"
          >
            &larr; Back
          </button>
        </div>

        <h2 className="text-xl font-bold mb-6 w-full text-left">
          {initialData ? 'Edit Pakaian' : 'Tambah Pakaian'}
        </h2>

        {error && (
          <div className="w-full bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <input 
            type="text" 
            placeholder="Nama Pakaian" 
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded"
          />
          <input 
            type="text" 
            placeholder="Kategori" 
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded"
          />
          <input 
            type="text" 
            placeholder="Label Pakaian" 
            value={label}
            onChange={e => setLabel(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded"
          />

          {/* Upload File Input */}
          <div className="w-full border border-gray-300 p-3 rounded bg-gray-50">
            <label className="block text-sm font-medium text-gray-700 mb-2">Upload Foto (Opsional, max 2MB)</label>
            <input 
              type="file" 
              accept="image/jpeg, image/png, image/jpg"
              onChange={handleFileChange}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-gray-200 file:text-gray-700 hover:file:bg-gray-300"
            />
            {initialData?.imageUrl && !file && (
              <p className="text-xs mt-2 text-green-600">Gambar saat ini sudah tersimpan.</p>
            )}
          </div>

          <button 
            type="submit" 
            disabled={isUploading}
            className="w-full p-3 border border-gray-300 rounded hover:bg-gray-50 mt-4 disabled:opacity-50"
          >
            {isUploading ? 'Menyimpan...' : 'Simpan Pakaian'}
          </button>
        </form>

      </div>
    </div>
  );
};

export default ItemForm;
