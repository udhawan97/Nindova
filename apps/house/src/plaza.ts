import * as T from "three";
import { FOUNTAINS, locate, type Kit } from "./chandigarh.js";

export function plazaFountains(kit: Kit, scene: T.Scene, night: boolean) {
  const pools = FOUNTAINS.map(([d, x]) => {
    const base = locate(new T.Object3D(), d, x, 0.62);
    base.updateMatrix();
    return { d, matrix: base.matrix };
  });
  // One parabola for the entire plaza. Scale only its height so the streams
  // always return to the submerged lights, even at the crest of the show.
  const path = new T.QuadraticBezierCurve3(
    new T.Vector3(0, 0, 0.24),
    new T.Vector3(0, 4, 1.2),
    new T.Vector3(0, 0, 2.16),
  );
  const water = new T.TubeGeometry(path, 16, 0.055, 5);
  const normals = water.getAttribute("normal");
  const colours = normals.clone();
  for (let i = 0; i < normals.count; i++) {
    const shine = 0.84 + 0.32 * normals.getY(i) + 0.16 * normals.getX(i);
    colours.setXYZ(i, shine, shine, shine);
  }
  water.setAttribute("color", colours);
  const jets = new T.InstancedMesh(
    water,
    new T.MeshBasicMaterial({ vertexColors: true }),
    pools.length * 12,
  );
  const bead = kit.piece(
    new T.Group(),
    "globe",
    "#ffffff",
    0,
    0,
    0,
    1,
    1,
    1,
    true,
  );
  const spray = new T.InstancedMesh(
    bead.geometry,
    bead.material,
    pools.length * 17,
  );
  for (const mesh of [jets, spray]) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  const pale = new T.Color(night ? "#ffb04d" : "#bcffff");
  const deep = new T.Color(night ? "#ff639d" : "#57ceef");
  for (let i = 0; i < jets.count; i++) jets.setColorAt(i, i % 2 ? deep : pale);
  const part = new T.Object3D();
  return (distance: number, time: number) => {
    jets.count = spray.count = 0;
    for (let i = 0; i < pools.length; i++) {
      const { d, matrix } = pools[i];
      if (d < distance - 14 || d > distance + 110) continue;
      const beat = time * 2.6 - i * 1.6;
      for (let j = 0; j < 12; j++) {
        const angle = (j * Math.PI) / 6;
        const height =
          (j % 2 ? 1.32 : 2.04) + 0.49 * Math.sin(beat - 2 * angle);
        part.position.set(0, 0, 0);
        part.rotation.y = angle;
        part.scale.set(1, height / 2, 1);
        part.updateMatrix();
        jets.setMatrixAt(jets.count++, part.matrix.premultiply(matrix));

        // Gravity carries a bright bead along each arc.
        const t = (time * 0.94 + j * 0.382) % 1;
        path.getPoint(t, part.position);
        part.position.y *= height / 2;
        part.position.applyQuaternion(part.quaternion);
        part.scale.setScalar(0.145);
        part.updateMatrix();
        spray.setMatrixAt(spray.count++, part.matrix.premultiply(matrix));
      }
      for (let j = 0; j < 5; j++) {
        const height = (j ? 2.86 : 3.65) + 0.56 * Math.sin(beat + j * 0.44);
        const radius = j ? 0.19 : 0;
        const angle = (j * Math.PI) / 2;
        part.position.set(
          radius * Math.sin(angle),
          height / 2,
          radius * Math.cos(angle),
        );
        part.scale.set(0.145, height * 1.09, 0.145);
        part.updateMatrix();
        spray.setMatrixAt(spray.count++, part.matrix.premultiply(matrix));
      }
    }
    jets.visible = spray.visible = jets.count > 0;
    if (jets.visible)
      jets.instanceMatrix.needsUpdate = spray.instanceMatrix.needsUpdate = true;
  };
}
