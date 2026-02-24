import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPlaybackHistory } from '../../db/database';
import { Colors, Spacing, Typography } from '../../theme';
import EpisodeRow from '../../components/episode/EpisodeRow';
import { usePlayerStore } from '../../store';

export default function HistoryScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState([]);
  const setCurrentItem = usePlayerStore(s => s.setCurrentItem);

  useEffect(() => {
    getPlaybackHistory({ limit: 100 }).then(setHistory);
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={history}
        keyExtractor={(item, i) => `${item.id}-${i}`}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Kein Wiedergabeverlauf</Text>
          </View>
        }
        renderItem={({ item }) => (
          <EpisodeRow
            item={item}
            onPress={() => { setCurrentItem(item); navigation.navigate('Player'); }}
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
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { ...Typography.body, color: Colors.textSecondary },
});
