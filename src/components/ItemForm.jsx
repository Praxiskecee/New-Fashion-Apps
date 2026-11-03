import React, { useState, useEffect } from 'react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';
import SecureImage, { extractStoragePath } from './SecureImage';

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
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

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

    let storagePath = initialData?.storagePath || extractStoragePath(initialData?.imageUrl) || '';
    let imageUrl = initialData?.imageUrl || '';

    try {
      if (file) {
        const finalFileName = sanitizeFileName(file.name);
        const targetPath = `wardrobe/${user?.uid || 'guest'}/${finalFileName}`;
        const storageRef = ref(storage, targetPath);
        const snapshot = await uploadBytes(storageRef, file);
        storagePath = targetPath;
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      await onSave({ 
        name: cleanName, 
        category: cleanCategory, 
        label: cleanLabel, 
        storagePath,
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
            
            {/* Pratinjau Gambar Aman */}
            {previewUrl ? (
              <div className="mt-3 flex items-center gap-3 p-2 bg-white rounded border">
                <div 
                  className="w-12 h-12 rounded overflow-hidden relative select-none border"
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <img 
                    src={previewUrl} 
                    alt="Preview Baru" 
                    className="w-full h-full object-cover pointer-events-none select-none"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  <div className="absolute inset-0 bg-transparent" onContextMenu={(e) => e.preventDefault()} />
                </div>
                <p className="text-xs text-blue-600 font-medium">Foto baru dipilih</p>
              </div>
            ) : (initialData?.storagePath || initialData?.imageUrl) ? (
              <div className="mt-3 flex items-center gap-3 p-2 bg-white rounded border">
                <SecureImage 
                  storagePath={initialData?.storagePath}
                  src={initialData?.imageUrl}
                  alt={initialData?.name || 'Pakaian'}
                  className="w-12 h-12 rounded object-cover border"
                />
                <p className="text-xs text-green-600 font-medium">Foto saat ini tersimpan aman</p>
              </div>
            ) : null}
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
