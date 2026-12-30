/* أرشيف ريلز — بانل الإضافة: عنوان ومصغرة من الصفحة، تاجات من القاعدة، وحفظ بنفس صفوف التطبيق */
(function () {
  'use strict';
  const NET = window.FRA_NET;
  const $ = (id) => document.getElementById(id);
  const hasExt = () => !!(window.chrome && chrome.runtime && chrome.runtime.id);
  const params = new URLSearchParams(location.search);
  const token = params.get('token') || '';

  const DICT = {
    'أضف لأرشيف الريلز': 'Add to Reels Archive',
    'مفيش جلسة من الأرشيف — دخول يدوي مرة واحدة (بديل لما يكون الأرشيف مقفول)': 'No session from the archive — one manual sign-in (fallback when the archive is closed)',
    'حدّث الجلسة من الأرشيف': 'Refresh the session from the archive',
    'الإيميل': 'Email', 'كلمة السر': 'Password', 'دخول': 'Sign in',
    'رابط المصغرة (لو حبيت تغيّرها)': 'Thumbnail URL (editable)', 'العنوان': 'Title', 'الرابط': 'Link',
    'التاجات — دوس على تاج موجود، أو اكتب تاج جديد': 'Tags — tap an existing tag, or type a new one',
    'تاج جديد…': 'New tag…', 'ضيف': 'Add', 'احفظ في الأرشيف': 'Save to the archive',
    'مصغرة من الصفحة': 'Thumbnail from the page', 'مصغرة بديلة من الرابط': 'Fallback thumbnail from the link',
    'افتح الأرشيف ↗': 'Open the archive ↗',
    'بيتحفظ…': 'Saving…', 'اتحفظ ✓': 'Saved ✓',
    'الإيميل أو كلمة السر غلط': 'Wrong email or password',
    'مفيش نت': 'No network', 'الرابط مش صالح': 'That link is not valid',
    'محتاج تدخل الأول': 'Sign in first',
    'مش متصل': 'Offline',
    'بجيب الجلسة من الأرشيف…': 'Getting the session from the archive…',
    'مقدرتش أقرا عنوان الريل من الصفحة — اكتبه هنا قبل الحفظ.': 'Could not read the reel title from the page — type it here before saving.',
    'اكتب العنوان الأول — مش هحفظ عنوان فاضي.': 'Type the title first — I will not save an empty title.',
    'اتاخدت الجلسة من الأرشيف ✓': 'Session taken from the archive ✓',
    'مفيش جلسة في الأرشيف — افتح الأرشيف وسجّل دخول فيه الأول.': 'No session in the archive — open the archive and sign in there first.',
    'مش داخل — اكتب الإيميل وكلمة السر فوق مرة واحدة.': 'Not signed in — enter the email and password above once.',
    'مش متصل — الحفظ مش هينفع لحد ما النت يرجع.': 'Offline — saving will not work until the connection is back.',
    'ادخل الأول عشان تحفظ': 'Sign in first to save',
    'هيظهر في الأرشيف خلال لحظات.': 'It will show in the archive in a moment.',
    'الرابط مش صالح — افتح صفحة الفيديو نفسها وجرب تاني': 'That link is not valid — open the video page itself and try again',
    'مفيش نت — الحفظ مش هينفع دلوقتي': 'No network — cannot save right now',
    'الإضافة مش مظبوطة على مشروع الأرشيف': 'The extension is not set up for the archive project',
    'الصفحة مفيهاش صورة — بنعمل مصغرة من الرابط': 'No image on the page — a fallback thumbnail is made from the link'
  };
  let lang = 'ar';
  const L = (ar) => (lang === 'en' ? (DICT[ar] || ar) : ar);

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function applyLang() {
    const html = document.documentElement;
    html.lang = lang; html.dir = lang === 'en' ? 'ltr' : 'rtl';
    $('lang').textContent = lang === 'en' ? 'ع' : 'EN';
    const nodes = [['ttl','أضف لأرشيف الريلز'],['signTitle','ادخل بحساب الأرشيف مرة واحدة (الجلسة بتتحفظ هنا)'],['lEmail','الإيميل'],['lPass','كلمة السر'],['lThumb','رابط المصغرة (لو حبيت تغيّرها)'],['lTitle','العنوان'],['lUrl','الرابط'],['lTags','التاجات — دوس على تاج موجود، أو اكتب تاج جديد'],['addTag','ضيف'],['save','احفظ في الأرشيف'],['openApp','افتح الأرشيف ↗']];
    nodes.forEach(([id, ar]) => { const el = $(id); if (el) el.textContent = L(ar); });
    $('go').textContent = L('دخول');
    $('newTag').placeholder = L('تاج جديد…');
    $('thumbTag').textContent = L('مصغرة من الصفحة');
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  }

  function setStatus(text, kind) {
    const el = $('status');
    el.textContent = text || '';
    el.dataset.kind = kind || '';
  }

  /* ===== الحالة ===== */
  const state = { tags: [], selected: [], folders: [], sections: [], tagQuery: '', item: { url: '', title: '', thumb: '', thumbSource: '' } };

  function renderThumb() {
    const src = state.item.thumb || NET.fallbackThumb(state.item.url || '');
    $('thumb').src = src;
    $('thumbUrl').value = state.item.thumb || '';
    $('thumbTag').textContent = state.item.thumb
      ? (state.item.thumbSource === 'page' ? L('مصغرة من الصفحة') : L('مصغرة من الصفحة'))
      : L('مصغرة بديلة من الرابط');
  }

  function renderTags() {
    const box = $('tagList');
    box.innerHTML = '';
    const q = String(state.tagQuery || '').trim().toLowerCase();
    const list = q ? state.tags.filter((t) => (t.key + ' ' + (t.name || '')).toLowerCase().indexOf(q) !== -1) : state.tags;
    list.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.tag = t.key;
      b.setAttribute('aria-pressed', state.selected.indexOf(t.key) > -1 ? 'true' : 'false');
      if (t.color) b.style.setProperty('--tc', t.color);
      b.innerHTML = '<span class="dot"></span>' + esc(t.name || t.key) + (typeof t.count === 'number' && t.count ? ' <b class="cnt">' + t.count + '</b>' : '');
      b.addEventListener('click', () => {
        const i = state.selected.indexOf(t.key);
        if (i === -1) state.selected.push(t.key); else state.selected.splice(i, 1);
        renderTags();
      });
      box.appendChild(b);
    });
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((m) => {
      if (m && m.type === 'fra-session-cleared') refreshWho();
    });
  }

  async function refreshWho() {
    if (!(await NET.session())) setStatus(L('بجيب الجلسة من الأرشيف…'), '');
    const cur = await NET.current();
    const s = cur && cur.session;
    const issue = NET.issue ? NET.issue() : null;
    if (!s && $('signCard')) $('signCard').hidden = false;
    $('who').textContent = s && s.email
      ? s.email + (cur.fromApp ? ' · ' + L('الجلسة من الأرشيف ✓') : '') + (issue ? ' · ' + L('مش متصل') : '')
      : L('مش داخل');
    // زرار الحفظ مايبقاش شكله شغال وهو مش هيعمل حاجة
    $('save').disabled = !s;
    $('save').textContent = s ? L('احفظ في الأرشيف') : L('ادخل الأول عشان تحفظ');
    if (!s) setStatus(L('مش داخل — اكتب الإيميل وكلمة السر فوق مرة واحدة.'), 'bad');
    else if (issue) setStatus(L('مش متصل — الحفظ مش هينفع لحد ما النت يرجع.'), 'bad');
    else if ($('status').dataset.kind === 'bad') setStatus('', '');
  }

  /* v180: التاجات بتيجي من الأرشيف الحقيقي (tags + تاجات الريلز + العدّاد).
     لو الأرشيف مش متاح، البانل يقولها صريح وميعرضش أي تاج من عنده. */
  async function loadTags() {
    const note = $('tagsNote');
    if (note) { note.textContent = L('بجيب تاجات أرشيفك…'); note.className = 'hint'; note.dataset.kind = ''; }
    const res = await NET.listTags();
    if (!res.ok) {
      state.tags = [];
      state.selected = [];
      renderTags();
      if (note) {
        note.textContent = res.reason === 'no-session' || res.reason === 'refresh-failed'
          ? L('مش داخل — سجّل دخول عشان تاجات أرشيفك تظهر هنا.')
          : L('مش قادر أوصل لأرشيفك دلوقتي (' + (res.reason || 'شبكة') + ') — مفيش تاجات معروضة بدل ما أعرض حاجة مش من أرشيفك.');
        note.className = 'hint';
        note.dataset.kind = 'bad';
      }
      return;
    }
    state.tags = res.tags || [];
    if (note) {
      note.textContent = state.tags.length
        ? L(state.tags.length + ' تاج من أرشيفك — دوس على اللي عايزه.')
        : L('أرشيفك مفيهوش تاجات لسه — اكتب أول تاج تحت.');
      note.className = 'hint';
      note.dataset.kind = '';
    }
    renderTags();
  }

  function fillSelect(sel, items, emptyLabel) {
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = '';
    const first = document.createElement('option');
    first.value = '';
    first.textContent = emptyLabel;
    sel.appendChild(first);
    (items || []).forEach((it) => {
      const o = document.createElement('option');
      o.value = it.id;
      o.textContent = it.name;
      sel.appendChild(o);
    });
    sel.value = (items || []).some((it) => it.id === cur) ? cur : '';
  }

  async function loadFolders() {
    const res = await NET.listFolders();
    state.folders = res.ok ? (res.folders || []) : [];
    fillSelect($('folderSel'), state.folders, L('بدون فولدر'));
    if (!res.ok && $('folderSel')) $('folderSel').disabled = true;
  }

  async function loadSections() {
    const res = await NET.listSections();
    state.sections = res.ok ? (res.sections || []) : [];
    fillSelect($('sectionSel'), state.sections, L('بدون قسم'));
    if (!res.ok && $('sectionSel')) $('sectionSel').disabled = true;
  }

  async function makeFolder() {
    const name = ($('newFolder').value || '').trim();
    if (!name) return;
    const res = await NET.createFolder(name);
    if (!res.ok) { setStatus(L('مقدرتش أعمل فولدر: ') + (res.message || res.reason || ''), 'bad'); return; }
    $('newFolder').value = '';
    $('newFolderRow').hidden = true;
    await loadFolders();
    $('folderSel').value = res.folder.id;
    setStatus(L('اتعمل الفولدر «' + res.folder.name + '» واتختار.'), 'ok');
  }

  async function makeSection() {
    const name = ($('newSection').value || '').trim();
    if (!name) return;
    const res = await NET.createSection(name);
    if (!res.ok) { setStatus(L('مقدرتش أعمل قسم: ') + (res.message || res.reason || ''), 'bad'); return; }
    $('newSection').value = '';
    $('newSectionRow').hidden = true;
    await loadSections();
    $('sectionSel').value = res.section.id;
    setStatus(L('اتعمل القسم «' + res.section.name + '» واتختار.'), 'ok');
  }

  /* v180: المصغرة = غلاف الريل الحقيقي (og:image عبر jina)، وإلا placeholder محايد */
  async function fixPoster() {
    if (state.item.thumb) { renderThumb(); return; }
    const tag = $('thumbTag');
    if (tag) tag.textContent = L('بجيب غلاف الريل…');
    const got = await NET.fetchPoster(state.item.url || '');
    if (got) {
      state.item.thumb = got;
      state.item.thumbSource = 'og:image';
      if ($('thumbUrl')) $('thumbUrl').value = got;
      if (tag) tag.textContent = L('غلاف الريل من فيسبوك');
    } else if (tag) {
      tag.textContent = L('مفيش غلاف متاح — دي صورة مؤقتة');
    }
    renderThumb();
  }

  function addNewTag() {
    const v = ($('newTag').value || '').trim();
    if (!v) return;
    if (!state.tags.some((t) => t.key === v)) state.tags.push({ key: v, name: v, color: '' });
    if (state.selected.indexOf(v) === -1) state.selected.push(v);
    $('newTag').value = '';
    renderTags();
  }

  async function signIn() {
    const email = ($('email').value || '').trim();
    const pass = $('pass').value || '';
    $('go').disabled = true;
    const res = await NET.signIn(email, pass);
    $('go').disabled = false;
    if (!res.ok) {
      $('signOut2').textContent = res.reason === 'bad-credentials' ? L('الإيميل أو كلمة السر غلط')
        : res.reason === 'network' ? L('مفيش نت')
        : L('الدخول فشل') + (res.message ? ': ' + res.message : '');
      $('signOut2').dataset.kind = 'bad';
      return;
    }
    $('pass').value = '';
    $('signOut2').textContent = '';
    await refreshWho();
    await loadTags();
    await loadFolders();
    await loadSections();
    void fixPoster();
    // v179: بعد الدخول بنكمّل على طول بالريل اللي اتعمله كليك يمين
    if ($('title').value.trim()) {
      setStatus(L('داخل ✓ — اضغط «احفظ في الأرشيف» وهيتحفظ الريل اللي عملت عليه كليك يمين.'), 'ok');
      try { $('save').focus(); } catch (e) { /* تجاهل */ }
    }
  }

  async function save() {
    if (!(await NET.signedIn())) { setStatus(L('محتاج تدخل الأول'), 'bad'); $('signCard').hidden = false; return; }
    if (!String($('title').value || '').trim()) {
      setStatus(L('اكتب العنوان الأول — مش هحفظ عنوان فاضي.'), 'bad');
      try { $('title').focus(); } catch (e) {}
      return;
    }
    const btn = $('save');
    btn.disabled = true;
    setStatus(L('بيتحفظ…'), '');
    const res = await NET.saveItem({
      url: state.item.url,
      title: $('title').value,
      tags: state.selected,
      thumb: state.item.thumb,
      folderId: ($('folderSel') || {}).value || '',
      sectionId: ($('sectionSel') || {}).value || '',
      notes: ($('notes') || {}).value || ''
    });
    btn.disabled = false;
    if (!res.ok) {
      const msg = res.reason === 'bad-url' ? L('الرابط مش صالح — افتح صفحة الفيديو نفسها وجرب تاني')
        : res.reason === 'no-session' || res.reason === 'refresh-failed' ? L('محتاج تدخل الأول')
        : res.reason === 'offline' || res.reason === 'network' ? L('مفيش نت — الحفظ مش هينفع دلوقتي')
        : res.reason === 'not-configured' ? L('الإضافة مش مظبوطة على مشروع الأرشيف')
        : L('الحفظ فشل') + (res.reason ? ' (' + res.reason + ')' : '') + (res.message ? ': ' + res.message : '');
      setStatus(msg, 'bad');
      return;
    }
    setStatus(L('اتحفظ ✓') + ' — ' + (res.already ? L('كان موجود واتحدّث') : L('جديد')) + ' · ' + L('هيظهر في الأرشيف خلال لحظات.'), 'ok');
    await loadTags();
  }

  /* ===== الإقلاع ===== */
  async function boot() {
    applyLang();
    renderThumb();

    let pending = null;
    // v179: الحمولة بتيجي في الهاش (#p=base64) — مفيش اعتماد على storage.session
    const hash = String(location.hash || '');
    const m = /#p=([A-Za-z0-9_-]+)/.exec(hash);
    if (m) {
      try {
        const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        pending = JSON.parse(new TextDecoder().decode(bytes));
      } catch (e) { pending = null; }
    }
    if (!pending && hasExt() && token) {
      pending = await chrome.runtime.sendMessage({ type: 'fra-pending', token: token }).catch(() => null);
    }
    if (!pending) {
      pending = {
        url: params.get('url') || '',
        title: params.get('title') || '',
        thumb: params.get('thumb') || '',
        thumbSource: params.get('thumbSource') || ''
      };
    }
    if (pending && pending.error) setStatus(L('الإضافة واجهت مشكلة: ') + pending.error, 'bad');
    state.item = { url: pending.url || '', title: pending.title || '', thumb: pending.thumb || '', thumbSource: pending.thumbSource || '' };
    $('url').value = state.item.url;
    $('title').value = state.item.title;
    if (!state.item.thumb) setStatus(L('الصفحة مفيهاش صورة — بنعمل مصغرة من الرابط'), '');
    if (!state.item.title) {
      setStatus(L('مقدرتش أقرا عنوان الريل من الصفحة — اكتبه هنا قبل الحفظ.'), 'bad');
      try { $('title').focus(); } catch (e) {}
    }
    renderThumb();
    await refreshWho();
    // v180: بنحمّل دايمًا — لو مش داخل، loadTags بتقول «مش داخل» بدل ما تسيب البانل فاضي بلا تفسير
    await loadTags();
    await loadFolders();
    await loadSections();
    void fixPoster();
    if (!state.item.url) setStatus(L('مفيش رابط — اقفل النافذة واعمل كليك يمين على الريل تاني.'), 'bad');
  }

  $('lang').addEventListener('click', () => { lang = lang === 'en' ? 'ar' : 'en'; applyLang(); renderThumb(); });
  $('theme').addEventListener('click', applyTheme);
  $('go').addEventListener('click', signIn);
  $('fromApp').addEventListener('click', async () => {
    const got = await NET.appSession();
    if (got) { await NET.current(); await refreshWho(); await loadTags(); setStatus(L('اتاخدت الجلسة من الأرشيف ✓'), 'ok'); }
    else setStatus(L('مفيش جلسة في الأرشيف — افتح الأرشيف وسجّل دخول فيه الأول.'), 'bad');
  });
  if ($('tagSearch')) $('tagSearch').addEventListener('input', () => { state.tagQuery = $('tagSearch').value; renderTags(); });
  if ($('newFolderBtn')) $('newFolderBtn').addEventListener('click', () => { $('newFolderRow').hidden = !$('newFolderRow').hidden; });
  if ($('newFolderSave')) $('newFolderSave').addEventListener('click', makeFolder);
  if ($('newSectionBtn')) $('newSectionBtn').addEventListener('click', () => { $('newSectionRow').hidden = !$('newSectionRow').hidden; });
  if ($('newSectionSave')) $('newSectionSave').addEventListener('click', makeSection);
  $('addTag').addEventListener('click', addNewTag);
  $('newTag').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); addNewTag(); } });
  $('save').addEventListener('click', save);
  $('thumbUrl').addEventListener('input', () => { state.item.thumb = $('thumbUrl').value.trim(); renderThumb(); });
  $('url').addEventListener('input', () => { state.item.url = $('url').value.trim(); if (!state.item.thumb) renderThumb(); });
  $('title').addEventListener('input', () => { state.item.title = $('title').value; });

  window.FRA_PANEL = { state, save, signIn, loadTags, loadFolders, loadSections, makeFolder, makeSection, addNewTag, renderTags, fixPoster, boot };
  boot();
})();
