/* AES-GCM + PBKDF2-SHA256 helpers (WebCrypto). Works in browsers and Node 20+. */
(function (root) {
  const subtle = (root.crypto || require('node:crypto').webcrypto).subtle;
  const getRandom = (n) => (root.crypto || require('node:crypto').webcrypto).getRandomValues(new Uint8Array(n));
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64e = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function deriveKey(password, salt, iterations) {
    const base = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base,
      { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  }
  async function encryptJSON(obj, password, iterations) {
    const salt = getRandom(16), iv = getRandom(12);
    const key = await deriveKey(password, salt, iterations);
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))));
    return { v: 1, kdf: 'PBKDF2-SHA256', iter: iterations, alg: 'AES-256-GCM', salt: b64e(salt), iv: b64e(iv), ct: b64e(ct) };
  }
  async function decryptWithKey(blob, key) {
    const pt = await subtle.decrypt({ name: 'AES-GCM', iv: b64d(blob.iv) }, key, b64d(blob.ct));
    return JSON.parse(dec.decode(pt));
  }
  async function decryptJSON(blob, password) {
    const key = await deriveKey(password, b64d(blob.salt), blob.iter);
    return { data: await decryptWithKey(blob, key), key };
  }
  async function exportKey(key) { return b64e(new Uint8Array(await subtle.exportKey('raw', key))); }
  async function importKey(b64) { return subtle.importKey('raw', b64d(b64), 'AES-GCM', false, ['decrypt']); }

  const api = { encryptJSON, decryptJSON, decryptWithKey, exportKey, importKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SBCrypto = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
