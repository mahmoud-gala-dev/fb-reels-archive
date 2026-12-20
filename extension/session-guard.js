/* أرشيف ريلز — حارس الجلسة: مفتاح واحد، مشروع واحد، وأصل واحد.
   بيتحمّل في content script وفي الـservice worker وفي البانل، عشان كلهم يحكموا بنفس القواعد. */
(function (root) {
  'use strict';
  const KEY = 'fra.sb.session.v1';           // مفتاح جلسة الأرشيف بالظبط
  const REF = 'fvvzrmsszhndcmvdknwd';        // مشروع سوبر بيز بتاع الأرشيف
  const ORIGIN = 'https://mahmoud-gala-dev.github.io';
  const PATH = '/fb-reels-archive/';
  const ISS = 'https://' + REF + '.supabase.co/auth/v1';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function b64url(s) {
    let v = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
    while (v.length % 4) v += '=';
    return root.atob ? root.atob(v) : '';
  }

  /** التوكن لازم يكون JWT صادر من مشروع الأرشيف نفسه، لسه صالح، ومش توكن anon */
  function tokenOk(tok) {
    const parts = String(tok || '').split('.');
    if (parts.length !== 3) return false;
    let p = null;
    try { p = JSON.parse(b64url(parts[1])); } catch (e) { return false; }
    if (!p || typeof p !== 'object') return false;
    if (String(p.iss || '') !== ISS) return false;
    const aud = p.aud;
    const audOk = aud === 'authenticated' || (Array.isArray(aud) && aud.indexOf('authenticated') > -1);
    if (!audOk) return false;
    if (p.role === 'anon' || p.role === 'service_role') return false;
    if (p.exp && Number(p.exp) * 1000 < Date.now() - 60000) return false;
    return true;
  }

  /** بيرجّع نسخة منظّفة من الجلسة أو null — مفيش أي استنتاج من شكل الحاجة */
  function validSession(s) {
    if (!s || typeof s !== 'object') return null;
    if (!tokenOk(s.access_token)) return null;
    if (!UUID.test(String(s.user_id || ''))) return null;
    if (s.project_ref && String(s.project_ref) !== REF) return null;
    if (s.refresh_token != null && typeof s.refresh_token !== 'string') return null;
    return {
      access_token: s.access_token,
      refresh_token: s.refresh_token || '',
      expires_at: Number(s.expires_at) || 0,
      user_id: s.user_id,
      email: typeof s.email === 'string' ? s.email : ''
    };
  }

  /** الصفحة دي هي أصل الأرشيف بالظبط؟ */
  function onArchive(loc) {
    const l = loc || root.location || {};
    if (String(l.origin || '') !== ORIGIN) return false;
    return String(l.pathname || '').indexOf(PATH) === 0;
  }

  root.FRA_SESSION = { KEY: KEY, REF: REF, ORIGIN: ORIGIN, PATH: PATH, ISS: ISS, tokenOk: tokenOk, validSession: validSession, onArchive: onArchive };
})(typeof self !== 'undefined' ? self : this);
