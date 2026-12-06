(function () {
  'use strict';
  const LS = 'sbreader.unlock.v1';
  const AGES = ['0-2', '3-4', '5-6', '7-8', '9-10'];
  const CATS = ['Adventure and Action', 'Animals and Nature', 'Bedtime and Calming', 'Educational and Learning', 'Family and Friendship', 'Fantasy and Magic'];
  const EMO = { 'Adventure and Action': '🚀', 'Animals and Nature': '🦁', 'Bedtime and Calming': '🌙', 'Educational and Learning': '🔤', 'Family and Friendship': '🤝', 'Fantasy and Magic': '🦄' };
  const COLORS = ['#e17055', '#0984e3', '#00b894', '#6c5ce7', '#e84393', '#f39c12', '#16a085', '#d35400', '#8e44ad', '#2980b9', '#c0392b', '#27ae60'];
  const $ = (id) => document.getElementById(id);
  let blob, books = [], fAge = null, fCat = null, q = '';

  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

  async function loadBlob() {
    if (!blob) blob = await (await fetch('catalog.enc.json', { cache: 'no-cache' })).json();
    return blob;
  }
  async function tryRemembered() {
    let saved; try { saved = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
    if (!saved) return false;
    try {
      const b = await loadBlob();
      if (saved.salt !== b.salt) throw 0;
      show(await SBCrypto.decryptWithKey(b, await SBCrypto.importKey(saved.key)));
      return true;
    } catch (e) { localStorage.removeItem(LS); return false; }
  }
  async function unlock(ev) {
    ev.preventDefault();
    const msg = $('lockMsg'), btn = $('unlockBtn'); msg.textContent = ''; btn.disabled = true; btn.textContent = 'Opening…';
    try {
      const b = await loadBlob();
      const { data, key } = await SBCrypto.decryptJSON(b, $('pw').value);
      if ($('remember').checked) localStorage.setItem(LS, JSON.stringify({ salt: b.salt, key: await SBCrypto.exportKey(key) }));
      $('pw').value = '';
      show(data);
    } catch (e) { msg.textContent = 'That password did not work. Try again.'; }
    btn.disabled = false; btn.textContent = 'Open';
  }
  function show(data) {
    books = data.books;
    $('lock').hidden = true; $('app').hidden = false;
    chips('ageChips', 'Ages', AGES, (v) => 'Ages ' + v, () => fAge, (v) => { fAge = v; });
    chips('catChips', 'All topics', CATS, (v) => (EMO[v] || '') + ' ' + v, () => fCat, (v) => { fCat = v; }, 'cat');
    render();
  }
  function chips(id, allLabel, vals, label, get, set, cls) {
    const box = $(id); box.className = 'chips ' + (cls || ''); box.textContent = '';
    const mk = (text, v) => {
      const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = text;
      b.setAttribute('aria-pressed', String(get() === v));
      b.onclick = () => { set(v); [...box.children].forEach((c) => c.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); render(); };
      box.appendChild(b);
    };
    mk(allLabel === 'Ages' ? 'All ages' : allLabel, null);
    vals.forEach((v) => mk(label(v), v));
  }
  function render() {
    const ql = q.trim().toLowerCase();
    const list = books.filter((b) => (!fAge || b.a.includes(fAge)) && (!fCat || b.c.includes(fCat)) && (!ql || b.t.toLowerCase().includes(ql)));
    const grid = $('grid'); grid.textContent = '';
    const frag = document.createDocumentFragment();
    for (const b of list) {
      const a = document.createElement('a');
      a.className = 'book'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.href = 'https://drive.google.com/file/d/' + encodeURIComponent(b.id) + '/view';
      a.style.background = 'linear-gradient(145deg,' + COLORS[hash(b.t) % COLORS.length] + ',' + COLORS[(hash(b.t) + 5) % COLORS.length] + ')';
      const e = document.createElement('div'); e.className = 'emo'; e.textContent = EMO[b.c[0]] || '📖';
      const t = document.createElement('div'); t.className = 'ttl'; t.textContent = b.t;
      const g = document.createElement('div'); g.className = 'ages';
      g.textContent = 'Ages ' + (b.a.length > 1 ? b.a[0].split('-')[0] + '–' + b.a[b.a.length - 1].split('-')[1] : b.a[0] || '');
      a.append(e, t, g); frag.appendChild(a);
    }
    grid.appendChild(frag);
    $('count').textContent = list.length + (list.length === 1 ? ' story' : ' stories');
    $('empty').hidden = list.length > 0;
  }
  function lock() { localStorage.removeItem(LS); books = []; $('grid').textContent = ''; $('app').hidden = true; $('lock').hidden = false; fAge = fCat = null; q = ''; $('search').value = ''; }

  $('lockForm').addEventListener('submit', unlock);
  $('lockBtn').onclick = lock;
  $('search').addEventListener('input', (e) => { q = e.target.value; render(); });
  tryRemembered();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
