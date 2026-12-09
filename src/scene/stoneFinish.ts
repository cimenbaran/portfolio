import type { MeshStandardMaterial } from 'three';

const treated = new WeakSet<MeshStandardMaterial>();

const wetPaving = /* glsl */ `
  varying vec3 vMuseumStonePosition;

  float stoneHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float stoneNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 s = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(stoneHash(i), stoneHash(i + vec2(1, 0)), s.x),
      mix(stoneHash(i + vec2(0, 1)), stoneHash(i + vec2(1, 1)), s.x),
      s.y
    );
  }

  float stoneWetness() {
    vec3 surface = normalize(cross(dFdx(vMuseumStonePosition), dFdy(vMuseumStonePosition)));
    float flatness = smoothstep(0.65, 0.98, abs(surface.y));
    vec2 p = vMuseumStonePosition.xz;
    float dampness = stoneNoise(p * 0.37) * 0.74 + stoneNoise(p * 1.56 + 19.0) * 0.26;
    return flatness * smoothstep(0.38, 0.71, dampness);
  }
`;

export function finishExteriorPaving(material: MeshStandardMaterial) {
  if (!/Silver basalt paving|Walkway stone|Paving basalt/i.test(material.name))
    return;
  if (treated.has(material)) return;
  treated.add(material);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\n varying vec3 vMuseumStonePosition;',
      )
      .replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vec4 stonePosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          stonePosition = instanceMatrix * stonePosition;
        #endif
        vMuseumStonePosition = (modelMatrix * stonePosition).xyz;
      `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + wetPaving)
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float wetness = stoneWetness();
        diffuseColor.rgb *= 1.0 - wetness * 0.30;
      `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.15), wetness * 0.84);
      `,
      );
  };
  material.needsUpdate = true;
}
