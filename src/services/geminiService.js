import { GoogleGenAI, Type } from '@google/genai';

/**
 * Konversi file gambar browser (File / Blob) menjadi part inlineData (Base64)
 * @param {File|Blob} file 
 * @returns {Promise<{inlineData: {data: string, mimeType: string}}>}
 */
export const fileToGenerativePart = (file) => {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('File gambar tidak ditemukan.'));
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      try {
        const result = reader.result;
        if (typeof result !== 'string') {
          return reject(new Error('Format pembacaan file tidak valid.'));
        }
        const base64Data = result.split(',')[1];
        resolve({
          inlineData: {
            data: base64Data,
            mimeType: file.type || 'image/jpeg',
          },
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(new Error('Gagal membaca file gambar: ' + (err?.message || 'Error')));
    reader.readAsDataURL(file);
  });
};

/**
 * Panggil Gemini Vision API dengan prompt terstruktur
 * Menghasilkan keluaran JSON murni { category, color, style, name }
 * 
 * @param {File|Blob} imageFile - File gambar yang diunggah
 * @returns {Promise<string>} Raw text string JSON murni dari respons Gemini
 */
export const callGeminiVision = async (imageFile) => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '' || apiKey.includes('YOUR_GEMINI_API_KEY')) {
    throw new Error('VITE_GEMINI_API_KEY belum dikonfigurasi di file .env.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const imagePart = await fileToGenerativePart(imageFile);

  const prompt = `Analisis foto pakaian/fashion item ini secara teliti.
Identifikasi dan kembalikan atribut pakaian dalam format JSON yang valid.
Aturan pengisian:
- category: Harus salah satu dari pilihan: "Baju", "Celana", "Jaket", "Sepatu", atau "Lainnya".
- color: Warna dominan atau kombinasi warna pakaian (misal: "Hitam Polos", "Biru Navy & Putih").
- style: Gaya atau nuansa pakaian (misal: "Casual Santai", "Formal Bisnis", "Streetwear", "Vintage").
- name: Rekomendasi nama singkat dan representatif (misal: "Kemeja Flanel Kotak Merah").`;

  const modelList = ['gemini-3.7-flash', 'gemini-3.8-flash', 'gemini-2.5-flash-lite'];
  let response = null;
  let lastError = null;

  for (const model of modelList) {
    try {
      response = await ai.models.generateContent({
        model,
        contents: [prompt, imagePart],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description: 'Kategori pakaian',
                enum: ['Baju', 'Celana', 'Jaket', 'Sepatu', 'Lainnya'],
              },
              color: {
                type: Type.STRING,
                description: 'Warna dominan pakaian',
              },
              style: {
                type: Type.STRING,
                description: 'Gaya busana pakaian',
              },
              name: {
                type: Type.STRING,
                description: 'Rekomendasi nama ringkas pakaian',
              },
            },
            required: ['category', 'color', 'style', 'name'],
          },
        },
      });

      if (response && response.text) {
        return response.text;
      }
    } catch (err) {
      lastError = err;
      console.warn(`Model ${model} gagal atau sedang sibuk:`, err?.message || err);
    }
  }

  throw new Error('Gagal menganalisis foto pakaian dengan Gemini: ' + (lastError?.message || 'Layanan sedang sibuk.'));
};

