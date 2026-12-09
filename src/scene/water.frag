uniform float time;
uniform sampler2D reflectedScene;
uniform sampler2D previousScene;
uniform mat4 reflectionProjection;
uniform mat4 previousProjection;
uniform float reflectionMix;
uniform bool hasReflection;
uniform bool hasPrevious;
varying vec3 worldPosition;
varying vec2 localPosition;

vec2 wave(vec2 p, vec2 direction, float rate, float speed, float height) {
  return direction * (height * cos(dot(p, direction) * rate + speed * time));
}

vec4 reflectSurface(sampler2D image, mat4 projection, vec2 ripples) {
  vec4 projected = projection * vec4(worldPosition, 1.0);
  vec2 uv = projected.xy / max(projected.w, 0.001) * 0.5 + 0.5 + ripples * 0.15;
  vec2 nearestEdge = min(uv, vec2(1.0) - uv);
  float coverage = step(0.001, projected.w)
    * smoothstep(0.0, 0.034, min(nearestEdge.x, nearestEdge.y));
  return texture2D(image, uv) * coverage;
}

void main() {
  vec2 p = worldPosition.xz;
  vec2 ripples = wave(p, normalize(vec2(0.92, 0.41)), 3.2, 1.1, 0.027)
    + wave(p, normalize(vec2(-0.32, 0.94)), 5.7, -1.4, 0.018)
    + wave(p, normalize(vec2(0.69, -0.72)), 11.2, 2.4, 0.012)
    + wave(p, normalize(vec2(0.19, 0.98)), 21.7, -1.9, 0.007);
  float distanceFromCenter = length(localPosition);
  ripples += normalize(localPosition + 0.0001) * cos(distanceFromCenter * 12.0 - time * 2.4) * 0.012
    * exp(-distanceFromCenter * 0.35);
  vec3 normal = normalize(vec3(-ripples.x, 1.0, -ripples.y));
  vec3 view = normalize(cameraPosition - worldPosition);
  vec3 ray = reflect(-view, normal);
  float fresnel = 0.19 + 0.81 * pow(1.0 - clamp(dot(view, normal), 0.0, 1.0), 4.4);
  float dusk = pow(max(0.0, dot(ray, normalize(vec3(0.64, 0.082, -1.0)))), 7.0);
  vec3 reflection = mix(vec3(0.08, 0.19, 0.30), vec3(0.51, 0.29, 0.20), dusk * 0.28);
  reflection *= mix(0.42, 1.0, smoothstep(0.0, 0.38, ray.y));

  // Intersect a distant strip representing the lit wall behind the pool.
  float wallDistance = (4.0 - p.y) / min(-0.01, ray.z);
  vec2 wall = vec2(p.x + ray.x * wallDistance, ray.y * wallDistance);
  float facade = step(ray.z, -0.01) * (1.0 - smoothstep(11.5, 16.5, abs(wall.x)));
  float windowReflection = exp(-abs(wall.y - 2.2) * 0.27) *
    (0.2 + 0.8 * pow(0.5 + 0.5 * cos(wall.x * 2.6), 4.0));
  float rippleLight = max(0.0, dot(normal, normalize(vec3(-0.07, 1.0, 0.05))));
  float specular = pow(rippleLight, 930.0) * 0.028;
  vec3 color = mix(vec3(0.014, 0.029, 0.042), reflection, fresnel);
  color += specular * vec3(0.57, 0.77, 1.0);
  color += vec3(0.76, 0.31, 0.088) * facade * windowReflection * (fresnel + 0.08) * 0.16;

  if (hasReflection) {
    vec4 image = reflectSurface(reflectedScene, reflectionProjection, ripples);
    if (reflectionMix < 1.0) {
      vec4 previous = hasPrevious
        ? reflectSurface(previousScene, previousProjection, ripples)
        : vec4(0.0);
      image = mix(previous, image, reflectionMix);
    }
    vec3 litWater = mix(vec3(0.014, 0.029, 0.042),
      vec3(0.70, 0.79, 0.84) * image.rgb / max(image.a, 0.05), fresnel);
    color = mix(color, litWater, image.a);
  }

  float rim = exp(-pow((distanceFromCenter - 5.19) * 14.0, 2.0));
  color += rim * vec3(0.025, 0.042, 0.056);
  color *= mix(1.0, 0.67, smoothstep(4.95, 5.48, distanceFromCenter));
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
