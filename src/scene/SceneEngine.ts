import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  AvatarConfig,
  BACKGROUND_OPTIONS,
  CameraViewPreset,
} from '../types/avatar';
import { CharacterRig, ProceduralCharacterBuilder } from './CharacterBuilder';

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _targetCamPos = new THREE.Vector3();
const _targetOrbitTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface SceneCallbacks {
  onYawChange?: (degrees: number) => void;
  onWebglError?: (message: string) => void;
}

export class CharacterSceneEngine {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private pmremEnvTex: THREE.Texture | null = null;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;

  private pedestalRingMat!: THREE.MeshStandardMaterial;
  private pedestalBaseMat!: THREE.MeshStandardMaterial;
  private contactShadowTex!: THREE.CanvasTexture;

  private characterStage: THREE.Group;
  private builder: ProceduralCharacterBuilder;
  private proceduralRig: CharacterRig | null = null;

  private gltfGroup: THREE.Group | null = null;
  private gltfMixer: THREE.AnimationMixer | null = null;
  private gltfMaterials: THREE.MeshStandardMaterial[] = [];

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  private autoRotate = false;
  private idleAnimation = true;
  private currentYawRad = 0;
  private targetYawRad = 0;
  private cameraTransitionActive = false;
  private activeConfig: AvatarConfig | null = null;

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.characterStage = new THREE.Group();
    this.builder = new ProceduralCharacterBuilder();

    this.initScene();
  }

  private initScene(): void {
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      this.callbacks.onWebglError?.('WebGL grafik muhiti ishga tushmadi.');
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    this.container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.stopLoop();
      this.callbacks.onWebglError?.('3D grafik konteksti vaqtincha uzildi.');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.callbacks.onWebglError?.('');
      this.startLoop();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b0e14');
    this.scene.fog = new THREE.FogExp2('#0b0e14', 0.042);

    // Studio Environment Reflection (mandatory for metallic & visor PBR materials)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTex = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    this.scene.environment = this.pmremEnvTex;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.set(0, 1.38, 3.25);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(0, 0.96, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.05;
    this.controls.maxDistance = 5.5;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.51;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    this.setupLights();
    this.setupPedestal();

    this.scene.add(this.characterStage);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.handleResize);

    this.startLoop();
  }

  private setupLights(): void {
    this.hemiLight = new THREE.HemisphereLight('#a5c8ff', '#1e1b24', 0.65);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff4e4', 1.35);
    this.keyLight.position.set(2.4, 3.6, 2.8);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 12;
    const d = 2.2;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#38bdf8', 1.15);
    this.rimLight.position.set(-2.2, 2.6, -2.5);
    this.scene.add(this.rimLight);
  }

  private setupPedestal(): void {
    const pedestalGroup = new THREE.Group();

    // Base plinth (top strictly at y = 0)
    this.pedestalBaseMat = new THREE.MeshStandardMaterial({
      color: '#151b26',
      roughness: 0.48,
      metalness: 0.35,
    });
    const baseGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.08, 48);
    const baseMesh = new THREE.Mesh(baseGeo, this.pedestalBaseMat);
    baseMesh.position.y = -0.04;
    baseMesh.receiveShadow = true;
    pedestalGroup.add(baseMesh);

    // Glowing accent trim ring
    this.pedestalRingMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.6,
    });
    const ringGeo = new THREE.TorusGeometry(0.955, 0.014, 12, 64);
    const ringMesh = new THREE.Mesh(ringGeo, this.pedestalRingMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = -0.005;
    pedestalGroup.add(ringMesh);

    // Subtle studio floor plane
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#0e131c',
      roughness: 0.85,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(14, 48), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.08;
    floorMesh.receiveShadow = true;
    pedestalGroup.add(floorMesh);

    // Soft radial contact shadow directly beneath character feet
    this.contactShadowTex = createContactShadowTexture();
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      shadowPlaneMat,
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.003;
    pedestalGroup.add(shadowPlane);

    this.scene.add(pedestalGroup);
  }

  public applyConfig(config: AvatarConfig): void {
    this.activeConfig = config;
    this.updateSceneAtmosphere(config);

    if (this.gltfGroup) {
      // Update scale/height & material tint if external GLB is active
      this.applyGltfAdjustments(config);
      return;
    }

    // Rebuild procedural character
    if (this.proceduralRig) {
      this.characterStage.remove(this.proceduralRig.root);
    }

    const maxAniso = this.renderer
      ? this.renderer.capabilities.getMaxAnisotropy()
      : 4;
    this.proceduralRig = this.builder.build(
      config,
      this.isSoftwareGl,
      maxAniso,
    );
    this.characterStage.add(this.proceduralRig.root);
  }

  private updateSceneAtmosphere(config: AvatarConfig): void {
    if (!this.scene) return;

    const bgMeta =
      BACKGROUND_OPTIONS.find((b) => b.id === config.backgroundPreset) ||
      BACKGROUND_OPTIONS[0];
    this.scene.background = new THREE.Color(bgMeta.color);
    this.scene.fog = new THREE.FogExp2(bgMeta.fogColor, 0.042);

    this.pedestalRingMat.color.set(bgMeta.ringColor);
    this.pedestalRingMat.emissive.set(bgMeta.ringColor);
    this.pedestalBaseMat.color.set(bgMeta.isLight ? '#b6c2d1' : '#151b26');

    // Lighting preset
    if (config.lightingPreset === 'studio') {
      this.keyLight.color.set('#fff4e4');
      this.hemiLight.color.set('#a5c8ff');
      this.hemiLight.groundColor.set('#1e1b24');
      this.hemiLight.intensity = 0.65;
      this.rimLight.color.set('#60a5fa');
    } else if (config.lightingPreset === 'golden') {
      this.keyLight.color.set('#ffcf87');
      this.hemiLight.color.set('#fde68a');
      this.hemiLight.groundColor.set('#2c1e16');
      this.hemiLight.intensity = 0.55;
      this.rimLight.color.set('#fb923c');
    } else if (config.lightingPreset === 'neon') {
      this.keyLight.color.set('#e0f2fe');
      this.hemiLight.color.set('#67e8f9');
      this.hemiLight.groundColor.set('#1e1035');
      this.hemiLight.intensity = 0.6;
      this.rimLight.color.set('#06b6d4');
    } else {
      // daylight
      this.keyLight.color.set('#ffffff');
      this.hemiLight.color.set('#e2e8f0');
      this.hemiLight.groundColor.set('#475569');
      this.hemiLight.intensity = 0.85;
      this.rimLight.color.set('#cbd5e1');
    }

    this.keyLight.intensity = config.keyLightIntensity;
    this.rimLight.intensity = config.rimLightIntensity;

    const rad = THREE.MathUtils.degToRad(config.lightAngle);
    const radius = 3.6;
    this.keyLight.position.set(
      Math.sin(rad) * radius,
      3.4,
      Math.cos(rad) * radius,
    );
    this.rimLight.position.set(
      -Math.sin(rad) * radius,
      2.6,
      -Math.cos(rad) * radius,
    );
  }

  public setYawDegrees(degrees: number): void {
    this.targetYawRad = THREE.MathUtils.degToRad(degrees);
    this.currentYawRad = this.targetYawRad;
    this.characterStage.rotation.y = this.currentYawRad;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
  }

  public setIdleAnimation(enabled: boolean): void {
    this.idleAnimation = enabled;
  }

  public setCameraView(preset: CameraViewPreset): void {
    const h = this.activeConfig ? this.activeConfig.height : 1.0;
    if (preset === 'full') {
      _targetCamPos.set(0, 1.38 * h, 3.25);
      _targetOrbitTarget.set(0, 0.96 * h, 0);
    } else if (preset === 'front') {
      _targetCamPos.set(0, 1.12 * h, 2.75);
      _targetOrbitTarget.set(0, 1.0 * h, 0);
    } else if (preset === 'side') {
      _targetCamPos.set(2.75, 1.15 * h, 0.1);
      _targetOrbitTarget.set(0, 0.98 * h, 0);
    } else if (preset === 'back') {
      _targetCamPos.set(0, 1.18 * h, -2.75);
      _targetOrbitTarget.set(0, 0.98 * h, 0);
    } else if (preset === 'portrait') {
      _targetCamPos.set(0, 1.56 * h, 1.32);
      _targetOrbitTarget.set(0, 1.52 * h, 0);
    }
    this.cameraTransitionActive = true;
  }

  public async loadGltfFile(file: File): Promise<{ ok: boolean; error?: string }> {
    try {
      const buffer = await file.arrayBuffer();
      const loader = new GLTFLoader();
      const gltf = await new Promise<{
        scene: THREE.Group;
        animations: THREE.AnimationClip[];
      }>((resolve, reject) => {
        loader.parse(buffer, '', resolve, reject);
      });

      this.clearGltfModelInternal();

      const model = gltf.scene;
      // Compute bounding box to normalize height to ~1.75m and ground at y = 0
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const safeHeight = size.y > 0.001 ? size.y : 1;
      const normScale = 1.75 / safeHeight;
      model.scale.setScalar(normScale);
      model.userData.baseScale = normScale;

      model.position.set(
        -center.x * normScale,
        -box.min.y * normScale,
        -center.z * normScale,
      );
      model.userData.basePosY = model.position.y;

      this.gltfMaterials = [];
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (mesh.material && !Array.isArray(mesh.material)) {
            if ((mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              this.gltfMaterials.push(mesh.material as THREE.MeshStandardMaterial);
            }
          }
        }
      });

      // Hide procedural rig when GLTF is active
      if (this.proceduralRig) {
        this.proceduralRig.root.visible = false;
      }

      this.gltfGroup = model;
      this.characterStage.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        this.gltfMixer = new THREE.AnimationMixer(model);
        this.gltfMixer.clipAction(gltf.animations[0]).play();
      }

      if (this.activeConfig) {
        this.applyGltfAdjustments(this.activeConfig);
      }

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `GLTF/GLB modelni yuklab bo‘lmadi: ${err.message}`
            : 'GLTF/GLB fayl noto‘g‘ri yoki shikastlangan.',
      };
    }
  }

  private applyGltfAdjustments(config: AvatarConfig): void {
    if (!this.gltfGroup) return;
    const baseScale = (this.gltfGroup.userData.baseScale as number) || 1;
    const baseY = (this.gltfGroup.userData.basePosY as number) || 0;
    this.gltfGroup.scale.set(
      baseScale * config.torsoWidth,
      baseScale * config.height,
      baseScale * config.torsoWidth,
    );
    this.gltfGroup.position.y = baseY * config.height;
  }

  public clearGltfModel(): void {
    this.clearGltfModelInternal();
    if (this.activeConfig) {
      this.applyConfig(this.activeConfig);
    }
  }

  private clearGltfModelInternal(): void {
    if (this.gltfMixer) {
      this.gltfMixer.stopAllAction();
      this.gltfMixer = null;
    }
    if (this.gltfGroup) {
      this.characterStage.remove(this.gltfGroup);
      this.gltfGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      this.gltfGroup = null;
      this.gltfMaterials = [];
    }
    if (this.proceduralRig) {
      this.proceduralRig.root.visible = true;
    }
  }

  public capturePng(): string | null {
    if (!this.renderer || !this.scene || !this.camera) return null;
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    this.stopLoop();
    const tick = () => {
      if (this.disposed) return;
      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      if (this.cameraTransitionActive) {
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          _targetCamPos.x,
          7,
          delta,
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          _targetCamPos.y,
          7,
          delta,
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          _targetCamPos.z,
          7,
          delta,
        );
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          _targetOrbitTarget.x,
          7,
          delta,
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          _targetOrbitTarget.y,
          7,
          delta,
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          _targetOrbitTarget.z,
          7,
          delta,
        );

        if (
          this.camera.position.distanceTo(_targetCamPos) < 0.015 &&
          this.controls.target.distanceTo(_targetOrbitTarget) < 0.015
        ) {
          this.cameraTransitionActive = false;
        }
      }

      if (this.autoRotate) {
        this.targetYawRad = (this.targetYawRad + delta * 0.65) % (Math.PI * 2);
        this.currentYawRad = this.targetYawRad;
        this.characterStage.rotation.y = this.currentYawRad;
        const deg = Math.round(THREE.MathUtils.radToDeg(this.currentYawRad)) % 360;
        this.callbacks.onYawChange?.(deg < 0 ? deg + 360 : deg);
      }

      if (this.gltfMixer) {
        this.gltfMixer.update(delta);
      } else if (this.proceduralRig && this.idleAnimation) {
        // Subtle lifelike breathing & idle posture
        const breath = Math.sin(elapsed * 2.1);
        this.proceduralRig.torsoGroup.scale.y = 1 + breath * 0.008;
        this.proceduralRig.headGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.06;
        this.proceduralRig.headGroup.rotation.x = Math.sin(elapsed * 1.3) * 0.025;
        this.proceduralRig.leftArmPivot.rotation.z = -0.09 - breath * 0.015;
        this.proceduralRig.rightArmPivot.rotation.z = 0.09 + breath * 0.015;
        if (this.proceduralRig.capePivot) {
          this.proceduralRig.capePivot.rotation.x = 0.14 + Math.sin(elapsed * 1.8) * 0.035;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private stopLoop(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    this.clearGltfModelInternal();
    this.builder.disposePermanent();
    this.contactShadowTex?.dispose();
    this.pmremEnvTex?.dispose();
    this.controls?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
