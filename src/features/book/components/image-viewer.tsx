import { Image, type ImageSource } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing } from '@/core/theme';
import { Icon, Text } from '@/ui';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

interface Props {
  source: ImageSource | number;
  /** width / height of the image. */
  aspectRatio: number;
  onClose: () => void;
  onSave: () => void;
}

/**
 * Full-screen image: pinch to zoom (around the fingers), drag when zoomed, double tap to zoom in or out.
 * On a white page: the book's diagrams have a transparent background and dark lines.
 */
export function ImageViewer({ source, aspectRatio, onClose, onSave }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  // Size of the zoom area, and the transform of the image (translation in screen points).
  const box = useSharedValue({ width: 0, height: 0 });
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0, focalX: 0, focalY: 0 });

  /** Keeps the image covering the area when zoomed, centered when it is smaller. */
  const clamp = (s: number, tx: number, ty: number) => {
    'worklet';
    const { width, height } = box.get();
    const fitWidth = Math.min(width, height * aspectRatio);
    const fitHeight = fitWidth / aspectRatio;
    const maxX = Math.max(0, (fitWidth * s - width) / 2);
    const maxY = Math.max(0, (fitHeight * s - height) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, tx)), y: Math.min(maxY, Math.max(-maxY, ty)) };
  };

  const animateTo = (s: number, tx: number, ty: number) => {
    'worklet';
    const c = clamp(s, tx, ty);
    scale.set(withTiming(s));
    x.set(withTiming(c.x));
    y.set(withTiming(c.y));
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      const { width, height } = box.get();
      start.set({ scale: scale.get(), x: x.get(), y: y.get(), focalX: e.focalX - width / 2, focalY: e.focalY - height / 2 });
    },
    onUpdate: (e) => {
      'worklet';
      const { width, height } = box.get();
      const s0 = start.get();
      const s = Math.min(MAX_SCALE, Math.max(0.8, s0.scale * e.scale));
      // The point that was under the fingers stays under them (which also pans with two fingers).
      const tx = e.focalX - width / 2 - (s0.focalX - s0.x) * (s / s0.scale);
      const ty = e.focalY - height / 2 - (s0.focalY - s0.y) * (s / s0.scale);
      const c = clamp(s, tx, ty);
      scale.set(s);
      x.set(c.x);
      y.set(c.y);
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() < 1) animateTo(1, 0, 0);
    },
  });

  const pan = usePanGesture({
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      start.set({ ...start.get(), x: x.get(), y: y.get() });
    },
    onUpdate: (e) => {
      'worklet';
      const s0 = start.get();
      const c = clamp(scale.get(), s0.x + e.translationX, s0.y + e.translationY);
      x.set(c.x);
      y.set(c.y);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      'worklet';
      if (scale.get() > 1) {
        animateTo(1, 0, 0);
        return;
      }
      const { width, height } = box.get();
      // Zoom in on the tapped point.
      const fx = e.x - width / 2;
      const fy = e.y - height / 2;
      animateTo(DOUBLE_TAP_SCALE, fx - fx * DOUBLE_TAP_SCALE, fy - fy * DOUBLE_TAP_SCALE);
    },
  });

  const gestures = useSimultaneousGestures(pinch, pan, doubleTap);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        <GestureDetector gesture={gestures}>
          <View
            style={styles.area}
            onLayout={(e) => box.set({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
            <Animated.View style={[styles.fill, imageStyle]}>
              <Image source={source} style={styles.fill} contentFit="contain" accessibilityIgnoresInvertColors />
            </Animated.View>
          </View>
        </GestureDetector>
        <View style={[styles.bar, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
          <RoundButton label={t('book.image.close')} onPress={onClose}>
            <Icon name="close" ios="xmark" color="#ffffff" />
          </RoundButton>
          <RoundButton label={t('book.image.save')} onPress={onSave}>
            <Icon name="download" ios="square.and.arrow.down" color="#ffffff" />
          </RoundButton>
        </View>
        <View style={[styles.hint, { bottom: insets.bottom + spacing.md }]} pointerEvents="none">
          <Text variant="small" style={styles.hintText}>
            {t('book.image.zoomHint')}
          </Text>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={styles.button}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#ffffff' },
  area: { flex: 1, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  bar: { position: 'absolute', left: spacing.md, right: spacing.md, flexDirection: 'row', justifyContent: 'space-between' },
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  hintText: {
    color: '#ffffff',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
