import { GoogleGenAI, Type } from '@google/genai';
import { ref as storageRef, getBlob, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';
import {
  VALID_KATEGORI,
  VALID_SUB_KATEGORI,
  VALID_WARNA,
  VALID_MOTIF,
  VALID_GAYA,
  VALID_PANJANG_LENGAN,
  extractStructuredAttributes,
  cosineSimilarity,
  calculateClothingSimilarity,
} from '../utils/similarityCalculator';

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
Kembalikan HANYA format JSON murni dengan nilai tetap sesuai daftar pilihan berikut:
- kategori: Salah satu dari ${VALID_KATEGORI.join(', ')} (atasan = kaos/kemeja/polo/blouse/sweater, outerwear = hoodie/jaket/blazer/cardigan, bawahan = celana/rok, alas_kaki = sepatu/sandal).
- sub_kategori: Salah satu dari ${VALID_SUB_KATEGORI.join(', ')}.
- warna_dominan: Warna paling dominan, pilih satu dari ${VALID_WARNA.join(', ')}.
- warna_sekunder: Warna tambahan/motif jika ada, atau "tidak_ada", pilih satu dari ${['tidak_ada', ...VALID_WARNA].join(', ')}.
- motif: Salah satu dari ${VALID_MOTIF.join(', ')} (gunakan "tulisan" jika dominan teks/tipografi, "grafiti" jika gaya street graffiti, "grafis" jika gambar/ilustrasi).
- gaya: Salah satu dari ${VALID_GAYA.join(', ')}.
- panjang_lengan: Salah satu dari ${VALID_PANJANG_LENGAN.join(', ')} (gunakan "tidak_berlaku" jika bawahan atau alas_kaki).
- style: Gaya busana singkat dalam Bahasa Indonesia (misal: "Casual Santai", "Formal", "Streetwear").
- name: Rekomendasi nama singkat pakaian dalam Bahasa Indonesia (misal: "Kaos Putih Bertulisan Grafis").`;

  const modelList = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.7-flash'];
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
              kategori: {
                type: Type.STRING,
                enum: VALID_KATEGORI,
              },
              sub_kategori: {
                type: Type.STRING,
                enum: VALID_SUB_KATEGORI,
              },
              warna_dominan: {
                type: Type.STRING,
                enum: VALID_WARNA,
              },
              warna_sekunder: {
                type: Type.STRING,
                enum: ['tidak_ada', ...VALID_WARNA],
              },
              motif: {
                type: Type.STRING,
                enum: VALID_MOTIF,
              },
              gaya: {
                type: Type.STRING,
                enum: VALID_GAYA,
              },
              panjang_lengan: {
                type: Type.STRING,
                enum: VALID_PANJANG_LENGAN,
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
            required: [
              'kategori',
              'sub_kategori',
              'warna_dominan',
              'warna_sekunder',
              'motif',
              'gaya',
              'panjang_lengan',
              'style',
              'name',
            ],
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

  // Bersihkan pesan error jika berupa JSON dari Google API
  let readableErrorMsg = lastError?.message || 'Layanan sedang sibuk.';
  try {
    const parsedErr = JSON.parse(readableErrorMsg);
    if (parsedErr?.error?.message) {
      readableErrorMsg = parsedErr.error.message;
    }
  } catch {
    // abaikan jika bukan JSON
  }

  throw new Error(readableErrorMsg);
};

/**
 * Membandingkan satu item pakaian dengan daftar pakaian di lemari
 * untuk menemukan pakaian yang mirip menggunakan Gemini AI
 * 
 * @param {Object} targetItem - Pakaian yang sedang dianalisis / dilihat
 * @param {Array} candidateItems - Koleksi pakaian yang ada di lemari user
 * @returns {Promise<string>} Raw JSON text berisi daftar similarItems
 */
export const findSimilarClothing = async (targetItem, candidateItems = []) => {
  if (!candidateItems || candidateItems.length === 0) {
    return JSON.stringify({ similarItems: [] });
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey.includes('YOUR_GEMINI_API_KEY')) {
    throw new Error('VITE_GEMINI_API_KEY belum dikonfigurasi di file .env.');
  }

  const ai = new GoogleGenAI({ apiKey });

  // Format kandidat lemari pakaian seringkas dan sejelas mungkin untuk efisiensi token
  const candidatesText = candidateItems.map((item) => {
    return `- [ID: ${item.id}] Nama: "${item.name || '-'}", Kategori: "${item.category || '-'}", Label/Gaya: "${item.label || '-'}"`;
  }).join('\n');

  const prompt = `Kamu adalah AI fashion organizer dan personal stylist.
Tugasmu adalah menganalisis dan menemukan pakaian di lemari yang MIRIP dengan pakaian target berikut.

PAKAIAN TARGET:
- Nama: ${targetItem.name || '-'}
- Kategori: ${targetItem.category || '-'}
- Gaya/Warna/Label: ${targetItem.label || targetItem.style || targetItem.color || '-'}

DAFTAR PAKAIAN DI LEMARI USER:
${candidatesText}

INSTRUKSI PENILAIAN:
1. Bandingkan kemiripan berdasarkan:
   - Kategori pakaian (misal: sama-sama Baju/Atasan)
   - Model potongan dan gaya (misal: flanel, kasual, streetwear, formal)
   - Warna dan corak
2. Hitung persentase kemiripan (0 - 100%).
   - Sertakan hanya pakaian yang memiliki kemiripan minimal 40%.
   - Maksimal 3 pakaian paling mirip, urutkan dari persentase tertinggi ke terendah.
3. Berikan alasan singkat kemiripannya (1 kalimat ringkas dalam Bahasa Indonesia).`;

  const modelList = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.7-flash'];
  let response = null;
  let lastError = null;

  for (const model of modelList) {
    try {
      response = await ai.models.generateContent({
        model,
        contents: [prompt],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              similarItems: {
                type: Type.ARRAY,
                description: 'Daftar pakaian yang mirip',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: {
                      type: Type.STRING,
                      description: 'ID pakaian dari daftar',
                    },
                    similarityPercentage: {
                      type: Type.INTEGER,
                      description: 'Persentase kemiripan 0-100',
                    },
                    reason: {
                      type: Type.STRING,
                      description: 'Alasan singkat kemiripan pakaian',
                    },
                  },
                  required: ['id', 'similarityPercentage', 'reason'],
                },
              },
            },
            required: ['similarItems'],
          },
        },
      });

      if (response && response.text) {
        return response.text;
      }
    } catch (err) {
      lastError = err;
      console.warn(`Model ${model} untuk pencocokan kemiripan gagal:`, err?.message || err);
    }
  }

  let readableErrorMsg = lastError?.message || 'Layanan sedang sibuk.';
  try {
    const parsedErr = JSON.parse(readableErrorMsg);
    if (parsedErr?.error?.message) {
      readableErrorMsg = parsedErr.error.message;
    }
  } catch {}

  throw new Error(readableErrorMsg);
};

/**
 * Mengambil Blob gambar dari File langsung, Firebase Storage path, atau URL
 */
const resolveImageBlob = async (itemOrFile) => {
  if (!itemOrFile) return null;
  if (itemOrFile instanceof Blob) return itemOrFile;
  if (itemOrFile.file instanceof Blob) return itemOrFile.file;

  if (itemOrFile.storagePath) {
    try {
      return await getBlob(storageRef(storage, itemOrFile.storagePath));
    } catch (err) {
      console.warn('Gagal getBlob dari storagePath, mencoba imageUrl:', err?.message || err);
    }
  }

  let urlToFetch = itemOrFile.imageUrl || null;
  if (!urlToFetch && itemOrFile.storagePath) {
    try {
      urlToFetch = await getDownloadURL(storageRef(storage, itemOrFile.storagePath));
    } catch {
      return null;
    }
  }

  if (urlToFetch) {
    try {
      const res = await fetch(urlToFetch);
      if (res.ok) return await res.blob();
    } catch (err) {
      console.warn('Gagal fetch imageUrl untuk embedding:', err?.message || err);
    }
  }
  return null;
};

/**
 * Menghasilkan Image Embedding (vektor 768 dimensi) menggunakan gemini-embedding-2
 * untuk pencocokan visual langsung saat proses Find Similar Items.
 */
export const getImageEmbedding = async (itemOrFile) => {
  if (itemOrFile?.imageEmbedding && Array.isArray(itemOrFile.imageEmbedding) && itemOrFile.imageEmbedding.length > 0) {
    return itemOrFile.imageEmbedding;
  }

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey.includes('YOUR_GEMINI_API_KEY')) {
    return null;
  }

  const blob = await resolveImageBlob(itemOrFile);
  if (!blob) return null;

  try {
    const imagePart = await fileToGenerativePart(blob);
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [imagePart],
      config: {
        outputDimensionality: 768,
      },
    });
    return response?.embeddings?.[0]?.values || null;
  } catch (err) {
    console.warn('Gagal menghasilkan image embedding:', err?.message || err);
    return null;
  }
};

/**
 * Pencocokan Pakaian Hybrid (Computer Vision Image Embedding + Atribut Terstruktur):
 * 1. Diskualifikasi item berbeda kategori utama sebelum memanggil embedding.
 * 2. Hitung vektor visual gambar target & kandidat via gemini-embedding-2.
 * 3. Gabungkan Cosine Similarity visual (40%) + Rumus Atribut Terstruktur (60%)
 *    serta penalti warna berlawanan.
 */
export const findSimilarItemsWithVision = async (targetItem, candidateItems = []) => {
  if (!targetItem || !Array.isArray(candidateItems) || candidateItems.length === 0) {
    return [];
  }

  const targetAttrs = extractStructuredAttributes(targetItem);

  // Filter awal: hanya proses kandidat dengan kategori utama yang sama
  const eligibleCandidates = candidateItems.filter((cand) => {
    const candAttrs = extractStructuredAttributes(cand);
    return candAttrs.kategori === targetAttrs.kategori;
  });

  if (eligibleCandidates.length === 0) {
    return [];
  }

  // Ambil image embedding target & kandidat secara paralel
  const targetVector = await getImageEmbedding(targetItem);
  const candidateVectors = await Promise.all(
    eligibleCandidates.map((cand) =>
      targetVector ? getImageEmbedding(cand) : Promise.resolve(null)
    )
  );

  return eligibleCandidates
    .map((candidate, idx) => {
      const candVector = candidateVectors[idx];
      const visualSim =
        targetVector && candVector ? cosineSimilarity(targetVector, candVector) : null;

      const sim = calculateClothingSimilarity(targetItem, candidate, visualSim);

      return {
        id: candidate.id,
        name: candidate.name,
        category: candidate.category,
        label: candidate.label,
        imageUrl: candidate.imageUrl,
        storagePath: candidate.storagePath,
        similarityPercentage: sim.score,
        reason: sim.reason,
        breakdown: sim.breakdown,
        disqualified: sim.disqualified,
      };
    })
    .filter((item) => !item.disqualified && item.similarityPercentage >= 50)
    .sort((a, b) => b.similarityPercentage - a.similarityPercentage);
};

