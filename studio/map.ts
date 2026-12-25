// Prints the map picture: the real world seen from straight above. Run in the game page (dev): (await import('/studio/map.ts')).map()
import { U } from '/src/world/time.ts';
export async function map(W = 3600, H = 3000) {
  const { w, r, rig, post } = (window as any).G; (window as any).G.setMood('day', true);
  for (const o of [w.clouds, w.cranes.g, w.petals, w.sparks.pts, w.beam, w.volcano.smoke, w.sky]) o.visible = false;
  const D = 9000, cam = rig.cam.clone(); cam.clearViewOffset(); cam.fov = (2 * Math.atan(750 / D) * 180) / Math.PI; cam.aspect = 1.2; cam.near = D - 400; cam.far = D + 100; cam.position.set(-100, D, -150); cam.up.set(0, 0, -1); cam.lookAt(-100, 0, -150); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const L = w.sun, c = L.shadow.camera; c.left = c.bottom = -1050; c.right = c.top = 1050; c.far = 2600; c.updateProjectionMatrix(); L.shadow.map?.dispose(); L.shadow.map = null; L.shadow.mapSize.set(8192, 8192); L.shadow.normalBias = 1.2; L.target.position.set(-60, 0, -90); L.position.set(-60 + 500, 700, -90 + 380); L.updateMatrixWorld(); L.target.updateMatrixWorld();
  w.sea.position.set(-100, 0, -150); U.uFog.value = 0; post.mat.uniforms.fade.value = 0.3; r.setPixelRatio(1); r.setSize(W, H, false); post.size(W, H, 1); post.render(w.scene, cam);
  return new Promise<Blob>((k) => document.querySelector<HTMLCanvasElement>('#world')!.toBlob((b) => k(b!), 'image/png'));
}
