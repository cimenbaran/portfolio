uniform mat4 museumInverseProjection;

vec3 museumViewPosition(vec2 uv, float depth) {
  vec4 position = museumInverseProjection * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return position.xyz / position.w;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 center = museumViewPosition(uv, depth);
  vec3 dx = dFdx(center);
  vec3 dy = dFdy(center);
  float radius = mix(0.54, 1.75, smoothstep(8.0, 52.0, -center.z));
  if (depth >= 0.99999 || max(length(dx), length(dy)) > radius * 0.33) {
    outputColor = inputColor;
    return;
  }

  vec3 surface = normalize(cross(dx, dy));
  vec2 projection = vec2(museumInverseProjection[0][0], museumInverseProjection[1][1]);
  vec2 footprint = radius / (2.0 * -center.z * projection);
  vec2 direction = vec2(0.9701, 0.2425);
  const mat2 rotation = mat2(0.866, 0.5, -0.5, 0.866);
  float blocked = 0.0;
  for (int sampleIndex = 0; sampleIndex < 12; sampleIndex++) {
    float reach = mix(0.48, 0.95, mod(float(sampleIndex), 2.0));
    vec2 neighborUv = clamp(uv + direction * footprint * reach, 0.0, 1.0);
    vec3 neighbor = museumViewPosition(neighborUv, readDepth(neighborUv));
    vec3 offset = neighbor - center;
    float separation = length(offset);
    float angle = dot(surface, offset) / max(separation, 0.0001);
    float weight = (1.0 - smoothstep(radius * 0.3, radius, separation));
    blocked += weight * smoothstep(0.07, 0.66, angle);
    direction = rotation * direction;
  }

  float attenuation = 1.0 - min(0.46, blocked * 0.068);
  outputColor = vec4(inputColor.rgb * attenuation, inputColor.a);
}
