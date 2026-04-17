import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { Renderer } from 'expo-three';
import {
  AmbientLight,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
} from 'three';
import { StyleSheet, View } from 'react-native';

interface GameCanvasProps {
  pointer?: { x: number; y: number };
  shotCount: number;
  onTargetHit: () => void;
  ready: boolean;
}

export interface GameCanvasHandle {
  shoot: () => void;
}

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  ({ pointer, shotCount, onTargetHit, ready }, ref) => {
    const cameraRef = useRef<PerspectiveCamera | null>(null);
    const targetRef = useRef<Mesh | null>(null);
    const crosshairRef = useRef<Mesh | null>(null);
    const raycasterRef = useRef(new Raycaster());
    const pointerRef = useRef(pointer);
    const lastShotRef = useRef(shotCount);
    const animationFrame = useRef<number | null>(null);

    pointerRef.current = pointer;

    const shoot = useCallback(() => {
      if (!pointerRef.current || !cameraRef.current || !targetRef.current) {
        return;
      }
      const normalized = new Vector2(pointerRef.current.x * 2 - 1, 1 - pointerRef.current.y * 2);
      raycasterRef.current.setFromCamera(normalized, cameraRef.current);
      const hits = raycasterRef.current.intersectObject(targetRef.current, true);
      if (hits.length) {
        onTargetHit();
        const nextX = Math.sin(Date.now() * 0.0008) * 1.6;
        const nextY = Math.cos(Date.now() * 0.0009) * 0.7;
        const hitTarget = targetRef.current;
        if (!hitTarget) {
          return;
        }
        hitTarget.position.set(nextX, nextY, 0);
        (hitTarget.material as MeshStandardMaterial).emissive.setScalar(1);
      }
    }, [onTargetHit]);

    useImperativeHandle(ref, () => ({
      shoot,
    }), [shoot]);

    useEffect(() => {
      if (shotCount !== lastShotRef.current) {
        lastShotRef.current = shotCount;
        shoot();
      }
    }, [shotCount, shoot]);

    useEffect(() => {
      return () => {
      if (animationFrame.current !== null) {
        cancelAnimationFrame(animationFrame.current);
      }
      };
    }, []);

    const onContextCreate = async (gl: ExpoWebGLRenderingContext) => {
      const domGl = gl as unknown as WebGLRenderingContext;
      const renderer = new Renderer({ gl: domGl }) as WebGLRenderer;
      renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);
      renderer.setClearColor('#050816');

      const scene = new Scene();

      const camera = new PerspectiveCamera(60, gl.drawingBufferWidth / gl.drawingBufferHeight, 0.1, 1000);
      camera.position.set(0, 0, 6);
      cameraRef.current = camera;

      scene.add(new AmbientLight('#e2f4ff', 0.7));
      const directional = new DirectionalLight('#b1d4ff', 0.8);
      directional.position.set(2, 5, 7);
      scene.add(directional);

      const floor = new Mesh(
        new PlaneGeometry(28, 18),
        new MeshStandardMaterial({ color: '#0c1222', roughness: 0.9, metalness: 0.4 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.5;
      scene.add(floor);

      const target = new Mesh(
        new SphereGeometry(0.55, 32, 32),
        new MeshStandardMaterial({
          color: '#ff7f50',
          emissive: '#ffb347',
          emissiveIntensity: 0.5,
          roughness: 0.3,
          metalness: 0.2,
        })
      );
      target.position.set(0, 0, 0);
      scene.add(target);
      targetRef.current = target;

      const crosshairMaterial = new MeshBasicMaterial({ color: '#74fcb3' });
      const crosshair = new Mesh(new SphereGeometry(0.06, 8, 8), crosshairMaterial);
      scene.add(crosshair);
      crosshairRef.current = crosshair;

      const update = () => {
        animationFrame.current = requestAnimationFrame(update);
        if (crosshairRef.current && pointerRef.current) {
          crosshairRef.current.position.set(
            (pointerRef.current.x - 0.5) * 4,
            -(pointerRef.current.y - 0.5) * 2.4,
            0
          );
          (crosshairRef.current.material as MeshBasicMaterial).color.set(ready ? '#74fcb3' : '#607d8b');
          crosshairRef.current.scale.setScalar(ready ? 1.1 : 0.7);
        }
        const liveTarget = targetRef.current;
        if (liveTarget) {
          liveTarget.rotation.y += 0.01;
          liveTarget.position.x = Math.sin(Date.now() * 0.0006) * 1.6;
          liveTarget.position.y = Math.cos(Date.now() * 0.0005) * 0.65;
          (liveTarget.material as MeshStandardMaterial).emissiveIntensity = 0.5 + Math.sin(Date.now() * 0.002) * 0.2;
        }
        renderer.render(scene, camera);
        gl.endFrameEXP();
      };
      update();
    };

    return (
      <View style={styles.container}>
        <GLView style={styles.canvas} onContextCreate={onContextCreate} />
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#050816',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  canvas: {
    flex: 1,
  },
});

 GameCanvas.displayName = 'GameCanvas';

 export default GameCanvas;
