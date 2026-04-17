import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import {
  CreateMaxFpsMaxResStream,
  CreateVideoElementFromStream,
  DownloadMultipleYohaTfjsModelBlobs,
  IStopEngineCb,
  ITrackResult,
  ITrackResultCb,
  IDownloadProgressCb,
  StartTfjsWebglEngine,
  RecommendedHandPoseProbabilityThresholds,
} from '@/external/yoha/src/entry';

type HandTrackerStatus =
  | 'idle'
  | 'requesting'
  | 'downloading'
  | 'tracking'
  | 'unsupported'
  | 'error';

interface HandTrackerState {
  status: HandTrackerStatus;
  message: string;
  downloadProgress: number;
  pointer?: { x: number; y: number };
  isPinch: boolean;
  isFist: boolean;
  isHandPresent: boolean;
}

const DEFAULT_STATE: HandTrackerState = {
  status: 'idle',
  message: 'Preparing camera access…',
  downloadProgress: 0,
  pointer: undefined,
  isPinch: false,
  isFist: false,
  isHandPresent: false,
};

export function useHandTracker() {
  const [state, setState] = useState<HandTrackerState>(DEFAULT_STATE);
  const stopEngineRef = useRef<IStopEngineCb | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || typeof document === 'undefined') {
      setState((prev) => ({
        ...prev,
        status: 'unsupported',
        message: 'Hand tracking is only available from the Expo web build.',
      }));
      return;
    }

    let mounted = true;
    let lastStream: MediaStream | null = null;
    let videoElement: HTMLVideoElement | null = null;

    const smoothing = { x: 0.5, y: 0.5 };
    const thresholds = RecommendedHandPoseProbabilityThresholds;

    const resultCallback: ITrackResultCb = (result: ITrackResult) => {
      if (!mounted) {
        return;
      }

      const hasHand = result.isHandPresentProb > thresholds.IS_HAND_PRESENT;
      let pointer: { x: number; y: number } | undefined;

      if (hasHand) {
        const rawX = (result.coordinates[3][0] + result.coordinates[7][0]) / 2;
        const rawY = (result.coordinates[3][1] + result.coordinates[7][1]) / 2;
        smoothing.x = smoothing.x * 0.82 + rawX * 0.18;
        smoothing.y = smoothing.y * 0.82 + rawY * 0.18;
        pointer = { x: smoothing.x, y: smoothing.y };
      } else {
        pointer = undefined;
      }

      setState((prev) => ({
        ...prev,
        pointer,
        isPinch: result.poses.pinchProb > thresholds.PINCH,
        isFist: result.poses.fistProb > thresholds.FIST,
        isHandPresent: hasHand,
      }));
    };

    const run = async () => {
      try {
        setState((prev) => ({
          ...prev,
          status: 'requesting',
          message: 'Requesting webcam permission…',
        }));

        const streamResult = await CreateMaxFpsMaxResStream();

        if (!mounted) {
          return;
        }

        if (streamResult.error) {
          setState((prev) => ({
            ...prev,
            status: 'error',
            message: `Camera error: ${streamResult.error}`,
          }));
          return;
        }

        lastStream = streamResult.stream || null;

        if (!lastStream) {
          setState((prev) => ({ ...prev, status: 'error', message: 'Unable to capture camera.' }));
          return;
        }

        videoElement = CreateVideoElementFromStream(lastStream);
        videoElement.style.position = 'fixed';
        videoElement.style.top = '0';
        videoElement.style.left = '0';
        videoElement.style.width = '1px';
        videoElement.style.height = '1px';
        videoElement.style.opacity = '0';
        videoElement.style.pointerEvents = 'none';
        document.body.appendChild(videoElement);

        setState((prev) => ({
          ...prev,
          status: 'downloading',
          message: 'Downloading Yoha models…',
          downloadProgress: 0,
        }));

        const progressCb: IDownloadProgressCb = (received, total) => {
          if (!mounted) {
            return;
          }
          setState((prev) => ({
            ...prev,
            downloadProgress: Math.min(100, Math.round((received / total) * 100)),
          }));
        };

        const models = await DownloadMultipleYohaTfjsModelBlobs(
          'yoha-models/box/model.json',
          'yoha-models/lan/model.json',
          progressCb
        );

        if (!mounted) {
          return;
        }

        setState((prev) => ({
          ...prev,
          status: 'tracking',
          message: 'Hand ready. Pinch to fire at the floating targets.',
          downloadProgress: 100,
        }));

        stopEngineRef.current = await StartTfjsWebglEngine(
          {
            mirrorX: true,
            padding: 0.05,
          },
          videoElement,
          models,
          resultCallback
        );
      } catch (error) {
        const fallbackMessage =
          error && typeof error === 'object' && 'message' in error
            ? (error as Error).message
            : String(error);
        if (mounted) {
          setState((prev) => ({
            ...prev,
            status: 'error',
            message: `Tracking failed: ${fallbackMessage}`,
          }));
        }
      }
    };

    run();

    return () => {
      mounted = false;
      stopEngineRef.current?.();
      if (lastStream) {
        lastStream.getTracks().forEach((track) => track.stop());
      }
      if (videoElement && videoElement.parentElement) {
        videoElement.parentElement.removeChild(videoElement);
      }
    };
  }, []);

  return {
    ...state,
    ready: state.status === 'tracking',
  };
}
