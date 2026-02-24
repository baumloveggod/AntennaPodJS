import React, { useRef } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { usePlayerStore } from '../../store';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import { formatDuration } from '../../services/rssParser';

export default function MiniPlayer() {
  const navigation = useNavigation();
  const currentItem = usePlayerStore(s => s.currentItem);
  const isPlaying = usePlayerStore(s => s.isPlaying);
  const position = usePlayerStore(s => s.position);
  const duration = usePlayerStore(s => s.duration);
  const playerVisible = usePlayerStore(s => s.playerVisible);

  if (!playerVisible || !currentItem) return null;

  const imageUrl = currentItem.imageUrl ?? currentItem.feedImageUrl;
  const progress = duration > 0 ? position / duration : 0;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => navigation.navigate('Player')}
      activeOpacity={0.95}
    >
      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={styles.content}>
        <Image
          source={imageUrl ? { uri: imageUrl } : require('../../../assets/placeholder.png')}
          style={styles.image}
        />
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{currentItem.title}</Text>
          <Text style={styles.time}>
            {formatDuration(position)} / {formatDuration(duration)}
          </Text>
        </View>
        <View style={styles.controls}>
          <TouchableOpacity
            onPress={(e) => { e.stopPropagation(); /* toggle play handled by player */ }}
            style={styles.controlBtn}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={28}
              color={Colors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn}>
            <Ionicons name="play-forward" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', bottom: 60, left: 0, right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1, borderTopColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 10,
  },
  progressBar: { height: 2, backgroundColor: Colors.surfaceVariant },
  progressFill: { height: '100%', backgroundColor: Colors.primary },
  content: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  image: { width: 44, height: 44, borderRadius: Radii.sm, backgroundColor: Colors.surfaceVariant },
  info: { flex: 1, marginHorizontal: Spacing.md },
  title: { ...Typography.body, color: Colors.text },
  time: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  controlBtn: { padding: Spacing.xs },
});
