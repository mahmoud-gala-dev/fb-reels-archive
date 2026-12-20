-- أرشيف ريلز — عمود المصغرة (0003)
-- إضافة فقط: مفيش حاجة اتسمّت أو اتشالت. nullable عشان الصفوف القديمة تفضل شغالة.
alter table public.reels add column if not exists poster_url text;

-- فهرس مش محتاجينه: العمود بيتقرأ مع الصف نفسه.

-- تعليق للتوضيح في الداشبورد
comment on column public.reels.poster_url is 'رابط مصغرة الريل (http/https). التطبيق بيستخدمه لو مفيش مصغرة محلية، والإضافة بتكتبه وقت الحفظ.';
