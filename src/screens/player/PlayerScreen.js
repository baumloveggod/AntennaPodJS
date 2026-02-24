import React, { useEffect, useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SimpleSlider from '../../components/common/SimpleSlider';
import { Ionicons } from '@expo/vector-icons';
import * as AudioService from '../../services/audioService';
import { usePlayerStore, useSettingsStore } from '../../store';
import { Colors, Spacing, Typography, Radii } from '../../theme';
import { formatDuration } from '../../services/rssParser';

const { width: SCREEN_W } = Dimensions.get('window');
const COVER_SIZE = SCREEN_W - 80;

export default function PlayerScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const currentItem = usePlayerStore(s => s.currentItem);
  const isPlaying = usePlayerStore(s => s.isPlaying);
  const position = usePlayerStore(s => s.position);
  const duration = usePlayerStore(s => s.duration);
  const playbackSpeed = usePlayerStore(s => s.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore(s => s.setPlaybackSpeed);
  const rewindSecs = useSettingsStore(s => s.rewindSeconds);
  const fastFwdSecs = useSettingsStore(s => s.fastForwardSeconds);

  const [sliding, setSliding] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);

  const mediaUrl = currentItem?.media?.localFileUrl ?? currentItem?.media?.downloadUrl;

  useEffect(() => {
    if (!mediaUrl) return;
    if (!AudioService.isReady()) {
      AudioService.loadAndPlay(mediaUrl, currentItem?.media?.position ?? 0);
    }
  }, [mediaUrl]);

  const togglePlay = () => AudioService.togglePlay();
  const seek = (ms) => AudioService.seekTo(ms);
  const rewind = () => seek(Math.max(0, position - rewindSecs * 1000));
  const fastForward = () => seek(Math.min(duration, position + fastFwdSecs * 1000));

  const cycleSpeed = () => {
    const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];
    const idx = speeds.findIndex(s => Math.abs(s - playbackSpeed) < 0.01);
    const next = speeds[(idx + 1) % speeds.length];
    setPlaybackSpeed(next);
    AudioService.setRate(next);
  };

  const imageUrl = currentItem?.imageUrl ?? currentItem?.feedImageUrl;
  const progress = duration > 0 ? position / duration : 0;

  if (!currentItem) return null;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Schließen – Player läuft weiter im Hintergrund */}
      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="chevron-down" size={28} color={Colors.textSecondary} />
      </TouchableOpacity>

      {/* Cover Art */}
      <View style={styles.coverContainer}>
        <Image
          source={imageUrl ? { uri: imageUrl } : require('../../../assets/placeholder.png')}
          style={styles.cover}
        />
      </View>

      {/* Episode Info */}
      <View style={styles.info}>
        {currentItem.feedTitle && (
          <Text style={styles.feedName} numberOfLines={1}>{currentItem.feedTitle}</Text>
        )}
        <Text style={styles.episodeTitle} numberOfLines={2}>{currentItem.title}</Text>
      </View>

      {/* Progress Slider */}
      <View style={styles.progressContainer}>
        <SimpleSlider
          style={styles.slider}
          value={sliding ? sliderValue : progress}
          minimumValue={0}
          maximumValue={1}
          minimumTrackTintColor={Colors.primary}
          maximumTrackTintColor={Colors.surfaceVariant}
          thumbTintColor={Colors.primary}
          onSlidingStart={(v) => { setSliding(true); setSliderValue(v); }}
          onValueChange={(v) => setSliderValue(v)}
          onSlidingComplete={(v) => { setSliding(false); seek(v * duration); }}
        />
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatDuration(position)}</Text>
          <Text style={styles.timeText}>{formatDuration(duration)}</Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.sideBtn} onPress={cycleSpeed}>
          <Text style={styles.speedText}>{playbackSpeed}x</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlBtn} onPress={rewind}>
          <Ionicons name="play-back" size={32} color={Colors.text} />
          <Text style={styles.skipLabel}>{rewindSecs}s</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.playPauseBtn} onPress={togglePlay}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={38} color={Colors.text} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlBtn} onPress={fastForward}>
          <Ionicons name="play-forward" size={32} color={Colors.text} />
          <Text style={styles.skipLabel}>{fastFwdSecs}s</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.sideBtn}>
          <Ionicons name="moon-outline" size={22} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: Colors.playerBackground,
    paddingHorizontal: Spacing.xl,
  },
  closeBtn: { alignSelf: 'center', marginBottom: Spacing.sm, padding: Spacing.sm },
  coverContainer: {
    alignItems: 'center', marginVertical: Spacing.lg,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 12,
  },
  cover: {
    width: COVER_SIZE, height: COVER_SIZE,
    borderRadius: Radii.lg, backgroundColor: Colors.surfaceVariant,
  },
  info: { marginBottom: Spacing.lg },
  feedName: { ...Typography.bodySmall, color: Colors.primary, marginBottom: 4 },
  episodeTitle: { ...Typography.heading2, color: Colors.text, lineHeight: 28 },
  progressContainer: { marginBottom: Spacing.md },
  slider: { width: '100%', height: 40 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -8 },
  timeText: { ...Typography.caption, color: Colors.textSecondary },
  controls: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginTop: Spacing.md,
  },
  sideBtn: { width: 52, alignItems: 'center', padding: Spacing.sm },
  speedText: { ...Typography.body, color: Colors.primary, fontWeight: '700' },
  controlBtn: { alignItems: 'center', padding: Spacing.sm },
  skipLabel: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  playPauseBtn: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
});
