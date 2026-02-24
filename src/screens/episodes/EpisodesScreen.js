import React, { useEffect, useState, useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useEpisodesStore, usePlayerStore } from '../../store';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import EpisodeRow from '../../components/episode/EpisodeRow';
import { DrawerContext } from '../../navigation/DrawerContext';

const FILTERS = [
  { label: 'Alle', value: null },
  { label: 'Neu', value: -1 },
  { label: 'Gehört', value: 1 },
];

export default function EpisodesScreen({ navigation }) {
  const drawer = useContext(DrawerContext);
  const insets = useSafeAreaInsets();
  const episodes = useEpisodesStore(s => s.episodes);
  const loadEpisodes = useEpisodesStore(s => s.loadEpisodes);
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);
  const [activeFilter, setActiveFilter] = useState(null);

  useEffect(() => {
    loadEpisodes({ playState: activeFilter });
  }, [activeFilter]);

  const playItem = (item) => {
    setCurrentItem(item);
    navigation.navigate('Player');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => drawer.open()} style={styles.menuBtn}>
          <Ionicons name="menu" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>Alle Episoden</Text>
      </View>

      {/* Filter pills */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={String(f.value)}
            style={[styles.filterPill, activeFilter === f.value && styles.filterPillActive]}
            onPress={() => setActiveFilter(f.value)}
          >
            <Text style={[styles.filterLabel, activeFilter === f.value && styles.filterLabelActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={episodes}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="grid-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Keine Episoden gefunden</Text>
          </View>
        }
        renderItem={({ item }) => (
          <EpisodeRow
            item={item}
            onPress={() => playItem(item)}
            onLongPress={() => navigation.navigate('EpisodeDetail', { item })}
            showFeedName
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  toolbar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  menuBtn: { padding: 4, marginHorizontal: 2 },
  toolbarTitle: { ...Typography.heading2, color: Colors.text, flex: 1, marginLeft: Spacing.sm },
  filterRow: {
    flexDirection: 'row', paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, gap: Spacing.sm,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  filterPill: {
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: Radii.full, backgroundColor: Colors.surfaceVariant,
  },
  filterPillActive: { backgroundColor: Colors.primary },
  filterLabel: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '600' },
  filterLabelActive: { color: Colors.text },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { ...Typography.body, color: Colors.textSecondary, marginTop: 16 },
});
