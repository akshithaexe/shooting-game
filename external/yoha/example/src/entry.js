/**
 * 3D Hand Tracking Shooter Game
 * - Explore a 3D world using hand gestures
 * - Move forward/backward with hand height
 * - Look around by moving hand left/right  
 * - Shoot targets with pinch gesture
 * - Rapid fire with fist gesture
 */
import * as yoha from '@handtracking.io/yoha';
import { initGame, updateFromHandTracking } from './game';

async function Run() {
  // Show loading screen
  document.body.innerHTML = `
    <div id="loading" style="
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      font-family: Arial, sans-serif;
      color: white;
    ">
      <h1 style="font-size: 48px; margin-bottom: 20px;">🎮 Hand Shooter 3D</h1>
      <p id="loading-text" style="font-size: 24px;">Loading models...</p>
      <div style="width: 300px; height: 20px; background: #333; border-radius: 10px; overflow: hidden; margin-top: 20px;">
        <div id="progress-bar" style="width: 0%; height: 100%; background: linear-gradient(90deg, #00ff88, #00ffff); transition: width 0.3s;"></div>
      </div>
    </div>
  `;

  // Download models
  const modelFiles = await yoha.DownloadMultipleYohaTfjsModelBlobs(
    '/box/model.json', 
    '/lan/model.json', 
    (rec, total) => {
      const percent = Math.round((rec / total) * 100);
      document.getElementById('loading-text').textContent = `Downloading AI models... ${percent}%`;
      document.getElementById('progress-bar').style.width = `${percent}%`;
    }
  );

  document.getElementById('loading-text').textContent = 'Initializing camera...';

  // Setup video feed
  const streamRes = await yoha.CreateMaxFpsMaxResStream();
  if (streamRes.error) { 
    document.getElementById('loading-text').textContent = '❌ Camera access denied. Please allow camera access and refresh.';
    console.error(streamRes.error); 
    return;
  }
  const video = yoha.CreateVideoElementFromStream(streamRes.stream);

  document.getElementById('loading-text').textContent = 'Starting hand tracking engine...';

  // Clear loading screen and init game
  document.body.innerHTML = '';
  initGame();

  // WASM config for TensorFlow.js
  const wasmConfig = {
    wasmPaths: './node_modules/@tensorflow/tfjs-backend-wasm/dist/'
  };

  const thresholds = yoha.RecommendedHandPoseProbabilityThresholds;

  // Start hand tracking engine
  yoha.StartTfjsWasmEngine({padding: 0.05}, wasmConfig, video, modelFiles, res => {
    updateFromHandTracking(res, thresholds);
  });
}

Run();

