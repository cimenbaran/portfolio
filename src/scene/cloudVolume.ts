import {
  Data3DTexture,
  LinearFilter,
  RepeatWrapping,
  RGFormat,
  UnsignedByteType,
} from 'three';

const side = 64;
const volume = side ** 3;
const interpolate = (a: number, b: number, blend: number) =>
  a + (b - a) * blend;

function octave(frequency: number, next: () => number) {
  const lattice = Float32Array.from({ length: frequency ** 3 }, next);
  const lookups = Array.from({ length: side }, (_, i) => {
    const coordinate = (i * frequency) / side;
    const cell = Math.floor(coordinate);
    const f = coordinate - cell;
    return { cell, next: (cell + 1) % frequency, mix: f * f * (3 - 2 * f) };
  });
  const sample = (x: number, y: number, z: number) =>
    lattice[(z * frequency + y) * frequency + x];
  return (x: number, y: number, z: number) => {
    const a = lookups[x];
    const b = lookups[y];
    const c = lookups[z];
    const near = interpolate(
      interpolate(
        sample(a.cell, b.cell, c.cell),
        sample(a.next, b.cell, c.cell),
        a.mix,
      ),
      interpolate(
        sample(a.cell, b.next, c.cell),
        sample(a.next, b.next, c.cell),
        a.mix,
      ),
      b.mix,
    );
    const far = interpolate(
      interpolate(
        sample(a.cell, b.cell, c.next),
        sample(a.next, b.cell, c.next),
        a.mix,
      ),
      interpolate(
        sample(a.cell, b.next, c.next),
        sample(a.next, b.next, c.next),
        a.mix,
      ),
      b.mix,
    );
    return interpolate(near, far, c.mix);
  };
}

export function createCloudVolume() {
  let seed = 0x32ebe4;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const base = octave(4, next);
  const detail = octave(9, next);
  const turbulence = octave(18, next);
  const data = new Uint8Array(volume * 2);
  let index = 0;
  for (let z = 0; z < side; z += 1) {
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        const billows = base(x, y, z);
        const grooves = detail(x, y, z);
        const flecks = turbulence(x, y, z);
        data[index++] = Math.round(255 * (0.73 * billows + 0.27 * grooves));
        data[index++] = Math.round(255 * (0.47 * grooves + 0.53 * flecks));
      }
    }
  }
  const texture = new Data3DTexture(data, side, side, side);
  texture.name = 'Periodic density and erosion for atmospheric clouds';
  texture.format = RGFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
