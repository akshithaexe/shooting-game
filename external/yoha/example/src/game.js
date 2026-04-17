/**
 * 3D Hand Tracking Game
 * - Move forward/backward with hand height
 * - Look around with hand position
 * - Shoot with pinch gesture
 * - Explore the 3D world!
 */
import * as THREE from 'three';

// Game state
let scene, camera, renderer;
let bullets = [];
let targets = [];
let score = 0;
let isMovingForward = false;
let crosshair;
let ground;
let sky;

// New graphics elements
let dustParticles = [];
let birds = [];
let butterflies = [];
let powerUps = [];
let floatingParticles;
let water;
let fireflies = [];
let fallingLeaves = [];
let comboCount = 0;
let lastHitTime = 0;

// Hand tracking state
let handX = 0.5;
let handY = 0.5;
let lastShootTime = 0;
const SHOOT_COOLDOWN = 300; // ms between shots

export function initGame() {
  // Scene setup
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x87ceeb, 10, 100);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 2, 0);

  // Renderer with enhanced settings for realism
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);

  // Realistic lighting setup
  // Ambient light - soft fill
  const ambientLight = new THREE.AmbientLight(0x87ceeb, 0.4);
  scene.add(ambientLight);

  // Hemisphere light for natural sky/ground bounce
  const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3a7d44, 0.6);
  hemiLight.position.set(0, 50, 0);
  scene.add(hemiLight);

  // Main sun light with realistic shadows
  const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.5);
  sunLight.position.set(50, 100, 50);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 500;
  sunLight.shadow.camera.left = -100;
  sunLight.shadow.camera.right = 100;
  sunLight.shadow.camera.top = 100;
  sunLight.shadow.camera.bottom = -100;
  scene.add(sunLight);

  // Sky
  createSky();

  // Ground
  createGround();

  // Create environment
  createEnvironment();

  // Create new graphics elements
  createFloatingParticles();
  createWaterPond();
  createBirds();
  createButterflies();
  createFlowers();
  createFireflies();
  createFallingLeaves();
  spawnPowerUps();

  // Spawn initial targets
  for (let i = 0; i < 15; i++) {
    spawnTarget();
  }

  // Crosshair
  createCrosshair();

  // UI
  createUI();

  // Handle resize
  window.addEventListener('resize', onWindowResize);

  // Start game loop
  animate();
}

function createSky() {
  // Realistic gradient sky using shader
  const skyGeometry = new THREE.SphereGeometry(500, 64, 64);
  
  // Create gradient sky material
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x0077ff) },
    bottomColor: { value: new THREE.Color(0x89cff0) },
    offset: { value: 20 },
    exponent: { value: 0.6 }
  };
  
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + offset).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `,
    side: THREE.BackSide
  });
  
  sky = new THREE.Mesh(skyGeometry, skyMaterial);
  scene.add(sky);

  // Realistic sun with glow
  const sunGeometry = new THREE.SphereGeometry(8, 32, 32);
  const sunMaterial = new THREE.MeshBasicMaterial({ 
    color: 0xffff99,
  });
  const sun = new THREE.Mesh(sunGeometry, sunMaterial);
  sun.position.set(50, 100, -100);
  scene.add(sun);
  
  // Sun glow effect
  const glowGeometry = new THREE.SphereGeometry(12, 32, 32);
  const glowMaterial = new THREE.MeshBasicMaterial({ 
    color: 0xffffcc,
    transparent: true,
    opacity: 0.3
  });
  const sunGlow = new THREE.Mesh(glowGeometry, glowMaterial);
  sunGlow.position.copy(sun.position);
  scene.add(sunGlow);
  
  // Add clouds
  createClouds();
}

function createClouds() {
  for (let i = 0; i < 15; i++) {
    const cloudGroup = new THREE.Group();
    
    // Create puffy cloud from multiple spheres
    const numPuffs = 5 + Math.floor(Math.random() * 5);
    for (let j = 0; j < numPuffs; j++) {
      const puffSize = 3 + Math.random() * 4;
      const puffGeometry = new THREE.SphereGeometry(puffSize, 16, 16);
      const puffMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        roughness: 1,
      });
      const puff = new THREE.Mesh(puffGeometry, puffMaterial);
      puff.position.set(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 10
      );
      puff.scale.y = 0.6; // Flatten clouds
      cloudGroup.add(puff);
    }
    
    cloudGroup.position.set(
      (Math.random() - 0.5) * 300,
      60 + Math.random() * 40,
      (Math.random() - 0.5) * 300
    );
    scene.add(cloudGroup);
  }
}

function createGround() {
  // Main ground with realistic material
  const groundGeometry = new THREE.PlaneGeometry(300, 300, 100, 100);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a8505,
    roughness: 0.95,
    metalness: 0.0,
  });
  ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Add terrain height variation
  const vertices = groundGeometry.attributes.position.array;
  for (let i = 2; i < vertices.length; i += 3) {
    vertices[i] += Math.random() * 0.5 - 0.25;
  }
  groundGeometry.attributes.position.needsUpdate = true;
  groundGeometry.computeVertexNormals();
  
  // Add grass patches for detail
  createGrassPatches();
}

function createGrassPatches() {
  // Create small grass blade clusters scattered around
  for (let i = 0; i < 500; i++) {
    const grassGroup = new THREE.Group();
    const numBlades = 3 + Math.floor(Math.random() * 4);
    
    for (let j = 0; j < numBlades; j++) {
      const height = 0.2 + Math.random() * 0.3;
      const grassGeometry = new THREE.ConeGeometry(0.02, height, 4);
      const grassMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.25 + Math.random() * 0.08, 0.7, 0.3 + Math.random() * 0.2),
        roughness: 0.9,
        side: THREE.DoubleSide
      });
      const blade = new THREE.Mesh(grassGeometry, grassMaterial);
      blade.position.set(
        (Math.random() - 0.5) * 0.3,
        height / 2,
        (Math.random() - 0.5) * 0.3
      );
      blade.rotation.z = (Math.random() - 0.5) * 0.3;
      grassGroup.add(blade);
    }
    
    grassGroup.position.set(
      (Math.random() - 0.5) * 100,
      0,
      (Math.random() - 0.5) * 100
    );
    scene.add(grassGroup);
  }
}

function createEnvironment() {
  // Trees
  for (let i = 0; i < 30; i++) {
    createTree(
      (Math.random() - 0.5) * 150,
      0,
      (Math.random() - 0.5) * 150
    );
  }

  // Rocks
  for (let i = 0; i < 20; i++) {
    createRock(
      (Math.random() - 0.5) * 100,
      0,
      (Math.random() - 0.5) * 100
    );
  }

  // Buildings/Towers
  for (let i = 0; i < 5; i++) {
    createTower(
      (Math.random() - 0.5) * 80,
      0,
      (Math.random() - 0.5) * 80
    );
  }
}

function createTree(x, y, z) {
  const group = new THREE.Group();

  // Realistic trunk with bark texture simulation
  const trunkGeometry = new THREE.CylinderGeometry(0.25, 0.45, 4, 12);
  const trunkMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x3d2817,
    roughness: 0.95,
    metalness: 0.0
  });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Multiple layers of foliage for fuller look
  const foliageColors = [0x228b22, 0x2e8b2e, 0x1e6b1e, 0x347a34];
  
  for (let layer = 0; layer < 3; layer++) {
    const foliageSize = 2.5 - layer * 0.5;
    const foliageHeight = 3 - layer * 0.7;
    const foliageGeometry = new THREE.ConeGeometry(foliageSize, foliageHeight, 8);
    const foliageMaterial = new THREE.MeshStandardMaterial({ 
      color: foliageColors[layer % foliageColors.length],
      roughness: 0.8,
      metalness: 0.0
    });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = 4.5 + layer * 1.5;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    group.add(foliage);
  }

  group.position.set(x, y, z);
  const scale = 0.7 + Math.random() * 0.8;
  group.scale.set(scale, scale, scale);
  scene.add(group);
}

function createRock(x, y, z) {
  // More realistic rock with varied geometry
  const rockGroup = new THREE.Group();
  const numRocks = 1 + Math.floor(Math.random() * 3);
  
  for (let i = 0; i < numRocks; i++) {
    const size = 0.3 + Math.random() * 0.8;
    const geometry = new THREE.DodecahedronGeometry(size, 0);
    
    // Vary the rock shape
    const vertices = geometry.attributes.position.array;
    for (let j = 0; j < vertices.length; j += 3) {
      vertices[j] *= 0.8 + Math.random() * 0.4;
      vertices[j + 1] *= 0.6 + Math.random() * 0.4;
      vertices[j + 2] *= 0.8 + Math.random() * 0.4;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    
    const grayValue = 0.3 + Math.random() * 0.3;
    const material = new THREE.MeshStandardMaterial({ 
      color: new THREE.Color(grayValue, grayValue * 0.95, grayValue * 0.9),
      roughness: 0.95,
      metalness: 0.05
    });
    const rock = new THREE.Mesh(geometry, material);
    rock.position.set(
      (Math.random() - 0.5) * size,
      size * 0.4,
      (Math.random() - 0.5) * size
    );
    rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * 0.5);
    rock.castShadow = true;
    rock.receiveShadow = true;
    rockGroup.add(rock);
  }
  
  rockGroup.position.set(x, 0, z);
  scene.add(rockGroup);
}

function createTower(x, y, z) {
  const group = new THREE.Group();

  // More detailed tower structure
  const height = 8 + Math.random() * 6;
  
  // Stone base
  const baseGeometry = new THREE.BoxGeometry(4, 1, 4);
  const stoneMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x6b6b6b,
    roughness: 0.9,
    metalness: 0.1
  });
  const base = new THREE.Mesh(baseGeometry, stoneMaterial);
  base.position.y = 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);
  
  // Main tower body with texture-like appearance
  const towerGeometry = new THREE.BoxGeometry(3, height, 3);
  const towerMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x8b7355,
    roughness: 0.85,
    metalness: 0.0
  });
  const tower = new THREE.Mesh(towerGeometry, towerMaterial);
  tower.position.y = height / 2 + 1;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);
  
  // Windows
  for (let i = 0; i < 3; i++) {
    const windowGeometry = new THREE.BoxGeometry(0.6, 0.8, 0.1);
    const windowMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x333333,
      roughness: 0.3,
      metalness: 0.5
    });
    const windowMesh = new THREE.Mesh(windowGeometry, windowMaterial);
    windowMesh.position.set(0, 3 + i * 3, 1.5);
    group.add(windowMesh);
  }

  // Roof with better material
  const roofGeometry = new THREE.ConeGeometry(2.8, 4, 4);
  const roofMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x6b2020,
    roughness: 0.7,
    metalness: 0.1
  });
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.position.y = height + 3;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  group.position.set(x, y, z);
  scene.add(group);
}

// ==================== NEW GRAPHICS ELEMENTS ====================

function createFloatingParticles() {
  // Create ambient dust/pollen particles floating in the air
  const particleCount = 200;
  const particleGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 100;
    positions[i * 3 + 1] = Math.random() * 15 + 1;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 100;
    
    // Golden/warm dust colors
    colors[i * 3] = 0.9 + Math.random() * 0.1;
    colors[i * 3 + 1] = 0.8 + Math.random() * 0.15;
    colors[i * 3 + 2] = 0.6 + Math.random() * 0.2;
  }
  
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  
  const particleMaterial = new THREE.PointsMaterial({
    size: 0.15,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending
  });
  
  floatingParticles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(floatingParticles);
}

function createWaterPond() {
  // Create a reflective water pond
  const pondGeometry = new THREE.CircleGeometry(12, 64);
  const pondMaterial = new THREE.MeshStandardMaterial({
    color: 0x1e90ff,
    metalness: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85
  });
  
  water = new THREE.Mesh(pondGeometry, pondMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.set(25, 0.05, 25);
  water.receiveShadow = true;
  scene.add(water);
  
  // Add pond edge/rocks
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const radius = 12 + Math.random() * 1.5;
    createPondRock(
      25 + Math.cos(angle) * radius,
      0,
      25 + Math.sin(angle) * radius
    );
  }
  
  // Add lily pads
  for (let i = 0; i < 8; i++) {
    createLilyPad(
      25 + (Math.random() - 0.5) * 16,
      0.1,
      25 + (Math.random() - 0.5) * 16
    );
  }
}

function createPondRock(x, y, z) {
  const rockGeometry = new THREE.DodecahedronGeometry(0.5 + Math.random() * 0.5, 0);
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.4, 0.38, 0.35),
    roughness: 0.9
  });
  const rock = new THREE.Mesh(rockGeometry, rockMaterial);
  rock.position.set(x, y + 0.2, z);
  rock.scale.y = 0.5;
  rock.rotation.y = Math.random() * Math.PI;
  rock.castShadow = true;
  scene.add(rock);
}

function createLilyPad(x, y, z) {
  const lilyGroup = new THREE.Group();
  
  // Lily pad (flat disc with cutout look)
  const padGeometry = new THREE.CircleGeometry(0.6 + Math.random() * 0.3, 12);
  const padMaterial = new THREE.MeshStandardMaterial({
    color: 0x228b22,
    roughness: 0.8,
    side: THREE.DoubleSide
  });
  const pad = new THREE.Mesh(padGeometry, padMaterial);
  pad.rotation.x = -Math.PI / 2;
  lilyGroup.add(pad);
  
  // Optional flower on lily pad
  if (Math.random() > 0.5) {
    const flowerGroup = new THREE.Group();
    const petalGeometry = new THREE.SphereGeometry(0.15, 8, 8);
    const petalMaterial = new THREE.MeshStandardMaterial({
      color: Math.random() > 0.5 ? 0xffc0cb : 0xffffff,
      roughness: 0.5
    });
    
    for (let i = 0; i < 6; i++) {
      const petal = new THREE.Mesh(petalGeometry, petalMaterial);
      const angle = (i / 6) * Math.PI * 2;
      petal.position.set(Math.cos(angle) * 0.15, 0.1, Math.sin(angle) * 0.15);
      petal.scale.set(1, 0.3, 0.5);
      flowerGroup.add(petal);
    }
    
    // Center of flower
    const centerGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const centerMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00 });
    const center = new THREE.Mesh(centerGeometry, centerMaterial);
    center.position.y = 0.12;
    flowerGroup.add(center);
    
    lilyGroup.add(flowerGroup);
  }
  
  lilyGroup.position.set(x, y, z);
  lilyGroup.userData = { baseY: y, offset: Math.random() * Math.PI * 2 };
  scene.add(lilyGroup);
}

function createBirds() {
  // Create flocking birds in the sky
  for (let i = 0; i < 12; i++) {
    const bird = createBird();
    bird.position.set(
      (Math.random() - 0.5) * 150,
      40 + Math.random() * 30,
      (Math.random() - 0.5) * 150
    );
    bird.userData = {
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.05,
        (Math.random() - 0.5) * 0.3
      ),
      wingPhase: Math.random() * Math.PI * 2,
      wingSpeed: 0.15 + Math.random() * 0.1
    };
    scene.add(bird);
    birds.push(bird);
  }
}

function createBird() {
  const birdGroup = new THREE.Group();
  
  // Body
  const bodyGeometry = new THREE.ConeGeometry(0.2, 1, 6);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.rotation.z = Math.PI / 2;
  birdGroup.add(body);
  
  // Left wing
  const wingGeometry = new THREE.PlaneGeometry(1.2, 0.4);
  const wingMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x444444, 
    side: THREE.DoubleSide 
  });
  const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
  leftWing.position.set(0, 0.1, 0.4);
  leftWing.name = 'leftWing';
  birdGroup.add(leftWing);
  
  // Right wing
  const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
  rightWing.position.set(0, 0.1, -0.4);
  rightWing.name = 'rightWing';
  birdGroup.add(rightWing);
  
  return birdGroup;
}

function createButterflies() {
  // Create colorful butterflies
  for (let i = 0; i < 20; i++) {
    const butterfly = createButterfly();
    butterfly.position.set(
      (Math.random() - 0.5) * 80,
      1 + Math.random() * 4,
      (Math.random() - 0.5) * 80
    );
    butterfly.userData = {
      angleOffset: Math.random() * Math.PI * 2,
      basePosition: butterfly.position.clone(),
      flutterSpeed: 0.1 + Math.random() * 0.1,
      wanderAngle: Math.random() * Math.PI * 2,
      wingPhase: Math.random() * Math.PI * 2
    };
    scene.add(butterfly);
    butterflies.push(butterfly);
  }
}

function createButterfly() {
  const butterflyGroup = new THREE.Group();
  
  // Body
  const bodyGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x222222 });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.rotation.z = Math.PI / 2;
  butterflyGroup.add(body);
  
  // Wings - colorful
  const hue = Math.random();
  const wingColor = new THREE.Color().setHSL(hue, 0.8, 0.5);
  const wingColor2 = new THREE.Color().setHSL((hue + 0.1) % 1, 0.9, 0.6);
  
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.1, 0.1, 0.15, 0.05, 0.15, 0);
  wingShape.bezierCurveTo(0.15, -0.08, 0.1, -0.12, 0, 0);
  
  const wingGeometry = new THREE.ShapeGeometry(wingShape);
  const wingMaterial = new THREE.MeshStandardMaterial({ 
    color: wingColor, 
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9
  });
  
  // Upper left wing
  const ul = new THREE.Mesh(wingGeometry, wingMaterial);
  ul.position.set(0, 0, 0.03);
  ul.scale.set(2, 2, 1);
  ul.name = 'leftWing';
  butterflyGroup.add(ul);
  
  // Upper right wing
  const ur = new THREE.Mesh(wingGeometry, wingMaterial);
  ur.position.set(0, 0, -0.03);
  ur.scale.set(2, -2, 1);
  ur.name = 'rightWing';
  butterflyGroup.add(ur);
  
  return butterflyGroup;
}

function createFlowers() {
  // Scatter flowers around the environment
  for (let i = 0; i < 100; i++) {
    const x = (Math.random() - 0.5) * 100;
    const z = (Math.random() - 0.5) * 100;
    
    // Don't place in pond area
    const distToPond = Math.sqrt((x - 25) ** 2 + (z - 25) ** 2);
    if (distToPond < 15) continue;
    
    createFlower(x, 0, z);
  }
}

function createFlower(x, y, z) {
  const flowerGroup = new THREE.Group();
  
  // Stem
  const stemGeometry = new THREE.CylinderGeometry(0.02, 0.03, 0.4, 6);
  const stemMaterial = new THREE.MeshStandardMaterial({ color: 0x228b22 });
  const stem = new THREE.Mesh(stemGeometry, stemMaterial);
  stem.position.y = 0.2;
  flowerGroup.add(stem);
  
  // Flower petals
  const flowerType = Math.floor(Math.random() * 3);
  const colors = [0xff69b4, 0xffff00, 0xff4500, 0x9932cc, 0x00bfff, 0xffffff];
  const flowerColor = colors[Math.floor(Math.random() * colors.length)];
  
  if (flowerType === 0) {
    // Daisy-like
    const petalCount = 8;
    for (let i = 0; i < petalCount; i++) {
      const petalGeometry = new THREE.SphereGeometry(0.06, 6, 6);
      const petalMaterial = new THREE.MeshStandardMaterial({ color: flowerColor });
      const petal = new THREE.Mesh(petalGeometry, petalMaterial);
      const angle = (i / petalCount) * Math.PI * 2;
      petal.position.set(Math.cos(angle) * 0.1, 0.4, Math.sin(angle) * 0.1);
      petal.scale.set(1, 0.3, 0.6);
      flowerGroup.add(petal);
    }
    // Center
    const centerGeometry = new THREE.SphereGeometry(0.06, 8, 8);
    const centerMaterial = new THREE.MeshStandardMaterial({ color: 0xffd700 });
    const center = new THREE.Mesh(centerGeometry, centerMaterial);
    center.position.y = 0.4;
    flowerGroup.add(center);
  } else if (flowerType === 1) {
    // Tulip-like
    const petalGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const petalMaterial = new THREE.MeshStandardMaterial({ color: flowerColor });
    for (let i = 0; i < 5; i++) {
      const petal = new THREE.Mesh(petalGeometry, petalMaterial);
      const angle = (i / 5) * Math.PI * 2;
      petal.position.set(Math.cos(angle) * 0.04, 0.42 + Math.sin(i) * 0.02, Math.sin(angle) * 0.04);
      petal.scale.y = 1.5;
      flowerGroup.add(petal);
    }
  } else {
    // Simple round flower
    const flowerGeometry = new THREE.SphereGeometry(0.12, 12, 12);
    const flowerMaterial = new THREE.MeshStandardMaterial({ 
      color: flowerColor,
      roughness: 0.5
    });
    const flower = new THREE.Mesh(flowerGeometry, flowerMaterial);
    flower.position.y = 0.4;
    flowerGroup.add(flower);
  }
  
  flowerGroup.position.set(x, y, z);
  const scale = 0.8 + Math.random() * 0.5;
  flowerGroup.scale.set(scale, scale, scale);
  scene.add(flowerGroup);
}

function createFireflies() {
  // Glowing fireflies that appear and float around
  for (let i = 0; i < 30; i++) {
    const fireflyGeometry = new THREE.SphereGeometry(0.05, 8, 8);
    const fireflyMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0
    });
    const firefly = new THREE.Mesh(fireflyGeometry, fireflyMaterial);
    
    // Glow effect
    const glowGeometry = new THREE.SphereGeometry(0.12, 8, 8);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff88,
      transparent: true,
      opacity: 0
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    firefly.add(glow);
    
    firefly.position.set(
      (Math.random() - 0.5) * 60,
      0.5 + Math.random() * 3,
      (Math.random() - 0.5) * 60
    );
    
    firefly.userData = {
      basePos: firefly.position.clone(),
      phase: Math.random() * Math.PI * 2,
      glowPhase: Math.random() * Math.PI * 2,
      material: fireflyMaterial,
      glowMaterial: glowMaterial
    };
    
    scene.add(firefly);
    fireflies.push(firefly);
  }
}

function spawnPowerUps() {
  // Create collectible power-ups
  const powerUpTypes = ['speed', 'multishot', 'shield', 'score'];
  
  for (let i = 0; i < 5; i++) {
    const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
    createPowerUp(type);
  }
}

function createFallingLeaves() {
  // Create leaves that fall from trees
  for (let i = 0; i < 40; i++) {
    const leaf = createLeaf();
    leaf.position.set(
      (Math.random() - 0.5) * 100,
      10 + Math.random() * 20,
      (Math.random() - 0.5) * 100
    );
    leaf.userData = {
      rotationSpeed: new THREE.Vector3(
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.1,
        (Math.random() - 0.5) * 0.1
      ),
      fallSpeed: 0.02 + Math.random() * 0.03,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.02 + Math.random() * 0.02
    };
    scene.add(leaf);
    fallingLeaves.push(leaf);
  }
}

function createLeaf() {
  // Create a simple leaf shape
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.1, 0.1, 0.15, 0.15, 0.1, 0.25);
  leafShape.bezierCurveTo(0.05, 0.3, 0, 0.25, 0, 0.25);
  leafShape.bezierCurveTo(0, 0.25, -0.05, 0.3, -0.1, 0.25);
  leafShape.bezierCurveTo(-0.15, 0.15, -0.1, 0.1, 0, 0);
  
  const leafGeometry = new THREE.ShapeGeometry(leafShape);
  const leafColors = [0x228b22, 0x6b8e23, 0x556b2f, 0x8b4513, 0xcd853f, 0xff8c00];
  const leafMaterial = new THREE.MeshStandardMaterial({
    color: leafColors[Math.floor(Math.random() * leafColors.length)],
    side: THREE.DoubleSide,
    roughness: 0.8
  });
  
  const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
  leaf.scale.setScalar(0.3 + Math.random() * 0.3);
  return leaf;
}

function createPowerUp(type) {
  const powerUpGroup = new THREE.Group();
  
  let color, icon;
  switch(type) {
    case 'speed':
      color = 0x00ff00;
      icon = '⚡';
      break;
    case 'multishot':
      color = 0xff00ff;
      icon = '🎯';
      break;
    case 'shield':
      color = 0x00ffff;
      icon = '🛡️';
      break;
    case 'score':
      color = 0xffd700;
      icon = '⭐';
      break;
  }
  
  // Main orb
  const orbGeometry = new THREE.IcosahedronGeometry(0.5, 1);
  const orbMaterial = new THREE.MeshStandardMaterial({
    color: color,
    emissive: color,
    emissiveIntensity: 0.5,
    metalness: 0.8,
    roughness: 0.2,
    transparent: true,
    opacity: 0.8
  });
  const orb = new THREE.Mesh(orbGeometry, orbMaterial);
  powerUpGroup.add(orb);
  
  // Outer glow ring
  const ringGeometry = new THREE.TorusGeometry(0.7, 0.05, 8, 32);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: color,
    transparent: true,
    opacity: 0.6
  });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.rotation.x = Math.PI / 2;
  powerUpGroup.add(ring);
  
  // Second ring
  const ring2 = new THREE.Mesh(ringGeometry, ringMaterial);
  ring2.rotation.y = Math.PI / 2;
  powerUpGroup.add(ring2);
  
  // Position randomly
  const angle = Math.random() * Math.PI * 2;
  const distance = 20 + Math.random() * 40;
  powerUpGroup.position.set(
    Math.cos(angle) * distance,
    2 + Math.random() * 2,
    Math.sin(angle) * distance
  );
  
  powerUpGroup.userData = {
    type: type,
    rotationSpeed: 0.02 + Math.random() * 0.02,
    bobPhase: Math.random() * Math.PI * 2,
    baseY: powerUpGroup.position.y
  };
  
  scene.add(powerUpGroup);
  powerUps.push(powerUpGroup);
}

function spawnTarget() {
  // More visually appealing targets with glow effect
  const geometry = new THREE.SphereGeometry(1, 32, 32);
  const hue = Math.random();
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(hue, 0.9, 0.5),
    emissive: new THREE.Color().setHSL(hue, 0.9, 0.3),
    emissiveIntensity: 0.5,
    metalness: 0.4,
    roughness: 0.2
  });

  const target = new THREE.Mesh(geometry, material);
  
  // Random position around the player - AT CROSSHAIR/AIM LEVEL
  const angle = Math.random() * Math.PI * 2;
  const distance = 15 + Math.random() * 40;
  target.position.set(
    Math.cos(angle) * distance,
    1.5 + Math.random() * 1.5,  // Height between 1.5 and 3 (around camera level at y=2)
    Math.sin(angle) * distance
  );
  
  target.castShadow = true;
  target.userData = {
    velocity: new THREE.Vector3(
      (Math.random() - 0.5) * 0.05,
      (Math.random() - 0.5) * 0.01,  // Very little vertical movement
      (Math.random() - 0.5) * 0.05
    ),
    health: 1
  };

  scene.add(target);
  targets.push(target);
}

function createCrosshair() {
  const crosshairContainer = document.createElement('div');
  crosshairContainer.id = 'crosshair';
  crosshairContainer.innerHTML = `
    <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); pointer-events: none; z-index: 1000;">
      <svg width="60" height="60" viewBox="0 0 60 60">
        <!-- Outer rotating ring -->
        <circle cx="30" cy="30" r="25" stroke="rgba(0,255,0,0.3)" stroke-width="1" fill="none" class="outer-ring"/>
        <!-- Main crosshair circle -->
        <circle cx="30" cy="30" r="15" stroke="#00ff00" stroke-width="2" fill="none" opacity="0.8"/>
        <!-- Animated inner ring -->
        <circle cx="30" cy="30" r="8" stroke="#00ffff" stroke-width="1" fill="none" opacity="0.6" class="inner-ring"/>
        <!-- Crosshair lines -->
        <line x1="30" y1="5" x2="30" y2="15" stroke="#00ff00" stroke-width="2"/>
        <line x1="30" y1="45" x2="30" y2="55" stroke="#00ff00" stroke-width="2"/>
        <line x1="5" y1="30" x2="15" y2="30" stroke="#00ff00" stroke-width="2"/>
        <line x1="45" y1="30" x2="55" y2="30" stroke="#00ff00" stroke-width="2"/>
        <!-- Diagonal indicators -->
        <line x1="12" y1="12" x2="18" y2="18" stroke="#00ff00" stroke-width="1.5" opacity="0.6"/>
        <line x1="48" y1="12" x2="42" y2="18" stroke="#00ff00" stroke-width="1.5" opacity="0.6"/>
        <line x1="12" y1="48" x2="18" y2="42" stroke="#00ff00" stroke-width="1.5" opacity="0.6"/>
        <line x1="48" y1="48" x2="42" y2="42" stroke="#00ff00" stroke-width="1.5" opacity="0.6"/>
        <!-- Center dot -->
        <circle cx="30" cy="30" r="3" fill="#00ff00" opacity="0.9"/>
      </svg>
      <style>
        .outer-ring {
          animation: rotateRing 4s linear infinite;
          transform-origin: center;
        }
        .inner-ring {
          animation: pulseRing 1.5s ease-in-out infinite;
        }
        @keyframes rotateRing {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulseRing {
          0%, 100% { r: 8; opacity: 0.6; }
          50% { r: 10; opacity: 0.3; }
        }
      </style>
    </div>
  `;
  document.body.appendChild(crosshairContainer);
  crosshair = crosshairContainer;
  
  // Add minimap
  createMiniMap();
}

function createMiniMap() {
  const minimap = document.createElement('div');
  minimap.id = 'minimap';
  minimap.innerHTML = `
    <style>
      #minimap {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 150px;
        height: 150px;
        background: rgba(0,0,0,0.6);
        border: 2px solid #00ff00;
        border-radius: 50%;
        overflow: hidden;
        pointer-events: none;
        z-index: 100;
      }
      #minimap-canvas {
        width: 100%;
        height: 100%;
      }
      #minimap::before {
        content: 'MAP';
        position: absolute;
        top: 5px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 10px;
        color: #00ff00;
        opacity: 0.7;
      }
    </style>
    <canvas id="minimap-canvas" width="150" height="150"></canvas>
  `;
  document.body.appendChild(minimap);
  
  // Update minimap periodically
  setInterval(updateMiniMap, 100);
}

function updateMiniMap() {
  const canvas = document.getElementById('minimap-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  // Clear
  ctx.fillStyle = 'rgba(20, 40, 20, 0.8)';
  ctx.fillRect(0, 0, 150, 150);
  
  // Draw grid
  ctx.strokeStyle = 'rgba(0, 255, 0, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 150; i += 25) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 150);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(150, i);
    ctx.stroke();
  }
  
  const centerX = 75;
  const centerY = 75;
  const scale = 0.8; // Scale factor for positions
  
  // Draw targets as red dots
  ctx.fillStyle = '#ff4444';
  targets.forEach(target => {
    const x = centerX + (target.position.x - camera.position.x) * scale;
    const y = centerY + (target.position.z - camera.position.z) * scale;
    if (x >= 0 && x <= 150 && y >= 0 && y <= 150) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  
  // Draw power-ups as yellow dots
  ctx.fillStyle = '#ffff00';
  powerUps.forEach(pu => {
    const x = centerX + (pu.position.x - camera.position.x) * scale;
    const y = centerY + (pu.position.z - camera.position.z) * scale;
    if (x >= 0 && x <= 150 && y >= 0 && y <= 150) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  
  // Draw player as green triangle pointing in look direction
  ctx.fillStyle = '#00ff00';
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(-camera.rotation.y);
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(-5, 6);
  ctx.lineTo(5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  
  // Draw view cone
  ctx.strokeStyle = 'rgba(0, 255, 0, 0.3)';
  ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(-camera.rotation.y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-30, -60);
  ctx.lineTo(30, -60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function createUI() {
  const ui = document.createElement('div');
  ui.id = 'game-ui';
  ui.innerHTML = `
    <style>
      #game-ui {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        padding: 20px;
        font-family: 'Arial', sans-serif;
        color: white;
        z-index: 100;
        pointer-events: none;
      }
      #score {
        font-size: 32px;
        text-shadow: 2px 2px 4px rgba(0,0,0,0.8), 0 0 20px rgba(255,215,0,0.5);
        background: linear-gradient(90deg, #ffd700, #ffaa00);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }
      #combo-display {
        font-size: 24px;
        margin-top: 10px;
        opacity: 0;
        transition: opacity 0.3s, transform 0.3s;
        transform: scale(1);
      }
      #combo-display.active {
        opacity: 1;
        animation: comboPulse 0.5s ease-out;
      }
      @keyframes comboPulse {
        0% { transform: scale(1.5); }
        100% { transform: scale(1); }
      }
      #instructions {
        position: fixed;
        bottom: 20px;
        left: 20px;
        background: rgba(0,0,0,0.6);
        padding: 15px;
        border-radius: 10px;
        font-size: 14px;
        line-height: 1.6;
      }
      #hand-status {
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(0,0,0,0.6);
        padding: 15px;
        border-radius: 10px;
        font-size: 14px;
      }
      .status-indicator {
        display: inline-block;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        margin-right: 8px;
      }
      .status-on { background: #00ff00; box-shadow: 0 0 10px #00ff00; }
      .status-off { background: #ff0000; box-shadow: 0 0 10px #ff0000; }
    </style>
    <div id="score">Score: 0</div>
    <div id="combo-display">🔥 COMBO x1</div>
    <div id="instructions">
      <strong>🎮 Hand Controls:</strong><br>
      ✋ Move hand LEFT/RIGHT → Look around<br>
      ✋ Hand HIGH → Move forward<br>
      ✋ Hand LOW → Move backward<br>
      🤏 PINCH → Shoot!<br>
      ✊ FIST → Rapid fire!
    </div>
    <div id="hand-status">
      <span class="status-indicator status-off" id="hand-indicator"></span>
      <span id="hand-text">No hand detected</span>
    </div>
  `;
  document.body.appendChild(ui);
}

function updateUI() {
  document.getElementById('score').textContent = `Score: ${score}`;
  
  // Update combo display
  const comboEl = document.getElementById('combo-display');
  if (comboEl) {
    if (comboCount > 1) {
      comboEl.textContent = `🔥 COMBO x${comboCount}`;
      comboEl.className = 'active';
      comboEl.style.color = getComboColor(comboCount);
    } else {
      comboEl.className = '';
    }
  }
}

function getComboColor(combo) {
  if (combo >= 10) return '#ff0000';
  if (combo >= 7) return '#ff6600';
  if (combo >= 5) return '#ffaa00';
  if (combo >= 3) return '#ffff00';
  return '#ffffff';
}

function shoot() {
  const now = Date.now();
  if (now - lastShootTime < SHOOT_COOLDOWN) return;
  lastShootTime = now;

  // Create glowing bullet with trail effect
  const bulletGeometry = new THREE.SphereGeometry(0.12, 16, 16);
  const bulletHue = (now * 0.001) % 1; // Rainbow cycling color
  const bulletMaterial = new THREE.MeshBasicMaterial({ 
    color: new THREE.Color().setHSL(bulletHue, 1, 0.5),
  });
  const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);
  
  // Add glow around bullet
  const glowGeometry = new THREE.SphereGeometry(0.2, 8, 8);
  const glowMaterial = new THREE.MeshBasicMaterial({ 
    color: new THREE.Color().setHSL(bulletHue, 1, 0.7),
    transparent: true,
    opacity: 0.4
  });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  bullet.add(glow);
  
  // Position at camera
  bullet.position.copy(camera.position);
  
  // Direction camera is facing
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  
  bullet.userData = {
    velocity: direction.multiplyScalar(2.0),
    life: 120,
    trail: [],
    hue: bulletHue
  };

  scene.add(bullet);
  bullets.push(bullet);

  // Muzzle flash effect
  createMuzzleFlash();
  
  // Screen shake effect
  createScreenShake();

  // Flash effect on crosshair
  if (crosshair) {
    crosshair.querySelector('svg').style.filter = 'brightness(2) drop-shadow(0 0 10px #0f0)';
    setTimeout(() => {
      crosshair.querySelector('svg').style.filter = '';
    }, 80);
  }
}

function createScreenShake() {
  const intensity = 3;
  const duration = 100;
  const startTime = Date.now();
  
  function shake() {
    const elapsed = Date.now() - startTime;
    if (elapsed < duration) {
      const decay = 1 - elapsed / duration;
      const offsetX = (Math.random() - 0.5) * intensity * decay;
      const offsetY = (Math.random() - 0.5) * intensity * decay;
      renderer.domElement.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
      requestAnimationFrame(shake);
    } else {
      renderer.domElement.style.transform = '';
    }
  }
  shake();
}

function createMuzzleFlash() {
  const flashGeometry = new THREE.SphereGeometry(0.3, 8, 8);
  const flashMaterial = new THREE.MeshBasicMaterial({ 
    color: 0xffff00,
    transparent: true,
    opacity: 0.8
  });
  const flash = new THREE.Mesh(flashGeometry, flashMaterial);
  
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  flash.position.copy(camera.position).add(direction.multiplyScalar(0.5));
  flash.position.y -= 0.2;
  
  scene.add(flash);
  
  // Animate flash
  let opacity = 0.8;
  function animateFlash() {
    opacity -= 0.15;
    flashMaterial.opacity = opacity;
    flash.scale.multiplyScalar(1.2);
    if (opacity > 0) {
      requestAnimationFrame(animateFlash);
    } else {
      scene.remove(flash);
    }
  }
  animateFlash();
}

function createBulletTrail(position, hue) {
  const trailGeometry = new THREE.SphereGeometry(0.06, 6, 6);
  const trailMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setHSL(hue, 1, 0.6),
    transparent: true,
    opacity: 0.8
  });
  const trail = new THREE.Mesh(trailGeometry, trailMaterial);
  trail.position.copy(position);
  scene.add(trail);
  
  // Fade out animation
  let opacity = 0.8;
  function fadeTrail() {
    opacity -= 0.08;
    trailMaterial.opacity = opacity;
    trail.scale.multiplyScalar(0.9);
    if (opacity > 0) {
      requestAnimationFrame(fadeTrail);
    } else {
      scene.remove(trail);
    }
  }
  fadeTrail();
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    bullet.position.add(bullet.userData.velocity);
    bullet.userData.life--;
    
    // Create trail particle
    if (bullet.userData.life % 2 === 0) {
      createBulletTrail(bullet.position.clone(), bullet.userData.hue || 0.1);
    }

    // Check collision with targets
    for (let j = targets.length - 1; j >= 0; j--) {
      const target = targets[j];
      const distance = bullet.position.distanceTo(target.position);
      
      if (distance < 1.5) {
        // Hit!
        createExplosion(target.position.clone());
        
        // Combo system
        const now = Date.now();
        if (now - lastHitTime < 2000) {
          comboCount++;
        } else {
          comboCount = 1;
        }
        lastHitTime = now;
        
        // Score with combo multiplier
        const baseScore = 100;
        const comboMultiplier = Math.min(comboCount, 10);
        const earnedScore = baseScore * comboMultiplier;
        score += earnedScore;
        
        // Show score popup
        const scoreText = comboCount > 1 
          ? `+${earnedScore} (${comboCount}x COMBO!)` 
          : `+${earnedScore}`;
        showFloatingText(scoreText, target.position.clone());
        
        scene.remove(target);
        targets.splice(j, 1);
        scene.remove(bullet);
        bullets.splice(i, 1);
        updateUI();
        
        // Spawn new target
        setTimeout(spawnTarget, 1000);
        break;
      }
    }

    // Remove old bullets
    if (bullet.userData.life <= 0) {
      scene.remove(bullet);
      bullets.splice(i, 1);
    }
  }
}

function createExplosion(position) {
  const particles = [];
  const particleCount = 25;

  // Create central flash
  const flashGeometry = new THREE.SphereGeometry(1.5, 16, 16);
  const flashMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1
  });
  const flash = new THREE.Mesh(flashGeometry, flashMaterial);
  flash.position.copy(position);
  scene.add(flash);
  
  // Animate flash
  let flashOpacity = 1;
  function animateFlash() {
    flashOpacity -= 0.1;
    flashMaterial.opacity = flashOpacity;
    flash.scale.multiplyScalar(1.15);
    if (flashOpacity > 0) {
      requestAnimationFrame(animateFlash);
    } else {
      scene.remove(flash);
    }
  }
  animateFlash();

  // Create colorful particles
  for (let i = 0; i < particleCount; i++) {
    const size = 0.08 + Math.random() * 0.15;
    const geometry = new THREE.SphereGeometry(size, 8, 8);
    const hue = 0.05 + Math.random() * 0.1; // Orange to yellow range
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(hue, 1, 0.5 + Math.random() * 0.3),
      transparent: true,
      opacity: 1
    });
    const particle = new THREE.Mesh(geometry, material);
    particle.position.copy(position);
    
    const speed = 0.2 + Math.random() * 0.3;
    const angle = Math.random() * Math.PI * 2;
    const upAngle = Math.random() * Math.PI - Math.PI / 4;
    
    particle.userData = {
      velocity: new THREE.Vector3(
        Math.cos(angle) * Math.cos(upAngle) * speed,
        Math.sin(upAngle) * speed + 0.1,
        Math.sin(angle) * Math.cos(upAngle) * speed
      ),
      life: 40 + Math.random() * 20,
      material: material
    };
    scene.add(particle);
    particles.push(particle);
  }
  
  // Add sparks
  for (let i = 0; i < 15; i++) {
    const sparkGeometry = new THREE.SphereGeometry(0.03, 4, 4);
    const sparkMaterial = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 1
    });
    const spark = new THREE.Mesh(sparkGeometry, sparkMaterial);
    spark.position.copy(position);
    
    const speed = 0.4 + Math.random() * 0.4;
    spark.userData = {
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * speed,
        Math.random() * speed,
        (Math.random() - 0.5) * speed
      ),
      life: 25 + Math.random() * 15,
      material: sparkMaterial
    };
    scene.add(spark);
    particles.push(spark);
  }

  // Animate explosion
  function animateExplosion() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.position.add(p.userData.velocity);
      p.userData.velocity.y -= 0.012; // Gravity
      p.userData.life--;
      p.scale.multiplyScalar(0.96);
      
      // Fade out
      if (p.userData.material) {
        p.userData.material.opacity = p.userData.life / 60;
      }

      if (p.userData.life <= 0) {
        scene.remove(p);
        particles.splice(i, 1);
      }
    }
    if (particles.length > 0) {
      requestAnimationFrame(animateExplosion);
    }
  }
  animateExplosion();
}

function updateTargets() {
  targets.forEach(target => {
    // Floating animation - mostly horizontal
    target.position.add(target.userData.velocity);
    target.position.y += Math.sin(Date.now() * 0.003 + target.id) * 0.005; // Very subtle vertical bob
    
    // Rotate
    target.rotation.x += 0.01;
    target.rotation.y += 0.02;

    // Bounce off boundaries - KEEP AT AIM LEVEL (y between 1.5 and 3)
    if (Math.abs(target.position.x) > 60) target.userData.velocity.x *= -1;
    if (target.position.y < 1.5 || target.position.y > 3) {
      target.userData.velocity.y *= -1;
      target.position.y = Math.max(1.5, Math.min(3, target.position.y)); // Clamp to aim range
    }
    if (Math.abs(target.position.z) > 60) target.userData.velocity.z *= -1;
  });
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);

  // Update game objects
  updateBullets();
  updateTargets();
  
  // Update new graphics elements
  updateFloatingParticles();
  updateBirds();
  updateButterflies();
  updateFireflies();
  updatePowerUps();
  updateWaterRipples();
  updateFallingLeaves();

  // Render
  renderer.render(scene, camera);
}

// ==================== UPDATE FUNCTIONS FOR NEW GRAPHICS ====================

function updateFloatingParticles() {
  if (!floatingParticles) return;
  
  const positions = floatingParticles.geometry.attributes.position.array;
  const time = Date.now() * 0.001;
  
  for (let i = 0; i < positions.length / 3; i++) {
    // Gentle floating motion
    positions[i * 3] += Math.sin(time + i * 0.1) * 0.01;
    positions[i * 3 + 1] += Math.cos(time * 0.5 + i * 0.15) * 0.005;
    positions[i * 3 + 2] += Math.cos(time + i * 0.12) * 0.01;
    
    // Keep particles within bounds
    if (positions[i * 3 + 1] > 20) positions[i * 3 + 1] = 1;
    if (positions[i * 3 + 1] < 1) positions[i * 3 + 1] = 15;
  }
  
  floatingParticles.geometry.attributes.position.needsUpdate = true;
}

function updateBirds() {
  const time = Date.now() * 0.001;
  
  birds.forEach(bird => {
    // Move bird
    bird.position.add(bird.userData.velocity);
    
    // Wing flapping animation
    bird.userData.wingPhase += bird.userData.wingSpeed;
    const wingAngle = Math.sin(bird.userData.wingPhase) * 0.5;
    
    bird.children.forEach(child => {
      if (child.name === 'leftWing') {
        child.rotation.x = wingAngle;
      } else if (child.name === 'rightWing') {
        child.rotation.x = -wingAngle;
      }
    });
    
    // Face direction of movement
    bird.rotation.y = Math.atan2(bird.userData.velocity.x, bird.userData.velocity.z);
    
    // Boundary check and flocking behavior
    if (bird.position.x > 100 || bird.position.x < -100) bird.userData.velocity.x *= -1;
    if (bird.position.z > 100 || bird.position.z < -100) bird.userData.velocity.z *= -1;
    if (bird.position.y > 80) bird.userData.velocity.y -= 0.01;
    if (bird.position.y < 30) bird.userData.velocity.y += 0.01;
    
    // Random direction changes
    if (Math.random() < 0.01) {
      bird.userData.velocity.x += (Math.random() - 0.5) * 0.1;
      bird.userData.velocity.z += (Math.random() - 0.5) * 0.1;
    }
  });
}

function updateButterflies() {
  const time = Date.now() * 0.001;
  
  butterflies.forEach(butterfly => {
    const data = butterfly.userData;
    
    // Wing fluttering
    data.wingPhase += 0.3;
    const wingAngle = Math.sin(data.wingPhase) * 1.2;
    
    butterfly.children.forEach(child => {
      if (child.name === 'leftWing') {
        child.rotation.y = wingAngle;
      } else if (child.name === 'rightWing') {
        child.rotation.y = -wingAngle;
      }
    });
    
    // Wandering movement
    data.wanderAngle += (Math.random() - 0.5) * 0.1;
    
    butterfly.position.x += Math.cos(data.wanderAngle) * 0.03;
    butterfly.position.z += Math.sin(data.wanderAngle) * 0.03;
    butterfly.position.y = data.basePosition.y + Math.sin(time * 2 + data.angleOffset) * 0.5;
    
    // Face direction of movement
    butterfly.rotation.y = data.wanderAngle;
    
    // Keep within bounds
    const dist = Math.sqrt(butterfly.position.x ** 2 + butterfly.position.z ** 2);
    if (dist > 60) {
      data.wanderAngle += Math.PI;
    }
  });
}

function updateFireflies() {
  const time = Date.now() * 0.001;
  
  fireflies.forEach(firefly => {
    const data = firefly.userData;
    
    // Gentle floating motion
    firefly.position.x = data.basePos.x + Math.sin(time * 0.5 + data.phase) * 2;
    firefly.position.y = data.basePos.y + Math.sin(time * 0.7 + data.phase * 1.3) * 0.5;
    firefly.position.z = data.basePos.z + Math.cos(time * 0.5 + data.phase) * 2;
    
    // Pulsing glow effect
    data.glowPhase += 0.05;
    const glow = (Math.sin(data.glowPhase) + 1) * 0.5;
    data.material.opacity = glow * 0.8;
    data.glowMaterial.opacity = glow * 0.4;
    
    // Scale pulse
    const scale = 1 + glow * 0.3;
    firefly.scale.setScalar(scale);
  });
}

function updatePowerUps() {
  const time = Date.now() * 0.001;
  
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const powerUp = powerUps[i];
    const data = powerUp.userData;
    
    // Rotation
    powerUp.rotation.y += data.rotationSpeed;
    powerUp.rotation.x += data.rotationSpeed * 0.5;
    
    // Bobbing motion
    powerUp.position.y = data.baseY + Math.sin(time * 2 + data.bobPhase) * 0.3;
    
    // Check for collection (player proximity)
    const dist = camera.position.distanceTo(powerUp.position);
    if (dist < 2) {
      collectPowerUp(powerUp);
      scene.remove(powerUp);
      powerUps.splice(i, 1);
      
      // Respawn after delay
      setTimeout(() => {
        const types = ['speed', 'multishot', 'shield', 'score'];
        createPowerUp(types[Math.floor(Math.random() * types.length)]);
      }, 5000);
    }
  }
}

function collectPowerUp(powerUp) {
  const type = powerUp.userData.type;
  let message = '';
  
  switch(type) {
    case 'speed':
      message = '⚡ SPEED BOOST!';
      // Visual effect could be added here
      break;
    case 'multishot':
      message = '🎯 MULTI-SHOT!';
      break;
    case 'shield':
      message = '🛡️ SHIELD ACTIVATED!';
      break;
    case 'score':
      score += 500;
      updateUI();
      message = '⭐ +500 BONUS!';
      break;
  }
  
  // Show floating text
  showFloatingText(message, powerUp.position);
  
  // Create collection effect
  createCollectionEffect(powerUp.position);
}

function createCollectionEffect(position) {
  const particleCount = 20;
  const particles = [];
  
  for (let i = 0; i < particleCount; i++) {
    const geometry = new THREE.SphereGeometry(0.1, 8, 8);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(Math.random(), 1, 0.5),
      transparent: true,
      opacity: 1
    });
    const particle = new THREE.Mesh(geometry, material);
    particle.position.copy(position);
    
    const angle = (i / particleCount) * Math.PI * 2;
    const speed = 0.2;
    particle.userData = {
      velocity: new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.random() * 0.2,
        Math.sin(angle) * speed
      ),
      life: 30,
      material: material
    };
    
    scene.add(particle);
    particles.push(particle);
  }
  
  function animateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.position.add(p.userData.velocity);
      p.userData.velocity.y -= 0.01;
      p.userData.life--;
      p.userData.material.opacity = p.userData.life / 30;
      
      if (p.userData.life <= 0) {
        scene.remove(p);
        particles.splice(i, 1);
      }
    }
    if (particles.length > 0) {
      requestAnimationFrame(animateParticles);
    }
  }
  animateParticles();
}

function showFloatingText(text, position) {
  const textDiv = document.createElement('div');
  textDiv.className = 'floating-text';
  textDiv.textContent = text;
  textDiv.style.cssText = `
    position: fixed;
    font-size: 32px;
    font-weight: bold;
    color: #fff;
    text-shadow: 0 0 10px #ff0, 0 0 20px #ff0, 2px 2px 4px rgba(0,0,0,0.8);
    pointer-events: none;
    z-index: 2000;
    animation: floatUp 1.5s ease-out forwards;
  `;
  
  // Convert 3D position to screen coordinates
  const vector = position.clone();
  vector.project(camera);
  
  textDiv.style.left = ((vector.x + 1) / 2 * window.innerWidth) + 'px';
  textDiv.style.top = ((-vector.y + 1) / 2 * window.innerHeight) + 'px';
  
  document.body.appendChild(textDiv);
  
  // Add animation keyframes if not exists
  if (!document.getElementById('floating-text-style')) {
    const style = document.createElement('style');
    style.id = 'floating-text-style';
    style.textContent = `
      @keyframes floatUp {
        0% { transform: translateY(0) scale(1); opacity: 1; }
        100% { transform: translateY(-80px) scale(1.3); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
  
  setTimeout(() => textDiv.remove(), 1500);
}

function updateWaterRipples() {
  if (!water) return;
  
  const time = Date.now() * 0.001;
  
  // Animate water with slight wave effect
  water.material.opacity = 0.8 + Math.sin(time * 2) * 0.05;
  
  // Subtle rotation for reflection effect
  water.material.color.setHSL(0.58 + Math.sin(time) * 0.02, 0.7, 0.55);
}

function updateFallingLeaves() {
  const time = Date.now() * 0.001;
  
  fallingLeaves.forEach(leaf => {
    const data = leaf.userData;
    
    // Apply rotation
    leaf.rotation.x += data.rotationSpeed.x;
    leaf.rotation.y += data.rotationSpeed.y;
    leaf.rotation.z += data.rotationSpeed.z;
    
    // Fall down with swaying motion
    leaf.position.y -= data.fallSpeed;
    data.swayPhase += data.swaySpeed;
    leaf.position.x += Math.sin(data.swayPhase) * 0.03;
    leaf.position.z += Math.cos(data.swayPhase * 0.7) * 0.02;
    
    // Reset when hitting ground
    if (leaf.position.y < 0) {
      leaf.position.y = 15 + Math.random() * 15;
      leaf.position.x = (Math.random() - 0.5) * 100;
      leaf.position.z = (Math.random() - 0.5) * 100;
    }
  });
}

// ==================== END NEW GRAPHICS ====================

// Hand tracking integration
export function updateFromHandTracking(result, thresholds) {
  const handIndicator = document.getElementById('hand-indicator');
  const handText = document.getElementById('hand-text');

  if (result.isHandPresentProb < thresholds.IS_HAND_PRESENT) {
    // No hand detected
    if (handIndicator) {
      handIndicator.className = 'status-indicator status-off';
      handText.textContent = 'No hand detected';
    }
    isMovingForward = false;
    return;
  }

  // Hand detected
  if (handIndicator) {
    handIndicator.className = 'status-indicator status-on';
    handText.textContent = 'Hand tracking active';
  }

  // Get hand position (using index finger tip for more precision)
  // coordinates[7] is index finger tip
  const [x, y] = result.coordinates[7] || result.coordinates[0];
  handX = x;
  handY = y;

  // Camera rotation based on hand X position
  // Hand left = look left, hand right = look right
  const lookX = (x - 0.5) * 2; // -1 to 1
  const targetRotationY = -lookX * Math.PI * 0.5; // Max 90 degrees each way
  camera.rotation.y += (targetRotationY - camera.rotation.y) * 0.1;

  // Vertical look based on Y (optional, subtle)
  const lookY = (y - 0.5) * 0.5;
  camera.rotation.x = -lookY * 0.3;

  // Movement based on hand height
  // Hand high (y < 0.35) = move forward
  // Hand low (y > 0.65) = move backward
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);
  direction.y = 0; // Keep on ground plane
  direction.normalize();

  const moveSpeed = 0.15;
  
  if (y < 0.35) {
    // Move forward
    camera.position.add(direction.multiplyScalar(moveSpeed));
    isMovingForward = true;
    if (handText) handText.textContent = '⬆️ Moving forward';
  } else if (y > 0.65) {
    // Move backward
    camera.position.add(direction.multiplyScalar(-moveSpeed * 0.5));
    isMovingForward = false;
    if (handText) handText.textContent = '⬇️ Moving backward';
  } else {
    isMovingForward = false;
    if (handText) handText.textContent = '✋ Hand tracking active';
  }

  // Keep camera at consistent height
  camera.position.y = 2;

  // Boundary check
  camera.position.x = Math.max(-90, Math.min(90, camera.position.x));
  camera.position.z = Math.max(-90, Math.min(90, camera.position.z));

  // Shooting with pinch or fist
  if (result.poses.pinchProb > thresholds.PINCH) {
    shoot();
    if (handText) handText.textContent = '🤏 PINCH - Shooting!';
  }
  
  if (result.poses.fistProb > thresholds.FIST) {
    // Rapid fire with fist
    shoot();
    if (handText) handText.textContent = '✊ FIST - Rapid fire!';
  }
}
