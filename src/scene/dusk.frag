precision highp float;
precision highp sampler3D;

uniform sampler3D cloudVolume;
uniform mat4 clipToView;
uniform mat4 viewToWorld;
uniform vec3 eye;
uniform vec2 wind;
uniform float steps;
uniform float detailed;

in vec2 screen;
out vec4 outColor;

const vec3 sunDirection = vec3(0.62, 0.072, -0.781);
const float lowerLayerBase = -78.0;
const float lowerLayerTop = -21.0;
const float upperLayerBase = 105.0;
const float upperLayerTop = 162.0;

float hash(vec2 point) {
  vec3 p = fract(vec3(point.xyx) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec2 point) {
  vec2 cell = floor(point);
  vec2 f = fract(point);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), u.x),
             mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0)), u.x), u.y);
}

float ridgeHeight(vec2 face, float variation) {
  vec2 offset = vec2(variation * 2.91, variation * 3.11);
  float summits = 1.0 - abs(noise(face * 6.8 + offset) * 2.0 - 1.0);
  float clefts = 1.0 - abs(noise(face * 22.5 - offset) * 2.0 - 1.0);
  return 0.014 + noise(face * 2.2 + offset) * 0.043
         + summits * 0.034 + clefts * 0.010;
}

vec3 atmosphere(vec3 ray) {
  float sunset = max(0.0, dot(ray, sunDirection));
  float edge = exp(-max(0.0, ray.y + 0.078) * 5.1);
  vec3 zenith = vec3(0.020, 0.044, 0.092);
  vec3 haze = vec3(0.191, 0.236, 0.305);
  vec3 color = mix(zenith, haze, edge);
  float halo = exp(-abs(ray.y - 0.005) * 3.35) * pow(sunset, 4.5);
  color += vec3(0.39, 0.148, 0.066) * halo;
  color += vec3(0.266, 0.115, 0.051) * pow(sunset, 69.0);
  color += vec3(0.33, 0.22, 0.135) * pow(sunset, 420.0);
  vec2 facing = normalize(ray.xz + vec2(0.0001, 0.0));
  // Each silhouette has its own profile and haze. There is no mapped
  // horizon line or visible image boundary.
  for (int row = 0; row < 3; row++) {
    float layer = float(row);
    float distance = 1.0 + layer * 0.81;
    float height = ridgeHeight(facing, 0.61 + layer * 2.17) / distance - 0.089 - layer * 0.044;
    float silhouette = 1.0 - smoothstep(height - 0.004, height + 0.004, ray.y);
    float breakup = noise(facing * (10.0 + layer * 6.5) + ray.y * 37.0);
    vec3 mountain = mix(vec3(0.078, 0.113, 0.172), vec3(0.042, 0.073, 0.122), layer * 0.42);
    mountain *= 0.93 + 0.15 * breakup;
    mountain += vec3(0.092, 0.051, 0.024) * halo * (0.74 - layer * 0.19);
    float veil = exp(-max(0.0, ray.y - height + 0.081) * (4.5 + layer * 1.6));
    color = mix(color, mountain, silhouette * (0.42 + 0.36 * veil));
  }
  return color;
}

float density(vec3 position, float base, float top, bool upper) {
  float altitude = (position.y - base) / (top - base);
  vec2 ground = position.xz + wind;
  vec2 weather = texture(cloudVolume, vec3(ground * 0.00152, 0.601)).rg;
  float ceiling = clamp(0.57 + (weather.x - 0.43) * 1.15, 0.30, 0.96);
  float profile = smoothstep(0.01, 0.28, altitude)
                  * (1.0 - smoothstep(ceiling * 0.58, ceiling, altitude));
  float coverage = upper ? 0.55 : 0.39;
  float shape = texture(cloudVolume, vec3(ground.x * 0.00278, altitude * 0.52, ground.y * 0.00278)).r;
  float value = shape + 0.53 * (weather.x - 0.48) - coverage;
  if (value < -0.03 || profile <= 0.0) return 0.0;
  float edges = texture(cloudVolume, vec3(ground.x * 0.0066, altitude * 1.24 + 0.06, ground.y * 0.0066)).g;
  float fine = mix(0.49, edges, profile);
  return min(1.0, max(0.0, value + (fine - 0.56) * 0.38) * (upper ? 4.0 : 3.2)) * profile;
}

vec4 march(vec3 ray) {
  bool upper = ray.y > 0.0;
  if (abs(ray.y) < 0.012) return vec4(0.0);
  float base = upper ? upperLayerBase : lowerLayerBase;
  float top = upper ? upperLayerTop : lowerLayerTop;
  float a = (base - eye.y) / ray.y;
  float b = (top - eye.y) / ray.y;
  float enter = max(0.0, min(a, b));
  float exit = min(max(a, b), upper ? 1180.0 : 910.0);
  if (exit <= enter) return vec4(0.0);

  // Integrate extinction along the view ray and estimate the sun's optical
  // depth independently. The same banks persist as the camera crosses them.
  float span = exit - enter;
  float stepSize = span / steps;
  float salt = 0.5 + (hash(gl_FragCoord.xy) - 0.5) * 0.23;
  vec3 sum = vec3(0.0);
  float transmittance = 1.0;
  float sunRay = max(0.0, dot(ray, sunDirection));
  float phase = 0.60 + 0.29 * pow(sunRay, 5.0) + 0.36 * pow(sunRay, 15.0);
  vec3 blueAmbient = vec3(0.063, 0.105, 0.182);
  vec3 illuminated = vec3(0.207, 0.242, 0.286);
  vec3 peach = vec3(0.312, 0.134, 0.047) * pow(sunRay, 4.4);
  for (int i = 0; i < 32; i++) {
    if (float(i) >= steps) break;
    float travel = enter + (float(i) + salt) * stepSize;
    vec3 position = eye + ray * travel;
    float local = density(position, base, top, upper);
    if (local < 0.003) continue;
    float shadow = density(position + sunDirection * 17.0, base, top, upper);
    if (detailed > 0.5)
      shadow = shadow * 0.68 + density(position + sunDirection * 43.0, base, top, upper) * 0.32;
    float direct = exp(-4.55 * shadow);
    float altitude = (position.y - base) / (top - base);
    vec3 scatter = blueAmbient * (0.66 + 0.38 * altitude)
                   + (illuminated + peach) * direct * phase;
    float alpha = 1.0 - exp(-local * stepSize * (upper ? 0.079 : 0.105));
    sum += transmittance * alpha * scatter;
    transmittance *= 1.0 - alpha;
    if (transmittance < 0.012) break;
  }
  float fog = 1.0 - smoothstep(360.0, upper ? 1050.0 : 840.0, enter);
  return vec4(sum, 1.0 - transmittance) * fog;
}

void main() {
  vec4 projected = clipToView * vec4(screen * 2.0 - 1.0, 1.0, 1.0);
  vec3 ray = normalize((viewToWorld * vec4(projected.xyz, 0.0)).xyz);
  vec3 color = atmosphere(ray);
  vec4 air = march(ray);
  outColor = vec4(color * (1.0 - air.a) + air.rgb, 1.0);
}
