import React, { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';

export type Face = 'left' | 'right' | 'up' | 'down' | 'front' | 'back';

export interface Cube3DProps {
  images: Record<Face, string[]>;
  autoRotate?: boolean;
}

export interface Cube3DHandle {
  rotateLayer: (axis: 'x' | 'y' | 'z', layer: number, clockwise: boolean) => void;
  scramble: () => void;
  reset: () => void;
}

const Cube3D = forwardRef<Cube3DHandle, Cube3DProps>(({ images, autoRotate = false }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    cubies: THREE.Object3D[];
    group: THREE.Group;
    isRotating: boolean;
  } | null>(null);

  const initialStates = useRef<{ position: THREE.Vector3; quaternion: THREE.Quaternion }[]>([]);

  useImperativeHandle(ref, () => ({
    rotateLayer: (axis, layer, clockwise) => {
      if (sceneRef.current?.isRotating) return;
      performRotation(axis, layer, clockwise);
    },
    scramble: () => {
      if (!sceneRef.current || sceneRef.current.isRotating) return;

      const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
      const layers = [-1, 0, 1];
      let moves = 0;
      const maxMoves = 12;

      const doMove = () => {
        if (moves >= maxMoves) return;
        const axis = axes[Math.floor(Math.random() * 3)];
        const layer = layers[Math.floor(Math.random() * 3)];
        const clockwise = Math.random() > 0.5;
        performRotation(axis, layer, clockwise, 150);
        moves++;
        setTimeout(doMove, 200);
      };
      doMove();
    },
    reset: () => {
      if (!sceneRef.current || sceneRef.current.isRotating) return;
      const { cubies } = sceneRef.current;

      cubies.forEach((cubie, i) => {
        const state = initialStates.current[i];
        if (state) {
          gsap.to(cubie.position, {
            x: state.position.x,
            y: state.position.y,
            z: state.position.z,
            duration: 0.8,
            ease: "power2.inOut"
          });
          gsap.to(cubie.quaternion, {
            x: state.quaternion.x,
            y: state.quaternion.y,
            z: state.quaternion.z,
            w: state.quaternion.w,
            duration: 0.8,
            ease: "power2.inOut"
          });
        }
      });
    }
  }));

  const performRotation = (axis: 'x' | 'y' | 'z', layerIndex: number, clockwise: boolean, duration = 300) => {
    if (!sceneRef.current) return;
    const { cubies, group } = sceneRef.current;
    sceneRef.current.isRotating = true;

    const rotationGroup = new THREE.Group();
    group.add(rotationGroup);

    const layerCubies: THREE.Object3D[] = [];
    const size = 1.0;
    const gap = 0.08;
    cubies.forEach(cubie => {
      const pos = cubie.position;
      const val = axis === 'x' ? pos.x : axis === 'y' ? pos.y : pos.z;
      if (Math.abs(val - layerIndex * (size + gap)) < 0.1) {
        layerCubies.push(cubie);
      }
    });

    layerCubies.forEach(cubie => {
      rotationGroup.add(cubie);
    });

    const startRotation = 0;
    const endRotation = (clockwise ? -1 : 1) * Math.PI / 2;
    const startTime = performance.now();

    const animateRotation = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);

      const currentRot = startRotation + (endRotation - startRotation) * easeProgress;

      if (axis === 'x') rotationGroup.rotation.x = currentRot;
      else if (axis === 'y') rotationGroup.rotation.y = currentRot;
      else rotationGroup.rotation.z = currentRot;

      if (progress < 1) {
        requestAnimationFrame(animateRotation);
      } else {
        rotationGroup.updateMatrix();
        layerCubies.forEach(cubie => {
          cubie.applyMatrix4(rotationGroup.matrix);
          group.add(cubie);
        });
        group.remove(rotationGroup);
        sceneRef.current!.isRotating = false;
      }
    };

    requestAnimationFrame(animateRotation);
  };

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 600;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(6, 6, 8);

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    scene.environment = pmremGenerator.fromScene(new THREE.Scene()).texture;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.rotateSpeed = 0.8;
    controls.enablePan = false;
    controls.autoRotate = autoRotate;

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(10, 10, 10);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0xffffff, 2.0);
    fillLight.position.set(-10, 0, 10);
    scene.add(fillLight);

    const group = new THREE.Group();
    scene.add(group);

    const cubies: THREE.Object3D[] = [];
    const loader = new THREE.TextureLoader();

    const faceTextures: Record<Face, THREE.Texture[]> = {
      right: images.right.map(url => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
      left: images.left.map(url => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
      up: images.up.map(url => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
      down: images.down.map(url => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
      front: images.front.map(url => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
      back: images.back.map(url => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }),
    };

    const size = 1.0;
    const stickerSize = 0.88;
    const gap = 0.08;
    const radius = 0.1;
    const stickerOffset = size / 2 + 0.01;

    const coreGeometry = new RoundedBoxGeometry(size, size, size, 8, radius);
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x444444,
      metalness: 0.2,
      roughness: 0.1,
      transmission: 0.95,
      thickness: 1.0,
      transparent: true,
      opacity: 0.3,
      clearcoat: 1.0,
      ior: 1.5,
    });

    const stickerGeometry = new THREE.PlaneGeometry(stickerSize, stickerSize);

    const createdStickerMaterials: THREE.MeshPhysicalMaterial[] = [];
    initialStates.current = [];

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubieGroup = new THREE.Group();

          const core = new THREE.Mesh(coreGeometry, coreMaterial);
          cubieGroup.add(core);

          const getIndex = (face: Face, x: number, y: number, z: number) => {
            switch (face) {
              case 'front': return (1 - y) * 3 + (x + 1);
              case 'back': return (1 - y) * 3 + (1 - x);
              case 'up': return (z + 1) * 3 + (x + 1);
              case 'down': return (1 - z) * 3 + (x + 1);
              case 'right': return (1 - y) * 3 + (1 - z);
              case 'left': return (1 - y) * 3 + (z + 1);
              default: return 0;
            }
          };

          const createSticker = (face: Face, x: number, y: number, z: number) => {
            const mat = new THREE.MeshPhysicalMaterial({
              map: faceTextures[face][getIndex(face, x, y, z)],
              roughness: 0.05,
              metalness: 0.05,
              clearcoat: 1.0,
            });
            createdStickerMaterials.push(mat);
            const sticker = new THREE.Mesh(stickerGeometry, mat);
            return sticker;
          };

          if (x === 1) {
            const sticker = createSticker('right', x, y, z);
            sticker.position.x = stickerOffset;
            sticker.rotation.y = Math.PI / 2;
            cubieGroup.add(sticker);
          }
          if (x === -1) {
            const sticker = createSticker('left', x, y, z);
            sticker.position.x = -stickerOffset;
            sticker.rotation.y = -Math.PI / 2;
            cubieGroup.add(sticker);
          }
          if (y === 1) {
            const sticker = createSticker('up', x, y, z);
            sticker.position.y = stickerOffset;
            sticker.rotation.x = -Math.PI / 2;
            cubieGroup.add(sticker);
          }
          if (y === -1) {
            const sticker = createSticker('down', x, y, z);
            sticker.position.y = -stickerOffset;
            sticker.rotation.x = Math.PI / 2;
            cubieGroup.add(sticker);
          }
          if (z === 1) {
            const sticker = createSticker('front', x, y, z);
            sticker.position.z = stickerOffset;
            cubieGroup.add(sticker);
          }
          if (z === -1) {
            const sticker = createSticker('back', x, y, z);
            sticker.position.z = -stickerOffset;
            sticker.rotation.y = Math.PI;
            cubieGroup.add(sticker);
          }

          cubieGroup.position.set(
            x * (size + gap),
            y * (size + gap),
            z * (size + gap)
          );
          group.add(cubieGroup);
          cubies.push(cubieGroup);
          initialStates.current.push({
            position: cubieGroup.position.clone(),
            quaternion: cubieGroup.quaternion.clone()
          });
        }
      }
    }

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      cubies,
      group,
      isRotating: false
    };

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      pmremGenerator.dispose();
      renderer.dispose();
      createdStickerMaterials.forEach(m => {
        m.map?.dispose();
        m.dispose();
      });
      coreGeometry.dispose();
      stickerGeometry.dispose();
      coreMaterial.dispose();
    };
  }, [images, autoRotate]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <canvas ref={canvasRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
    </div>
  );
});

export default React.memo(Cube3D);
