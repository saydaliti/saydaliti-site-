# صيدليتي — الموقع التسويقي (saydaliti.site)

صفحة واحدة ثابتة: مميزات البرنامج بالصور، الباقات («كلّمنا للسعر»)، أسئلة شائعة، وفورم «اطلب تجربة».

- **الفورم** بيبعت لـ Edge Function `lead` (Supabase) → جدول `saydaliti_leads` → بيظهر في برنامج المطوّر تاب «المهتمين».
  لو الإرسال فشل، نفس البيانات بتتبعت واتساب على 01006986920.
- **مفيش تتبّع** (لا Analytics ولا كوكيز ولا خطوط من بره). CSP صارم: الشبكة لـ Supabase بس.
- **الشكل** من `web_brand/` (بينسخه `node scripts/sync_web_brand.cjs`)، وقواعد الفورم نسخة من
  `supabase/functions/_shared/leads.ts` في `src/lead-rules.ts` (نفس السكريبت) — متعدّلش النسخ، عدّل المصدر.
- **صورة المشاركة** `public/og.jpg`: `node scripts/make_site_og.cjs` بعد تعديل `og/og.html`.

## صور المميزات

حط صور شاشات البرنامج في `public/shots/` بالأسماء دي (PNG، حوالي 1600×1000، الشاشة الفاتحة):

| الملف | فين بتظهر |
|---|---|
| `sale.png` | شاشة البيع — في الهيرو (اللابتوب) وفي «فاتورة في ثواني» |
| `expiry.png` | مركز الصلاحية |
| `ai.png` | قراءة الروشتة / فاتورة الشراء |
| `delivery.png` | طلبات التوصيل |
| `branches.png` | الفروع / موبايل صاحب الصيدلية |
| `owner-phone.png` | الموبايل في الهيرو (موجودة) |

لو صورة ناقصة، الصفحة بتعرض إطار هادي مكانها بدل صورة مكسورة.

## تشغيل وبناء

```
npm ci
npm run dev     # معاينة
npm run build   # → dist/
```

النشر: ريبو `saydaliti/saydaliti-site` على GitHub Pages (`deploy/pages.yml` → `.github/workflows/pages.yml`).
