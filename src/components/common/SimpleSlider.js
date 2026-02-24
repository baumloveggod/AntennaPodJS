import React, { useRef, useState } from 'react';
import { View, PanResponder, StyleSheet } from 'react-native';
import { Colors } from '../../theme';

export default function SimpleSlider({
  value = 0,
  minimumValue = 0,
  maximumValue = 1,
  onValueChange,
  onSlidingStart,
  onSlidingComplete,
  minimumTrackTintColor = Colors.primary,
  maximumTrackTintColor = Colors.surfaceVariant,
  thumbTintColor = Colors.primary,
  style,
}) {
  const [width, setWidth] = useState(1);
  const sliding = useRef(false);

  const clamp = (v) => Math.max(minimumValue, Math.min(maximumValue, v));

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        sliding.current = true;
        const ratio = e.nativeEvent.locationX / width;
        const val = clamp(ratio * (maximumValue - minimumValue) + minimumValue);
        onSlidingStart?.(val);
        onValueChange?.(val);
      },
      onPanResponderMove: (e) => {
        const ratio = e.nativeEvent.locationX / width;
        const val = clamp(ratio * (maximumValue - minimumValue) + minimumValue);
        onValueChange?.(val);
      },
      onPanResponderRelease: (e) => {
        const ratio = e.nativeEvent.locationX / width;
        const val = clamp(ratio * (maximumValue - minimumValue) + minimumValue);
        onSlidingComplete?.(val);
        sliding.current = false;
      },
    })
  ).current;

  const ratio = (value - minimumValue) / Math.max(maximumValue - minimumValue, 0.001);
  const fillPercent = Math.max(0, Math.min(1, ratio)) * 100;

  return (
    <View
      style={[styles.container, style]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...panResponder.panHandlers}
    >
      <View style={styles.track}>
        <View style={[styles.trackFill, { width: `${fillPercent}%`, backgroundColor: minimumTrackTintColor }]} />
        <View style={[styles.trackRemain, { width: `${100 - fillPercent}%`, backgroundColor: maximumTrackTintColor }]} />
      </View>
      <View style={[styles.thumb, { left: `${fillPercent}%`, backgroundColor: thumbTintColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 40,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 4,
    borderRadius: 2,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  trackFill: { height: '100%' },
  trackRemain: { height: '100%' },
  thumb: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    marginLeft: -8,
    top: '50%',
    marginTop: -8,
  },
});
