import * as T from "three";
import { CSM } from "three/addons/csm/CSM.js";
import { stoneGeometry, random, layerRock } from "./stone.js";
import { makeChamber } from "./chamber.js";

const rad = T.MathUtils.degToRad;
const color = (x) => new T.Color(x);
function mesh(scene, geometry, material) {
  const m = new T.Mesh(geometry, material);
  m.receiveShadow = m.castShadow = true;
  scene.add(m);
  return m;
}

// Silhouettes are actual depth layers. The shafts and suspended dust are
// additive planes behind the sample, separate from the shadow-casting key.
function cave(scene) {
  const rnd = random(1841);
  const slopes = new T.Group();
  scene.add(slopes);
  const facets = new T.DodecahedronGeometry(1, 0);
  const mats = [];
  for (let layer = 0; layer < 3; layer++) {
    const mat = new T.MeshStandardMaterial({
      color: ["#25394b", "#172738", "#142438"][layer],
      flatShading: true,
      roughness: 1,
    });
    mats.push(mat);
    for (let i = 0; i < 24; i++) {
      const x = (i - 11.5) * 0.78 + rnd() * 0.45;
      const top = i % 3 === 0;
      const y = top
        ? 5.85 + rnd() * 0.9
        : -1.86 - rnd() * 1.5 + Math.min(1.6, Math.abs(x) * 0.38);
      const m = mesh(slopes, facets, mat);
      m.scale.set(
        0.33 + rnd() * 0.68,
        2.2 + rnd() * 1.3 + Math.min(2, Math.abs(x) * 0.32),
        0.58 + rnd(),
      );
      m.position.set(x, y, [-12, -8, -4.9][layer] + rnd() * 0.45);
      m.rotation.set(rnd() * 0.35, rnd() * 2, (rnd() - 0.5) * 0.55);
      m.castShadow = false;
    }
  }
  // A sloped shelf keeps the shadow visible with an exactly horizontal lens.
  const bedMat = new T.MeshStandardMaterial({
    color: "#292c39",
    roughness: 0.94,
  });
  const bed = mesh(scene, new T.BoxGeometry(46, 0.8, 14), bedMat);
  bed.rotation.x = 0.22;
  bed.position.set(0, -1.48, 4.9);
  bed.castShadow = false;
  mats.push(bedMat);
  const screeMat = new T.MeshStandardMaterial({
    color: "#393e4b",
    roughness: 0.92,
    flatShading: true,
  });
  mats.push(screeMat);
  for (let i = 0; i < 98; i++) {
    const x = (rnd() - 0.5) * 17,
      z = rnd() * 6 - 2;
    if (Math.abs(x) < 1.92 && z < 2.2) continue;
    const m = mesh(slopes, facets, screeMat);
    const t = 0.045 + rnd() ** 3 * (Math.abs(x) > 2.5 ? 0.78 : 0.19);
    m.scale.set(t * 1.6, t * (0.46 + rnd() * 0.7), t);
    m.position.set(x, -z * 0.224 - t * 0.13, z);
    m.rotation.set(rnd() * 0.5, rnd() * 5, rnd() * 0.6);
  }
  // A broken ledge between the sample and the cave opening.
  const shelf = new T.MeshStandardMaterial({
    color: "#212737",
    flatShading: true,
    roughness: 0.97,
  });
  mats.push(shelf);
  for (let j = 0; j < 40; j++) {
    const x = (j - 20) * 0.52,
      m = mesh(slopes, facets, shelf),
      h = 0.45 + rnd() * 0.7 + Math.min(0.86, Math.abs(x) * 0.14);
    m.scale.set(0.6 + rnd() * 0.67, h, 0.64 + rnd() * 0.44);
    m.rotation.set(0.2, rnd() * 3, (rnd() - 0.5) * 0.75);
    m.position.set(x, -0.32, -2.54 - rnd() * 0.36);
    m.castShadow = false;
  }
  const glowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      strength: { value: 0 },
      tint: { value: color("#fff") },
      warm: { value: color("#fff") },
    },
    vertexShader: `varying vec2 loc;
      void main(){loc=position.xy+vec2(0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 loc;
      uniform float strength;uniform vec3 tint,warm;
      void main(){
        float q=loc.x-loc.y*.48;
        float haze=exp(-length((loc-vec2(.6,2.3))*vec2(.36,.4)));
        float s=exp(-abs(q+.9)*1.9)*.36+exp(-abs(q-1.1)*3.)*.35+exp(-abs(q-1.37)*24.)*.21+exp(-abs(q-.82)*14.)*.12;
        float k=exp(-length(loc-vec2(-2.,.4))*.92);
        gl_FragColor=vec4((sqrt(tint)*(.34*haze+s*.82)+sqrt(warm)*k*.45)*strength,1.);
      }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(40, 22), glowMat);
  plane.position.set(0, 1, -3.78);
  slopes.add(plane);
  const pos = [];
  for (let i = 0; i < 340; i++)
    pos.push((rnd() - 0.5) * 14, rnd() * 8 - 1, -2.4 + rnd() * 0.1);
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      size: 2,
      sizeAttenuation: false,
      color: "#fae1a1",
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  slopes.add(dust);
  const halo = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 u;void main(){gl_FragColor=vec4(.006,.009,.02,.86*pow(max(0.,1.-dot(u,u)),2.));}",
    }),
  );
  halo.rotation.x = -Math.PI / 2 + 0.22;
  scene.add(halo);
  return {
    mats,
    update(r, mode) {
      slopes.visible = mode === "cave";
      glowMat.uniforms.strength.value = r.light.shafts;
      glowMat.uniforms.tint.value.set(r.light.rim);
      glowMat.uniforms.warm.value.set(r.light.torch);
      dust.material.opacity = r.light.shafts * 0.81;
      halo.position.set(0, 0.034, 0);
      halo.scale.set(r.shape.width * 1.42, r.shape.depth * 1.55, 1);
    },
  };
}

export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 2, -2, 0.05, 27);
  scene.fog = new T.FogExp2("#17283b", 0.049);
  const env = cave(scene);
  const csm = new CSM({
    camera,
    parent: scene,
    cascades: 3,
    maxFar: 27,
    mode: "uniform",
    lightMargin: 22,
    lightNear: 0.1,
    lightFar: 62,
    shadowMapSize: 1024,
    shadowBias: -0.00015,
  });
  const mat = new T.MeshStandardMaterial({ flatShading: true });
  for (const m of [mat, ...env.mats]) csm.setupMaterial(m);
  const applySurface = layerRock(mat);
  const rock = mesh(scene, new T.BufferGeometry(), mat);
  const lines = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      color: 0xffdb94,
      transparent: true,
      opacity: 0.85,
    }),
  );
  rock.add(lines);
  const sky = new T.HemisphereLight(0xffffff, 0x7e6b83);
  const rim = new T.PointLight(0xffffff, 10, 12);
  const torch = new T.PointLight(0xffffff, 6, 9);
  rim.position.set(1.45, 2.85, -2.05);
  torch.position.set(-2.55, 1.1, 1.45);
  scene.add(sky, rim, torch);
  let prev = "",
    dim = "",
    res = 1024;
  let room;
  function render(r, mode, wire, section) {
    const s = r.shape,
      l = r.light,
      c = r.camera;
    const d = canvas.getBoundingClientRect(),
      aspect = d.width / d.height;
    if (!(aspect > 0 && isFinite(aspect))) return;
    const size = [d.width, d.height, devicePixelRatio].join();
    if (size !== dim) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(d.width, d.height, false);
      dim = size;
    }
    if (section) {
      room ??= makeChamber(renderer);
      room(r, section);
      return [];
    }
    const h = Math.max(4.82, 5.75 / aspect) / c.zoom;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.right = (h * aspect) / 2;
    camera.left = -camera.right;
    camera.position.set(c.x, 1.02 + c.y, 7);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.toneMappingExposure = c.exposure;
    const id = JSON.stringify({ ...s, rotation: 0 });
    if (id !== prev) {
      rock.geometry.dispose();
      rock.geometry = stoneGeometry(s);
      prev = id;
      lines.geometry.dispose();
      lines.geometry = new T.EdgesGeometry(rock.geometry, 0.2);
    }
    rock.rotation.y = rad(s.rotation);
    rock.position.y = -Math.min(0.14 * s.height, 0.075 * s.depth);
    lines.visible = wire;
    applySurface(r);
    scene.background = color(mode === "cave" ? "#132334" : "#222934");
    scene.fog.density = mode === "cave" ? 0.043 : 0;
    env.update(r, mode);
    sky.color.set(l.fill);
    sky.intensity = l.ambient;
    rim.color.set(l.rim);
    rim.intensity = l.back;
    torch.color.set(l.torch);
    torch.intensity = l.fire;
    csm.lightDirection
      .setFromSphericalCoords(1, rad(90 - l.elevation), rad(l.azimuth))
      .negate();
    for (const lamp of csm.lights) {
      lamp.color.set(l.key);
      lamp.intensity = l.power;
      lamp.shadow.normalBias = l.bias;
      lamp.shadow.intensity = l.shadow;
      if (res !== l.resolution) {
        lamp.shadow.mapSize.setScalar(l.resolution);
        lamp.shadow.map?.dispose();
        lamp.shadow.map = null;
      }
    }
    res = l.resolution;
    csm.updateFrustums();
    csm.update();
    renderer.render(scene, camera);
    return [
      rock.geometry.userData.planes,
      rock.geometry.attributes.position.count / 3,
    ];
  }
  return render;
}
