import client from './client';

interface PublicKeyResponse {
  code: number;
  message: string;
  data: {
    public_key: string;
  };
}

let cachedPublicKey: CryptoKey | null = null;

export async function encryptPassword(password: string) {
  const publicKey = await getPublicKey();
  const payload = JSON.stringify({
    password,
    timestamp: Date.now()
  });
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    publicKey,
    new TextEncoder().encode(payload)
  );

  return arrayBufferToBase64(ciphertext);
}

async function getPublicKey() {
  if (cachedPublicKey) {
    return cachedPublicKey;
  }

  if (!window.crypto?.subtle) {
    throw new Error('当前浏览器不支持密码加密，请更换浏览器后重试');
  }

  const { data } = await client.get<PublicKeyResponse>('/auth/public-key');
  cachedPublicKey = await window.crypto.subtle.importKey(
    'spki',
    pemToArrayBuffer(data.data.public_key),
    {
      name: 'RSA-OAEP',
      hash: 'SHA-256'
    },
    false,
    ['encrypt']
  );

  return cachedPublicKey;
}

function pemToArrayBuffer(pem: string) {
  const base64 = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s/g, '');
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return window.btoa(binary);
}
