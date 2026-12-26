import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// The original Blender geometry is packed as 16-bit positions and 8-bit normals.
// Keep Three.js and all WebGL work outside the basic, image-based controls.
export function makeModel(canvas, gl, packed) {
  const groups = {},
    materials = {},
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(27, 1, 0.1, 75);
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  const gen = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = gen.fromScene(room, 0.04, 0.1, 100, { size: 64 }).texture;
  scene.environmentIntensity = 0.41;
  room.dispose();
  gen.dispose();
  const key = new T.DirectionalLight(0xfff8f1, 1.86);
  key.position.set(-4, 10, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.011;
  key.shadow.bias = -0.00015;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 24 });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new T.DirectionalLight(0xe5ecff, 0.85);
  rim.position.set(3, 4, -6);
  scene.add(key, rim, new T.HemisphereLight(0xfffcff, 0xc1c3eb, 0.54));
  const plane = new T.Mesh(new T.PlaneGeometry(25, 25), new T.ShadowMaterial({ opacity: 0.095 }));
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  scene.add(plane);
  const shade = document.createElement('canvas');
  shade.width = shade.height = 512;
  const ctx = shade.getContext('2d');
  ctx.filter = 'blur(20px)';
  ctx.fillStyle = 'rgba(18,14,45,.52)';
  ctx.beginPath();
  ctx.roundRect(59, 58, 395, 392, 52);
  ctx.fill();
  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.53, 4.72),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shade), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);
  const colors = {
    Gasket: '#131326',
    Steel: '#adadc0',
    Legends: '#fff9e8',
    Display: '#151528',
    Printed: '#19163c',
    Unlit: '#434254'
  };
  const decode = s => Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s), c => c.charCodeAt(0));
  for (const [group, id, pt, ix] of packed) {
    const buf = new DataView(decode(pt).buffer),
      pos = [],
      norm = [];
    for (let j = 0; j < buf.byteLength; j += 9) {
      for (let k = 0; k < 3; k++) {
        pos.push(buf.getInt16(j + 2 * k, true) / 1e4);
        norm.push(buf.getInt8(j + 6 + k) / 127);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(decode(ix).buffer), 1));
    if (!materials[id]) {
      const lit = id.startsWith('bar') && +id.slice(3) <= 8;
      materials[id] = new T.MeshStandardMaterial({
        color: colors[id] || (lit ? '#ffc050' : '#424053'),
        roughness: id === 'Display' ? 0.21 : 0.37,
        metalness: id === 'Steel' ? 0.84 : id === 'Encoder' ? 0.2 : 0.04,
        emissive: lit ? '#ffa012' : '#000000',
        emissiveIntensity: 0.75,
        side: id === 'Legends' ? T.DoubleSide : T.FrontSide
      });
    }
    const o = new T.Mesh(geo, materials[id]);
    o.castShadow = true;
    o.receiveShadow = true;
    if (!groups[group]) {
      groups[group] = new T.Group();
      scene.add(groups[group]);
    }
    groups[group].add(o);
  }

  return function render(angle, elevation, amount, [surface, key, accent]) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    ) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    materials.Casing.color.set(surface);
    materials.Keycaps.color.set(key);
    materials.Encoder.color.set(accent);
    const focus = 0.69 + amount * 0.89,
      inc = elevation - 0.31 * amount;
    const width = 6.21 + 0.78 * amount + 0.26 * Math.sin(2 * angle) ** 2;
    const d = Math.max(width / camera.aspect, 5.71 + amount * 0.64 + 0.61 * Math.sin(2 * angle) ** 2) / 0.48;
    camera.position.set(
      Math.sin(angle) * Math.cos(inc) * d,
      focus + d * Math.sin(inc),
      Math.cos(angle) * Math.cos(inc) * d
    );
    camera.lookAt(0, focus, 0);
    groups.dial.position.y = amount * 1.94;
    for (const [i, id] of ['prev', 'play', 'next'].entries())
      groups[id].position.y = amount * (1.31 + i * 0.17);
    renderer.render(scene, camera);
  };
}
