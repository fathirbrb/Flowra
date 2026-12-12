// Published historical survey values. Keep separate from Flowra observations and live status.
export const mbkResearch = {
  surveyYear: 2018,
  publicationYear: 2019,
  unit: "smp/jam/2 arah",
  source: "Jurnal Rekayasa Sipil dan Desain, Universitas Lampung",
  url: "https://journal.eng.unila.ac.id/index.php/jrsdd/article/download/1145/pdf/2280#page=8",
  rows: [
    { location: "Universitas Lampung", morning: 1023.7, midday: 914.2, evening: 1006.6 },
    { location: "Purnawirawan", morning: 2149.3, midday: 2100.18, evening: 2353.824 },
    { location: "Untung Suropati", morning: 1800.2, midday: 2073.8, evening: 2252.9 },
    { location: "Sekolah Darma Bangsa", morning: 1741.3, midday: 2215.2, evening: 2350.6 },
    { location: "KFC Coffee", morning: 1628.5, midday: 2070.4, evening: 2194.1 },
    { location: "Mall Boemi Kedaton", morning: 1858.1, midday: 2310.6, evening: 2477.9 },
  ],
} as const;

export const mbkFieldReport = {
  date: "1 October 2026",
  publisher: "Polresta Bandar Lampung",
  url: "https://tribratanews-restabandarlampung.lampung.polri.go.id/detail-post/atasi-macet-satlantas-polresta-bandar-lampung-uji-coba-tutup-2-u-turn-di-flyover-mbk",
} as const;
