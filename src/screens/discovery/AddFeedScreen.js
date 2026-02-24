import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { subscribeFeed } from '../../services/feedUpdater';
import { Colors, Spacing, Typography, Radii } from '../../theme';

export default function AddFeedScreen({ navigation }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const subscribe = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http')) {
      Alert.alert('Ungültige URL', 'Bitte gib eine gültige Feed-URL ein (https://...)');
      return;
    }
    setLoading(true);
    try {
      await subscribeFeed(trimmed);
      navigation.navigate('Subscriptions');
    } catch (e) {
      Alert.alert('Fehler', `Konnte Feed nicht hinzufügen:\n${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Ionicons name="link" size={64} color={Colors.primary} style={styles.icon} />
        <Text style={styles.title}>Feed-URL eingeben</Text>
        <Text style={styles.subtitle}>
          Gib die RSS- oder Atom-Feed-URL eines Podcasts ein
        </Text>

        <TextInput
          style={styles.input}
          value={url}
          onChangeText={setUrl}
          placeholder="https://example.com/podcast.rss"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={subscribe}
          autoFocus
        />

        <TouchableOpacity
          style={[styles.submitBtn, (!url.trim() || loading) && styles.submitBtnDisabled]}
          onPress={subscribe}
          disabled={!url.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color={Colors.text} />
          ) : (
            <>
              <Ionicons name="add-circle" size={20} color={Colors.text} style={{ marginRight: 8 }} />
              <Text style={styles.submitBtnText}>Podcast abonnieren</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.hint}>
          Beispiele:{'\n'}
          https://feeds.simplecast.com/...{'\n'}
          https://anchor.fm/s/.../podcast/rss
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, padding: Spacing.xl, alignItems: 'center', justifyContent: 'center' },
  icon: { marginBottom: Spacing.lg },
  title: { ...Typography.heading2, color: Colors.text, textAlign: 'center' },
  subtitle: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: Spacing.xl },
  input: {
    width: '100%', backgroundColor: Colors.surface,
    borderRadius: Radii.md, borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.md, color: Colors.text, fontSize: 15,
    marginBottom: Spacing.md,
  },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.primary, borderRadius: Radii.full,
    paddingVertical: 14, paddingHorizontal: Spacing.xl, width: '100%',
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { ...Typography.body, color: Colors.text, fontWeight: '700' },
  hint: {
    ...Typography.caption, color: Colors.textMuted,
    textAlign: 'center', marginTop: Spacing.xl, lineHeight: 20,
  },
});
