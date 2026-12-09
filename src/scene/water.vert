varying vec3 worldPosition;
varying vec2 localPosition;

void main() {
  localPosition = position.xy;
  worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
