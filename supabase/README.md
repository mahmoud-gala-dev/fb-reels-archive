# Supabase لأرشيف الريلز

## اللي محتاج منك (قيمتين بس، مش أسرار)
1. **Project URL** — شكله `https://xxxxxxxx.supabase.co`
2. **anon public key** — المفتاح العام (اللي مكتوب عليه anon). ده مش سر، وحمايته الحقيقية هي RLS.

حطهم في مكان واحد من الاتنين:
- **الأسهل:** من داخل التطبيق → الإعدادات → «سحابة (Supabase)» → الصق الاتنين واضغط «حفظ».
- **أو في الملف:** `supabase.config.js` في جذر الريبو:
  ```js
  window.FRA_SUPABASE_CONFIG = { url: 'https://xxxx.supabase.co', anonKey: 'eyJ...' };
  ```
لو الملف فاضي، التطبيق بيفضل شغال على localStorage زي دلوقتي بالظبط.

## خطوات القاعدة (مرة واحدة)
من Supabase Dashboard → SQL Editor، شغّل الملفين بالترتيب:
1. `migrations/0001_init.sql` — الجداول والفهارس والـtriggers.
2. `migrations/0002_rls.sql` — RLS على كل جدول، وكل سياسة على `user_id = auth.uid()`.

الاتنين آمنين للتشغيل أكتر من مرة (create if not exists / drop policy if exists).

## المستخدم الواحد
الحساب بيتعمل مرة واحدة من Dashboard → Authentication → Users → Add user (بإيميل وكلمة سر).
التطبيق **مالوش شاشة تسجيل** — بس «دخول» لإيميل وكلمة سر موجودين بالفعل.
