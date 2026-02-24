import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore } from '../../store';
import { Colors, Spacing, Typography, Radii } from '../../theme';

export default function SettingsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const settings = useSettingsStore();

  const Row = ({ icon, label, value, onPress, toggle, toggleValue, onToggle }) => (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={onPress ? 0.7 : 1}>
      <Ionicons name={icon} size={22} color={Colors.textSecondary} style={styles.rowIcon} />
      <View style={styles.rowContent}>
        <Text style={styles.rowLabel}>{label}</Text>
        {value && <Text style={styles.rowValue}>{value}</Text>}
      </View>
      {toggle && (
        <Switch
          value={toggleValue}
          onValueChange={onToggle}
          trackColor={{ false: Colors.surfaceVariant, true: Colors.primary }}
          thumbColor={Colors.text}
        />
      )}
      {onPress && !toggle && (
        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
      )}
    </TouchableOpacity>
  );

  const Section = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <Section title="WIEDERGABE">
          <Row
            icon="speedometer-outline"
            label="Wiedergabegeschwindigkeit"
            value={`${settings.playbackSpeed}x`}
            onPress={() => {}}
          />
          <Row
            icon="refresh-outline"
            label="Rückspulen (Sekunden)"
            value={`${settings.rewindSeconds}s`}
            onPress={() => {}}
          />
          <Row
            icon="play-skip-forward-outline"
            label="Vorspulen (Sekunden)"
            value={`${settings.fastForwardSeconds}s`}
            onPress={() => {}}
          />
        </Section>

        <Section title="DOWNLOADS">
          <Row
            icon="wifi-outline"
            label="Nur über WLAN laden"
            toggle
            toggleValue={settings.downloadOnWifiOnly}
            onToggle={(v) => settings.updateSetting('downloadOnWifiOnly', v)}
          />
          <Row
            icon="download-outline"
            label="Automatisch herunterladen"
            toggle
            toggleValue={settings.autoDownloadEnabled}
            onToggle={(v) => settings.updateSetting('autoDownloadEnabled', v)}
          />
        </Section>

        <Section title="SPEICHER">
          <Row
            icon="trash-outline"
            label="Automatisch löschen"
            toggle
            toggleValue={settings.autoDeleteEnabled}
            onToggle={(v) => settings.updateSetting('autoDeleteEnabled', v)}
          />
        </Section>

        <Section title="DESIGN">
          <Row
            icon="moon-outline"
            label="Erscheinungsbild"
            value={settings.theme === 'dark' ? 'Dunkel' : 'Hell'}
            onPress={() => settings.setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
          />
        </Section>

        <Section title="ÜBER">
          <Row icon="information-circle-outline" label="Version" value="1.0.0" />
          <Row icon="logo-github" label="Quellcode" onPress={() => {}} />
        </Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  section: { marginTop: Spacing.lg },
  sectionLabel: {
    ...Typography.label, color: Colors.textSecondary,
    paddingHorizontal: Spacing.md, marginBottom: Spacing.xs,
  },
  sectionContent: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
  rowIcon: { marginRight: Spacing.md, width: 26 },
  rowContent: { flex: 1 },
  rowLabel: { ...Typography.body, color: Colors.text },
  rowValue: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 2 },
});
