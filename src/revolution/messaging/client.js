/**
 * Messaging Client für AntennaPod
 *
 * Baut ANTENNAPOD_REGISTRATION-Nachrichten und sendet sie via HTTP
 * an den Messaging-Server (kein postMessage, kein localStorage).
 *
 * Ablauf:
 *   1. QR-Code scannen → { spk, mpk, gid, tok, jwt }
 *   2. Eigene Schlüssel aus AsyncStorage laden oder neu generieren
 *   3. ANTENNAPOD_REGISTRATION aufbauen, signieren, senden
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  generateKeyPair,
  generateSigningKeyPair,
  encryptMessage,
  signMessage,
  generateNonce,
} from './crypto';

const STORAGE_KEY_KEYPAIR = 'rev_messaging_keypair';
const STORAGE_KEY_SIGNING = 'rev_messaging_signing_keypair';
const STORAGE_KEY_ACCOUNT = 'rev_account_state';

// ─── Schlüsselverwaltung ───────────────────────────────────────────────────

/**
 * Lädt bestehende Schlüssel aus AsyncStorage oder generiert neue.
 * @returns {{ keyPair, signingKeyPair }}
 */
export async function loadOrCreateKeys() {
  const [kpRaw, skpRaw] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEY_KEYPAIR),
    AsyncStorage.getItem(STORAGE_KEY_SIGNING),
  ]);

  if (kpRaw && skpRaw) {
    return {
      keyPair: JSON.parse(kpRaw),
      signingKeyPair: JSON.parse(skpRaw),
    };
  }

  const keyPair = await generateKeyPair();
  const signingKeyPair = await generateSigningKeyPair();

  await AsyncStorage.multiSet([
    [STORAGE_KEY_KEYPAIR, JSON.stringify(keyPair)],
    [STORAGE_KEY_SIGNING, JSON.stringify(signingKeyPair)],
  ]);

  return { keyPair, signingKeyPair };
}

// ─── Account-State ─────────────────────────────────────────────────────────

/**
 * Gibt den gespeicherten Account-State zurück (oder null).
 */
export async function loadAccountState() {
  const raw = await AsyncStorage.getItem(STORAGE_KEY_ACCOUNT);
  return raw ? JSON.parse(raw) : null;
}

/**
 * Speichert Account-State persistent.
 */
export async function saveAccountState(state) {
  await AsyncStorage.setItem(STORAGE_KEY_ACCOUNT, JSON.stringify(state));
}

/**
 * Löscht Account-State und Schlüssel (Logout).
 */
export async function clearAccountState() {
  await AsyncStorage.multiRemove([
    STORAGE_KEY_ACCOUNT,
    STORAGE_KEY_KEYPAIR,
    STORAGE_KEY_SIGNING,
  ]);
}

// ─── ANTENNAPOD_REGISTRATION ───────────────────────────────────────────────

/**
 * Baut und sendet eine ANTENNAPOD_REGISTRATION-Nachricht.
 *
 * @param {Object} qrData - Gescannte QR-Code-Daten:
 *   {
 *     spk: string,   // Website-signingPublicKey (Empfänger)
 *     mpk: string,   // Website-encryptionPublicKey (X25519)
 *     gid: string,   // groupId
 *     tok: string,   // X-Allowlist-Token
 *     jwt: string,   // Bearer-JWT für /clients/claim
 *     url: string,   // Messaging-Server-URL (z.B. http://localhost:4200)
 *   }
 * @returns {Object} Server-Response
 */
export async function sendRegistration(qrData) {
  const { spk, mpk, gid, tok, jwt, url } = qrData;

  // localhost funktioniert vom Handy aus nicht – muss die LAN-IP des Servers sein
  const serverUrl = url || 'http://localhost:4200';
  if (serverUrl.includes('localhost') || serverUrl.includes('127.0.0.1')) {
    console.warn(
      '[MessagingClient] ⚠️ Server-URL enthält localhost – vom Handy aus nicht erreichbar!\n' +
      'Der QR-Code muss die LAN-IP des Servers enthalten (z.B. http://192.168.178.130:4200).',
    );
  }

  if (!spk || !mpk || !gid || !tok || !jwt) {
    throw new Error('QR-Code unvollständig: spk, mpk, gid, tok und jwt erforderlich');
  }

  const { keyPair, signingKeyPair } = await loadOrCreateKeys();

  // ── Payload für die Website (verschlüsselt mit Website-mpk) ──
  const innerPayload = JSON.stringify({
    type: 'ANTENNAPOD_REGISTRATION',
    senderPublicKey: keyPair.publicKey,
    senderSigningKey: signingKeyPair.publicKey,
    appVersion: '1.0',
  });

  const { ciphertext, nonce } = await encryptMessage(
    innerPayload,
    mpk,                        // Website-encryptionPublicKey
    keyPair.privateKey,         // Eigener encryption-PrivateKey
  );

  // ── Nachrichtenrahmen ohne Signatur ──
  const messageId = generateUUID();
  const message = {
    id: messageId,
    type: 'ANTENNAPOD_REGISTRATION',
    sender: signingKeyPair.publicKey,
    recipients: [spk],
    payload: {
      [spk]: { ciphertext, nonce },
    },
    senderPublicKey: keyPair.publicKey,
    senderSigningKey: signingKeyPair.publicKey,
    timestamp: Date.now(),
    nonce: await generateNonce(),
  };

  // ── Ed25519-Signatur über alles ohne signature-Feld ──
  message.signature = await signMessage(
    JSON.stringify(message),
    signingKeyPair.privateKey,
  );

  // ── HTTP POST an /send ──
  const response = await fetch(`${serverUrl}/send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${jwt}`,
      'X-Allowlist-Token': tok,
      'X-Client-API-Version': '1.0',
    },
    body: JSON.stringify({ message, groupId: gid }),
  });

  if (!response.ok) {
    const err = await response.text().catch(() => response.statusText);
    throw new Error(`Registrierung fehlgeschlagen (${response.status}): ${err}`);
  }

  const result = await response.json();

  // ── Account-State speichern ──
  await saveAccountState({
    groupId: gid,
    serverUrl: serverUrl,
    jwt,
    allowlistToken: tok,
    websiteSpk: spk,
    websiteMpk: mpk,
    encryptionPublicKey: keyPair.publicKey,
    signingPublicKey: signingKeyPair.publicKey,
    registeredAt: Date.now(),
  });

  return result;
}

// ─── Hilfsfunktionen ───────────────────────────────────────────────────────

function generateUUID() {
  // React Native hat kein crypto.randomUUID() auf allen Plattformen
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
