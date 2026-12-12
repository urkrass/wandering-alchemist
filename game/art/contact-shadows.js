import * as T from 'three';
import {groundAt} from '../../shared/ground.js';

const length = 1.82;
const width = 1.12;
const offset = .54;
const sunDirection = new T.Vector2(15, -12).normalize();

// Paint the cast shape and the deeper shade under the boots in one texture.
// The plane follows the actor in world space without waiting for a light update.
function shadowStamp() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const brush = canvas.getContext('2d');
  function shade(x, y, rx, ry, opacity) {
    brush.save();
    brush.translate(x, y);
    brush.scale(rx, ry);
    const edge = brush.createRadialGradient(0, 0, .12, 0, 0, 1);
    edge.addColorStop(0, `rgba(38,59,59,${opacity})`);
    edge.addColorStop(.65, `rgba(38,59,59,${opacity * .63})`);
    edge.addColorStop(1, 'rgba(38,59,59,0)');
    brush.fillStyle = edge;
    brush.fillRect(-1, -1, 2, 2);
    brush.restore();
  }
  shade(88, 48, 69, 38, .36);
  shade(123, 48, 34, 39, .23);
  shade(33, 48, 33, 27, .53);
  return canvas;
}

export function attachContactShadows(scene) {
  const parent = new T.Group();
  parent.name = 'Continuous character shadows';
  const texture = new T.CanvasTexture(shadowStamp());
  texture.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({map:texture, transparent:true, depthWrite:false, toneMapped:false});
  const geometry = new T.PlaneGeometry(length, width);
  geometry.rotateX(-Math.PI / 2);
  const meshes = new Map();
  scene.add(parent);
  return {
    update() {
      for (const [actor, shade] of meshes) {
        if (actor.parent === scene) continue;
        parent.remove(shade);
        meshes.delete(actor);
      }
      for (const actor of scene.children) {
        if (!actor.userData.role) continue;
        let shade = meshes.get(actor);
        if (!shade) {
          // The static map must not remember an actor's previous pose.
          actor.traverse(object => { object.castShadow = false; });
          shade = new T.Mesh(geometry, material);
          shade.rotation.y = Math.atan2(-sunDirection.y, sunDirection.x);
          parent.add(shade);
          meshes.set(actor, shade);
        }
        const {x,y,z} = actor.position;
        shade.visible = actor.visible;
        shade.position.set(x + offset * sunDirection.x, Math.max(y, groundAt(x, z)) + .026, z + offset * sunDirection.y);
      }
    },
    dispose() {
      parent.removeFromParent();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    }
  };
}

export function canvasContactShadow(context) {
  const stamp = shadowStamp();
  return (position, screen) => {
    const {x,y,z} = position;
    const ground = Math.max(y, groundAt(x,z)) + .026;
    const dx = sunDirection.x, dz = sunDirection.y;
    const cornerX = x + (offset - length / 2) * dx - width / 2 * dz;
    const cornerZ = z + (offset - length / 2) * dz + width / 2 * dx;
    const origin = screen(cornerX, ground, cornerZ);
    const across = screen(cornerX + length * dx, ground, cornerZ + length * dz);
    const down = screen(cornerX + width * dz, ground, cornerZ - width * dx);
    context.save();
    context.setTransform(
      (across.x - origin.x) / stamp.width, (across.y - origin.y) / stamp.width,
      (down.x - origin.x) / stamp.height, (down.y - origin.y) / stamp.height,
      origin.x, origin.y
    );
    context.drawImage(stamp, 0, 0);
    context.restore();
  };
}
