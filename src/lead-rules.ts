// صيدليتي — v1.31: طلب تجربة من الموقع التسويقي (pure rules, no Deno APIs — tested under Node).
// Used by the Edge Function `lead` (server) and copied into the site (site/src/lead-rules.ts) so the form checks
// the same way before sending.

export const LEAD_LIMITS = { name: 80, contact: 60, governorate: 40, branches: 20, note: 500 } as const;
/** per network address (hashed): this many requests in LEAD_WINDOW_MS */
export const LEAD_MAX_PER_IP = 5;
/** the same phone again inside this window is not stored twice */
export const LEAD_SAME_PHONE_MS = 24 * 60 * 60 * 1000;
export const LEAD_WINDOW_MS = 60 * 60 * 1000;
/** all sources together, per day: a flood stops here */
export const LEAD_MAX_PER_DAY = 300;
export const LEAD_ALLOWED_ORIGINS = ["https://saydaliti.site", "https://www.saydaliti.site", "https://dawa.saydaliti.site"];
/** where a request came from, kept in saydaliti_leads.source: «دليل الدواء» asks for a prescription-reading subscription */
export function leadSource(origin: string): "site" | "dawa_rx" {
  return origin === "https://dawa.saydaliti.site" ? "dawa_rx" : "site";
}

export const GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الدقهلية", "الشرقية", "الغربية", "المنوفية", "البحيرة", "كفر الشيخ",
  "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر",
  "أسوان", "البحر الأحمر", "الوادي الجديد", "مطروح", "شمال سيناء", "جنوب سيناء",
] as const;
export const BRANCH_CHOICES = ["فرع واحد", "2–3 فروع", "4 فروع أو أكتر"] as const;

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Egyptian mobile → "01XXXXXXXXX" (11 digits) or null. Arabic / Persian digits, spaces, dashes, +20 / 0020 / 20 ok. */
export function normalizeEgyptMobile(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 40) return null;
  let s = "";
  for (const ch of input) {
    const a = ARABIC_DIGITS.indexOf(ch);
    const p = PERSIAN_DIGITS.indexOf(ch);
    if (a >= 0) s += String(a);
    else if (p >= 0) s += String(p);
    else if (/[0-9]/.test(ch)) s += ch;
    else if (!/[\s\-+().\u200e\u200f]/.test(ch)) return null;
  }
  if (s.startsWith("0020")) s = "0" + s.slice(4);
  else if (s.startsWith("20") && s.length === 12) s = "0" + s.slice(2);
  else if (s.length === 10 && s.startsWith("1")) s = "0" + s;
  return /^01[0125][0-9]{8}$/.test(s) ? s : null;
}

/** trimmed, one line, no control characters / angle brackets, capped; empty → null */
export function cleanText(input: unknown, max: number): string | null {
  if (typeof input !== "string") return null;
  const s = input.normalize("NFC").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

export interface LeadInput {
  pharmacy_name: string;
  contact_name: string | null;
  phone: string;
  governorate: string | null;
  branches: string | null;
  note: string | null;
}

export type LeadCheck = { ok: true; lead: LeadInput } | { ok: false; field: string; error: string } | { ok: false; bot: true };

/** The form as sent → a clean row, or the first problem in Arabic. `website` is a hidden trap field: filled = bot. */
export function validateLead(body: unknown): LeadCheck {
  const b = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  if (typeof b.website === "string" && b.website.trim() !== "") return { ok: false, bot: true };
  const name = cleanText(b.pharmacyName, LEAD_LIMITS.name);
  if (!name || name.length < 2) return { ok: false, field: "pharmacyName", error: "اكتب اسم الصيدلية." };
  const phone = normalizeEgyptMobile(b.phone);
  if (!phone) return { ok: false, field: "phone", error: "رقم الموبايل لازم يكون مصري ومكوّن من 11 رقم، زي 01012345678." };
  const gov = cleanText(b.governorate, LEAD_LIMITS.governorate);
  const branches = cleanText(b.branches, LEAD_LIMITS.branches);
  return {
    ok: true,
    lead: {
      pharmacy_name: name,
      contact_name: cleanText(b.contactName, LEAD_LIMITS.contact),
      phone,
      governorate: gov && (GOVERNORATES as readonly string[]).includes(gov) ? gov : gov ? "أخرى" : null,
      branches: branches && (BRANCH_CHOICES as readonly string[]).includes(branches) ? branches : null,
      note: cleanText(b.note, LEAD_LIMITS.note),
    },
  };
}

/** wa.me link to the sales number with the request already written (used by the site and the developer app). */
export function whatsappLink(phoneE164Digits: string, text: string): string {
  return `https://wa.me/${phoneE164Digits}?text=${encodeURIComponent(text)}`;
}

/** "01012345678" → "201012345678" (wa.me wants the country code, no +). */
export function toWaDigits(egyptMobile: string): string {
  // any way the number is written (Arabic digits, +20, spaces) → 2 + 01XXXXXXXXX; not a mobile → "" (wa.me opens
  // the chat chooser instead of a wrong number)
  const n = normalizeEgyptMobile(egyptMobile);
  return n ? "2" + n : "";
}
