import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { coinTiers } from "./coin-shape";

export type CoinScene = {
  select: (index: number) => void;
  dispose: () => void;
};

/** A small, self-contained product scene. No remote models, textures, or HDR downloads. */
export function createCoinScene(
  host: HTMLElement,
  onLost: () => void,
): CoinScene {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const resources: { dispose: () => void }[] = [renderer];
  const keep = <T extends { dispose: () => void }>(resource: T): T => {
    resources.push(resource);
    return resource;
  };
  let frame = 0;
  let disposed = false;
  const release = () => {
    for (const resource of resources.reverse()) resource.dispose();
  };
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(
      -2.02,
      2.02,
      2.73,
      -2.73,
      0.1,
      30,
    );
    camera.position.set(0, 0, 12);
    const object = new THREE.Group();
    object.rotation.set(0.08, -0.1, 0);
    scene.add(object);

    const studio = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = keep(pmrem.fromScene(studio, 0.06));
    studio.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.6;
    scene.add(new THREE.HemisphereLight(0xfff1db, 0x46332c, 0.25));
    const key = new THREE.DirectionalLight(0xfff3dc, 1.5);
    key.position.set(-3, 5, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -4,
      right: 4,
      top: 4,
      bottom: -4,
      near: 0.1,
      far: 20,
    });
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 0.35);
    rim.position.set(4, 1, 3);
    scene.add(rim);
    const shadow = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(12, 12)),
      keep(new THREE.ShadowMaterial({ opacity: 0.14 })),
    );
    shadow.position.z = -0.16;
    shadow.receiveShadow = true;
    scene.add(shadow);

    // Deterministic fine grain and etched details. Bump depth is separate from color.
    const surface = document.createElement("canvas");
    surface.width = 1020;
    surface.height = 1380;
    const ctx = surface.getContext("2d")!;
    const relief = document.createElement("canvas");
    relief.width = surface.width;
    relief.height = surface.height;
    const bump = relief.getContext("2d")!;
    ctx.fillStyle = "#b89b68";
    ctx.fillRect(0, 0, surface.width, surface.height);
    bump.fillStyle = "#b9b9b9";
    bump.fillRect(0, 0, surface.width, surface.height);
    let seed = 748;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 18000; i++) {
      const x = random() * surface.width,
        y = random() * surface.height;
      ctx.fillStyle = `rgba(${random() > 0.5 ? "255,242,208" : "47,36,20"},${0.015 + random() * 0.045})`;
      ctx.fillRect(x, y, 3 + random() * 24, 0.5);
      bump.fillStyle = `rgba(40,40,40,${random() * 0.12})`;
      bump.fillRect(x, y, 4 + random() * 18, 0.5);
    }
    // Each lid gets its own detail maps. A shared atlas leaked neighboring
    // outlines onto overlapping faces and made the rims look doubled.
    const lidMaterials = coinTiers.map((tier) => {
      const colorCanvas = surface.cloneNode() as HTMLCanvasElement;
      const depthCanvas = relief.cloneNode() as HTMLCanvasElement;
      const colorContext = colorCanvas.getContext("2d")!;
      const depthContext = depthCanvas.getContext("2d")!;
      colorContext.drawImage(surface, 0, 0);
      depthContext.drawImage(relief, 0, 0);
      for (const context of [colorContext, depthContext]) {
        context.scale(3, 3);
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = context === colorContext ? "#302315" : "#242424";
        context.strokeStyle = context === colorContext ? "#725533" : "#626262";
        context.lineWidth = 0.7;
        context.stroke(new Path2D(tier.inner));
        context.font = "500 8px Manrope, sans-serif";
        context.fillText(tier.n, 170, tier.y - 20);
        context.font = "500 13px Manrope, sans-serif";
        context.letterSpacing = "2px";
        context.fillText(tier.name, 170, tier.y + 5);
        context.letterSpacing = "0px";
        context.beginPath();
        context.moveTo(150, tier.y + 24);
        context.lineTo(190, tier.y + 24);
        context.stroke();
      }
      const map = keep(new THREE.CanvasTexture(colorCanvas));
      map.colorSpace = THREE.SRGBColorSpace;
      const bumpMap = keep(new THREE.CanvasTexture(depthCanvas));
      map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      return keep(
        new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.008,
          metalness: 1,
          roughness: 0.55,
        }),
      );
    });
    const edge = keep(
      new THREE.MeshStandardMaterial({
        color: 0xbda16c,
        metalness: 0.9,
        roughness: 0.45,
      }),
    );
    const dark = keep(
      new THREE.MeshStandardMaterial({
        color: 0x32291f,
        metalness: 0.72,
        roughness: 0.58,
      }),
    );
    const loader = new SVGLoader();
    const lids: THREE.Mesh[] = [];
    for (const [index, tier] of coinTiers.entries()) {
      // Separate silhouettes vertically, including the bevel and hover travel.
      const tierGroup = new THREE.Group();
      tierGroup.position.y = -tier.offsetY / 100;
      object.add(tierGroup);
      const parsed = loader.parse(
        `<svg xmlns="http://www.w3.org/2000/svg"><path d="${tier.d}"/></svg>`,
      );
      const points = parsed.paths[0].toShapes()[0].getPoints(48);
      const shape = new THREE.Shape(
        points.map(
          (p) => new THREE.Vector2((p.x - 170) / 100, (230 - p.y) / 100),
        ),
      );
      const geometry = keep(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.075,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.018,
          bevelSegments: 4,
          steps: 1,
          curveSegments: 48,
        }),
      );
      const positions = geometry.attributes.position;
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          (positions.getX(i) + 1.7) / 3.4,
          (positions.getY(i) + 2.3) / 4.6,
        );
      const base = new THREE.Mesh(geometry, dark);
      base.position.z = -0.1;
      base.position.y = -0.025;
      base.castShadow = true;
      base.receiveShadow = true;
      tierGroup.add(base);
      const lid = new THREE.Mesh(geometry, [lidMaterials[index], edge]);
      lid.castShadow = true;
      lid.receiveShadow = true;
      tierGroup.add(lid);
      lids.push(lid);
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active = -1;
    let visible = true;
    let last = 0;
    const draw = (time: number) => {
      frame = 0;
      if (disposed || !visible || document.hidden) return;
      const step = motion.matches
        ? 1
        : 1 - Math.exp(-Math.min((time - last) / 1000 || 0.016, 0.05) * 10);
      last = time;
      let moving = false;
      lids.forEach((lid, i) => {
        const target = i === active && !motion.matches ? 0.16 : 0;
        lid.position.z += (target - lid.position.z) * step;
        lid.position.y += (target * 0.3 - lid.position.y) * step;
        if (Math.abs(target - lid.position.z) > 0.0001) moving = true;
      });
      renderer.render(scene, camera);
      if (moving) frame = requestAnimationFrame(draw);
    };
    const request = () => {
      if (!disposed && !frame && visible && !document.hidden)
        frame = requestAnimationFrame(draw);
    };
    const resize = new ResizeObserver(() => {
      renderer.setSize(host.clientWidth, host.clientHeight, false);
      request();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else request();
    });
    const changed = () => request();
    const lost = (event: Event) => {
      event.preventDefault();
      cleanup();
      onLost();
    };
    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", changed);
      motion.removeEventListener("change", changed);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      renderer.domElement.remove();
      key.shadow.map?.dispose();
      release();
    };
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    renderer.render(scene, camera);
    resize.observe(host);
    visibility.observe(host);
    document.addEventListener("visibilitychange", changed);
    motion.addEventListener("change", changed);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    return {
      select(index) {
        active = index;
        request();
      },
      dispose: cleanup,
    };
  } catch (error) {
    cancelAnimationFrame(frame);
    renderer.domElement.remove();
    release();
    throw error;
  }
}
