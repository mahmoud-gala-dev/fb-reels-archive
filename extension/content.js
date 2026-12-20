/* أرشيف ريلز — content script على أصل التطبيق: بيسلّم جلسة الأرشيف للإضافة
   عشان الحفظ يشتغل من غير تسجيل دخول تاني. */
(function () {
  'use strict';
  const KEY = 'fra.sb.session.v1';
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (!msg || msg.type !== 'fra-read-session') return;
    let session = null;
    try { session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { session = null; }
    reply({ session: session && session.access_token ? session : null });
    return true;
  });
})();
