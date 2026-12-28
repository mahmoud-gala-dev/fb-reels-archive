const test = require('node:test');
const assert = require('node:assert/strict');
const { bootApp, entry } = require('./helpers/dom.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const storage = { entries: [entry({ id: 'a1', title: 'A' }), entry({ id: 'a2', title: 'B' }), entry({ id: 'a3', title: 'C' })], prefs: {} };

test('boot directly on a watch url (refresh on reel page)', async () => {
  const { app, doc } = await bootApp({ storage, url: 'https://example.test/#/watch/a2' });
  await wait(120);
  console.log('refresh pos=', JSON.stringify(doc.getElementById('watchPos').textContent),
    'prevDis=', doc.getElementById('watchPrev').disabled, 'nextDis=', doc.getElementById('watchNext').disabled);
  doc.getElementById('watchNext').click();
  await wait(80);
  console.log('after next click hash=', doc.defaultView.location.hash);
});

test('filtered view with a single item', async () => {
  const { app, doc } = await bootApp({ storage });
  app.filter().tags = ['فيسبوك'];
  app.renderGrid();
  await wait(80);
  app.navigateTo('#/watch/a2');
  await wait(80);
  console.log('filtered pos=', JSON.stringify(doc.getElementById('watchPos').textContent),
    'prevDis=', doc.getElementById('watchPrev').disabled, 'nextDis=', doc.getElementById('watchNext').disabled);
});
