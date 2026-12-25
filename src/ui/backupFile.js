// Version 1 fixes the crypto parameters. Never accept work factors or algorithms
// from an imported file. The protected envelope reveals no plan names or notes.
const LOCKED = 'retirement-planner-locked';
export const MAX_FILE_BYTES = 32 * 1024 * 1024;
const encoder = new TextEncoder();

function encode(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

function decode(text) {
  if (typeof text !== 'string') throw Error();
  return Uint8Array.from(atob(text), character => character.charCodeAt(0));
}

function checkCrypto() {
  if (!globalThis.crypto?.subtle) throw Error('This browser can’t open protected files here. Use the planner on localhost or a secure connection.');
}

async function fileKey(password, salt, usage) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    {name:'PBKDF2', hash:'SHA-256', salt, iterations:600000}, material,
    {name:'AES-GCM', length:256}, false, [usage]
  );
}

export async function encodeBackup(data, password = null) {
  let text = JSON.stringify(data);
  if (password !== null) {
    checkCrypto();
    if (typeof password !== 'string' || password.trim().length < 12)
      throw Error('Choose a password with at least 12 characters.');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await fileKey(password, salt, 'encrypt');
    const encrypted = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, encoder.encode(text));
    text = JSON.stringify({
      format:LOCKED, version:1, salt:encode(salt), iv:encode(iv), encrypted:encode(new Uint8Array(encrypted)),
    });
  }
  if (encoder.encode(text).length > MAX_FILE_BYTES) throw Error('This file exceeds the 32 MB backup limit.');
  return text;
}

export function readEnvelope(text) {
  if (encoder.encode(text).length > MAX_FILE_BYTES) throw Error('Choose a backup file under 32 MB.');
  let value;
  try { value = JSON.parse(text); } catch {
    throw Error('This file couldn’t be read. Choose a complete backup downloaded from the planner.');
  }
  if (value?.version !== 1 || ![LOCKED,'retirement-planner-backup'].includes(value?.format))
    throw Error('Choose a complete backup from this version of the planner. For an individual plan, use “Import a plan”.');
  return {locked:value.format === LOCKED, value};
}

export async function unlockBackup(envelope, password) {
  checkCrypto();
  try {
    const salt = decode(envelope.salt);
    const iv = decode(envelope.iv);
    if (salt.length !== 16 || iv.length !== 12) throw Error();
    const key = await fileKey(password, salt, 'decrypt');
    const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv}, key, decode(envelope.encrypted));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    throw Error('We couldn’t open the backup. Check your password or try another copy of the file.');
  }
}
