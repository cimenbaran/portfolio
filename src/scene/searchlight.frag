uniform vec3 lampColor;
uniform float economical;

varying vec3 worldPoint;
varying vec3 lamp;
varying vec3 direction;
varying vec3 beam;

float density(vec3 point) {
  float distanceAlong = dot(point, direction);
  float height = clamp(distanceAlong / beam.x, 0.0, 1.0);
  float radius = mix(beam.y, beam.z, height);
  vec3 perpendicular = point - direction * distanceAlong;
  float radial = dot(perpendicular, perpendicular) / (radius * radius);
  float edge = pow(max(1.0 - radial, 0.0), 2.35);
  float exhaust = 1.0 - smoothstep(0.48, 0.97, height);
  float launch = smoothstep(0.0, 0.016, height);
  float illumination = 1.0 / (0.80 + 2.5 * height);
  return edge * exhaust * launch * illumination;
}

void main() {
  // The back face of the lamp's truncated cone marks the far endpoint.
  // Find its second crossing or end cap along the same camera ray.
  vec3 origin = worldPoint - lamp;
  vec3 towardEye = cameraPosition - worldPoint;
  float chord = length(towardEye);
  vec3 ray = towardEye / max(chord, 0.001);
  float height = dot(origin, direction);
  float incline = dot(ray, direction);
  float expansion = (beam.z - beam.y) / beam.x;
  float radius = beam.y + expansion * height;
  float radialChange = expansion * incline;
  vec3 base = origin - direction * height;
  vec3 across = ray - direction * incline;
  float a = dot(across, across) - radialChange * radialChange;
  float b = dot(base, across) - radius * radialChange;
  float c = dot(base, base) - radius * radius;
  if (incline > 0.0001) chord = min(chord, (beam.x - height) / incline);
  else if (incline < -0.0001) chord = min(chord, -height / incline);

  float discriminant = b * b - a * c;
  if (abs(a) > 0.00001 && discriminant >= 0.0) {
    float root = sqrt(discriminant);
    float first = (-b - root) / a;
    float second = (-b + root) / a;
    if (first > 0.002) chord = min(chord, first);
    if (second > 0.002) chord = min(chord, second);
  } else if (abs(b) > 0.00001) {
    float hit = -c / (2.0 * b);
    if (hit > 0.002) chord = min(chord, hit);
  }
  if (chord <= 0.002) discard;

  float haze = density(origin + ray * (chord * 0.5));
  if (economical < 0.5) {
    haze = haze * 0.50
         + density(origin + ray * (chord * 0.18)) * 0.25
         + density(origin + ray * (chord * 0.82)) * 0.25;
  }
  float scattering = 1.0 - exp(-0.49 * haze * chord);
  gl_FragColor = vec4(lampColor, min(scattering, 0.30));
  #include <colorspace_fragment>
}
