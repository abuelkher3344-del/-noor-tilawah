export interface TajweedRuleDef {
  code: string;
  name: string;
  shortName: string;
  color: string;
  description: string;
}

export const TAJWEED_RULES_MAP: Record<string, TajweedRuleDef> = {
  q: {
    code: 'q',
    name: 'قلقلة',
    shortName: 'قلقلة',
    color: '#0284C7',
    description: 'اضطراب المخرج عند النطق بالحرف ساكناً في حروف (قطب جد) حتى يُسمع له نبرة قوية.',
  },
  g: {
    code: 'g',
    name: 'غنة حركتان',
    shortName: 'غنة',
    color: '#15803D',
    description: 'صوت رخيم يخرج من الخيشوم بمقدار حركتين في النون والميم المشددتين.',
  },
  f: {
    code: 'f',
    name: 'إخفاء حقيقي',
    shortName: 'إخفاء',
    color: '#B45309',
    description: 'النطق بالنون الساكنة أو التنوين بصفة بين الإظهار والإدغام مع بقاء الغنة بمقدار حركتين.',
  },
  c: {
    code: 'c',
    name: 'إخفاء شفوي',
    shortName: 'إخفاء شفوي',
    color: '#C2410C',
    description: 'إخفاء الميم الساكنة عند ملاقاتها حرف الباء مع غنة لطيفة بمقدار حركتين.',
  },
  a: {
    code: 'a',
    name: 'إدغام بغنة',
    shortName: 'إدغام بغنة',
    color: '#7C3AED',
    description: 'إدخال النون الساكنة أو التنوين في حروف (ينمو) مع غنة بمقدار حركتين.',
  },
  u: {
    code: 'u',
    name: 'إدغام بلا غنة',
    shortName: 'إدغام بلا غنة',
    color: '#6D28D9',
    description: 'إدخال النون الساكنة أو التنوين إدخالاً كاملاً في اللام والراء دون غنة.',
  },
  w: {
    code: 'w',
    name: 'إدغام شفوي (مثلين)',
    shortName: 'إدغام شفوي',
    color: '#9333EA',
    description: 'إدغام الميم الساكنة في الميم المتحركة بعدها فتصيران ميماً مشددة مع غنة.',
  },
  i: {
    code: 'i',
    name: 'إقلاب',
    shortName: 'إقلاب',
    color: '#0D9488',
    description: 'قلب النون الساكنة أو التنوين ميماً مخفاة عند حرف الباء مع غنة حركتين.',
  },
  m: {
    code: 'm',
    name: 'مد لازم (6 حركات)',
    shortName: 'مد لازم',
    color: '#991B1B',
    description: 'مد الحرف ست حركات لزوماً لوجود سكون أصلي بعد حرف المد.',
  },
  o: {
    code: 'o',
    name: 'مد واجب / جائز (4-5 حركات)',
    shortName: 'مد واجب/جائز',
    color: '#DC2626',
    description: 'مد حرف المد بمقدار 4 أو 5 حركات لمجيء الهمزة بعده في نفس الكلمة أو بعدها.',
  },
  p: {
    code: 'p',
    name: 'مد عارض للسكون',
    shortName: 'مد عارض',
    color: '#E11D48',
    description: 'مد حرف المد بمقدار 2 أو 4 أو 6 حركات عند الوقف على الحرف الأخير.',
  },
  n: {
    code: 'n',
    name: 'مد طبيعي (حركتان)',
    shortName: 'مد طبيعي',
    color: '#BE123C',
    description: 'مد أصلي لا تقوم ذات الحرف إلا به ويُمد بمقدار حركتين.',
  },
  l: {
    code: 'l',
    name: 'لام شمسية مدغمة',
    shortName: 'لام شمسية',
    color: '#64748B',
    description: 'لام تُكتب ولا تُنطق وتُدغم في الحرف الشمسي المشدد بعدها.',
  },
  h: {
    code: 'h',
    name: 'همزة وصل',
    shortName: 'همزة وصل',
    color: '#78716C',
    description: 'تُنطق عند الابتداء بها وتسقط في درج الكلام ووصله.',
  },
  s: {
    code: 's',
    name: 'حرف صامت (لا يُنطق)',
    shortName: 'حرف صامت',
    color: '#9CA3AF',
    description: 'حرف مرسوم في الخط العثماني ولا يُنطق به حال الوصل أو الوقف.',
  },
};

export interface TajweedSegment {
  text: string;
  rule?: TajweedRuleDef;
}

/**
 * Parses AlQuran.cloud `quran-tajweed` markup like `[h:1[ٱ]للَّهِ [l[ل]رَّحْمَ[n[ـٰ]نِ`
 * into clean renderable segments with Tajweed rule definitions.
 */
export function parseTajweedText(raw: string): TajweedSegment[] {
  const segments: TajweedSegment[] = [];
  const regex = /\[([a-z])(?::\d+)?\[([^\]]*)\]/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      const plain = raw.slice(lastIdx, match.index).replace(/[\[\]]/g, '');
      if (plain) segments.push({text: plain});
    }
    const code = match[1];
    const content = match[2];
    const rule = TAJWEED_RULES_MAP[code];
    if (content) {
      segments.push({text: content, rule});
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < raw.length) {
    const tail = raw.slice(lastIdx).replace(/[\[\]]/g, '');
    if (tail) segments.push({text: tail});
  }

  return segments;
}

export function extractDistinctTajweedRules(raw: string): TajweedRuleDef[] {
  const seen = new Set<string>();
  const list: TajweedRuleDef[] = [];
  for (const seg of parseTajweedText(raw)) {
    if (seg.rule && !seen.has(seg.rule.code)) {
      seen.add(seg.rule.code);
      list.push(seg.rule);
    }
  }
  return list;
}

export const KEY_LEGEND_RULES: TajweedRuleDef[] = [
  TAJWEED_RULES_MAP.q,
  TAJWEED_RULES_MAP.g,
  TAJWEED_RULES_MAP.f,
  TAJWEED_RULES_MAP.a,
  TAJWEED_RULES_MAP.i,
  TAJWEED_RULES_MAP.o,
  TAJWEED_RULES_MAP.m,
  TAJWEED_RULES_MAP.l,
];
