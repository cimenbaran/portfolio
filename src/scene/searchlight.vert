attribute vec3 dimensions;
uniform float emitterOffset;

varying vec3 worldPoint;
varying vec3 lamp;
varying vec3 direction;
varying vec3 beam;

void main() {
  float height = position.y + 0.5;
  float radius = mix(dimensions.y, dimensions.z, height);
  vec3 point = vec3(
    position.x * radius,
    emitterOffset + height * dimensions.x,
    position.z * radius
  );
  mat4 fixture = modelMatrix * instanceMatrix;
  vec4 world = fixture * vec4(point, 1.0);
  worldPoint = world.xyz;
  lamp = (fixture * vec4(0.0, emitterOffset, 0.0, 1.0)).xyz;
  direction = normalize(fixture[1].xyz);
  beam = dimensions;
  gl_Position = projectionMatrix * viewMatrix * world;
}
