/**
 * Daftar nilai tetap (enum) untuk atribut pakaian terstruktur
 */
export const VALID_KATEGORI = ['atasan', 'bawahan', 'outerwear', 'alas_kaki', 'lainnya'];

export const VALID_SUB_KATEGORI = [
  'kaos',
  'kemeja',
  'polo',
  'blouse',
  'sweater',
  'hoodie',
  'jaket',
  'blazer',
  'cardigan',
  'celana_panjang',
  'celana_pendek',
  'rok',
  'sneakers',
  'sepatu_formal',
  'sandal',
  'lainnya',
];

export const VALID_WARNA = [
  'putih',
  'hitam',
  'abu_abu',
  'krem',
  'cokelat',
  'biru_muda',
  'biru_tua',
  'merah',
  'maroon',
  'hijau',
  'kuning',
  'ungu',
  'pink',
  'oranye',
  'multicolor',
];

export const VALID_MOTIF = [
  'polos',
  'tulisan',
  'grafis',
  'grafiti',
  'garis',
  'kotak',
  'floral',
  'batik',
  'abstrak',
  'lainnya',
];

export const VALID_GAYA = [
  'kasual',
  'streetwear',
  'formal',
  'smart_casual',
  'sporty',
  'vintage',
  'minimalis',
  'lainnya',
];

export const VALID_PANJANG_LENGAN = ['pendek', 'panjang', 'tanpa_lengan', 'tidak_berlaku'];

// Kelompok warna berdekatan (mendapat nilai sebagian)
const ADJACENT_COLOR_GROUPS = [
  ['putih', 'krem'],
  ['krem', 'cokelat'],
  ['hitam', 'abu_abu'],
  ['biru_muda', 'biru_tua'],
  ['merah', 'maroon'],
  ['merah', 'pink'],
  ['kuning', 'oranye'],
];

// Pasangan warna berlawanan (mendapat 0 + penalti batas atas skor)
const OPPOSITE_COLOR_PAIRS = [
  ['putih', 'hitam'],
  ['putih', 'biru_tua'],
  ['putih', 'cokelat'],
];

// Rumpun motif desain yang berdekatan
const DESIGN_MOTIF_FAMILY = ['tulisan', 'grafis', 'grafiti'];

// Kelompok gaya berdekatan
const ADJACENT_STYLE_GROUPS = [
  ['kasual', 'streetwear'],
  ['kasual', 'minimalis'],
  ['formal', 'smart_casual'],
  ['kasual', 'smart_casual'],
  ['streetwear', 'sporty'],
];

export const areColorsOpposite = (c1, c2) => {
  if (!c1 || !c2 || c1 === c2) return false;
  return OPPOSITE_COLOR_PAIRS.some(
    (pair) => (pair[0] === c1 && pair[1] === c2) || (pair[1] === c1 && pair[0] === c2)
  );
};

export const areColorsAdjacent = (c1, c2) => {
  if (!c1 || !c2 || c1 === c2) return false;
  if (areColorsOpposite(c1, c2)) return false;
  return ADJACENT_COLOR_GROUPS.some(
    (group) => group.includes(c1) && group.includes(c2)
  );
};

const areStylesAdjacent = (s1, s2) => {
  if (!s1 || !s2 || s1 === s2) return false;
  return ADJACENT_STYLE_GROUPS.some(
    (group) => group.includes(s1) && group.includes(s2)
  );
};

/**
 * Memetakan kategori UI lama ('Baju', 'Celana', 'Jaket', 'Sepatu') ke kategori terstruktur
 */
export const mapUiCategoryToKategori = (uiCategory = '', name = '') => {
  const catLower = uiCategory.toLowerCase().trim();
  const nameLower = name.toLowerCase().trim();

  if (
    catLower === 'jaket' ||
    catLower === 'outerwear' ||
    /hoodie|jaket|jacket|blazer|cardigan|coat|parka/.test(nameLower)
  ) {
    return 'outerwear';
  }
  if (
    catLower === 'baju' ||
    catLower === 'atasan' ||
    /kaos|kemeja|polo|blouse|t-shirt|shirt|sweater/.test(nameLower)
  ) {
    return 'atasan';
  }
  if (
    catLower === 'celana' ||
    catLower === 'bawahan' ||
    /celana|jeans|chino|rok|skirt|shorts/.test(nameLower)
  ) {
    return 'bawahan';
  }
  if (
    catLower === 'sepatu' ||
    catLower === 'alas_kaki' ||
    /sepatu|sneakers|sandal|boots|pantofel|kets/.test(nameLower)
  ) {
    return 'alas_kaki';
  }
  return 'lainnya';
};

/**
 * Memetakan kategori terstruktur ke kategori UI ('Baju', 'Celana', 'Jaket', 'Sepatu', 'Lainnya')
 */
export const mapKategoriToUiCategory = (kategori = '') => {
  switch (kategori) {
    case 'atasan':
      return 'Baju';
    case 'bawahan':
      return 'Celana';
    case 'outerwear':
      return 'Jaket';
    case 'alas_kaki':
      return 'Sepatu';
    default:
      return 'Lainnya';
  }
};

/**
 * Mengekstrak atribut terstruktur dari item (mendukung item baru dengan aiAttributes
 * maupun item lama yang hanya punya name, category, label).
 */
export const extractStructuredAttributes = (item = {}) => {
  if (item.aiAttributes && typeof item.aiAttributes === 'object') {
    const a = item.aiAttributes;
    return {
      kategori: VALID_KATEGORI.includes(a.kategori) ? a.kategori : mapUiCategoryToKategori(item.category, item.name),
      sub_kategori: VALID_SUB_KATEGORI.includes(a.sub_kategori) ? a.sub_kategori : 'lainnya',
      warna_dominan: VALID_WARNA.includes(a.warna_dominan) ? a.warna_dominan : 'lainnya',
      warna_sekunder: a.warna_sekunder && a.warna_sekunder !== '' ? a.warna_sekunder : 'tidak_ada',
      motif: VALID_MOTIF.includes(a.motif) ? a.motif : 'polos',
      gaya: VALID_GAYA.includes(a.gaya) ? a.gaya : 'kasual',
      panjang_lengan: VALID_PANJANG_LENGAN.includes(a.panjang_lengan) ? a.panjang_lengan : 'tidak_berlaku',
    };
  }

  const combined = `${item.name || ''} ${item.category || ''} ${item.label || ''}`.toLowerCase();
  const kategori = mapUiCategoryToKategori(item.category, item.name);

  let sub_kategori = 'lainnya';
  if (/hoodie/.test(combined)) sub_kategori = 'hoodie';
  else if (/jaket|jacket/.test(combined)) sub_kategori = 'jaket';
  else if (/blazer/.test(combined)) sub_kategori = 'blazer';
  else if (/cardigan/.test(combined)) sub_kategori = 'cardigan';
  else if (/sweater/.test(combined)) sub_kategori = 'sweater';
  else if (/kemeja|flanel/.test(combined)) sub_kategori = 'kemeja';
  else if (/polo/.test(combined)) sub_kategori = 'polo';
  else if (/blouse/.test(combined)) sub_kategori = 'blouse';
  else if (/kaos|t-shirt|oblong/.test(combined)) sub_kategori = 'kaos';
  else if (/celana pendek|boxer|shorts/.test(combined)) sub_kategori = 'celana_pendek';
  else if (/celana|jeans|chino|training/.test(combined)) sub_kategori = 'celana_panjang';
  else if (/rok|skirt/.test(combined)) sub_kategori = 'rok';
  else if (/sneakers|kets/.test(combined)) sub_kategori = 'sneakers';
  else if (/pantofel|formal/.test(combined) && kategori === 'alas_kaki') sub_kategori = 'sepatu_formal';
  else if (/sandal/.test(combined)) sub_kategori = 'sandal';

  // Deteksi warna berdasarkan kemunculan paling awal di teks (nama -> kategori -> label)
  const colorKeywords = [
    ['biru_tua', /\b(biru tua|navy|dongker)\b/],
    ['biru_muda', /\b(biru muda|sky blue|biru)\b/],
    ['abu_abu', /\b(abu-abu|abu abu|abu|grey|gray|misty)\b/],
    ['putih', /\b(putih|white)\b/],
    ['hitam', /\b(hitam|black)\b/],
    ['krem', /\b(krem|cream|beige|khaki)\b/],
    ['cokelat', /\b(cokelat|coklat|brown)\b/],
    ['maroon', /\b(maroon|marun)\b/],
    ['merah', /\b(merah|red)\b/],
    ['hijau', /\b(hijau|green|army|olive)\b/],
    ['kuning', /\b(kuning|yellow)\b/],
    ['ungu', /\b(ungu|purple)\b/],
    ['pink', /\b(pink|merah muda)\b/],
    ['oranye', /\b(oranye|orange)\b/],
  ];

  const foundColorMatches = [];
  for (const [colorKey, regex] of colorKeywords) {
    const match = regex.exec(combined);
    if (match) {
      foundColorMatches.push({ colorKey, index: match.index });
    }
  }
  foundColorMatches.sort((a, b) => a.index - b.index);

  const uniqueColors = [];
  for (const m of foundColorMatches) {
    if (!uniqueColors.includes(m.colorKey)) uniqueColors.push(m.colorKey);
  }

  const warna_dominan = uniqueColors[0] || 'lainnya';
  const warna_sekunder = uniqueColors[1] || 'tidak_ada';

  let motif = 'polos';
  if (/grafiti|graffiti/.test(combined)) motif = 'grafiti';
  else if (/tulisan|tipografi|typography|lettering|bertulisan/.test(combined)) motif = 'tulisan';
  else if (/grafis|graphic|sablon|gambar|print|ilustrasi/.test(combined)) motif = 'grafis';
  else if (/kotak|flanel|plaid/.test(combined)) motif = 'kotak';
  else if (/garis|stripe/.test(combined)) motif = 'garis';
  else if (/floral|bunga/.test(combined)) motif = 'floral';
  else if (/batik/.test(combined)) motif = 'batik';
  else if (/abstrak|motif/.test(combined)) motif = 'abstrak';

  let gaya = 'kasual';
  if (/streetwear/.test(combined)) gaya = 'streetwear';
  else if (/smart casual|semi formal/.test(combined)) gaya = 'smart_casual';
  else if (/formal|resmi|bisnis/.test(combined)) gaya = 'formal';
  else if (/sporty|olahraga|gym|futsal|lari/.test(combined)) gaya = 'sporty';
  else if (/vintage|retro/.test(combined)) gaya = 'vintage';
  else if (/minimalis/.test(combined)) gaya = 'minimalis';

  let panjang_lengan = 'tidak_berlaku';
  if (kategori === 'atasan' || kategori === 'outerwear') {
    if (/tanpa lengan|singlet|sleeveless/.test(combined)) panjang_lengan = 'tanpa_lengan';
    else if (/lengan panjang|panjang|hoodie|jaket|sweater|blazer|cardigan/.test(combined)) panjang_lengan = 'panjang';
    else panjang_lengan = 'pendek';
  }

  return { kategori, sub_kategori, warna_dominan, warna_sekunder, motif, gaya, panjang_lengan };
};

/**
 * Menghitung Cosine Similarity (0 - 1) antara dua vektor embedding gambar
 */
export const cosineSimilarity = (vecA, vecB) => {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return null;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
};

/**
 * Menghitung skor kemiripan gabungan (Hybrid):
 * - Batas keras: kategori utama (atasan, bawahan, outerwear, alas_kaki) tidak boleh campur.
 * - Skor Atribut Terstruktur (100 poin):
 *   - Kategori/sub-kategori: 30
 *   - Warna dominan: 35 (warna berlawanan seperti putih vs hitam = 0 + batas atas total 40%)
 *   - Motif: 15 (tulisan, grafis, grafiti, polos, dll.)
 *   - Gaya: 10
 *   - Panjang lengan: 5
 *   - Warna sekunder: 5 (tanpa bonus untuk 'tidak_ada')
 * - Jika visualSimilarity (0..1 dari gemini-embedding-2) tersedia:
 *   - Skor Akhir = 60% Skor Atribut + 40% Skor Visual Embedding
 */
export const calculateClothingSimilarity = (targetItem, candidateItem, visualSimilarity = null) => {
  const target = extractStructuredAttributes(targetItem);
  const candidate = extractStructuredAttributes(candidateItem);

  // Batasan keras: kategori utama harus sama
  if (target.kategori !== candidate.kategori) {
    return {
      score: 0,
      disqualified: true,
      reason: `Kategori berbeda (${target.kategori} vs ${candidate.kategori})`,
      breakdown: {
        kategori: 0,
        warna_dominan: 0,
        motif: 0,
        gaya: 0,
        panjang_lengan: 0,
        warna_sekunder: 0,
        atribut_total: 0,
        visual_embedding: 0,
      },
    };
  }

  // 1. Kategori / sub-kategori (maks 30)
  let kategoriScore = 15;
  if (target.sub_kategori === candidate.sub_kategori && target.sub_kategori !== 'lainnya') {
    kategoriScore = 30;
  } else if (target.sub_kategori === 'lainnya' && candidate.sub_kategori === 'lainnya') {
    kategoriScore = 25;
  }

  // 2. Warna dominan (maks 35)
  let warnaDominanScore = 0;
  const isOppositeDominant = areColorsOpposite(target.warna_dominan, candidate.warna_dominan);
  if (target.warna_dominan === candidate.warna_dominan && target.warna_dominan !== 'lainnya') {
    warnaDominanScore = 35;
  } else if (areColorsAdjacent(target.warna_dominan, candidate.warna_dominan)) {
    warnaDominanScore = 18;
  }

  // 3. Motif & tipe desain (maks 15)
  let motifScore = 0;
  if (target.motif === candidate.motif) {
    motifScore = 15;
  } else if (DESIGN_MOTIF_FAMILY.includes(target.motif) && DESIGN_MOTIF_FAMILY.includes(candidate.motif)) {
    motifScore = 8; // tulisan <-> grafis <-> grafiti (satu rumpun desain)
  } else if (target.motif !== 'polos' && candidate.motif !== 'polos') {
    motifScore = 4;
  }

  // 4. Gaya pakaian (maks 10)
  let gayaScore = 0;
  if (target.gaya === candidate.gaya) {
    gayaScore = 10;
  } else if (areStylesAdjacent(target.gaya, candidate.gaya)) {
    gayaScore = 5;
  }

  // 5. Panjang lengan (maks 5)
  let panjangLenganScore = 0;
  if (
    (target.panjang_lengan === candidate.panjang_lengan && target.panjang_lengan !== 'tidak_berlaku') ||
    (target.panjang_lengan === 'tidak_berlaku' && candidate.panjang_lengan === 'tidak_berlaku')
  ) {
    panjangLenganScore = 5;
  }

  // 6. Warna sekunder (maks 5, tidak memberi bonus untuk 'tidak_ada')
  let warnaSekunderScore = 0;
  if (
    target.warna_sekunder !== 'tidak_ada' &&
    candidate.warna_sekunder !== 'tidak_ada'
  ) {
    if (target.warna_sekunder === candidate.warna_sekunder) {
      warnaSekunderScore = 5;
    } else if (areColorsAdjacent(target.warna_sekunder, candidate.warna_sekunder)) {
      warnaSekunderScore = 2;
    }
  }

  const rawAttributeScore =
    kategoriScore +
    warnaDominanScore +
    motifScore +
    gayaScore +
    panjangLenganScore +
    warnaSekunderScore;

  const hasVisual = typeof visualSimilarity === 'number' && !Number.isNaN(visualSimilarity);
  const visualScore100 = hasVisual ? Math.round(visualSimilarity * 100) : 0;

  let finalScore = hasVisual
    ? Math.round(rawAttributeScore * 0.6 + visualScore100 * 0.4)
    : rawAttributeScore;

  // Penalti ketat: jika warna dasar berlawanan (misal putih vs hitam), batas atas skor adalah 40%
  if (isOppositeDominant) {
    finalScore = Math.min(finalScore, 40);
  }

  const reasons = [];
  if (kategoriScore === 30) reasons.push(`sama-sama ${target.sub_kategori.replace('_', ' ')}`);
  else reasons.push(`sama-sama ${target.kategori}`);

  if (warnaDominanScore === 35) reasons.push(`warna dasar ${target.warna_dominan.replace('_', ' ')}`);
  else if (warnaDominanScore > 0) reasons.push(`warna berdekatan (${target.warna_dominan} & ${candidate.warna_dominan})`);
  else if (isOppositeDominant) reasons.push(`warna dasar berlawanan (${target.warna_dominan} vs ${candidate.warna_dominan})`);

  if (motifScore === 15) reasons.push(`motif ${target.motif}`);
  else if (motifScore >= 8) reasons.push(`gaya desain senada (${target.motif} & ${candidate.motif})`);

  if (hasVisual) {
    reasons.push(`kemiripan visual ${visualScore100}%`);
  }

  return {
    score: finalScore,
    disqualified: false,
    reason: reasons.join(', '),
    breakdown: {
      kategori: kategoriScore,
      warna_dominan: warnaDominanScore,
      motif: motifScore,
      gaya: gayaScore,
      panjang_lengan: panjangLenganScore,
      warna_sekunder: warnaSekunderScore,
      atribut_total: rawAttributeScore,
      visual_embedding: visualScore100,
    },
  };
};

/**
 * Pencocokan sinkron berbasis atribut terstruktur (digunakan sebagai fallback / unit test)
 */
export const findSimilarItemsByFormula = (targetItem, candidateItems = []) => {
  if (!targetItem || !Array.isArray(candidateItems) || candidateItems.length === 0) {
    return [];
  }

  return candidateItems
    .map((candidate) => {
      const sim = calculateClothingSimilarity(targetItem, candidate);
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
