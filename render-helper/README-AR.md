# مساعد الأرشيف على سيرفر مجاني (Render) — نسخة التحقق

الهدف: ريل واحد يتحلّ من على السيرفر، يترفع على Supabase Storage، والأرشيف يشغّله من هناك.
لو فيسبوك رفض السيرفر (IP بيانات) — الخطة دي بتتوقف، والمساعد المحلي (fb-helper) يبقى الأساسي.

## اللي هتعمله أنت (مرة واحدة، 10 دقايق)

### 1) Render
1. اعمل حساب على https://render.com (مجاني، بجيميلك).
2. New → Web Service → **Build and deploy from a Git repository**.
3. اختار ريبو `mahmoud-gala-dev/fb-reels-archive` → Root Directory: `render-helper` → Runtime: **Docker** → Plan: **Free**.
4. في Environment Variables ضيف:
   - `HELPER_TOKEN` → أي كلمة سر طويلة من عندك (مثلاً 30 حرف عشوائي). هتستخدمها في الأرشيف.
   - `SUPABASE_URL` → `https://fvvzrmsszhndcmvdknwd.supabase.co`
   - `SUPABASE_SERVICE_KEY` → المفتاح **service_role** من Supabase (Project Settings → API). ⚠️ ده مفتاح قوي — ما ينفعش يتحط في الكود ولا الشات.
   - `SUPABASE_BUCKET` → `reels`
   - `FB_COOKIES_B64` → الخطوة (3) تحت.
5. Deploy. أول بناء بياخد 3–5 دقايق.

### 2) فولدر التخزين في Supabase
1. Supabase → Storage → New bucket → اسمه `reels` → **Public** (عشان الرابط يشتغل في المشغل مباشرة).
2. Storage → Policies → على bucket `reels`: ضيف policy «Public read» (SELECT) للـanon. الرفع بيحصل بمفتاح service_role فمش محتاج policy كتابة.

### 3) الكوكيز (عمرها ما تعدّي الشات)
1. في كروم على جهازك: سجّل دخول facebook.com.
2. نزّل إضافة «Get cookies.txt LOCALLY» (أو أي أداة بتطلّع Netscape cookies.txt) وصدّر كوكيز `facebook.com` كملف `cookies.txt`.
3. حوّل الملف لـBase64:
   - ويندوز (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("cookies.txt")) > cookies.b64`
   - ماك/لينكس: `base64 -w0 cookies.txt > cookies.b64`
4. افتح `cookies.b64` بـNotepad وانسخ محتواه، والصقه في قيمة `FB_COOKIES_B64` في Render → Save.
   (لو الكوكيز باظت بعد فترة: كرّر الخطوة دي وحدّث القيمة.)

### 4) اختبار
- افتح: `https://<اسم-الخدمة>.onrender.com/health`
  لازم يرجع: `{"ok":true,"ytdlp":"...","cookies":true,"storage":true}`
- بعدين جرّب ريل:
  `https://<الخدمة>.onrender.com/resolve?url=<رابط-الريل>&id=test&token=<HELPER_TOKEN>`
  - `{"ok":true,"url":"https://.../storage/v1/object/public/reels/test.mp4"}` = تمام.
  - `{"ok":false,"reason":"login-required"}` = الكوكيز مش شغالة أو منتهية.
  - `{"ok":false,"reason":"private"}` = الريل نفسه خاص.
- لو رجع 403/block من فيسبوك أو فضل login-required مع كوكيز جديدة → فيسبوك رافض IP السيرفر، والخطة تتوقف.

## الحدود المجانية (رسمية)
- Render: 750 ساعة/شهر، السيرفر بينام بعد 15 دقيقة بدون استخدام وبيصحى في ~دقيقة، 512MB RAM و0.1 CPU، قرص مؤقت.
- Supabase: 1 GB تخزين، 5 GB نقل شهريًا، أقصى ملف 50 MB.
- يعني تقريبًا 200–500 ريل محفوظ قبل ما تخلص المساحة.
