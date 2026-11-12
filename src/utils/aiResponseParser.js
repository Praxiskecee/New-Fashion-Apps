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

