import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { brassStops, coinTiers, engraving, tierFinishes } from "./coin-shape";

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
    key.position.set(-2, 3, 7);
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
      keep(new THREE.ShadowMaterial({ opacity: 0.11 })),
    );
    shadow.position.z = -0.16;
    shadow.receiveShadow = true;
    scene.add(shadow);

    const lidMaterials = coinTiers.map((tier, index) => {
      const { gradient, dings, scratches } = tierFinishes[index];
      const makeSurface = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1020;
        canvas.height = 1380;
        const context = canvas.getContext("2d")!;
        context.scale(3, 3);
        return { canvas, context };
      };
      const color = makeSurface();
      const depth = makeSurface();
      const sheen = makeSurface();
      const [x1, y1, x2, y2] = gradient;
      const brass = color.context.createLinearGradient(x1, y1, x2, y2);
      for (const [offset, value] of brassStops)
        brass.addColorStop(offset, value);
      color.context.fillStyle = brass;
      color.context.fillRect(0, 0, 340, 460);
      depth.context.fillStyle = "#b9b9b9";
      depth.context.fillRect(0, 0, 340, 460);
      sheen.context.fillStyle = "#969696";
      sheen.context.fillRect(0, 0, 340, 460);

      // Smooth high spots retain a polish. Recesses keep their patina.
      sheen.context.strokeStyle = "#5e5e5e";
      sheen.context.lineWidth = 9;
      sheen.context.stroke(new Path2D(tier.d));
      sheen.context.strokeStyle = "#c3c3c3";
      sheen.context.lineWidth = 2.5;
      sheen.context.stroke(new Path2D(tier.inner));

      let seed = 748 + index * 7541;
      const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 4300; i++) {
        const x = random() * 340;
        const y = random() * 460;
        const length = 0.8 + random() * 6;
        color.context.fillStyle = `rgba(53,36,19,${0.03 + random() * 0.1})`;
        color.context.fillRect(x, y, length, 0.24);
        depth.context.fillStyle = "rgba(40,40,40,.16)";
        depth.context.fillRect(x, y, length, 0.24);
      }

      for (const context of [color.context, depth.context]) {
        const isColor = context === color.context;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = isColor ? engraving.text : "#242424";
        context.strokeStyle = isColor ? engraving.line : "#626262";
        context.lineWidth = 0.7;
        context.stroke(new Path2D(tier.inner));
        context.font = "500 8px Manrope, sans-serif";
        context.fillText(tier.n, 170, tier.y - 20);
        context.font = "500 13px Manrope, sans-serif";
        context.letterSpacing = "2px";
        context.fillText(tier.name, 170, tier.y + 5);
        context.beginPath();
        context.moveTo(150, tier.y + 24);
        context.lineTo(190, tier.y + 24);
        context.stroke();

        context.strokeStyle = isColor ? "rgba(97,71,38,.36)" : "#646464";
        context.lineWidth = 0.65;
        context.lineCap = "round";
        for (const [x, y, dx, dy] of scratches) {
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x + dx, y + dy);
          context.stroke();
        }
        context.fillStyle = isColor ? "rgba(87,64,39,.28)" : "#515151";
        for (const [x, y] of dings) {
          context.beginPath();
          context.ellipse(
            x,
            y,
            3.6,
            1.7,
            (-Math.PI * 32) / 180,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
      }
      const map = keep(new THREE.CanvasTexture(color.canvas));
      map.colorSpace = THREE.SRGBColorSpace;
      const material = keep(
        new THREE.MeshStandardMaterial({
          map,
          bumpMap: keep(new THREE.CanvasTexture(depth.canvas)),
          roughnessMap: keep(new THREE.CanvasTexture(sheen.canvas)),
          bumpScale: 0.01,
          metalness: 0.92,
          roughness: 0.9,
          toneMapped: false,
        }),
      );
      // Keep the resting face close to the SVG's shaded brass while letting
      // the bevel and surface wear pick up a restrained live reflection.
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          "outgoingLight = mix(diffuseColor.rgb, clamp(outgoingLight, 0.0, 1.0), 0.12);\n#include <opaque_fragment>",
        );
      };
      return material;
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
    const lids: { pivot: THREE.Group; restingY: number }[] = [];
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
        points.map((p) => {
          let indentation = 0;
          for (const [x, y] of tierFinishes[index].dings) {
            const distance = (p.x - x) ** 2 + (p.y - y) ** 2;
            indentation += 0.028 * Math.exp(-distance / 14);
          }
          return new THREE.Vector2(
            ((p.x - 170) * (1 - indentation)) / 100,
            (-(p.y - tier.y) * (1 - indentation)) / 100,
          );
        }),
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
          (positions.getY(i) * 100 + 460 - tier.y) / 460,
        );
      const base = new THREE.Mesh(geometry, dark);
      base.position.z = -0.1;
      const restingY = (231 - tier.y) / 100;
      base.position.y = restingY - 0.08;
      base.castShadow = true;
      base.receiveShadow = true;
      tierGroup.add(base);
      const lid = new THREE.Mesh(geometry, [lidMaterials[index], edge]);
      lid.castShadow = true;
      lid.receiveShadow = true;
      const pivot = new THREE.Group();
      pivot.position.y = restingY;
      pivot.add(lid);
      tierGroup.add(pivot);
      lids.push({ pivot, restingY });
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
      lids.forEach(({ pivot, restingY }, i) => {
        const target = i === active && !motion.matches ? 0.16 : 0;
        pivot.position.z += (target - pivot.position.z) * step;
        pivot.position.y = restingY + pivot.position.z * 0.3;
        pivot.rotation.x = pivot.position.z * 0.55;
        if (Math.abs(target - pivot.position.z) > 0.0001) moving = true;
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
