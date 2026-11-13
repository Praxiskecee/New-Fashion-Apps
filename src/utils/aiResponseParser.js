/**
 * Parser & Sanitizer untuk respons Gemini AI
 * Memastikan output mentah dari AI dibersihkan, di-parse secara aman,
 * dan divalidasi strukturnya agar tidak menyebabkan error/crash di UI.
 * 
 * @param {string} rawResponse - Teks mentah dari AI
 * @returns {{ category: string, color: string, style: string, name: string, label: string }}
 */
export const parseAndValidateClothingAiResponse = (rawResponse) => {
  if (!rawResponse || typeof rawResponse !== 'string') {
    throw new Error('Respons AI kosong atau tidak berupa teks.');
  }

  // 1. Bersihkan pembungkus markdown (```json ... ``` atau ``` ... ```)
  let cleanText = rawResponse
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  // 2. Isolasi karakter dari kurung kurawal pertama '{' hingga terakhir '}'
  const firstBrace = cleanText.indexOf('{');
  const lastBrace = cleanText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanText = cleanText.substring(firstBrace, lastBrace + 1);
  }

  // 3. Parsing aman dengan try-catch
  let parsed;
  try {
    parsed = JSON.parse(cleanText);
  } catch (err) {
    throw new Error('Gagal membaca format data AI: ' + err.message);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Format data AI tidak berupa objek yang valid.');
  }

  // 4. Validasi & Sanitasi Field
  const validCategories = ['Baju', 'Celana', 'Jaket', 'Sepatu', 'Lainnya'];
  let category = typeof parsed.category === 'string' ? parsed.category.trim() : 'Lainnya';
  if (!validCategories.includes(category)) {
    // Normalisasi jika model mengembalikan huruf kecil/campuran
    const matched = validCategories.find(c => c.toLowerCase() === category.toLowerCase());
    category = matched || 'Lainnya';
  }

  const color = typeof parsed.color === 'string' ? parsed.color.trim() : '';
  const style = typeof parsed.style === 'string' ? parsed.style.trim() : '';
  const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';

  // Buat label pakaian informatif menggabungkan style dan warna
  let label = '';
  if (style && color) {
    label = `${style} (${color})`;
  } else if (style) {
    label = style;
  } else if (color) {
    label = color;
  } else {
    label = category;
  }

  return {
    category,
    color,
    style,
    name: name || `${category} ${color}`.trim(),
    label,
  };
};

/**
 * Parser & Sanitizer untuk hasil pencocokan pakaian mirip
 * Memetakan respons AI dengan data pakaian asli di lemari pengguna
 * 
 * @param {string} rawResponse - Teks mentah JSON dari Gemini
 * @param {Array} candidateItems - Koleksi pakaian asli dari Firebase
 * @returns {Array<{ id: string, name: string, category: string, label: string, imageUrl: string, storagePath: string, similarityPercentage: number, reason: string }>}
 */
export const parseAndValidateSimilarItemsResponse = (rawResponse, candidateItems = []) => {
  if (!rawResponse || typeof rawResponse !== 'string') {
    return [];
  }

  let cleanText = rawResponse
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const firstBrace = cleanText.indexOf('{');
  const lastBrace = cleanText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanText = cleanText.substring(firstBrace, lastBrace + 1);
  }

  let parsed;
  try {
    parsed = JSON.parse(cleanText);
  } catch {
    return [];
  }

  if (!parsed || !Array.isArray(parsed.similarItems)) {
    return [];
  }

  const candidateMap = new Map((candidateItems || []).map(item => [item.id, item]));

  return parsed.similarItems
    .map(match => {
      const originalItem = candidateMap.get(match.id);
      if (!originalItem) return null;

      const percentage = Math.min(100, Math.max(0, Number(match.similarityPercentage) || 0));

      return {
        id: match.id,
        name: originalItem.name,
        category: originalItem.category,
        label: originalItem.label,
        imageUrl: originalItem.imageUrl,
        storagePath: originalItem.storagePath,
        similarityPercentage: percentage,
        reason: typeof match.reason === 'string' ? match.reason.trim() : 'Gaya dan kategori serupa',
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.similarityPercentage - a.similarityPercentage);
};


