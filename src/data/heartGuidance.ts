export interface HeartMoodGuidance {
  id: string;
  label: string;
  title: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahText: string;
  reflection: string;
  actionTip: string;
}

export const HEART_MOOD_GUIDANCE: HeartMoodGuidance[] = [
  {
    id: 'peace',
    label: 'سكينة عند القلق',
    title: 'طمأنينة القلب بذكر الله',
    surahNumber: 13,
    surahName: 'الرعد',
    ayahNumber: 28,
    ayahText:
      'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    reflection:
      'القلق يتبدّد حين يستند القلب إلى ركنٍ شديد لا يزول؛ فذكر الله ليس كلمات تُردَّد فحسب، بل استحضارٌ لمعيته وحفظه وتدبيره اللطيف.',
    actionTip: 'خذ نفساً هادئاً وردّد «لا حول ولا قوة إلا بالله» مع استشعار التسليم.',
  },
  {
    id: 'relief',
    label: 'فرج عند الضيق',
    title: 'وعدٌ إلهي باليسر القريب',
    surahNumber: 94,
    surahName: 'الشرح',
    ayahNumber: 5,
    ayahText: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    reflection:
      'جاءت «مع» ولم تأتِ «بعد» لتطمئن أن الفرج يولد في قلب الشدة نفسها، وأن العسر الواحد لا يغلب يسرين متتابعين من ربٍّ كريم.',
    actionTip: 'تذكّر ضيقاً سابقاً فرّجه الله عنك، وأحسن الظن بتدبيره القادم.',
  },
  {
    id: 'rizq',
    label: 'بركة في الرزق',
    title: 'التقوى مفتاح المخارج والأرزاق',
    surahNumber: 65,
    surahName: 'الطلاق',
    ayahNumber: 3,
    ayahText:
      'وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ',
    reflection:
      'أبواب الرزق ليست محصورة فيما تراه عينك أو تحسبه خططك؛ فمن صدق في توكله كفاه الله وأتاه بالخير من طرقٍ لم تخطر بباله.',
    actionTip: 'ابدأ يومك بالاستغفار والأخذ بالأسباب مع يقينٍ تام بأن الرزق مقسوم.',
  },
  {
    id: 'gratitude',
    label: 'شكر وامتنان',
    title: 'الشكر قيد النعم وسبب الزيادة',
    surahNumber: 14,
    surahName: 'إبراهيم',
    ayahNumber: 7,
    ayahText: 'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    reflection:
      'الامتنان يحوّل القليل إلى بركة ويجلب للنفس رضاً عجيباً؛ وكل نعمة تشكر الله عليها بقلبك ولسانك وعملك يكتب الله لها النماء والدوام.',
    actionTip: 'استحضر الآن ثلاث نعمٍ تعيش فيها واحمد الله عليها بقلبٍ حاضر.',
  },
  {
    id: 'hope',
    label: 'توبة ورجاء',
    title: 'باب الرحمة مفتوح بلا انقطاع',
    surahNumber: 39,
    surahName: 'الزمر',
    ayahNumber: 53,
    ayahText:
      'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ',
    reflection:
      'مهما عظمت الزلات فإن عفو الله أعظم ورحمته أوسع؛ نداءٌ حنون ينسب العباد إلى الله تشريفاً وتطميناً لكل تائبٍ يرجو صفحةً جديدة.',
    actionTip: 'أقبل على الله بركعتين خفيفتين ودعاءٍ صادق، فالتوبة تجبّ ما قبلها.',
  },
  {
    id: 'family',
    label: 'طمأنينة للأسرة',
    title: 'دعاء قرة العين وصلاح الذرية',
    surahNumber: 25,
    surahName: 'الفرقان',
    ayahNumber: 74,
    ayahText:
      'وَالَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    reflection:
      'بيوت السكينة تُبنى بالدعاء والمودة قبل كل شيء؛ وفي هذه الآية أجمع طلبٍ لصلاح الأهل والأبناء واجتماعهم على الطاعة والمحبة.',
    actionTip: 'ادعُ لوالديك وأهلك الآن بهذه الآية المباركة في ظهر الغيب.',
  },
];

export interface QuickRecitationPick {
  id: string;
  title: string;
  subtitle: string;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
}

export const QUICK_RECITATION_PICKS: QuickRecitationPick[] = [
  {
    id: 'fatiha',
    title: 'سورة الفاتحة',
    subtitle: 'السبع المثاني وأم الكتاب',
    surahNumber: 1,
    ayahNumber: 1,
    surahName: 'الفاتحة',
  },
  {
    id: 'kursi',
    title: 'آية الكرسي',
    subtitle: 'أعظم آية في كتاب الله',
    surahNumber: 2,
    ayahNumber: 255,
    surahName: 'البقرة',
  },
  {
    id: 'baqarah-end',
    title: 'أواخر سورة البقرة',
    subtitle: 'من قرأهما في ليلة كفتاه',
    surahNumber: 2,
    ayahNumber: 285,
    surahName: 'البقرة',
  },
  {
    id: 'kahf',
    title: 'فواتح سورة الكهف',
    subtitle: 'نورٌ ما بين الجمعتين',
    surahNumber: 18,
    ayahNumber: 1,
    surahName: 'الكهف',
  },
  {
    id: 'yasin',
    title: 'سورة يس',
    subtitle: 'تلاوة مريحة وخاشعة',
    surahNumber: 36,
    ayahNumber: 1,
    surahName: 'يس',
  },
  {
    id: 'rahman',
    title: 'سورة الرحمن',
    subtitle: 'عروس القرآن الكريم',
    surahNumber: 55,
    ayahNumber: 1,
    surahName: 'الرحمن',
  },
  {
    id: 'mulk',
    title: 'سورة الملك',
    subtitle: 'المانعة المنجية قبل النوم',
    surahNumber: 67,
    ayahNumber: 1,
    surahName: 'الملك',
  },
  {
    id: 'ikhlas',
    title: 'سورة الإخلاص',
    subtitle: 'تعدل ثلث القرآن الكريم',
    surahNumber: 112,
    ayahNumber: 1,
    surahName: 'الإخلاص',
  },
];
