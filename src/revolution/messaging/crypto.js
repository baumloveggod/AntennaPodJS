/**
 * Messaging Crypto – libsodium-wrappers für React Native
 * Ed25519 (Signing) + X25519 (Encryption)
 */
import _sodium from 'libsodium-wrappers';

let sodiumReady = false;

async function ensureSodiumReady() {
  if (!sodiumReady) {
    await _sodium.ready;
    sodiumReady = true;
  }
  return _sodium;
}

/**
 * X25519-Keypair für Verschlüsselung generieren
 */
export async function generateKeyPair() {
  const sodium = await ensureSodiumReady();
  const kp = sodium.crypto_box_keypair();
  return {
    publicKey: sodium.to_base64(kp.publicKey),
    privateKey: sodium.to_base64(kp.privateKey),
  };
}

/**
 * Ed25519-Keypair für Signierung generieren
 */
export async function generateSigningKeyPair() {
  const sodium = await ensureSodiumReady();
  const kp = sodium.crypto_sign_keypair();
  return {
    publicKey: sodium.to_base64(kp.publicKey),
    privateKey: sodium.to_base64(kp.privateKey),
  };
}

/**
 * Nachricht mit X25519 box verschlüsseln
 * @returns {{ ciphertext: string, nonce: string }}
 */
export async function encryptMessage(message, recipientPublicKeyB64, senderPrivateKeyB64) {
  const sodium = await ensureSodiumReady();
  const nonce = sodium.randombytes_buf(sodium.crypto_box_NONCEBYTES);
  const ciphertext = sodium.crypto_box_easy(
    sodium.from_string(message),
    nonce,
    sodium.from_base64(recipientPublicKeyB64),
    sodium.from_base64(senderPrivateKeyB64),
  );
  return {
    ciphertext: sodium.to_base64(ciphertext),
    nonce: sodium.to_base64(nonce),
  };
}

/**
 * Ed25519-Signatur über message (string) erzeugen
 * @returns {string} base64-kodierte Signatur
 */
export async function signMessage(message, privateKeyB64) {
  const sodium = await ensureSodiumReady();
  const sig = sodium.crypto_sign_detached(
    sodium.from_string(message),
    sodium.from_base64(privateKeyB64),
  );
  return sodium.to_base64(sig);
}

/**
 * Kryptografisch sicheres Nonce generieren (24 Bytes)
 */
export async function generateNonce() {
  const sodium = await ensureSodiumReady();
  return sodium.to_base64(sodium.randombytes_buf(24));
}
