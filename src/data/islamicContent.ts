export interface CityOption {
  id: string;
  nameAr: string;
  countryAr: string;
  cityEn: string;
  countryEn: string;
  lat: number;
  lng: number;
  method: number;
}

export const ARAB_CITIES: CityOption[] = [
  {id: 'makkah', nameAr: 'مكة المكرمة', countryAr: 'السعودية', cityEn: 'Makkah', countryEn: 'Saudi Arabia', lat: 21.4225, lng: 39.8262, method: 4},
  {id: 'madinah', nameAr: 'المدينة المنورة', countryAr: 'السعودية', cityEn: 'Madinah', countryEn: 'Saudi Arabia', lat: 24.4672, lng: 39.6111, method: 4},
  {id: 'cairo', nameAr: 'القاهرة', countryAr: 'مصر', cityEn: 'Cairo', countryEn: 'Egypt', lat: 30.0444, lng: 31.2357, method: 5},
  {id: 'alexandria', nameAr: 'الإسكندرية', countryAr: 'مصر', cityEn: 'Alexandria', countryEn: 'Egypt', lat: 31.2001, lng: 29.9187, method: 5},
  {id: 'riyadh', nameAr: 'الرياض', countryAr: 'السعودية', cityEn: 'Riyadh', countryEn: 'Saudi Arabia', lat: 24.7136, lng: 46.6753, method: 4},
  {id: 'jeddah', nameAr: 'جدة', countryAr: 'السعودية', cityEn: 'Jeddah', countryEn: 'Saudi Arabia', lat: 21.4858, lng: 39.1925, method: 4},
  {id: 'dubai', nameAr: 'دبي', countryAr: 'الإمارات', cityEn: 'Dubai', countryEn: 'United Arab Emirates', lat: 25.2048, lng: 55.2708, method: 8},
  {id: 'kuwait', nameAr: 'الكويت', countryAr: 'الكويت', cityEn: 'Kuwait City', countryEn: 'Kuwait', lat: 29.3759, lng: 47.9774, method: 9},
  {id: 'doha', nameAr: 'الدوحة', countryAr: 'قطر', cityEn: 'Doha', countryEn: 'Qatar', lat: 25.2854, lng: 51.531, method: 10},
  {id: 'amman', nameAr: 'عمّان', countryAr: 'الأردن', cityEn: 'Amman', countryEn: 'Jordan', lat: 31.9454, lng: 35.9284, method: 3},
  {id: 'jerusalem', nameAr: 'القدس الشريف', countryAr: 'فلسطين', cityEn: 'Jerusalem', countryEn: 'Palestine', lat: 31.7683, lng: 35.2137, method: 3},
  {id: 'beirut', nameAr: 'بيروت', countryAr: 'لبنان', cityEn: 'Beirut', countryEn: 'Lebanon', lat: 33.8938, lng: 35.5018, method: 3},
  {id: 'damascus', nameAr: 'دمشق', countryAr: 'سوريا', cityEn: 'Damascus', countryEn: 'Syria', lat: 33.5138, lng: 36.2765, method: 3},
  {id: 'baghdad', nameAr: 'بغداد', countryAr: 'العراق', cityEn: 'Baghdad', countryEn: 'Iraq', lat: 33.3152, lng: 44.3661, method: 3},
  {id: 'rabat', nameAr: 'الرباط', countryAr: 'المغرب', cityEn: 'Rabat', countryEn: 'Morocco', lat: 34.0209, lng: -6.8416, method: 3},
  {id: 'algiers', nameAr: 'الجزائر', countryAr: 'الجزائر', cityEn: 'Algiers', countryEn: 'Algeria', lat: 36.7538, lng: 3.0588, method: 3},
  {id: 'tunis', nameAr: 'تونس', countryAr: 'تونس', cityEn: 'Tunis', countryEn: 'Tunisia', lat: 36.8065, lng: 10.1815, method: 3},
  {id: 'istanbul', nameAr: 'إسطنبول', countryAr: 'تركيا', cityEn: 'Istanbul', countryEn: 'Turkey', lat: 41.0082, lng: 28.9784, method: 13},
];

export const CALCULATION_METHODS = [
  {id: 4, name: 'تقويم أم القرى (مكة المكرمة)'},
  {id: 5, name: 'الهيئة المصرية العامة للمساحة'},
  {id: 3, name: 'رابطة العالم الإسلامي'},
  {id: 8, name: 'منطقة الخليج والإمارات'},
  {id: 9, name: 'الكويت'},
  {id: 13, name: 'رئاسة الشؤون الدينية التركية'},
];

export function calculateQiblaBearing(lat: number, lng: number): number {
  const kaabaLat = (21.422487 * Math.PI) / 180;
  const kaabaLng = (39.826206 * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const lambda = (lng * Math.PI) / 180;
  const y = Math.sin(kaabaLng - lambda);
  const x =
    Math.cos(phi) * Math.tan(kaabaLat) -
    Math.sin(phi) * Math.cos(kaabaLng - lambda);
  let bearing = (Math.atan2(y, x) * 180) / Math.PI;
  bearing = (bearing + 360) % 360;
  return Math.round(bearing);
}

export interface TajweedLesson {
  id: string;
  category: 'نون وميم' | 'المدود' | 'القلقلة والصفات' | 'اللامات';
  title: string;
  color: string;
  letters: string;
  rule: string;
  howToRead: string;
  exampleText: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
}

export const TAJWEED_LESSONS: TajweedLesson[] = [
  {
    id: 'izhar',
    category: 'نون وميم',
    title: 'الإظهار الحلقي',
    color: '#0F5132',
    letters: 'ء هـ ع ح غ خ',
    rule: 'إخراج النون الساكنة أو التنوين من مخرجها بوضوح تام دون غنة زائدة إذا أتى بعدها أحد حروف الحلق الستة.',
    howToRead: 'انطق النون واضحة ظاهرة دون سكت أو تشديد ثم انتقل لحرف الحلق.',
    exampleText: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ',
    surahNumber: 1,
    surahName: 'الفاتحة',
    ayahNumber: 7,
  },
  {
    id: 'idgham-ghunnah',
    category: 'نون وميم',
    title: 'الإدغام بغنة',
    color: '#7C3AED',
    letters: 'ي ن م و (ينمو)',
    rule: 'إدخال النون الساكنة أو التنوين في أحد حروف (ينمو) بحيث يصيران حرفاً واحداً مشدداً مع غنة بمقدار حركتين.',
    howToRead: 'أدمج النون في الحرف التالي مع إخراج صوت الغنة من الخيشوم بمقدار حركتين.',
    exampleText: 'فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُۥ',
    surahNumber: 99,
    surahName: 'الزلزلة',
    ayahNumber: 7,
  },
  {
    id: 'idgham-no-ghunnah',
    category: 'نون وميم',
    title: 'الإدغام بغير غنة',
    color: '#6D28D9',
    letters: 'ل ر',
    rule: 'إدغام النون الساكنة أو التنوين إدغاماً كاملاً في اللام أو الراء دون بقاء أثر للغنة.',
    howToRead: 'تختفي النون تماماً وتُنطق اللام أو الراء مشددة صافية.',
    exampleText: 'هُدًى لِّلْمُتَّقِينَ',
    surahNumber: 2,
    surahName: 'البقرة',
    ayahNumber: 2,
  },
  {
    id: 'iqlab',
    category: 'نون وميم',
    title: 'الإقلاب',
    color: '#0D9488',
    letters: 'ب',
    rule: 'قلب النون الساكنة أو التنوين ميماً مخفاة عند ملاقاتها حرف الباء مع غنة بمقدار حركتين.',
    howToRead: 'أطبق الشفتين برفق دون كزّ عند قلب النون ميماً مع غنة خيشومية لطيفة.',
    exampleText: 'وَٱللَّهُ سَمِيعٌۢ بَصِيرٌ',
    surahNumber: 22,
    surahName: 'الحج',
    ayahNumber: 75,
  },
  {
    id: 'ikhfa',
    category: 'نون وميم',
    title: 'الإخفاء الحقيقي',
    color: '#B45309',
    letters: 'ص ذ ث ك ج ش ق س د ط ز ف ت ض ظ',
    rule: 'النطق بالنون الساكنة أو التنوين بحالة وسط بين الإظهار والإدغام مع غنة بمقدار حركتين، وتفخم الغنة قبل حروف الاستعلاء.',
    howToRead: 'هيّئ لسانك عند مخرج الحرف التالي للنون مع غنة حركتين.',
    exampleText: 'وَمَآ أُنزِلَ مِن قَبْلِكَ',
    surahNumber: 2,
    surahName: 'البقرة',
    ayahNumber: 4,
  },
  {
    id: 'qalqalah',
    category: 'القلقلة والصفات',
    title: 'أحكام القلقلة',
    color: '#0284C7',
    letters: 'ق ط ب ج د (قطب جد)',
    rule: 'اهتزاز الصوت عند النطق بأحد حروف (قطب جد) إذا كان ساكناً، وتكون صغرى وسط الكلمة وكبرى عند الوقف.',
    howToRead: 'افصل عضوي النطق بتباعد سريع دون ميل لأي حركة (فتحة أو كسرة أو ضمة).',
    exampleText: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
    surahNumber: 112,
    surahName: 'الإخلاص',
    ayahNumber: 1,
  },
  {
    id: 'ghunnah',
    category: 'القلقلة والصفات',
    title: 'النون والميم المشددتان',
    color: '#15803D',
    letters: 'نّ مّ',
    rule: 'يجب إظهار الغنة الأكمل بمقدار حركتين في كل نون أو ميم مشددة وصلاً ووقفاً.',
    howToRead: 'أطِل زمن الغنة من الأنف بمقدار حركتين بوضوح وهدوء.',
    exampleText: 'عَمَّ يَتَسَآءَلُونَ',
    surahNumber: 78,
    surahName: 'النبأ',
    ayahNumber: 1,
  },
  {
    id: 'madd-wajib',
    category: 'المدود',
    title: 'المد الواجب المتصل والمنفصل',
    color: '#DC2626',
    letters: 'ا و ي + ء',
    rule: 'يُمد حرف المد 4 أو 5 حركات إذا جاءت بعده همزة في الكلمة نفسها (متصل)، أو 4 حركات في المنفصل عند حفص.',
    howToRead: 'حافظ على تساوي أزمنة المدود في تلاوتك بوقار واتزان.',
    exampleText: 'إِذَا جَآءَ نَصْرُ ٱللَّهِ وَٱلْفَتْحُ',
    surahNumber: 110,
    surahName: 'النصر',
    ayahNumber: 1,
  },
  {
    id: 'madd-lazim',
    category: 'المدود',
    title: 'المد اللازم (6 حركات)',
    color: '#991B1B',
    letters: 'حرف مد + سكون أصلي أو شدة',
    rule: 'أقوى أنواع المدود ويُمد ست حركات لزوماً مثل «وَلَا ٱلضَّآلِّينَ» وفواتح بعض السور.',
    howToRead: 'مُد الصوت ست حركات كاملة قبل النطق بالحرف المشدد.',
    exampleText: 'غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
    surahNumber: 1,
    surahName: 'الفاتحة',
    ayahNumber: 7,
  },
  {
    id: 'lam-shamsiyah',
    category: 'اللامات',
    title: 'اللام الشمسية والقمرية',
    color: '#475569',
    letters: 'القمرية: ابغ حجك وخف عقيمه · الشمسية: بقية الحروف',
    rule: 'تُظهر لام التعريف قبل الحروف القمرية، وتُدغم تماماً في الحرف المشدد بعدها في الحروف الشمسية.',
    howToRead: 'في «ٱلرَّحْمَٰنِ» تتجاوز اللام وتشدد الراء، وفي «ٱلْحَمْدُ» تُظهر اللام الساكنة.',
    exampleText: 'وَٱلشَّمْسِ وَضُحَىٰهَا',
    surahNumber: 91,
    surahName: 'الشمس',
    ayahNumber: 1,
  },
];

export interface FiqhAyahHighlight {
  id: string;
  topic: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  summary: string;
}

export const FIQH_AHKAM_VERSES: FiqhAyahHighlight[] = [
  {
    id: 'ahkam-birr',
    topic: 'الحقوق العشرة وبر الوالدين والإحسان',
    surahNumber: 4,
    surahName: 'النساء',
    ayahNumber: 36,
    summary: 'آية جامعة للتوحيد وبر الوالدين وصلة الرحم والإحسان لليتيم والمسكين والجار.',
  },
  {
    id: 'ahkam-amanat',
    topic: 'أداء الأمانات والحكم بالعدل',
    surahNumber: 4,
    surahName: 'النساء',
    ayahNumber: 58,
    summary: 'أصل أصيل في القضاء والولاية بوجوب رد الأمانات لأهلها والحكم بالإنصاف بين الناس.',
  },
  {
    id: 'ahkam-mawarith',
    topic: 'أحكام المواريث والفرائض',
    surahNumber: 4,
    surahName: 'النساء',
    ayahNumber: 11,
    summary: 'التقسيم التشريعي المحكم لأنصبة الأولاد والوالدين بعد سداد الوصية والدين.',
  },
  {
    id: 'ahkam-dayn',
    topic: 'آية الدَّين وتوثيق العقود (أطول آية)',
    surahNumber: 2,
    surahName: 'البقرة',
    ayahNumber: 282,
    summary: 'التشريع القرآني الدقيق لتوثيق الديون والكتابة والإشهاد حفظاً للحقوق المالية.',
  },
  {
    id: 'ahkam-wudu',
    topic: 'أحكام الطهارة والوضوء والتيمم',
    surahNumber: 5,
    surahName: 'المائدة',
    ayahNumber: 6,
    summary: 'بيان فرائض الوضوء الأربعة وأحكام الغسل والتيمم عند فقد الماء أو المرض.',
  },
  {
    id: 'ahkam-sawm',
    topic: 'أحكام الصيام ويسر الشريعة',
    surahNumber: 2,
    surahName: 'البقرة',
    ayahNumber: 185,
    summary: 'فضل شهر رمضان ورخصة الفطر للمريض والمسافر وقاعدة «يريد الله بكم اليسر».',
  },
];

export type AzkarCategory = 'morning' | 'evening' | 'after-prayer' | 'sleep' | 'quran-duas';

export interface ZikrItem {
  id: string;
  category: AzkarCategory;
  text: string;
  benefit: string;
  count: number;
}

export const AZKAR_CATEGORIES: Array<{id: AzkarCategory; label: string}> = [
  {id: 'morning', label: 'أذكار الصباح'},
  {id: 'evening', label: 'أذكار المساء'},
  {id: 'after-prayer', label: 'بعد الصلاة'},
  {id: 'sleep', label: 'أذكار النوم'},
  {id: 'quran-duas', label: 'أدعية قرآنية'},
];

export const AZKAR_LIST: ZikrItem[] = [
  {
    id: 'm1',
    category: 'morning',
    text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ.',
    benefit: 'من قالها حين يصبح أجير من الجن حتى يمسي (آية الكرسي).',
    count: 1,
  },
  {
    id: 'm2',
    category: 'morning',
    text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ.',
    benefit: 'استفتاح اليوم بالتوحيد وطلب الخير والبركة.',
    count: 1,
  },
  {
    id: 'm3',
    category: 'morning',
    text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
    benefit: 'سيد الاستغفار — رواه البخاري.',
    count: 1,
  },
  {
    id: 'm4',
    category: 'morning',
    text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.',
    benefit: 'حفظ بإذن الله من كل ضرر طوال اليوم.',
    count: 3,
  },
  {
    id: 'm5',
    category: 'morning',
    text: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا.',
    benefit: 'كان حقاً على الله أن يرضيه يوم القيامة.',
    count: 3,
  },
  {
    id: 'm6',
    category: 'morning',
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.',
    benefit: 'حُطّت خطاياه وإن كانت مثل زبد البحر.',
    count: 100,
  },
  {
    id: 'e1',
    category: 'evening',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا.',
    benefit: 'ذكر المساء الجامع للخير والطمأنينة.',
    count: 1,
  },
  {
    id: 'e2',
    category: 'evening',
    text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
    benefit: 'حصن عظيم عند دخول المساء.',
    count: 3,
  },
  {
    id: 'e3',
    category: 'evening',
    text: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
    benefit: 'كفاه الله ما أهمّه من أمر الدنيا والآخرة.',
    count: 7,
  },
  {
    id: 'e4',
    category: 'evening',
    text: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ.',
    benefit: 'توكّل وتسليم كامل لله عز وجل.',
    count: 1,
  },
  {
    id: 'p1',
    category: 'after-prayer',
    text: 'أَسْتَغْفِرُ اللَّهَ (ثلاثاً) .. اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.',
    benefit: 'أول ما يقال عقب السلام من الفريضة.',
    count: 1,
  },
  {
    id: 'p2',
    category: 'after-prayer',
    text: 'سُبْحَانَ اللَّهِ (33) · الْحَمْدُ لِلَّهِ (33) · اللَّهُ أَكْبَرُ (33).',
    benefit: 'التسبيح والتحميد والتكبير دبر كل صلاة مكتوبة.',
    count: 33,
  },
  {
    id: 'p3',
    category: 'after-prayer',
    text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ.',
    benefit: 'وصية النبي صلى الله عليه وسلم لمعاذ رضي الله عنه.',
    count: 1,
  },
  {
    id: 's1',
    category: 'sleep',
    text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.',
    benefit: 'ذكر النوم المبارك.',
    count: 1,
  },
  {
    id: 's2',
    category: 'sleep',
    text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.',
    benefit: 'سكينة وأمان عند النوم.',
    count: 1,
  },
  {
    id: 's3',
    category: 'sleep',
    text: 'قراءة أواخر سورة البقرة (الآيتان 285-286): «آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ...».',
    benefit: 'من قرأهما في ليلة كفتاه.',
    count: 1,
  },
  {
    id: 'q1',
    category: 'quran-duas',
    text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.',
    benefit: 'سورة البقرة · الآية ٢٠١ — أجمع أدعية القرآن.',
    count: 1,
  },
  {
    id: 'q2',
    category: 'quran-duas',
    text: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ.',
    benefit: 'سورة آل عمران · الآية ٨ — دعاء الثبات على الهداية.',
    count: 1,
  },
  {
    id: 'q3',
    category: 'quran-duas',
    text: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي.',
    benefit: 'سورة طه · الآيات ٢٥-٢٨ — دعاء التيسير وانشراح الصدر.',
    count: 1,
  },
  {
    id: 'q4',
    category: 'quran-duas',
    text: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا.',
    benefit: 'سورة الفرقان · الآية ٧٤ — دعاء صلاح الأهل والذرية.',
    count: 1,
  },
];

export const TASBIH_PRESETS = [
  {id: 'subhan', text: 'سُبْحَانَ اللَّهِ', target: 33},
  {id: 'hamd', text: 'الْحَمْدُ لِلَّهِ', target: 33},
  {id: 'akbar', text: 'اللَّهُ أَكْبَرُ', target: 33},
  {id: 'tahlil', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', target: 100},
  {id: 'istighfar', text: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ', target: 100},
  {id: 'salawat', text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', target: 100},
  {id: 'hawqalah', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', target: 33},
];

export interface JuzMeta {
  juz: number;
  name: string;
  startSurah: number;
  startSurahName: string;
  startAyah: number;
}

export const THIRTY_JUZ: JuzMeta[] = [
  {juz: 1, name: 'الجزء الأول', startSurah: 1, startSurahName: 'الفاتحة', startAyah: 1},
  {juz: 2, name: 'الجزء الثاني', startSurah: 2, startSurahName: 'البقرة', startAyah: 142},
  {juz: 3, name: 'الجزء الثالث', startSurah: 2, startSurahName: 'البقرة', startAyah: 253},
  {juz: 4, name: 'الجزء الرابع', startSurah: 3, startSurahName: 'آل عمران', startAyah: 93},
  {juz: 5, name: 'الجزء الخامس', startSurah: 4, startSurahName: 'النساء', startAyah: 24},
  {juz: 6, name: 'الجزء السادس', startSurah: 4, startSurahName: 'النساء', startAyah: 148},
  {juz: 7, name: 'الجزء السابع', startSurah: 5, startSurahName: 'المائدة', startAyah: 82},
  {juz: 8, name: 'الجزء الثامن', startSurah: 6, startSurahName: 'الأنعام', startAyah: 111},
  {juz: 9, name: 'الجزء التاسع', startSurah: 7, startSurahName: 'الأعراف', startAyah: 88},
  {juz: 10, name: 'الجزء العاشر', startSurah: 8, startSurahName: 'الأنفال', startAyah: 41},
  {juz: 11, name: 'الجزء الحادي عشر', startSurah: 9, startSurahName: 'التوبة', startAyah: 93},
  {juz: 12, name: 'الجزء الثاني عشر', startSurah: 11, startSurahName: 'هود', startAyah: 6},
  {juz: 13, name: 'الجزء الثالث عشر', startSurah: 12, startSurahName: 'يوسف', startAyah: 53},
  {juz: 14, name: 'الجزء الرابع عشر', startSurah: 15, startSurahName: 'الحجر', startAyah: 1},
  {juz: 15, name: 'الجزء الخامس عشر', startSurah: 17, startSurahName: 'الإسراء', startAyah: 1},
  {juz: 16, name: 'الجزء السادس عشر', startSurah: 18, startSurahName: 'الكهف', startAyah: 75},
  {juz: 17, name: 'الجزء السابع عشر', startSurah: 21, startSurahName: 'الأنبياء', startAyah: 1},
  {juz: 18, name: 'الجزء الثامن عشر', startSurah: 23, startSurahName: 'المؤمنون', startAyah: 1},
  {juz: 19, name: 'الجزء التاسع عشر', startSurah: 25, startSurahName: 'الفرقان', startAyah: 21},
  {juz: 20, name: 'الجزء العشرون', startSurah: 27, startSurahName: 'النمل', startAyah: 56},
  {juz: 21, name: 'الجزء الحادي والعشرون', startSurah: 29, startSurahName: 'العنكبوت', startAyah: 46},
  {juz: 22, name: 'الجزء الثاني والعشرون', startSurah: 33, startSurahName: 'الأحزاب', startAyah: 31},
  {juz: 23, name: 'الجزء الثالث والعشرون', startSurah: 36, startSurahName: 'يس', startAyah: 28},
  {juz: 24, name: 'الجزء الرابع والعشرون', startSurah: 39, startSurahName: 'الزمر', startAyah: 32},
  {juz: 25, name: 'الجزء الخامس والعشرون', startSurah: 41, startSurahName: 'فصلت', startAyah: 47},
  {juz: 26, name: 'الجزء السادس والعشرون', startSurah: 46, startSurahName: 'الأحقاف', startAyah: 1},
  {juz: 27, name: 'الجزء السابع والعشرون', startSurah: 51, startSurahName: 'الذاريات', startAyah: 31},
  {juz: 28, name: 'الجزء الثامن والعشرون', startSurah: 58, startSurahName: 'المجادلة', startAyah: 1},
  {juz: 29, name: 'الجزء التاسع والعشرون', startSurah: 67, startSurahName: 'الملك', startAyah: 1},
  {juz: 30, name: 'الجزء الثلاثون (عمّ)', startSurah: 78, startSurahName: 'النبأ', startAyah: 1},
];

export const ASMA_ALLAH_AL_HUSNA: Array<{name: string; meaning: string}> = [
  {name: 'الله', meaning: 'الجامع لصفات الكمال والألوهية والعبودية'},
  {name: 'الرحمن', meaning: 'ذو الرحمة الواسعة التي شملت جميع الخلائق'},
  {name: 'الرحيم', meaning: 'الذي يخص عباده المؤمنين برحمته ولطفه'},
  {name: 'الملك', meaning: 'المتصرف في ملكوت السماوات والأرض'},
  {name: 'القدوس', meaning: 'المنزه عن كل نقص وعيب'},
  {name: 'السلام', meaning: 'السالم من كل نقص وواهب السلام والأمان'},
  {name: 'المؤمن', meaning: 'المصدق لرسله ومانح الأمن لعباده'},
  {name: 'المهيمن', meaning: 'الرقيب الحافظ الشاهد على كل شيء'},
  {name: 'العزيز', meaning: 'القوي الغالب الذي لا يُقهر'},
  {name: 'الجبار', meaning: 'العلي الأعلى جابر القلوب المنكسرة'},
  {name: 'المتكبر', meaning: 'المتعالي عن صفات المخلوقين'},
  {name: 'الخالق', meaning: 'المبدع للأشياء على غير مثال سابق'},
  {name: 'البارئ', meaning: 'مُوجد الخلق ومصوّرهم في أحسن تقويم'},
  {name: 'المصور', meaning: 'الذي أعطى كل مخلوق صورته الخاصة'},
  {name: 'الغفار', meaning: 'كثير المغفرة والستر لذنوب عباده'},
  {name: 'القهار', meaning: 'الذي خضعت له جميع المخلوقات'},
  {name: 'الوهاب', meaning: 'كثير العطاء والهبات بغير عوض'},
  {name: 'الرزاق', meaning: 'المتكفل بأرزاق جميع المخلوقات'},
  {name: 'الفتاح', meaning: 'الذي يفتح أبواب الرحمة والرزق والنصر'},
  {name: 'العليم', meaning: 'الذي أحاط علمه بالظاهر والباطن'},
  {name: 'السميع', meaning: 'الذي يسمع كل الأصوات والنجوى'},
  {name: 'البصير', meaning: 'المطلع على كل شيء في السماوات والأرض'},
  {name: 'اللطيف', meaning: 'الرفيق بعباده المحسن إليهم من حيث لا يحتسبون'},
  {name: 'الخبير', meaning: 'العالم ببواطن الأمور ودقائقها'},
  {name: 'الحليم', meaning: 'الذي لا يعاجل عباده بالعقوبة مع قدرته'},
  {name: 'العظيم', meaning: 'ذو العظمة والجلال في ذاته وصفاته'},
  {name: 'الغفور', meaning: 'الساتر للذنوب المتجاوز عن الخطايا'},
  {name: 'الشكور', meaning: 'الذي يضاعف الأجر على القليل من العمل'},
  {name: 'الحفيظ', meaning: 'الحافظ لعباده وخلقه من كل سوء'},
  {name: 'الكريم', meaning: 'واسع الجود والكرم والعطاء'},
  {name: 'المجيب', meaning: 'الذي يجيب دعوة الداعي إذا دعاه'},
  {name: 'الواسع', meaning: 'واسع الرحمة والفضل والعلم والغنى'},
  {name: 'الحكيم', meaning: 'الذي يضع كل شيء في موضعه بحكمة'},
  {name: 'الودود', meaning: 'المحب لعباده الصالحين والمحبوب في قلوبهم'},
  {name: 'الوكيل', meaning: 'المتكفل بأمور من توكل عليه وفوض أمره إليه'},
  {name: 'الولي', meaning: 'الناصر والمعين والمحب لعباده المؤمنين'},
  {name: 'الحميد', meaning: 'المحمود على كل حال في السراء والضراء'},
  {name: 'الحي', meaning: 'الدائم الباقي الذي لا يموت'},
  {name: 'القيوم', meaning: 'القائم بنفسه المقيم لغيره'},
  {name: 'التواب', meaning: 'الذي يوفق للتوبة ويقبلها من التائبين'},
  {name: 'العفو', meaning: 'الذي يمحو السيئات ويتجاوز عن الذنوب'},
  {name: 'الرؤوف', meaning: 'شديد الرأفة والرحمة بعباده'},
  {name: 'النور', meaning: 'الهادي بنوره من يشاء إلى الصراط المستقيم'},
  {name: 'الهادي', meaning: 'الذي يهدي القلوب إلى الحق والخير'},
  {name: 'البديع', meaning: 'مبدع السماوات والأرض في غاية الإتقان'},
  {name: 'الصبور', meaning: 'الذي يمهل ولا يهمل بحكمته الواسعة'},
];
