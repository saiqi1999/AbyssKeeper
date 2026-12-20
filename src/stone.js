import * as T from "three";

export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const V = T.Vector3;
// Intersect a block with a seeded sequence of cutting planes. Keep planar
// polygons until triangulation so the tint never changes within a chisel cut.
export function stoneGeometry(s) {
  const rand = random(s.seed),
    faces = [];
  for (const axis of ["x", "y", "z"])
    for (const sign of [-1, 1]) {
      let n = new V();
      n[axis] = sign;
      const u = new V(n.y, n.z, n.x),
        v = new V().crossVectors(n, u);
      faces.push(
        [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ].map(([a, b]) =>
          n.clone().addScaledVector(u, a).addScaledVector(v, b),
        ),
      );
    }
  function clip(n, h) {
    const rim = [];
    for (let j = faces.length - 1; j >= 0; j--) {
      const p = faces[j],
        out = [];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          da = n.dot(a) - h,
          db = n.dot(b) - h;
        if (da <= 0) out.push(a);
        if (da <= 0 !== db <= 0) {
          const cut = a.clone().lerp(b, da / (da - db));
          out.push(cut);
          if (!rim.some((q) => q.distanceToSquared(cut) < 1e-14)) rim.push(cut);
        }
      });
      if (out.length < 3) faces.splice(j, 1);
      else faces[j] = out;
    }
    if (rim.length < 3) return;
    const center = rim
      .reduce((a, b) => a.add(b), new V())
      .divideScalar(rim.length);
    const x = rim[0].clone().sub(center).normalize(),
      y = new V().crossVectors(n, x);
    const angle = (p) =>
      Math.atan2(y.dot(p) - y.dot(center), x.dot(p) - x.dot(center));
    faces.push(rim.sort((a, b) => angle(a) - angle(b)));
  }
  const phase = rand() * 6.28;
  for (let i = 0; i < s.facets; i++) {
    const y = ((i + 0.5) / s.facets) * 2 - 1,
      a = phase + i * 2.39996 + (rand() - 0.5) * s.fracture;
    const z = Math.sqrt(1 - y * y),
      n = new V(z * Math.cos(a), y, z * Math.sin(a));
    const h =
      1 +
      s.angularity * 0.46 * (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z) - 1);
    clip(n, h + (rand() - 0.56) * s.fracture * 0.43);
  }
  clip(new V(0, -1, 0), 0.71);
  clip(new V(-0.32, 1, -0.2).normalize(), 0.82);
  const deform = (p) => {
    const w = 1 / (1 + 0.135 * p.y);
    return new V((p.x + 0.09 * p.y) * w, p.y * w, p.z * w);
  };
  const polys = faces.map((poly) => poly.map(deform));
  const bounds = new T.Box3().setFromPoints(polys.flat());
  const ctr = bounds.getCenter(new V()),
    span = bounds.getSize(new V());
  const pos = [],
    tint = [],
    coords = [];
  for (const poly of polys) {
    const tone = rand() * 2 - 1;
    for (let i = 1; i < poly.length - 1; i++)
      for (const p of [poly[0], poly[i], poly[i + 1]]) {
        const q = p.clone().sub(ctr).divide(span);
        coords.push(q.x, q.y, q.z);
        tint.push(tone);
        pos.push(q.x * s.width, (q.y + 0.5) * s.height, q.z * s.depth);
      }
  }
  const geo = new T.BufferGeometry();
  for (const [k, v, n] of [
    ["position", pos, 3],
    ["rockP", coords, 3],
    ["shade", tint, 1],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(v, n));
  geo.computeVertexNormals();
  geo.userData.planes = faces.length;
  return geo;
}

// Per-fragment, object-space mineral bands. Shared positions at edges keep the
// quartz veins connected when the stone rotates. Values here are in linear RGB.
export function layerRock(mat) {
  const uniforms = {};
  for (const k of ["body", "lower", "upper", "mineral"])
    uniforms["r_" + k] = { value: new T.Color() };
  for (const k of [
    "variation",
    "pixels",
    "grain",
    "vein",
    "glow",
    "relief",
    "offset",
  ])
    uniforms["r_" + k] = { value: 0 };
  const setup = mat.onBeforeCompile;
  mat.onBeforeCompile = function (shader, renderer) {
    setup.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    const common = "varying vec3 rp; varying float facet;\n";
    shader.vertexShader =
      common +
      "attribute vec3 rockP; attribute float shade;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrp=rockP;facet=shade;",
      );
    shader.fragmentShader =
      common +
      `
      uniform vec3 r_body,r_lower,r_upper,r_mineral;
      uniform float r_variation,r_pixels,r_grain,r_vein,r_glow,r_relief,r_offset;
      float hash3(vec3 p){
        p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      float strata(vec3 p){
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec2 a=mix(vec2(hash3(i),hash3(i+vec3(0,0,1))),vec2(hash3(i+vec3(1,0,0)),hash3(i+vec3(1,0,1))),f.x);
        i.y+=1.;
        vec2 b=mix(vec2(hash3(i),hash3(i+vec3(0,0,1))),vec2(hash3(i+vec3(1,0,0)),hash3(i+vec3(1,0,1))),f.x);
        vec2 c=mix(a,b,f.y);return mix(c.x,c.y,f.z);
      }
    ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      vec3 cell=floor(rp*r_pixels);
      vec3 p=cell/r_pixels + vec3(r_offset);
      vec3 seamP=rp+vec3(r_offset);
      float fine=hash3(cell);
      float chip=strata(p*24.);
      float band=rp.y-.42*rp.x+.21*rp.z+
        .24*(strata(seamP*4.)-.5)+.075*(strata(seamP*11.)-.5)+.014*(strata(seamP*24.)-.5);
      float veinDist=min(abs(band-.045),abs(band+.235+strata(seamP*3.)*.045)*1.65);
      float seam=1.-smoothstep(.003,.013,veinDist);
      float ore=r_vein*smoothstep(.18,.52,chip+.17*fine)*(1.-smoothstep(.002,.004+.024*r_vein,veinDist));
      ore=min(1.,ore*2.+smoothstep(.78,.94,chip)*r_vein*.44);
      float h=rp.y+.5;
      vec3 stone=mix(r_lower,r_body,smoothstep(.01,.62,h));
      stone=mix(stone,r_upper,.55*smoothstep(.66,1.,h));
      float strataTone=floor(fract(band*7.)*4.)/4.;
      float grit=.55*(chip-.5)+.32*(fine-.5)+.33*(strataTone-.5);
      stone*=max(.12,1.+facet*r_variation+grit*r_grain);
      stone*=1.-seam*min(1.,r_vein*2.)*.69;
      diffuseColor.rgb=mix(stone,r_mineral*(.6+fine*.7),ore);
      #ifdef USE_COLOR
        diffuseColor.rgb*=vColor.rgb;
      #endif
    `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      vec3 micro=vec3(fine,hash3(cell+2.),hash3(cell+4.))-.5;
      normal=normalize(normal+micro*r_relief*.28);
    `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
      totalEmissiveRadiance+=r_mineral*ore*r_glow;
      #ifdef USE_COLOR
        totalEmissiveRadiance*=vColor.rgb;
      #endif
    `,
        );
  };
  return (r) => {
    mat.roughness = r.material.roughness;
    mat.metalness = r.material.metalness;
    for (const k of ["body", "lower", "upper", "mineral"])
      uniforms["r_" + k].value.set(r.color[k]);
    for (const k of ["pixels", "grain", "vein", "glow", "relief"])
      uniforms["r_" + k].value = r.material[k];
    uniforms.r_variation.value = r.color.variation;
    uniforms.r_offset.value = (r.shape.seed % 1009) / 137;
  };
}
