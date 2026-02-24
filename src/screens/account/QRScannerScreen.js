/**
 * QR-Code-Scanner für die Registrierung beim Messaging-Server.
 *
 * Erwartet QR-Codes im JSON-Format (generiert von clients.html):
 *   { "rev": 1, "mpk": "...", "spk": "...", "fp": "...",
 *     "gid": "...", "tok": "...", "jwt": "...", "msurl": "http://192.168.x.y:4200" }
 *
 * Felder:
 *   mpk   – Website-encryptionPublicKey (X25519, base64)
 *   spk   – Website-signingPublicKey (Ed25519, base64)
 *   gid   – groupId
 *   tok   – X-Allowlist-Token
 *   jwt   – Bearer-JWT des Nutzers
 *   msurl – Messaging-Server-URL (LAN-IP, damit Handy im WLAN erreichbar)
 */
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Colors, Spacing, Typography } from '../../theme';

export default function QRScannerScreen({ navigation, route }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  const onCancel = route?.params?.onCancel;
  const onScanned = route?.params?.onScanned;

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  function handleBarCodeScanned({ data }) {
    if (scanned) return;
    setScanned(true);

    try {
      const parsed = parseQRData(data);
      if (onScanned) {
        onScanned(parsed);
      }
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Ungültiger QR-Code',
        err.message,
        [{ text: 'Erneut versuchen', onPress: () => setScanned(false) }],
      );
    }
  }

  if (!permission) {
    return <View style={styles.center}><Text style={styles.text}>Kamera wird initialisiert…</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Kamera-Zugriff erforderlich</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Zugriff erlauben</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />

      {/* Overlay */}
      <View style={styles.overlay}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => { onCancel?.(); navigation.goBack(); }}>
            <Text style={styles.cancelText}>Abbrechen</Text>
          </TouchableOpacity>
          <Text style={styles.titleText}>QR-Code scannen</Text>
          <View style={{ width: 80 }} />
        </View>

        <View style={styles.scanArea}>
          <View style={styles.corner} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
        </View>

        <Text style={styles.hintText}>
          Halte die Kamera über den QR-Code der Revolution-Webseite
        </Text>
      </View>
    </View>
  );
}

// ─── QR-Daten parsen ─────────────────────────────────────────────────────────

function parseQRData(raw) {
  let obj;
  try {
    obj = JSON.parse(raw);
  } catch {
    throw new Error('Kein gültiger QR-Code. Erwartet JSON-Format von clients.html.');
  }

  if (obj.rev !== 1) {
    throw new Error(`Unbekannte QR-Version: ${obj.rev}. Erwartet: 1`);
  }

  const { spk, mpk, gid, tok, jwt, msurl } = obj;

  if (!spk || !mpk || !gid || !tok) {
    throw new Error('QR-Code unvollständig. Pflichtfelder: spk, mpk, gid, tok');
  }
  if (!jwt) {
    throw new Error('QR-Code enthält kein JWT. Bitte QR-Code neu generieren.');
  }

  const serverUrl = msurl || 'http://localhost:4200';

  return { spk, mpk, gid, tok, jwt, url: serverUrl };
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const SCAN_SIZE = 240;
const CORNER_SIZE = 24;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  text: { ...Typography.body, color: Colors.text, textAlign: 'center', marginBottom: Spacing.md },
  button: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  buttonText: { ...Typography.body, color: '#fff', fontWeight: '600' },

  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xl,
  },

  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
  },
  cancelText: { color: Colors.primary, fontSize: 16 },
  titleText: { color: '#fff', fontSize: 17, fontWeight: '600' },

  scanArea: {
    width: SCAN_SIZE,
    height: SCAN_SIZE,
    position: 'relative',
  },

  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: Colors.primary,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    top: 0,
    left: 0,
  },
  cornerTR: { left: undefined, right: 0, borderLeftWidth: 0, borderRightWidth: CORNER_THICKNESS },
  cornerBL: { top: undefined, bottom: 0, borderTopWidth: 0, borderBottomWidth: CORNER_THICKNESS },
  cornerBR: {
    top: undefined, bottom: 0, left: undefined, right: 0,
    borderTopWidth: 0, borderLeftWidth: 0,
    borderBottomWidth: CORNER_THICKNESS, borderRightWidth: CORNER_THICKNESS,
  },

  hintText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
});
