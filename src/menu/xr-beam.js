// A real transparent ribbon on the cursor layer, not a one-pixel debug line.
// Scale each end by its eye distance so a distant scoreboard doesn't thin it out.
/** @param {typeof import('playcanvas')} pc @param {import('playcanvas').AppBase} app */
export function createXrBeam(pc, app) {
  const entity = new pc.Entity('XR control ray', app);
  entity.enabled = false;
  app.root.addChild(entity);
  const mesh = new pc.Mesh(app.graphicsDevice);
  const material = new pc.StandardMaterial();
  material.useLighting = false;
  material.diffuse.set(0, 0, 0);
  material.blendType = pc.BLEND_NORMAL;
  material.depthTest = material.depthWrite = false;
  material.cull = pc.CULLFACE_NONE;
  const vertices = new Float32Array(12);
  const side = new pc.Vec3(), eyeToTip = new pc.Vec3(), eyeToHit = new pc.Vec3();
  const instance = new pc.MeshInstance(mesh, material);
  instance.cull = false;
  entity.addComponent('render', { castShadows: false, receiveShadows: false });
  entity.render.meshInstances = [instance];
  return {
    entity,
    /** @param {import('playcanvas').Vec3} eye @param {import('playcanvas').Vec3} tip
     * @param {import('playcanvas').Vec3} hit @param {import('playcanvas').Color} color */
    show(eye, tip, hit, color) {
      eyeToTip.sub2(tip, eye); eyeToHit.sub2(hit, eye);
      side.cross(eyeToTip, eyeToHit).normalize();
      for (let i = 0; i < 4; i++) {
        const p = i < 2 ? tip : hit;
        const w = (i < 2 ? eyeToTip : eyeToHit).length() * (i % 2 ? 0.0025 : -0.0025);
        vertices[3*i] = p.x + w * side.x;
        vertices[3*i+1] = p.y + w * side.y;
        vertices[3*i+2] = p.z + w * side.z;
      }
      mesh.setPositions(vertices);
      mesh.update(pc.PRIMITIVE_TRISTRIP);
      material.emissive.copy(color);
      material.opacity = color.a;
      material.update();
      entity.enabled = true;
    },
    destroy() { entity.destroy(); material.destroy(); }
  };
}
