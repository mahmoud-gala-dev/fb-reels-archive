---
title: FB Reels Helper
emoji: 🎬
colorFrom: gray
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# مساعد أرشيف الريلز (Hugging Face Space)

سيرفر صغير بياخد رابط ريل، ينزّله بـyt-dlp (بكوكيز فيسبوك من الـSecrets)، يرفعه على Supabase Storage، ويرجّع رابط الملف.

## الـSecrets المطلوبة (Settings → Variables and secrets)
- `HELPER_TOKEN` — توكن طويل، بيتحط كمان في إعدادات الأرشيف.
- `SUPABASE_URL` — https://fvvzrmsszhndcmvdknwd.supabase.co
- `SUPABASE_SERVICE_KEY` — مفتاح service_role من Supabase.
- `SUPABASE_BUCKET` — reels
- `FB_COOKIES_B64` — كوكيز فيسبوك (Netscape) محوّلة Base64.

## الاستخدام
- `GET /health` → حالة السيرفر والكوكيز والتخزين.
- `GET /resolve?url=<ريل>&id=<معرّف>&token=<HELPER_TOKEN>` → بينزّل ويرفع ويرجّع الرابط.
