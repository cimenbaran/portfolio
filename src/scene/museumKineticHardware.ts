import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Position } from '../navigation/waypoints';

const vertical = new Vector3(0, 1, 0);
const forward = new Vector3(0, 0, 1);

const coatings = {
  frame: new Color('#474139'),
  bronze: new Color('#a4784d'),
  steel: new Color('#b0b6b7'),
};

export type Finish = keyof typeof coatings | 'amber' | 'cool';

export function fabricationPalette() {
  return {
    metal: new MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.77,
      roughness: 0.3,
    }),
    amber: new MeshStandardMaterial({
      color: '#f6ca95',
      emissive: '#d68b43',
      emissiveIntensity: 0.75,
      roughness: 0.42,
    }),
    cool: new MeshStandardMaterial({
      color: '#a9d4d6',
      emissive: '#6bbcc6',
      emissiveIntensity: 0.53,
      roughness: 0.4,
    }),
  };
}

type Palette = ReturnType<typeof fabricationPalette>;
type DrawFinish = keyof Palette;

// Merge each material of each rigid assembly. Only the moving groups need transforms.
export class Fabrication {
  private readonly pieces = new Map<DrawFinish, BufferGeometry[]>();

  private part(
    finish: Finish,
    geometry: BufferGeometry,
    at: Position,
    rotation?: Quaternion,
  ) {
    if (rotation) geometry.applyQuaternion(rotation);
    geometry.translate(...at);
    const material = finish === 'amber' || finish === 'cool' ? finish : 'metal';
    if (finish !== 'amber' && finish !== 'cool') {
      const tint = coatings[finish];
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let index = 0; index < colors.length; index += 3)
        tint.toArray(colors, index);
      geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    }
    const pieces = this.pieces.get(material) ?? [];
    pieces.push(geometry);
    this.pieces.set(material, pieces);
  }

  box(finish: Finish, at: Position, size: Position) {
    this.part(finish, new BoxGeometry(...size), at);
  }

  pin(
    finish: Finish,
    start: Position,
    end: Position,
    radius: number,
    sides = 12,
  ) {
    const origin = new Vector3(...start);
    const direction = new Vector3(...end).sub(origin);
    const length = direction.length();
    const midpoint = origin.addScaledVector(direction, 0.5);
    const orientation = new Quaternion().setFromUnitVectors(
      vertical,
      direction.normalize(),
    );
    this.part(
      finish,
      new CylinderGeometry(radius, radius, length, sides),
      midpoint.toArray(),
      orientation,
    );
  }

  ring(
    finish: Finish,
    at: Position,
    radius: number,
    thickness: number,
    normal: Position,
  ) {
    const orientation = new Quaternion().setFromUnitVectors(
      forward,
      new Vector3(...normal).normalize(),
    );
    this.part(
      finish,
      new TorusGeometry(radius, thickness, 8, 52),
      at,
      orientation,
    );
  }

  build(name: string, palette: Palette) {
    const group = new Group();
    group.name = name;
    this.pieces.forEach((pieces, finish) => {
      const geometry = mergeGeometries(pieces);
      for (const piece of pieces) piece.dispose();
      if (!geometry) throw new Error(`Unable to batch ${name} (${finish})`);
      const mesh = new Mesh(geometry, palette[finish]);
      mesh.name = `${name} · ${finish}`;
      // Authored fixtures remain outside destinations' pointer interactions.
      mesh.raycast = () => {};
      group.add(mesh);
    });
    return group;
  }
}
