/* أرشيف ريلز — طبقة اللغة (عربي / إنجليزي)
   النصوص الأصلية في الكود عربي، والطبقة دي بتترجم المخرجات وقت العرض. */
(function () {
  'use strict';
  var KEY = 'fra.lang';
  var lang = 'ar';
  try { var sv = localStorage.getItem(KEY); if (sv === 'en' || sv === 'ar') lang = sv; } catch (e) {}
  var AR = /[\u0600-\u06FF]/;
  var DICT = {};
  var RULES = [];

  /* ===== قواعد للنصوص المركّبة (أرقام/أسماء جوه الجملة) ===== */
  RULES.push(
    [/^(\d+)\s+ريل$/, function (m) { return m[1] + ' reels'; }],
    [/^(\d+)\s+نتيجة$/, function (m) { return m[1] + ' results'; }],
    [/^(\d+)\s+نتيجة من (\d+)$/, function (m) { return m[1] + ' of ' + m[2] + ' results'; }],
    [/^(\d+)\s+نتيجة من (\d+) — (.+)$/, function (m) { return m[1] + ' of ' + m[2] + ' results — ' + tr(m[3]); }],
    [/^(\d+)\s+ريل · (\d+)\s+تاج · آخر إضافة (.+)$/, function (m) { return m[1] + ' reels · ' + m[2] + ' tags · last added ' + (trDate(m[3]) || m[3]); }],
    [/^بتعرض (\d+[–-]\d+) من (\d+) ريل · صفحة (\d+)\/(\d+)$/, function (m) { return 'Showing ' + m[1] + ' of ' + m[2] + ' reels · page ' + m[3] + '/' + m[4]; }],
    [/^بتعرض (\d+[–-]\d+) من (\d+) ريل$/, function (m) { return 'Showing ' + m[1] + ' of ' + m[2] + ' reels'; }],
    [/^بحث: (\d+) نتيجة$/, function (m) { return 'Search: ' + m[1] + ' results'; }],
    [/^تاجات: (.+)$/, function (m) { return 'Tags: ' + tr(m[1]); }],
    [/^المصدر: (.+)$/, function (m) { return 'Source: ' + tr(m[1]); }],
    [/^اتحفظ (\d+) ريل$/, function (m) { return 'Saved ' + m[1] + ' reels'; }],
    [/^اتحفظ (\d+) ريل · اتخطى (\d+)$/, function (m) { return 'Saved ' + m[1] + ' reels · skipped ' + m[2]; }],
    [/^اتضاف (\d+) ريل$/, function (m) { return 'Added ' + m[1] + ' reels'; }],
    [/^اتضاف (\d+) ريل · اتخطى (\d+)$/, function (m) { return 'Added ' + m[1] + ' reels · skipped ' + m[2]; }],
    [/^اتنزّلت نسخة احتياطية فيها (\d+) ريل والمصغرات\.$/, function (m) { return 'Backup downloaded with ' + m[1] + ' reels and their thumbnails.'; }],
    [/^خلصت: (\d+) مصغرة من (\d+)$/, function (m) { return 'Done: ' + m[1] + ' of ' + m[2] + ' thumbnails'; }],
    [/^بجيب المصغرات… (\d+)\/(\d+)$/, function (m) { return 'Fetching thumbnails… ' + m[1] + '/' + m[2]; }],
    [/^بجيب المصغرة (\d+)\/(\d+)$/, function (m) { return 'Fetching thumbnail ' + m[1] + '/' + m[2]; }],
    [/^هتمسح كل الأرشيف \((\d+) ريل\) والمصغرات\. متأكد؟$/, function (m) { return 'This erases the whole archive (' + m[1] + ' reels) and the thumbnails. Are you sure?'; }],
    [/^هتحذف التاج «(.+)» من كل الريلز\. متأكد؟$/, function (m) { return 'Delete the tag “' + m[1] + '” from all reels. Are you sure?'; }],
    [/^اتغيّر اسم التاج لـ«(.+)»\.$/, function (m) { return 'Tag renamed to “' + m[1] + '”.'; }],
    [/^الرابط ده محفوظ قبل كده: «(.+)»$/, function (m) { return 'This link was saved before: “' + m[1] + '”'; }],
    [/^اتحذف: (.+)$/, function (m) { return 'Deleted: ' + m[1]; }],
    [/^اتحفظ: (.+)$/, function (m) { return 'Saved: ' + m[1]; }],
    [/^بحث: «(.+)»$/, function (m) { return 'Search: “' + m[1] + '”'; }],
    [/^المشغل ده هو مشغل (.+) الرسمي جوه الصفحة.*$/, function (m) { return 'This is the official ' + tr(m[1]) + ' player inside the page. If it hangs or asks you to sign in, use the open button.'; }],
    [/^الوصف من (.+)$/, function (m) { return 'Description from ' + tr(m[1]); }],
    [/^جيب من (.+)$/, function (m) { return 'Fetch from ' + tr(m[1]); }],
    [/^افتح على (.+) ↗$/, function (m) { return 'Open on ' + tr(m[1]) + ' ↗'; }],
    [/^افتح على (.+)$/, function (m) { return 'Open on ' + tr(m[1]); }],
    [/^لون (.+)$/, function (m) { return 'Color ' + m[1]; }],
    [/^قناة: (.+)$/, function (m) { return 'Channel: ' + m[1]; }],
    [/^افتح مشغل: (.+)$/, function (m) { return 'Open player: ' + m[1]; }],
    [/^شيل التاج (.+)$/, function (m) { return 'Remove tag ' + m[1]; }],
    [/^(\d+) ريل · صفحة (\d+)$/, function (m) { return m[1] + ' reels · page ' + m[2]; }],
    [/^(\d+) تعليق$/, function (m) { return m[1] + ' comments'; }],
    [/^بتعرض (\d+[–-]\d+) من (\d+) \(من (\d+)\) — (.+)$/, function (m) { return 'Showing ' + m[1] + ' of ' + m[2] + ' (of ' + m[3] + ') — ' + tr(m[4]); }],
    [/^بتعرض (\d+[–-]\d+) من (\d+) \(من (\d+)\)$/, function (m) { return 'Showing ' + m[1] + ' of ' + m[2] + ' (of ' + m[3] + ')'; }],
    [/^(\d+) محدد$/, function (m) { return m[1] + ' selected'; }],
    [/^اتحفظ في فولدر: (.+)$/, function (m) { return 'Saved to folder: ' + m[1]; }],
    [/^اتحفظ في قسم: (.+)$/, function (m) { return 'Saved to section: ' + m[1]; }],
    [/^اتعمل فولدر: (.+)$/, function (m) { return 'Folder created: ' + m[1]; }],
    [/^اتعمل قسم: (.+)$/, function (m) { return 'Section created: ' + m[1]; }],
    [/^اتعمل فولدر واتحفظ: (.+)$/, function (m) { return 'Folder created and saved: ' + m[1]; }],
    [/^اتعمل قسم واتحفظ: (.+)$/, function (m) { return 'Section created and saved: ' + m[1]; }],
    [/^اتشال من الفولدر$/, function () { return 'Removed from folder'; }],
    [/^اتشال من القسم$/, function () { return 'Removed from section'; }],
    [/^هتحذف (\d+) ريل من الأرشيف. متأكد؟$/, function (m) { return 'This deletes ' + m[1] + ' reels from the archive. Are you sure?'; }],
    [/^اتحذف (\d+) ريل.$/, function (m) { return m[1] + ' reels deleted.'; }],
    [/^محفوظ (.+)$/, function (m) { return 'saved ' + (trDate(m[1]) || m[1]); }],
    [/^محفوظ$/, function () { return 'saved'; }],
    [/^(.+) · (.+)$/, function (m) { return tr(m[1]) + ' · ' + tr(m[2]); }],
    [/^«(.+)»$/, function (m) { return '“' + m[1] + '”'; }],
    [/^من (دقيقة|ساعة|يوم)$/, function (m) { return 'a ' + ({ 'دقيقة': 'minute', 'ساعة': 'hour', 'يوم': 'day' })[m[1]] + ' ago'; }],
    [/^من (\d+) (دقيقة|دقايق|ساعة|ساعات|يوم|أيام)$/, function (m) {
      var u = { 'دقيقة': 'minute', 'دقايق': 'minutes', 'ساعة': 'hour', 'ساعات': 'hours', 'يوم': 'day', 'أيام': 'days' }[m[2]];
      return m[1] + ' ' + u + ' ago';
    }],
    [/^من (دقيقتين|ساعتين|يومين)$/, function (m) { return '2 ' + ({ 'دقيقتين': 'minutes', 'ساعتين': 'hours', 'يومين': 'days' })[m[1]] + ' ago'; }],
    [/^امبارح$/, function () { return 'yesterday'; }],
    [/^دلوقتي$/, function () { return 'just now'; }],
    [/^بحث «(.+)»$/, function (m) { return 'Search “' + m[1] + '”'; }],
    [/^بحث: «(.+)»$/, function (m) { return 'Search: “' + m[1] + '”'; }],
    [/^(.+) — (.+)$/, function (m) { return tr(m[1]) + ' — ' + tr(m[2]); }],
    [/^(\d+) من (\d+)$/, function (m) { return m[1] + ' of ' + m[2]; }],
    [/^(\d+) من (\d+) · (.+)$/, function (m) { return m[1] + ' of ' + m[2] + ' · ' + tr(m[3]); }],
    [/^(.+) · محفوظ (.+) · (تعليق واحد|(\d+) تعليقات?)$/, function (m) { return tr(m[1]) + ' · saved ' + (trDate(m[2]) || m[2]) + ' · ' + (m[3] === 'تعليق واحد' ? '1 comment' : m[4] + ' comments'); }],
    [/^(.+) · محفوظ (.+)$/, function (m) { return tr(m[1]) + ' · saved ' + m[2]; }],
    [/^([\d.]+) م\.ب$/, function (m) { return m[1] + ' MB'; }],
    [/^(ريل|تاج|تعليق|مفضلة) (\d+)$/, function (m) { return tr(m[1]) + ' ' + m[2]; }],
    [/^(ريلز|فيسبوك|يوتيوب|رابط|شورتس) · (.+)$/, function (m) { return tr(m[1]) + ' · ' + (trDate(m[2]) || m[2]); }],
    [/^(\d+) ريل · ([\d.]+) م\.ب$/, function (m) { return m[1] + ' reels · ' + m[2] + ' MB'; }]
  );

  /* ===== قاموس النصوص ===== */
  Object.assign(DICT, {
    'أرشيف ريلز': 'Reels Archive',
    'أرشيف ريلز — نظام المشاهدة': 'Reels Archive — Viewer',
    'تخطي للمحتوى': 'Skip to content',
    'لسه فاضي': 'Nothing yet',
    'جاهز': 'Ready',
    'ابحث في الروابط والتعليقات والتاجات': 'Search…',
    'بحث في الأرشيف': 'Search the archive',
    'اختصار البحث': 'Search shortcut',
    'تبديل الوضع الليلي': 'Toggle dark mode',
    'الوضع الليلي/النهاري': 'Dark / light mode',
    'تبديل الوضع الليلي/النهاري': 'Toggle dark / light mode',
    'تبديل الوضع': 'Toggle theme',
    'قائمة الأدوات': 'Tools menu',
    'أدوات': 'Tools',
    'جيب المصغرات الناقصة': 'Fetch missing thumbnails',
    'تنزيل المصغرات الناقصة': 'Download missing thumbnails',
    'نسخة احتياطية (JSON)': 'Backup (JSON)',
    'استيراد نسخة (JSON)': 'Import backup (JSON)',
    'استيراد نسخة': 'Import backup',
    'تنزيل ملف Markdown': 'Download Markdown file',
    'تنزيل Markdown': 'Download Markdown',
    'نسخ كل الروابط': 'Copy all links',
    'حط أمثلة للتجربة': 'Load demo examples',
    'مسح كل الأرشيف': 'Erase everything',
    'المكتبة': 'Library',
    'افتح القائمة الجانبية': 'Open sidebar',
    'اقفل القائمة': 'Close sidebar',
    'تفريغ القائمة': 'Clear the list',
    'تبويبات القائمة': 'Sidebar tabs',
    'الوجهات': 'Views',
    'التاجات': 'Tags',
    'إحصائيات': 'Stats',
    'ابحث في التاجات…': 'Search tags…',
    'بحث في التاجات': 'Search tags',
    'بحث التاجات': 'Tag search',
    'المصادر': 'Sources',
    'إدارة التاجات': 'Manage tags',
    'إغلاق': 'Close',
    'اضغط اللون لتغييره، وعدّل الاسم من الخانة.': 'Click a color to change it, and edit the name in its field.',
    'تنقّل النظام': 'App navigation',
    'تنقّل': 'Navigate',
    'بحث': 'Search',
    'كل الريلز': 'All reels',
    'المفضلة': 'Favorites',
    'بدون تاج': 'Untagged',
    'بحث وفلترة': 'Search & filter',
    'بحث وفلترة (صفحة كاملة)': 'Search & filter (full page)',
    'يوتيوب': 'YouTube',
    'فيسبوك': 'Facebook',
    'روابط تانية': 'Other links',
    'اختصارات': 'Shortcuts',
    'تنقّل بين الريلز': 'Move between reels',
    'صفحة قبل/بعد': 'Previous / next page',
    'رجوع': 'Back',
    'الكود على GitHub ↗': 'Code on GitHub ↗',
    'بيتحفظ على السحابة بحسابك، وشغال أوفلاين من الكاش المحلي.': 'Saved to your account in the cloud, and works offline from the local cache.',
    'كل ريل أو فيديو تحفظه في مكان واحد: اللينك، تعليقك، وتاجاتك — ونسخة على السحابة بترجع على أي جهاز.': 'Every reel or video you save in one place: the link, your note and your tags — with a cloud copy that comes back on any device.',
    'فوتر الأرشيف': 'Archive footer',
    'المفضلة بس': 'Favorites only'
  });

  Object.assign(DICT, {
    'ضيف ريل': 'Add reel',
    'ضيف ريل جديد': 'Add new reel',
    'إضافة ريل': 'Add reel',
    'إضافة ريل جديد': 'Add a new reel',
    'إضافة': 'Add',
    'ضيف': 'Add',
    'أضف': 'Add',
    'حفظ الريل': 'Save reel',
    'لصق عدة روابط': 'Paste several links',
    'تفريغ': 'Clear',
    'الصق الرابط، اكتب تعليقك، وضيف تاجات (Enter بعد كل تاج).': 'Paste the link, write your note, and add tags (Enter after each tag).',
    'إخفاء فورم الإضافة': 'Hide the add form',
    'إخفاء': 'Hide',
    'رابط الريل': 'Reel link',
    'الرابط': 'Link',
    'عنوان (اختياري)': 'Title (optional)',
    'العنوان': 'Title',
    'هيتجاب تلقائي من فيسبوك لو سيبته فاضي': 'Filled in automatically from Facebook if you leave it empty',
    'تعليقك': 'Your note',
    'ليه حفظت الريل ده؟': 'Why did you save this reel?',
    'تاجات': 'Tags',
    'اكتب تاج واضغط Enter': 'Type a tag and press Enter',
    'تاجات مستخدمة قبل كده': 'Tags used before',
    'روابط كتير — كل رابط في سطر، وتقدر تضيف كل واحد لوحده على طول': 'Many links — one per line, and you can add each one straight away',
    'أضف كل الجديد': 'Add all new',
    'أدوات الترتيب والفلترة': 'Sort and filter tools',
    'فلترة بالتاجات': 'Filter by tags',
    'طريقة العرض': 'View mode',
    'شبكة كبيرة': 'Large grid',
    'شبكة مصغّرة': 'Compact grid',
    'قايمة': 'List',
    'دمج التاجات: أو / و': 'Tag matching: OR / AND',
    'تاجات: أو (OR)': 'Tags: OR',
    'أو (OR)': 'OR',
    'و (AND)': 'AND',
    'عدد في الصفحة': 'Per page',
    'عدد الريلز في الصفحة': 'Reels per page',
    '12 في الصفحة': '12 per page',
    '24 في الصفحة': '24 per page',
    '48 في الصفحة': '48 per page',
    'الكل': 'All',
    'ترتيب': 'Sort',
    'الترتيب': 'Sort',
    'الأحدث أولاً': 'Newest first',
    'الأقدم أولاً': 'Oldest first',
    'حسب العنوان': 'By title',
    'الأكتر تعليقات': 'Most comments',
    'الأكتر تاجات': 'Most tags',
    'إلغاء الفلتر': 'Clear filter',
    'أوامر البحث:': 'Search commands:',
    'الريلز المحفوظة': 'Saved reels',
    'صفحات الأرشيف': 'Archive pages',
    '‹ السابق': '‹ Previous',
    'التالي ›': 'Next ›',
    'مفيش ريلز لسه': 'No reels yet',
    'الصق أول رابط ريل فوق وابدأ تبني أرشيفك.': 'Paste your first reel link above and start building your archive.',
    'جرّب بأمثلة': 'Try examples',
    'مفيش نتايج': 'No results',
    'جرّب كلمة أوسع أو شيل بعض الفلاتر.': 'Try a broader word or remove some filters.',
    'جرّب كلمة تانية أو الغِ فلتر التاجات.': 'Try another word or clear the tag filter.'
  });

  Object.assign(DICT, {
    'رجوع للشبكة': 'Back to grid',
    'تشغيل الريل': 'Play reel',
    'مش متاح جوه المشغل': 'Not available in the player',
    'سرعة التشغيل': 'Playback speed',
    'السرعة': 'Speed',
    'تكرار': 'Loop',
    'تكرار الفيديو': 'Loop video',
    'كتم': 'Mute',
    'كتم الصوت': 'Mute sound',
    'إعادة': 'Reload',
    'إعادة تحميل المشغل': 'Reload the player',
    'سينما': 'Cinema',
    'عرض سينما': 'Cinema view',
    'ملء الشاشة': 'Fullscreen',
    'افتح المشغل': 'Open the player',
    'افتحه': 'Open it',
    'شغّله': 'Play it',
    'تعديل': 'Edit',
    'تعديل الريل': 'Edit reel',
    'حذف': 'Delete',
    'حذف الريل': 'Delete reel',
    'مفضلة': 'Favorite',
    'ضيف للمفضلة': 'Add to favorites',
    'شيل من المفضلة': 'Remove from favorites',
    'حفظ التعديل': 'Save changes',
    'إلغاء': 'Cancel',
    'إلغاء التعديل': 'Cancel editing',
    'صورة الغلاف': 'Cover image',
    'https://… رابط صورة (اختياري)': 'https://… image URL (optional)',
    'ارفع صورة': 'Upload image',
    'امسح الغلاف': 'Clear cover',
    'جيب من فيسبوك': 'Fetch from Facebook',
    'الوصف من فيسبوك': 'Description from Facebook',
    'افتح على فيسبوك ↗': 'Open on Facebook ↗',
    'المشغل ده هو مشغل فيسبوك الرسمي جوه الصفحة. لو معلّق أو طلب تسجيل دخول، اضغط «افتح على فيسبوك».': 'This is the official Facebook player inside the page. If it hangs or asks you to sign in, press "Open on Facebook".',
    'التعليقات': 'Comments',
    'تعليق جديد': 'New comment',
    'اكتب تعليق… (Enter للإضافة)': 'Write a comment… (Enter to add)',
    'اسمك': 'Your name',
    'مفيش تعليقات هنا لسه — اكتب أول واحد تحت.': 'No comments here yet — write the first one below.',
    'مفيش تاجات': 'No tags',
    'الريل ده مفيهوش تاجات.': 'This reel has no tags.',
    'نسخ كل التاجات': 'Copy all tags',
    'نسخ': 'Copy',
    'نسخ اللينك': 'Copy link',
    'انسخ الرابط': 'Copy link',
    '★ في المفضلة': '★ In favorites',
    '★ مثبّت': '★ Pinned',
    '☆ ثبّت': '☆ Pin',
    'مثبّت': 'Pinned',
    'مثبّتة': 'Pinned',
    'مخفي': 'Hidden',
    'محفوظ': 'Saved',
    'تعديل الريل': 'Edit reel',
    'إعدادات': 'Settings',
    'أنا': 'Me'
  });

  Object.assign(DICT, {
    'ابحث في اللينكات والتعليقات والتاجات، وضيّق النتايج بالفلاتر — كل حاجة بتتحدّث وأنت بتكتب.': 'Search links, comments and tags, then narrow the results with filters — everything updates as you type.',
    'اكتب كلمة، أو tag:تقنية أو is:fav أو after:2026-12-01': 'Type a word, or tag:tech, is:fav, after:2026-12-01',
    'مسح': 'Clear',
    'المصدر': 'Source',
    'خيارات': 'Options',
    'بغلاف بس': 'With cover only',
    'تاريخ الإضافة': 'Date added',
    'من': 'From',
    'إلى': 'To',
    'الترتيب والعرض': 'Sort & display',
    'طريقة عرض النتايج': 'Results view mode',
    'إلغاء كل الفلاتر': 'Clear all filters',
    'نتايج البحث': 'Search results',
    'طريقة العرض: شبكة كبيرة': 'View: large grid',
    'طريقة العرض: شبكة مصغّرة': 'View: compact grid',
    'طريقة العرض: قايمة': 'View: list',
    'كل التاجات': 'All tags',
    'مفيش تاجات هنا': 'No tags here',
    'مفيش تاج بالاسم ده': 'No tag with that name',
    'مفيش تاجات لسه': 'No tags yet',
    'مفيش تاجات لسه — ضيف ريل بتاج الأول.': 'No tags yet — add a reel with a tag first.',
    'اسم التاج': 'Tag name',
    'كاش المصغرات': 'Thumbnail cache',
    'جيب المصغرة': 'Fetch thumbnail',
    'مفيش صورة': 'No image',
    'ريل': 'reel',
    'ريلز': 'Reels',
    'فيديو': 'Video',
    'ستوري': 'Story',
    'صورة': 'Image',
    'بث مباشر': 'Live stream',
    'ريل مشارك': 'Shared reel',
    'رابط': 'Link',
    'رابط خارجي': 'External link',
    'رابط غلط': 'Bad link',
    'مش يوتيوب': 'Not YouTube',
    'شورتس': 'Shorts',
    'فيسبوك · ريلز': 'Facebook · Reels',
    'يوتيوب · شورتس': 'YouTube · Shorts',
    'رابط مختصر (fb.watch / share) — المصغرة ممكن متتجابش': 'Short link (fb.watch / share) — the thumbnail may not be available',
    'مش رابط فيسبوك — هيتحفظ زي ما هو ومش هيتشغل جوه المشغل': 'Not a Facebook link — it is saved as-is and will not play in the player',
    'تمام — الرابط هيتنضف من بارامترات التتبع.': 'Good — the link will be cleaned of tracking parameters.',
    'ده مش رابط صالح. الصق رابط الريل من فيسبوك.': 'That is not a valid link. Paste the reel link from Facebook.',
    'اكتب رابط ريل صالح الأول.': 'Type a valid reel link first.',
    'الرابط مش صالح.': 'Link is not valid.',
    'الرابط ده محفوظ بالفعل.': 'This link is already saved.',
    'فيه ريل تاني محفوظ بنفس الرابط.': 'Another reel is saved with the same link.',
    'الريل ده مش موجود.': 'This reel does not exist.',
    'الأرشيف فاضي': 'Archive is empty',
    'الأرشيف فاضي أصلاً.': 'The archive is already empty.',
    'الأمثلة موجودة بالفعل.': 'The examples are already loaded.',
    'مفيش روابط جديدة تضيفها.': 'No new links to add.',
    'مفيش نتايج للفلتر ده': 'No results for this filter',
    'الملف ده مش JSON صالح.': 'This file is not valid JSON.',
    'الملف ده مش صورة.': 'This file is not an image.',
    'الملف مفيهوش ريلز.': 'This file has no reels.',
    'مقدرتش أقرا الصورة دي.': 'Could not read this image.',
    'مقدرتش أنسخ.': 'Could not copy.',
    'مقدرتش أحفظ الرابط ده.': 'Could not save this link.',
    'مقدرتش أحفظ في المتصفح — المساحة مليانة. صدّر نسخة احتياطية بسرعة.': 'Could not save in the browser — storage is full. Export a backup soon.',
    'مقدرتش أجيب الصورة من الرابط ده.': 'Could not fetch the image from this link.',
    'مقدرتش أجيب الغلاف من فيسبوك. الزق رابط صورة أو ارفع واحدة.': 'Could not fetch the cover from Facebook. Paste an image URL or upload one.',
    'المتصفح منع النسخ.': 'The browser blocked copying.',
    'المتصفح منع النسخ — حدد النص وانسخه يدوي.': 'The browser blocked copying — select the text and copy it manually.',
    'المتصفح منع النسخ — افتح الريل وانسخه من العنوان.': 'The browser blocked copying — open the reel and copy it from the address bar.',
    'المشغل ده مش بيسمح بتغيير السرعة من برّه — السرعة من إعدادات المشغل نفسه.': 'This player does not allow changing speed from outside — use the speed control in the player itself.',
    'التكرار متاح في مشغل يوتيوب بس.': 'Loop is only available in the YouTube player.',
    'الكتم متاح في مشغل يوتيوب بس.': 'Mute is only available in the YouTube player.',
    'كل الريلز عندها مصغرات بالفعل.': 'All reels already have thumbnails.',
    'بجيب الغلاف من فيسبوك…': 'Fetching the cover from Facebook…',
    'جبت الغلاف. دوس حفظ.': 'Cover fetched. Press save.',
    'الصورة هتتحفظ مع الريل لما تدوس حفظ.': 'The image will be saved with the reel when you press save.',
    'الغلاف هيتمسح لما تحفظ.': 'The cover will be cleared when you save.',
    'اتحذف التعليق.': 'Comment deleted.',
    'رجّعت التعليق.': 'Comment restored.',
    'اتنسخ التعليق.': 'Comment copied.',
    'اتنسخ الرابط.': 'Link copied.',
    'اتنسخ اللينك.': 'Link copied.',
    'اتنسخت التاجات.': 'Tags copied.',
    'اتنسخوا كل الروابط.': 'All links copied.',
    'اتحذف التاج من كل الريلز.': 'Tag removed from all reels.',
    'اتمسح كله.': 'Everything erased.',
    'اتنزّل ملف Markdown.': 'Markdown file downloaded.',
    'اتعدّل.': 'Updated.',
    'تراجع': 'Undo',
    'خطأ': 'Error',
    'احذف': 'Delete',
    'احذف التعليق': 'Delete comment',
    'تعليق': 'comment',
    'تعليق واحد': '1 comment',
    'الأمثلة': 'examples',
    'م.ب': 'MB',
    'jina: مفيش og tags': 'jina: no og tags',
    'microlink فشل': 'microlink failed',
    'أدوات': 'Tools'
  });

  /* ===== المحرّك: تبديل لغة حقيقي (عربي/إنجليزي) ===== */
  var lang = 'ar';
  try { var sv = localStorage.getItem('fra.lang'); if (sv === 'en') lang = 'en'; } catch (e) {}

  var MONTHS = {
    'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June',
    'يوليو': 'July', 'أغسطس': 'August', 'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December'
  };
  var DATE_RE = /^([\u0660-\u0669\d]{1,2})\s+(\S+)\s+([\u0660-\u0669\d]{4})$/;

  function enDigits(str) {
    return String(str).replace(/[\u0660-\u0669]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0660); });
  }

  function trDate(str) {
    var m = String(str).trim().match(DATE_RE);
    if (!m || !MONTHS[m[2]]) return '';
    return enDigits(m[1]) + ' ' + MONTHS[m[2]] + ' ' + enDigits(m[3]);
  }

  function tr(input) {
    var s = String(input == null ? '' : input);
    if (!s || !AR.test(s)) return s;
    var key = s.trim();
    if (!key) return s;
    var asDate = trDate(key);
    if (asDate) return asDate;
    var hit = DICT[key];
    if (hit) return hit;
    for (var i = 0; i < RULES.length; i++) {
      var m = key.match(RULES[i][0]);
      if (m) return RULES[i][1](m);
    }
    return s;
  }

  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  var SKIP_TAGS = { OPTION: 1, SCRIPT: 1, STYLE: 1, TEXTAREA: 1, svg: 1 };
  var ORIG = new WeakMap();
  var AORIG = new WeakMap();
  var OORIG = new WeakMap();
  var observer = null;
  var applying = false;

  function localizeText(node) {
    var cur = node.nodeValue;
    if (!cur) return;
    var parent = node.parentElement;
    if (parent && parent.closest && parent.closest('[data-raw]')) return;
    var base = ORIG.has(node) ? ORIG.get(node) : cur;
    if (!ORIG.has(node)) ORIG.set(node, cur);
    var next = lang === 'en' ? tr(base) : base;
    if (next !== cur) node.nodeValue = next;
  }

  function localizeEl(el) {
    if (!el.hasAttribute) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var store = AORIG.get(el);
      if (!store) { store = {}; AORIG.set(el, store); }
      if (!(a in store)) store[a] = el.getAttribute(a);
      var next = lang === 'en' ? tr(store[a]) : store[a];
      if (next !== el.getAttribute(a)) el.setAttribute(a, next);
    }
  }

  var OPTION_EN = {
    '12 في الصفحة': '12 per page', '24 في الصفحة': '24 per page', '48 في الصفحة': '48 per page',
    'الكل': 'All', 'الأحدث أولاً': 'Newest first', 'الأقدم أولاً': 'Oldest first',
    'حسب العنوان': 'By title', 'الأكتر تعليقات': 'Most comments', 'الأكتر تاجات': 'Most tags'
  };

  function localizeOptions(root) {
    var list = (root.querySelectorAll ? root : document).querySelectorAll('option');
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (!OORIG.has(o)) OORIG.set(o, o.textContent);
      var base = OORIG.get(o);
      var next = lang === 'en' ? (OPTION_EN[String(base).trim()] || tr(base)) : base;
      if (o.textContent !== next) o.textContent = next;
    }
  }

  function localize(root) {
    if (!root) return;
    if (root.nodeType === 3) { localizeText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.hasAttribute && root.hasAttribute('data-raw')) return;
    applying = true;
    try {
      localizeEl(root);
      var texts = [];
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (n.nodeType === 1) {
            if (n.hasAttribute('data-raw') || SKIP_TAGS[n.tagName] || SKIP_TAGS[n.tagName.toLowerCase()]) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var n;
      while ((n = walker.nextNode())) {
        if (n.nodeType === 1) localizeEl(n);
        else texts.push(n);
      }
      for (var i = 0; i < texts.length; i++) localizeText(texts[i]);
      localizeOptions(root);
    } finally { applying = false; }
  }

  function startObserver() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function (muts) {
      if (applying || lang === 'ar') return;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') localizeText(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) localize(m.addedNodes[j]);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function locale() { return lang === 'en' ? 'en-GB' : 'ar-EG'; }

  function applyChrome() {
    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
    document.title = lang === 'en' ? 'Reels Archive — Viewer' : 'أرشيف ريلز — نظام المشاهدة';
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', lang === 'en'
      ? 'A personal archive for video links: a player inside a full app shell, your notes, tags, thumbnails, search and filters.'
      : 'أرشيف شخصي لروابط ريلز فيسبوك: مشغل جوه نظام كامل، تعليقاتك، تاجاتك، مصغرات، بحث وفلترة.');
    var btn = document.getElementById('langToggle');
    if (btn) {
      var en = lang === 'en';
      btn.setAttribute('aria-label', en ? 'التبديل للعربي' : 'Switch to English');
      btn.setAttribute('title', en ? 'العربية' : 'English');
      var lab = btn.querySelector('.lang-label');
      if (lab) lab.textContent = en ? 'ع' : 'EN';
    }
  }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ar';
    try { localStorage.setItem('fra.lang', lang); } catch (e) {}
    applyChrome();
    localize(document.body);
    startObserver();
    try { window.dispatchEvent(new CustomEvent('fra:lang', { detail: { lang: lang } })); } catch (e) {}
  }

  function boot() {
    applyChrome();
    localize(document.body);
    startObserver();
  }

  /* صفحة الإضافة + نصوص متفرقة */
  Object.assign(DICT, {
    'الصق الرابط، اكتب تعليقك، وضيف تاجات — التاجات بتتلوّن لوحدها، والمصغرة بتتجاب من المصدر لو موجودة.': 'Paste the link, write your note and add tags — tags get their own color, and the thumbnail is pulled from the source when available.',
    'نصايح سريعة': 'Quick tips',
    'بيفتح الصفحة دي من أي مكان.': 'opens this page from anywhere.',
    'التاج بيتكتب مرة واحدة وبعدها بيقترح نفسه عليك.': 'A tag is typed once and suggests itself next time.',
    'الريل لازم يكون عام على فيسبوك عشان يشتغل جوه المشغل.': 'The reel must be public on Facebook to play inside the player.',
    'آخر ما أضفت': 'Recently added',
    'معاينة': 'Preview',
    'لسه مفيش رابط': 'No link yet',
    'الصق الرابط وهتشوف هنا نوعه ومصدره.': 'Paste the link and its type and source appear here.',
    'الرابط مش صالح': 'Link is not valid',
    'الصق رابط ريل من فيسبوك أو فيديو من يوتيوب.': 'Paste a reel link from Facebook or a video from YouTube.',
    'الرابط ده محفوظ قبل كده': 'This link is already saved',
    'هيتشغل جوه المشغل': 'Plays inside the player',
    'هيتحفظ كرابط خارجي': 'Saved as an external link',
    'تعليقات': 'comments',
    'بدون غلاف': 'No cover',
    'بغلاف': 'Has cover',
    'تاج': 'tag',
    'اختار تاجات…': 'Pick tags',
    'اختار مدى التواريخ': 'Pick a date range',
    'بحث في الأرشيف': 'Search the archive',
    'إضافة ريل جديد': 'Add a new reel',
    'اضغط اللون لتغييره، وعدّل الاسم من الخانة.': 'Click a color to change it, and edit the name in its field.'
  });

  /* أدوات المشغل */
  Object.assign(DICT, {
    'السرعة من داخل المشغل': 'Speed inside the player',
    'افتح في تاب جديد ↗': 'Open in new tab ↗',
    'السرعة': 'Speed',
    'المشغل ده مش بيسمح بتغيير السرعة من برّه — السرعة من إعدادات المشغل نفسه.': 'This player does not allow changing speed from outside — use the speed control in the player itself.',
    'التكرار متاح في مشغل يوتيوب بس.': 'Loop is only available in the YouTube player.',
    'الكتم متاح في مشغل يوتيوب بس.': 'Mute is only available in the YouTube player.'
  });

  /* فولدرات وأقسام + تحديد + لها علاقة */
  Object.assign(DICT, {
    'الفولدرات': 'Folders',
    'الأقسام': 'Sections',
    'فولدر جديد': 'New folder',
    'قسم جديد': 'New section',
    'ضيف لفولدر': 'Add to folder',
    'ضيف لقسم': 'Add to section',
    'تحديد': 'Select',
    'تحديد متعدد': 'Multi-select',
    'إلغاء التحديد': 'Clear selection',
    'بدون فولدر': 'No folder',
    'بدون قسم': 'No section',
    'فيديوهات لها علاقة': 'Related videos',
    'اسم الفولدر الجديد': 'New folder name',
    'اسم القسم الجديد': 'New section name',
    'اسم الفولدر أو القسم': 'Folder or section name',
    'إنشاء': 'Create',
    'ضيف تاج واضغط Enter': 'Add a tag and press Enter',
    'عرض واسع': 'Wide view',
    'حائط': 'Wall',
    'مفيش فولدرات لسه — اضغط ＋': 'No folders yet — press ＋',
    'مفيش أقسام لسه — اضغط ＋': 'No sections yet — press ＋',
    'هتحذف التعليق ده. متأكد؟': 'Delete this comment. Are you sure?',
    'الفولدر': 'Folder',
    'القسم': 'Section'
  });

  Object.assign(DICT, {
    'ده فيديو مباشر — بيتشغل جوه الصفحة بأدوات المتصفح، والسرعة والتكرار شغالين.': 'This is a direct video file — it plays inside the page with the browser controls, and speed and loop work.',
    'الرابط ده مش فيديو مدعوم جوه المشغل — افتحه على المصدر.': 'This link is not a supported video inside the player — open it at the source.'
  });

  /* بوكس المقالة + بوكس الموارد + عدّاد التعليقات */
  Object.assign(DICT, {
    'مقالة الفيديو': 'Video article',
    'لسه مفيش مقالة — اكتب واحدة أو الصق مقالة من أي موقع.': 'No article yet — write one or paste an article from any site.',
    '＋ اكتب مقالة': '+ Write article',
    'اكتب مقالة': 'Write article',
    'اقرا': 'Read',
    'موارد الفيديو': 'Video resources',
    '＋ لينك': '+ Link',
    '＋ كود': '+ Code',
    'لسه مفيش موارد — ضيف لينك أو كود يفضل مع الفيديو.': 'No resources yet — add a link or a code snippet to keep with this video.',
    'لسه فاضي': 'Empty'
  });
  RULES.push(
    [/^(\d+)\s+تعليقات?$/, function (m) { return m[1] + ' comments'; }],
    [/^(\d+)\s+موارد?$/, function (m) { return m[1] + ' resources'; }]
  );

  /* v95: شريط التحديث، المساحة، سجل الأخطاء، زرار اللصق */
  Object.assign(DICT, {
    'فيه نسخة جديدة من التطبيق جاهزة.': 'A new version of the app is ready.',
    'حدّث دلوقتي': 'Update now',
    'بعدين': 'Later',
    'لصق': 'Paste',
    'الصق من الحافظة': 'Paste from clipboard',
    'المساحة': 'Storage',
    'المتصفح بيدي التطبيق مساحة محدودة. الرقم ده بيقولك هتفضل مساحة قد إيه قبل ما الحفظ يفشل.': 'The browser gives the app a limited amount of space. This tells you how much is left before saving fails.',
    'اقيس المساحة': 'Measure storage',
    'الإصدار والأخطاء': 'Version and errors',
    'انسخ السجل': 'Copy log',
    'امسح السجل': 'Clear log',
    'الإعدادات والنسخ': 'Settings & backups',
    'تسجيل الدخول': 'Sign in',
    'حساب واحد بس للأرشيف — المزامنة بتحصل لما تدخل، والتطبيق شغال أوفلاين من غيره.': 'One account for the archive — syncing happens when you sign in, and the app works fully offline without it.',
    'الإيميل': 'Email',
    'كلمة السر': 'Password',
    'دخول': 'Sign in',
    'زامن دلوقتي': 'Sync now',
    'خروج من الحساب': 'Sign out',
    'مفيش تسجيل حساب من هنا — الحساب بيتعمل مرة واحدة من لوحة Supabase. عنوان المشروع والمفتاح العام مظبوطين جوه التطبيق، مش محتاج تكتبهم.': 'No sign-up here — the account is created once in the Supabase dashboard. The project URL and anon key are already configured in the app, so you never type them.',
    '→ رجوع للأرشيف': '→ Back to the archive',
    'محلي بس': 'Local only',
    'متزامن': 'Synced',
    'مش مظبوط': 'Not set up',
    'صفحة الدخول': 'Sign-in page',
    'الإيميل أو كلمة السر غلط. راجعهم وجرب تاني.': 'Wrong email or password. Check them and try again.',
    'مفيش اتصال بالنت. التطبيق شغال عادي محليًا — جرب لما النت يرجع.': 'No network connection. The app keeps working locally — try again when you are back online.',
    'المشروع مش مظبوط في التطبيق — العنوان أو المفتاح العام ناقص.': 'The project is not configured — the URL or anon key is missing.',
    'اكتب الإيميل وكلمة السر الأول.': 'Enter the email and the password first.',
    'محاولات كتير في وقت قصير — استنى دقيقة وجرب تاني.': 'Too many attempts — wait a minute and try again.',
    'البيانات مش مقبولة من السيرفر. راجع الإيميل وكلمة السر.': 'The server rejected the details. Check the email and password.',
    'السيرفر واقع دلوقتي — جرب بعد شوية.': 'The server is down right now — try again shortly.',
    'تم الدخول ✓': 'Signed in ✓',
    'متزامن — الشغل بيتحفظ على السحابة كمان.': 'Synced — your work is saved to the cloud too.',
    'محلي بس — كل حاجة على الجهاز ده، ومفيش رفع للسحابة.': 'Local only — everything stays on this device, nothing is uploaded.',
    'مش مظبوط — عنوان المشروع أو المفتاح العام ناقص.': 'Not set up — the project URL or anon key is missing.',
    'الأرشيف القديم': 'Old archive',
    'النسخة الاحتياطية': 'Backup',
    'استيراد من ملف': 'Import from a file',
    'مزامنة اتجاهين (Gist)': 'Two-way sync (Gist)',
    'سجّل الدخول الأول — مفيش أي حاجة من الأرشيف ظاهرة قبل كده.': 'Sign in first — nothing from the archive opens before that.',
    'اتسجل الخروج — رجعت لصفحة الدخول.': 'Signed out — back to the sign-in page.',
    'مش متصل': 'Offline',
    'مش متصل دلوقتي — الجلسة محفوظة وهجرب لوحدي.': 'Offline right now — the session is kept and I will retry on my own.',
    'مش متصل — هجرب تاني لوحدي، والشغل محفوظ هنا.': 'Offline — I will retry on my own; your work is saved here.',
    '⬇ إضافة كروم': '⬇ Chrome extension',
    'خطوات تركيب الإضافة': 'Extension install steps'
  });

  window.FRA_I18N = {
    t: tr,
    localize: localize,
    decorate: localize,
    setLang: setLang,
    lang: function () { return lang; },
    locale: locale,
    boot: boot
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
