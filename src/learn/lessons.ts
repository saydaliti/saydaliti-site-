// صيدليتي — فيديوهات الشرح بالترتيب (saydaliti.site/learn). One line per video: the file is public/learn/v/<id>.mp4,
// its first picture <id>.jpg. `id` never changes after publishing: the «شوفته» marks are kept under it.
export type Lesson = { id: string; title: string; text: string; seconds: number };
export type Group = { name: string; lessons: Lesson[] };

export const GROUPS: Group[] = [
  {
    name: "ابدأ هنا",
    lessons: [
      { id: "00-login", title: "أول دخول وحسابات الصيدلية", text: "تدخل أول مرة، وتغيّر الباسورد، وتجهّز حساب البيع", seconds: 105 },
      { id: "01-new-sale", title: "بيعة جديدة", text: "من أول الزبون ما يدخل لحد ما الفاتورة تتحفظ", seconds: 115 },
      { id: "02-shifts", title: "الخزانة والشيفتات", text: "تفتح الشيفت أول اليوم، وتقفله وتعرف الفرق", seconds: 73 },
      { id: "03-products", title: "الأصناف والمخزون", text: "تضيف صنف، وتعدّله، وتعمل جرد", seconds: 101 },
      { id: "04-purchases", title: "المشتريات والموردين", text: "تسجّل فاتورة الشركة، والمخزون يزيد لوحده", seconds: 78 },
      { id: "05-returns", title: "المرتجعات", text: "زبون رجّع دوا، أو انت بترجّع للشركة", seconds: 77 },
      { id: "06-sales", title: "فواتير المبيعات", text: "تلاقي أي فاتورة، وتطبعها أو ترجّع منها", seconds: 66 },
    ],
  },
  {
    name: "المخزون",
    lessons: [
      { id: "07-expiry", title: "الصلاحية والتشغيلات", text: "تعرف اللي قرب ينتهي، وترجّعه قبل ما تخسره", seconds: 66 },
      { id: "08-orders", title: "النواقص وأوامر الشراء", text: "البرنامج يقولك تطلب إيه، وكام، ومن مين", seconds: 62 },
      { id: "09-drug-index", title: "موسوعة الدواء", text: "أكتر من 27 ألف صنف بالسعر والبدائل", seconds: 77 },
    ],
  },
  {
    name: "العملاء والتوصيل",
    lessons: [
      { id: "10-customers", title: "العملاء وتذكير الأدوية", text: "ملف لكل عميل، ونقاطه، وتذكير بدواه", seconds: 90 },
      { id: "11-debts", title: "الآجل", text: "مين عليه فلوس، وكام، وإزاي تحصّلها", seconds: 57 },
      { id: "12-contracts", title: "التعاقدات والتأمين", text: "العميل يدفع نصيبه، والباقي مطالبة على الشركة", seconds: 74 },
      { id: "13-deliveries", title: "طلبات التوصيل", text: "من التليفون لحد ما الفلوس تدخل الدرج", seconds: 92 },
      { id: "14-prescriptions", title: "الروشتات الطبية", text: "روشتة كل عميل محفوظة في ملفه", seconds: 52 },
    ],
  },
  {
    name: "الحسابات والتقارير",
    lessons: [
      { id: "15-expenses", title: "المصروفات والمرتبات", text: "كل جنيه خرج من الصيدلية متسجّل", seconds: 79 },
      { id: "16-profit", title: "ميزان الأرباح", text: "كسبت كام فعلاً بعد كل المصاريف", seconds: 65 },
      { id: "17-reports", title: "الرئيسية والتقارير", text: "يومك وشهرك في شاشة واحدة", seconds: 63 },
      { id: "18-assistant", title: "مساعد الصيدلي", text: "اسأل عن صيدليتك وخد الرد بالأرقام", seconds: 51 },
    ],
  },
  {
    name: "الإدارة",
    lessons: [
      { id: "19-employees", title: "الموظفين والصلاحيات", text: "كل واحد يشوف شغله بس، وكل حركة باسم صاحبها", seconds: 83 },
      { id: "20-branches", title: "الفروع", text: "أكتر من صيدلية تحت إدارة واحدة", seconds: 45 },
      { id: "21-settings", title: "الإعدادات والنسخ الاحتياطي", text: "اسم صيدليتك على الفاتورة، وبياناتك في أمان", seconds: 80 },
    ],
  },
  {
    name: "أدوية الجدول",
    lessons: [
      { id: "22-controlled", title: "أدوية الجدول", text: "بيانات المريض والروشتة وقت البيع، وسجل للمدير", seconds: 104 },
    ],
  },
];

export const LESSONS: Lesson[] = GROUPS.flatMap((g) => g.lessons);

export const timeText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

/** What the browser kept: a JSON list of ids. Anything else (empty, broken, an id that no longer exists) is dropped. */
export function readSeen(raw: string | null): Set<string> {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    return new Set(Array.isArray(list) ? list.filter((x): x is string => LESSONS.some((l) => l.id === x)) : []);
  } catch {
    return new Set();
  }
}

/** The video to open on: the one in the address if it exists, otherwise the first one not seen yet. */
export function startLesson(hash: string, seen: Set<string>): Lesson {
  const id = hash.replace(/^#/, "");
  return LESSONS.find((l) => l.id === id) ?? LESSONS.find((l) => !seen.has(l.id)) ?? LESSONS[0];
}
