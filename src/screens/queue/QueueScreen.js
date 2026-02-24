import React, { useEffect, useContext } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQueueStore, usePlayerStore } from '../../store';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import EpisodeRow from '../../components/episode/EpisodeRow';
import { DrawerContext } from '../../navigation/DrawerContext';

export default function QueueScreen({ navigation }) {
  const drawer = useContext(DrawerContext);
  const insets = useSafeAreaInsets();
  const queue = useQueueStore(s => s.queue);
  const loadQueue = useQueueStore(s => s.loadQueue);
  const removeFromQueue = useQueueStore(s => s.removeFromQueue);
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);

  useEffect(() => { loadQueue(); }, []);

  const playItem = (item) => {
    setCurrentItem(item);
    navigation.navigate('Player');
  };

  const clearQueue = () => {
    Alert.alert(
      'Warteschlange leeren',
      'Alle Episoden aus der Warteschlange entfernen?',
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Leeren', style: 'destructive', onPress: async () => {
          for (const item of queue) await removeFromQueue(item.id);
        }},
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => drawer.open()} style={styles.menuBtn}>
          <Ionicons name="menu" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>Warteschlange</Text>
        {queue.length > 0 && (
          <TouchableOpacity onPress={clearQueue} style={styles.menuBtn}>
            <Ionicons name="trash-outline" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={queue}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          queue.length > 0 ? (
            <View style={styles.queueMeta}>
              <Text style={styles.queueMetaText}>
                {queue.length} Episoden
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="list-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Warteschlange ist leer</Text>
            <Text style={styles.emptySubtitle}>
              Füge Episoden aus deinen Abonnements hinzu
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <View style={styles.itemWrapper}>
            <View style={styles.positionBadge}>
              <Text style={styles.positionText}>{index + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <EpisodeRow
                item={item}
                onPress={() => playItem(item)}
                onLongPress={() => navigation.navigate('EpisodeDetail', { item })}
                showFeedName
              />
            </View>
          </View>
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
  queueMeta: { padding: Spacing.md, paddingBottom: Spacing.sm },
  queueMetaText: { ...Typography.caption, color: Colors.textSecondary },
  itemWrapper: { flexDirection: 'row', alignItems: 'center' },
  positionBadge: {
    width: 28, alignItems: 'center',
    paddingLeft: Spacing.sm,
  },
  positionText: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', paddingTop: 100, paddingHorizontal: 40 },
  emptyTitle: { ...Typography.heading3, color: Colors.text, marginTop: 20 },
  emptySubtitle: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginTop: 8 },
});
