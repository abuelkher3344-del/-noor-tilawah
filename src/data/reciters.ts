export interface Reciter {
  id: string;
  folder: string;
  name: string;
  shortName: string;
  country: string;
  style: string;
  paceFactor: number;
  monogram: string;
}

export const RECITERS: Reciter[] = [
  {
    id: 'alafasy',
    folder: 'Alafasy_128kbps',
    name: 'الشيخ مشاري راشد العفاسي',
    shortName: 'مشاري العفاسي',
    country: 'الكويت',
    style: 'عذب وخاشع',
    paceFactor: 1.0,
    monogram: 'م ع',
  },
  {
    id: 'abdulbasit',
    folder: 'Abdul_Basit_Murattal_192kbps',
    name: 'الشيخ عبد الباسط عبد الصمد',
    shortName: 'عبد الباسط',
    country: 'مصر',
    style: 'مرتل متقن ومهيب',
    paceFactor: 1.18,
    monogram: 'ع ب',
  },
  {
    id: 'husary',
    folder: 'Husary_128kbps',
    name: 'الشيخ محمود خليل الحصري',
    shortName: 'محمود الحصري',
    country: 'مصر',
    style: 'إتقان التجويد والوقار',
    paceFactor: 1.24,
    monogram: 'م ح',
  },
  {
    id: 'minshawy',
    folder: 'Minshawy_Murattal_128kbps',
    name: 'الشيخ محمد صديق المنشاوي',
    shortName: 'محمد المنشاوي',
    country: 'مصر',
    style: 'صوت خاشع مؤثر',
    paceFactor: 1.2,
    monogram: 'م م',
  },
  {
    id: 'maher',
    folder: 'MaherAlMuaiqly128kbps',
    name: 'الشيخ ماهر المعيقلي',
    shortName: 'ماهر المعيقلي',
    country: 'السعودية',
    style: 'إمام المسجد الحرام',
    paceFactor: 0.94,
    monogram: 'م ق',
  },
  {
    id: 'sudais',
    folder: 'Abdurrahmaan_As-Sudais_192kbps',
    name: 'الشيخ عبد الرحمن السديس',
    shortName: 'عبد الرحمن السديس',
    country: 'السعودية',
    style: 'تلاوة مكيّة رصينة',
    paceFactor: 0.92,
    monogram: 'ع س',
  },
  {
    id: 'shuraym',
    folder: 'Saood_ash-Shuraym_128kbps',
    name: 'الشيخ سعود الشريم',
    shortName: 'سعود الشريم',
    country: 'السعودية',
    style: 'صفاء ووضوح الحروف',
    paceFactor: 0.9,
    monogram: 'س ش',
  },
  {
    id: 'dussary',
    folder: 'Yasser_Ad-Dussary_128kbps',
    name: 'الشيخ ياسر الدوسري',
    shortName: 'ياسر الدوسري',
    country: 'السعودية',
    style: 'نبرة شجية ملامسة للقلب',
    paceFactor: 1.06,
    monogram: 'ي د',
  },
  {
    id: 'qatami',
    folder: 'Nasser_Alqatami_128kbps',
    name: 'الشيخ ناصر القطامي',
    shortName: 'ناصر القطامي',
    country: 'السعودية',
    style: 'سكينة وعمق روحاني',
    paceFactor: 1.1,
    monogram: 'ن ق',
  },
  {
    id: 'ghamadi',
    folder: 'Ghamadi_40kbps',
    name: 'الشيخ سعد الغامدي',
    shortName: 'سعد الغامدي',
    country: 'السعودية',
    style: 'تلاوة ندية صافية',
    paceFactor: 1.02,
    monogram: 'س غ',
  },
  {
    id: 'ajamy',
    folder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
    name: 'الشيخ أحمد بن علي العجمي',
    shortName: 'أحمد العجمي',
    country: 'السعودية',
    style: 'قوة الأداء والخشوع',
    paceFactor: 1.04,
    monogram: 'أ ع',
  },
  {
    id: 'shaatree',
    folder: 'Abu_Bakr_Ash-Shaatree_128kbps',
    name: 'الشيخ أبو بكر الشاطري',
    shortName: 'أبو بكر الشاطري',
    country: 'السعودية',
    style: 'أداء هادئ مريح للنفس',
    paceFactor: 1.08,
    monogram: 'أ ش',
  },
  {
    id: 'rifai',
    folder: 'Hani_Rifai_192kbps',
    name: 'الشيخ هاني الرفاعي',
    shortName: 'هاني الرفاعي',
    country: 'السعودية',
    style: 'ترتيل دافئ متأمل',
    paceFactor: 1.14,
    monogram: 'ه ر',
  },
  {
    id: 'alijaber',
    folder: 'Ali_Jaber_64kbps',
    name: 'الشيخ علي جابر',
    shortName: 'علي جابر',
    country: 'السعودية',
    style: 'تلاوة حجازية خالدة',
    paceFactor: 1.08,
    monogram: 'ع ج',
  },
  {
    id: 'ayyoub',
    folder: 'Muhammad_Ayyoub_128kbps',
    name: 'الشيخ محمد أيوب',
    shortName: 'محمد أيوب',
    country: 'السعودية',
    style: 'إمام المسجد النبوي',
    paceFactor: 1.12,
    monogram: 'م أ',
  },
  {
    id: 'fares',
    folder: 'Fares_Abbad_64kbps',
    name: 'الشيخ فارس عباد',
    shortName: 'فارس عباد',
    country: 'اليمن',
    style: 'صوت ندي خاشع',
    paceFactor: 1.04,
    monogram: 'ف ع',
  },
  {
    id: 'jibreel',
    folder: 'Muhammad_Jibreel_128kbps',
    name: 'الشيخ محمد جبريل',
    shortName: 'محمد جبريل',
    country: 'مصر',
    style: 'أداء مؤثر وقوي',
    paceFactor: 1.15,
    monogram: 'م ج',
  },
  {
    id: 'hudhaify',
    folder: 'Hudhaify_128kbps',
    name: 'الشيخ علي بن عبد الرحمن الحذيفي',
    shortName: 'علي الحذيفي',
    country: 'السعودية',
    style: 'إمام المسجد النبوي · إتقان التجويد',
    paceFactor: 1.2,
    monogram: 'ع ح',
  },
];

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export function getAudioUrl(reciterFolder: string, surah: number, ayah: number): string {
  const fileCode = `${pad3(surah)}${pad3(ayah)}.mp3`;
  return `https://everyayah.com/data/${encodeURIComponent(reciterFolder)}/${fileCode}`;
}
