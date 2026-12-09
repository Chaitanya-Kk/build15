import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";

export const constructionDuration = 2400;

export async function createVoxelScene(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  signal: AbortSignal,
) {
  await image.decode();
  signal.throwIfAborted();
  const pixelMap = document.createElement("canvas");
  const columns = 47;
  const rows = Math.round((columns * image.naturalHeight) / image.naturalWidth);
  pixelMap.width = columns;
  pixelMap.height = rows;
  const context = pixelMap.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(image, 0, 0, columns, rows);
  const pixels = context.getImageData(0, 0, columns, rows).data;
  const stage = canvas.parentElement;
  if (!stage) throw new Error("Reward stage unavailable");

  let seed = 2415;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const items: {
    x: number;
    y: number;
    z: number;
    startX: number;
    startY: number;
    startZ: number;
    spinX: number;
    spinY: number;
    spinZ: number;
    arc: number;
    delay: number;
    duration: number;
    color: Color;
  }[] = [];
  const units = 10 / columns;
  for (let layer = 0; layer < 2; layer++) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        if (pixels[(row * columns + col) * 4 + 3] < 125) continue;
        const corner = Math.floor(random() * 4);
        items.push({
          x: (col - (columns - 1) / 2) * units,
          y: ((rows - 1) / 2 - row) * units,
          z: layer * units * 0.94,
          startX: (corner % 2 ? 1 : -1) * (6 + random() * 7),
          startY: (corner > 1 ? 1 : -1) * (4 + random() * 5),
          startZ: (random() - 0.5) * 12,
          spinX: (random() - 0.5) * 13,
          spinY: (random() - 0.5) * 14,
          spinZ: (random() - 0.5) * 10,
          arc: (random() - 0.5) * 4,
          delay: random() * 0.36 + layer * 0.11,
          duration: 0.32 + random() * 0.19,
          color: new Color().setHSL(
            0.59 + random() * 0.035,
            0.11 + random() * 0.19,
            0.36 + random() * 0.3,
          ),
        });
      }
    }
  }

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  const scene = new Scene();
  const camera = new OrthographicCamera(-7, 7, 5, -5, 0.1, 150);
  camera.position.z = 35;
  const geometry = new BoxGeometry(units * 0.98, units * 0.98, units * 0.98);
  const material = new MeshStandardMaterial({
    roughness: 0.39,
    metalness: 0.5,
  });
  const voxels = new InstancedMesh(geometry, material, items.length);
  voxels.frustumCulled = false;
  items.forEach((item, index) => voxels.setColorAt(index, item.color));
  scene.add(voxels, new AmbientLight(0xbacfff, 2.3));
  const key = new DirectionalLight(0xe1eeff, 3.4);
  key.position.set(-3, 7, 8);
  const edge = new DirectionalLight(0x326aff, 3.6);
  edge.position.set(7, -3, 5);
  scene.add(key, edge);

  const object = new Object3D();
  const resize = () => {
    const { width, height } = stage.getBoundingClientRect();
    const imageWidth = image.getBoundingClientRect().width;
    if (!width || !height || !imageWidth) return;
    const halfWidth = (5 * width) / imageWidth;
    const halfHeight = (halfWidth * height) / width;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45));
    renderer.setSize(width, height, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  let frame = 0;
  let stopped = false;
  let begin: number | null = null;
  const render = (time: number) => {
    if (stopped) return;
    begin ??= time;
    const progress = Math.min((time - begin) / constructionDuration, 1);
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      const linear = MathUtils.clamp(
        (progress - item.delay) / item.duration,
        0,
        1,
      );
      const easing = 1 - Math.pow(1 - linear, 2.45);
      const remaining = 1 - easing;
      object.position.set(
        MathUtils.lerp(item.startX, item.x, easing),
        MathUtils.lerp(item.startY, item.y, easing) +
          Math.sin(linear * Math.PI) * item.arc,
        MathUtils.lerp(item.startZ, item.z, easing),
      );
      object.rotation.set(
        item.spinX * remaining,
        item.spinY * remaining,
        item.spinZ * remaining,
      );
      object.scale.setScalar(
        MathUtils.smoothstep(
          progress,
          item.delay * 0.45,
          item.delay * 0.45 + 0.075,
        ) *
          (0.55 + 0.45 * easing),
      );
      object.updateMatrix();
      voxels.setMatrixAt(index, object.matrix);
    }
    voxels.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    if (progress < 1) frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);

  return () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    geometry.dispose();
    material.dispose();
    voxels.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
