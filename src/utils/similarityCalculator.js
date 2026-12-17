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
  'garis',
  'kotak',
  'grafis',
  'floral',
  'abstrak',
  'batik',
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

/**
 * Mengecek apakah dua warna berdekatan (bukan sama persis dan bukan berlawanan)
 */
const areColorsAdjacent = (c1, c2) => {
  if (!c1 || !c2 || c1 === c2) return false;
  if ((c1 === 'putih' && c2 === 'hitam') || (c1 === 'hitam' && c2 === 'putih')) {
    return false;
  }
  return ADJACENT_COLOR_GROUPS.some(
    (group) => group.includes(c1) && group.includes(c2)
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

  const colorKeywords = [
    ['biru_tua', /biru tua|navy|dongker/],
    ['biru_muda', /biru muda|sky blue|biru/],
    ['abu_abu', /abu-abu|abu abu|abu|grey|gray|misty/],
    ['putih', /putih|white/],
    ['hitam', /hitam|black/],
    ['krem', /krem|cream|beige|khaki/],
    ['cokelat', /cokelat|coklat|brown/],
    ['maroon', /maroon|marun/],
    ['merah', /merah|red/],
    ['hijau', /hijau|green|army|olive/],
    ['kuning', /kuning|yellow/],
    ['ungu', /ungu|purple/],
    ['pink', /pink|merah muda/],
    ['oranye', /oranye|orange/],
  ];

  const foundColors = [];
  for (const [colorKey, regex] of colorKeywords) {
    if (regex.test(combined) && !foundColors.includes(colorKey)) {
      foundColors.push(colorKey);
    }
  }

  const warna_dominan = foundColors[0] || 'lainnya';
  const warna_sekunder = foundColors[1] || 'tidak_ada';

  let motif = 'polos';
  if (/kotak|flanel|plaid/.test(combined)) motif = 'kotak';
  else if (/garis|stripe/.test(combined)) motif = 'garis';
  else if (/grafis|sablon|gambar|print/.test(combined)) motif = 'grafis';
  else if (/floral|bunga/.test(combined)) motif = 'floral';
  else if (/batik/.test(combined)) motif = 'batik';
  else if (/abstrak|motif/.test(combined)) motif = 'abstrak';

  let panjang_lengan = 'tidak_berlaku';
  if (kategori === 'atasan' || kategori === 'outerwear') {
    if (/tanpa lengan|singlet|sleeveless/.test(combined)) panjang_lengan = 'tanpa_lengan';
    else if (/lengan panjang|panjang|hoodie|jaket|sweater|blazer|cardigan/.test(combined)) panjang_lengan = 'panjang';
    else panjang_lengan = 'pendek';
  }

  return { kategori, sub_kategori, warna_dominan, warna_sekunder, motif, panjang_lengan };
};

/**
 * Menghitung skor kemiripan deterministik (0 - 100) berdasarkan aturan bobot:
 * - Kategori / sub-kategori: 35
 * - Warna dominan: 35
 * - Motif: 15
 * - Panjang lengan: 10
 * - Warna sekunder: 5
 *
 * Batasan keras:
 * - atasan, bawahan, outerwear, dan alas_kaki TIDAK boleh saling dicocokkan.
 * - Warna berdekatan (misal putih & krem) mendapat nilai sebagian.
 * - Warna berlawanan (putih & hitam) mendapat 0.
 *
 * @param {Object} targetItem
 * @param {Object} candidateItem
 * @returns {{ score: number, disqualified: boolean, reason: string, breakdown: Object }}
 */
export const calculateClothingSimilarity = (targetItem, candidateItem) => {
  const target = extractStructuredAttributes(targetItem);
  const candidate = extractStructuredAttributes(candidateItem);

  // Batasan keras: kategori utama harus sama (atasan, bawahan, outerwear, alas_kaki tidak boleh campur)
  if (target.kategori !== candidate.kategori) {
    return {
      score: 0,
      disqualified: true,
      reason: `Kategori berbeda (${target.kategori} vs ${candidate.kategori})`,
      breakdown: {
        kategori: 0,
        warna_dominan: 0,
        motif: 0,
        panjang_lengan: 0,
        warna_sekunder: 0,
      },
    };
  }

  // 1. Kategori / sub-kategori (maks 35)
  let kategoriScore = 20; // sama kategori utama, sub-kategori berbeda
  if (
    target.sub_kategori === candidate.sub_kategori &&
    target.sub_kategori !== 'lainnya'
  ) {
    kategoriScore = 35;
  } else if (target.sub_kategori === 'lainnya' && candidate.sub_kategori === 'lainnya') {
    kategoriScore = 30;
  }

  // 2. Warna dominan (maks 35)
  let warnaDominanScore = 0;
  if (
    target.warna_dominan === candidate.warna_dominan &&
    target.warna_dominan !== 'lainnya'
  ) {
    warnaDominanScore = 35;
  } else if (areColorsAdjacent(target.warna_dominan, candidate.warna_dominan)) {
    warnaDominanScore = 20; // nilai sebagian untuk warna berdekatan (misal putih & krem)
  }

  // 3. Motif (maks 15)
  let motifScore = 0;
  if (target.motif === candidate.motif) {
    motifScore = 15;
  } else if (target.motif !== 'polos' && candidate.motif !== 'polos') {
    motifScore = 7; // sama-sama bermotif tapi jenis berbeda
  }

  // 4. Panjang lengan (maks 10)
  let panjangLenganScore = 0;
  if (
    target.panjang_lengan === candidate.panjang_lengan &&
    target.panjang_lengan !== 'tidak_berlaku'
  ) {
    panjangLenganScore = 10;
  } else if (
    target.panjang_lengan === 'tidak_berlaku' &&
    candidate.panjang_lengan === 'tidak_berlaku'
  ) {
    panjangLenganScore = 10;
  }

  // 5. Warna sekunder (maks 5)
  let warnaSekunderScore = 0;
  if (target.warna_sekunder === candidate.warna_sekunder) {
    warnaSekunderScore = 5;
  } else if (areColorsAdjacent(target.warna_sekunder, candidate.warna_sekunder)) {
    warnaSekunderScore = 2;
  }

  const totalScore =
    kategoriScore +
    warnaDominanScore +
    motifScore +
    panjangLenganScore +
    warnaSekunderScore;

  const reasons = [];
  if (kategoriScore === 35) reasons.push(`sama-sama ${target.sub_kategori.replace('_', ' ')}`);
  else reasons.push(`sama-sama ${target.kategori}`);

  if (warnaDominanScore === 35) reasons.push(`warna dominan ${target.warna_dominan.replace('_', ' ')}`);
  else if (warnaDominanScore > 0) reasons.push(`warna berdekatan (${target.warna_dominan} & ${candidate.warna_dominan})`);

  if (motifScore === 15) reasons.push(`motif ${target.motif}`);

  return {
    score: totalScore,
    disqualified: false,
    reason: reasons.join(', '),
    breakdown: {
      kategori: kategoriScore,
      warna_dominan: warnaDominanScore,
      motif: motifScore,
      panjang_lengan: panjangLenganScore,
      warna_sekunder: warnaSekunderScore,
    },
  };
};

/**
 * Mencari pakaian yang mirip dari daftar kandidat menggunakan rumus deterministik.
 * Hanya menampilkan item dengan skor >= 50, diurutkan dari yang tertinggi.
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
