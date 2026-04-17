import { useEffect, useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import GameCanvas from '@/components/game-canvas';
import { useHandTracker } from '@/hooks/use-hand-tracker';

export default function HomeScreen() {
  const [shotTick, setShotTick] = useState(0);
  const [score, setScore] = useState(0);
  const pinchRef = useRef(false);
  const {
    pointer,
    isPinch,
    isFist,
    isHandPresent,
    status,
    message,
    downloadProgress,
    ready,
  } = useHandTracker();

  useEffect(() => {
    if (ready && isPinch && !pinchRef.current) {
      setShotTick((previous) => previous + 1);
    }
    pinchRef.current = isPinch;
  }, [isPinch, ready]);

  const handleHit = () => setScore((previous) => previous + 1);

  return (
    <LinearGradient colors={["#01060f", "#040d1e", "#0f1b3c"]} style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.title}>Spectra Strike</Text>
          <Text style={styles.subtitle}>Use your hand like a laser cannon.</Text>
        </View>

        <View style={styles.canvasWrapper}>
          <GameCanvas
            pointer={pointer}
            shotCount={shotTick}
            onTargetHit={handleHit}
            ready={ready}
          />
        </View>

        <View style={styles.infoCard}>
          <View style={styles.metricsRow}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Score</Text>
              <Text style={styles.metricValue}>{score}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Status</Text>
              <Text style={styles.metricValue}>{status}</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Gesture</Text>
              <Text style={styles.metricValue}>
                {isPinch ? 'Pinch' : isFist ? 'Fist' : isHandPresent ? 'Tracking' : 'Searching'}
              </Text>
            </View>
          </View>

          <View style={styles.progressFrame}>
            <View style={[styles.progressFill, { width: `${downloadProgress}%` }]} />
          </View>
          <Text style={styles.statusText}>{message}</Text>

          <Text style={styles.tipTitle}>How to play</Text>
          <Text style={styles.tipLine}>
            1. Allow camera access on Expo web.
          </Text>
          <Text style={styles.tipLine}>
            2. Hold your hand in the frame and move it to aim.
          </Text>
          <Text style={styles.tipLine}>
            3. Pinch index finger and thumb to shoot the glowing target.
          </Text>
          <Text style={styles.tipLine}>
            4. Fresh shots recharge when you unclench your hand.
          </Text>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    padding: 20,
    gap: 18,
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#f5fbff',
  },
  subtitle: {
    fontSize: 16,
    color: '#b8c9ff',
  },
  canvasWrapper: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#030711',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
  },
  infoCard: {
    backgroundColor: 'rgba(4, 12, 24, 0.65)',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 12,
    color: '#7aa4ff',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f7fafc',
  },
  progressFrame: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#5cffcf',
  },
  statusText: {
    color: '#d5e3ff',
    marginBottom: 12,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#90b7ff',
    marginBottom: 6,
  },
  tipLine: {
    color: '#cdd8ff',
    marginBottom: 4,
    fontSize: 13,
  },
});
