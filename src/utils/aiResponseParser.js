import {
  VALID_KATEGORI,
  VALID_SUB_KATEGORI,
  VALID_WARNA,
  VALID_MOTIF,
  VALID_GAYA,
  VALID_PANJANG_LENGAN,
  mapKategoriToUiCategory,
} from './similarityCalculator';

const normalizeEnum = (val, validList, fallback) => {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim().toLowerCase().replace(/\s+/g, '_');
  return validList.includes(clean) ? clean : fallback;
};

/**
 * Parser & Sanitizer untuk respons Gemini AI
 * Memastikan output mentah dari AI dibersihkan, di-parse secara aman,
 * dan divalidasi strukturnya agar tidak menyebabkan error/crash di UI.
 * 
 * @param {string} rawResponse - Teks mentah dari AI
 * @returns {{ category: string, color: string, style: string, name: string, label: string, aiAttributes: Object }}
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

  // 4. Validasi & Sanitasi Field Terstruktur (Nilai Tetap)
  const aiAttributes = {
    kategori: normalizeEnum(parsed.kategori, VALID_KATEGORI, 'lainnya'),
    sub_kategori: normalizeEnum(parsed.sub_kategori, VALID_SUB_KATEGORI, 'lainnya'),
    warna_dominan: normalizeEnum(parsed.warna_dominan, VALID_WARNA, 'putih'),
    warna_sekunder: normalizeEnum(parsed.warna_sekunder, ['tidak_ada', ...VALID_WARNA], 'tidak_ada'),
    motif: normalizeEnum(parsed.motif, VALID_MOTIF, 'polos'),
    gaya: normalizeEnum(parsed.gaya || parsed.style, VALID_GAYA, 'kasual'),
    panjang_lengan: normalizeEnum(parsed.panjang_lengan, VALID_PANJANG_LENGAN, 'tidak_berlaku'),
  };

  const category = mapKategoriToUiCategory(aiAttributes.kategori);
  const colorReadable =
    aiAttributes.warna_sekunder !== 'tidak_ada'
      ? `${aiAttributes.warna_dominan.replace(/_/g, ' ')} & ${aiAttributes.warna_sekunder.replace(/_/g, ' ')}`
      : `${aiAttributes.warna_dominan.replace(/_/g, ' ')} (${aiAttributes.motif})`;
  const style = typeof parsed.style === 'string' ? parsed.style.trim() : 'Casual';
  const name = typeof parsed.name === 'string' ? parsed.name.trim() : '';

  const label = style ? `${style} - ${colorReadable}` : colorReadable;

  return {
    category,
    color: colorReadable,
    style,
    name: name || `${aiAttributes.sub_kategori.replace(/_/g, ' ')} ${aiAttributes.warna_dominan.replace(/_/g, ' ')}`.trim(),
    label,
    aiAttributes,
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


