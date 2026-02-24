/**
 * Account-Manager Screen
 *
 * Zeigt den aktuellen Verbindungsstatus und ermöglicht:
 *  - QR-Code scannen → ANTENNAPOD_REGISTRATION senden
 *  - Konto trennen (Logout)
 *  - Details des verknüpften Kontos anzeigen
 */
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Typography } from '../../theme';
import { useAccountStore } from '../../store';
import { sendRegistration, loadAccountState, clearAccountState } from '../../revolution/messaging/client';

export default function AccountManagerScreen({ navigation }) {
  const { account, registrationStatus, registrationError, setAccount, clearAccount, setRegistrationStatus } =
    useAccountStore();

  // Beim ersten Laden gespeicherten Account aus AsyncStorage laden
  useEffect(() => {
    (async () => {
      const saved = await loadAccountState();
      if (saved && !account) {
        setAccount(saved);
      }
    })();
  }, []);

  // ── QR-Scan starten ──────────────────────────────────────────────────────
  function startQRScan() {
    setRegistrationStatus('scanning');
    navigation.navigate('QRScanner', {
      onScanned: handleQRScanned,
      onCancel: () => setRegistrationStatus('idle'),
    });
  }

  // ── QR-Code verarbeiten ──────────────────────────────────────────────────
  async function handleQRScanned(qrData) {
    setRegistrationStatus('registering');
    try {
      await sendRegistration(qrData);
      const saved = await loadAccountState();
      setAccount(saved);
      setRegistrationStatus('success');
    } catch (err) {
      setRegistrationStatus('error', err.message);
      Alert.alert('Registrierung fehlgeschlagen', err.message);
    }
  }

  // ── Konto trennen ────────────────────────────────────────────────────────
  function handleLogout() {
    Alert.alert(
      'Konto trennen',
      'Möchtest du die Verbindung zum Messaging-Server wirklich trennen? Deine lokalen Schlüssel werden gelöscht.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Trennen',
          style: 'destructive',
          onPress: async () => {
            await clearAccountState();
            clearAccount();
          },
        },
      ],
    );
  }

  // ── UI ───────────────────────────────────────────────────────────────────
  const isRegistering = registrationStatus === 'registering';
  const isConnected = !!account;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Status-Header */}
      <View style={[styles.statusCard, isConnected ? styles.statusConnected : styles.statusDisconnected]}>
        <Ionicons
          name={isConnected ? 'shield-checkmark' : 'shield-outline'}
          size={40}
          color={isConnected ? Colors.success : Colors.textSecondary}
        />
        <Text style={styles.statusTitle}>
          {isConnected ? 'Verbunden' : 'Nicht verbunden'}
        </Text>
        <Text style={styles.statusSubtitle}>
          {isConnected
            ? `Revolution Messaging aktiv`
            : 'Scanne den QR-Code der Revolution-Webseite'}
        </Text>
      </View>

      {/* Account-Details (wenn verbunden) */}
      {isConnected && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Verbindungsdetails</Text>

          <DetailRow label="Server" value={account.serverUrl} />
          <DetailRow label="Gruppe" value={account.groupId} />
          <DetailRow
            label="Eigener Signing-Key"
            value={truncate(account.signingPublicKey)}
          />
          <DetailRow
            label="Eigener Encryption-Key"
            value={truncate(account.encryptionPublicKey)}
          />
          <DetailRow
            label="Website-Key"
            value={truncate(account.websiteSpk)}
          />
          <DetailRow
            label="Registriert"
            value={account.registeredAt ? new Date(account.registeredAt).toLocaleString('de-DE') : '–'}
          />
        </View>
      )}

      {/* Warnung: localhost nicht vom Handy erreichbar */}
      {isConnected && account.serverUrl &&
        (account.serverUrl.includes('localhost') || account.serverUrl.includes('127.0.0.1')) && (
        <View style={styles.warnBox}>
          <Ionicons name="warning-outline" size={18} color={Colors.warning} />
          <Text style={styles.warnText}>
            Server-URL enthält „localhost" – vom Handy aus nicht erreichbar!{'\n'}
            Der QR-Code muss die LAN-IP enthalten (z.B. 192.168.178.130).
          </Text>
        </View>
      )}

      {/* Fehler-Anzeige */}
      {registrationStatus === 'error' && registrationError && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={18} color={Colors.error} />
          <Text style={styles.errorText}>{registrationError}</Text>
        </View>
      )}

      {/* Aktions-Buttons */}
      <View style={styles.actions}>
        {!isConnected && (
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary, isRegistering && styles.buttonDisabled]}
            onPress={startQRScan}
            disabled={isRegistering}
          >
            {isRegistering ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="qr-code-outline" size={20} color="#fff" />
            )}
            <Text style={styles.buttonText}>
              {isRegistering ? 'Wird registriert…' : 'QR-Code scannen'}
            </Text>
          </TouchableOpacity>
        )}

        {isConnected && (
          <>
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={startQRScan}
            >
              <Ionicons name="refresh-outline" size={20} color={Colors.primary} />
              <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Erneut verbinden</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.buttonDanger]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color={Colors.error} />
              <Text style={[styles.buttonText, { color: Colors.error }]}>Konto trennen</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Info-Box */}
      <View style={styles.infoBox}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.textSecondary} />
        <Text style={styles.infoText}>
          Durch das Verbinden mit einem Revolution-Konto können Podcast-Bewertungen sicher
          übertragen werden. Deine privaten Schlüssel verlassen dieses Gerät nie.
        </Text>
      </View>
    </ScrollView>
  );
}

// ─── Hilfskomponente ─────────────────────────────────────────────────────────

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1} ellipsizeMode="middle">
        {value ?? '–'}
      </Text>
    </View>
  );
}

function truncate(str, len = 20) {
  if (!str) return '–';
  if (str.length <= len * 2 + 3) return str;
  return `${str.slice(0, len)}…${str.slice(-8)}`;
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingBottom: Spacing.xl },

  statusCard: {
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: 16,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  statusConnected: { backgroundColor: 'rgba(76,175,80,0.12)' },
  statusDisconnected: { backgroundColor: Colors.surface },

  statusTitle: { ...Typography.heading2, color: Colors.text },
  statusSubtitle: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center' },

  section: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: 2,
  },
  sectionTitle: {
    ...Typography.label,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  detailLabel: { ...Typography.bodySmall, color: Colors.textSecondary, flex: 1 },
  detailValue: { ...Typography.bodySmall, color: Colors.text, flex: 2, textAlign: 'right' },

  warnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255,152,0,0.12)',
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  warnText: { ...Typography.bodySmall, color: Colors.warning, flex: 1, lineHeight: 18 },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(207,102,121,0.12)',
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: { ...Typography.bodySmall, color: Colors.error, flex: 1 },

  actions: { gap: Spacing.sm, marginBottom: Spacing.md },

  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonPrimary: { backgroundColor: Colors.primary },
  buttonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  buttonDanger: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.error,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { ...Typography.body, color: '#fff', fontWeight: '600' },
  buttonTextSecondary: { color: Colors.primary },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: 8,
    padding: Spacing.md,
  },
  infoText: { ...Typography.bodySmall, color: Colors.textSecondary, flex: 1, lineHeight: 18 },
});
