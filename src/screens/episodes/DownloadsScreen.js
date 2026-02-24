import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useDownloadStore, usePlayerStore } from '../../store';
import { Colors, Spacing, Typography, Radii } from '../../theme';

export default function DownloadsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const activeDownloads = useDownloadStore(s => s.activeDownloads);
  const completedDownloads = useDownloadStore(s => s.completedDownloads);
  const cancelDownload = useDownloadStore(s => s.cancelDownload);
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);

  const active = Object.values(activeDownloads);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={[...active, ...completedDownloads]}
        keyExtractor={(item, i) => `${item.feedItemId}-${i}`}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          active.length > 0 ? <Text style={styles.sectionLabel}>Aktive Downloads</Text> : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="download-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Keine Downloads</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Ionicons
              name={item.status === 'COMPLETED' ? 'checkmark-circle' : 'arrow-down-circle-outline'}
              size={28}
              color={item.status === 'COMPLETED' ? Colors.success : Colors.primary}
              style={{ marginRight: Spacing.md }}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
              {item.status !== 'COMPLETED' && (
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${item.progress * 100}%` }]} />
                </View>
              )}
              <Text style={styles.status}>
                {item.status === 'COMPLETED' ? 'Abgeschlossen' :
                 item.status === 'FAILED' ? 'Fehler' :
                 `${Math.round(item.progress * 100)}%`}
              </Text>
            </View>
            {item.status !== 'COMPLETED' && (
              <TouchableOpacity onPress={() => cancelDownload(item.feedItemId)}>
                <Ionicons name="close-circle" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  sectionLabel: { ...Typography.label, color: Colors.textSecondary, padding: Spacing.md },
  row: {
    flexDirection: 'row', alignItems: 'center',
    padding: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border,
  },
  title: { ...Typography.body, color: Colors.text },
  progressBar: {
    height: 3, backgroundColor: Colors.surfaceVariant,
    borderRadius: Radii.full, marginTop: 6,
  },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: Radii.full },
  status: { ...Typography.caption, color: Colors.textSecondary, marginTop: 4 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { ...Typography.body, color: Colors.textSecondary, marginTop: 16 },
});
