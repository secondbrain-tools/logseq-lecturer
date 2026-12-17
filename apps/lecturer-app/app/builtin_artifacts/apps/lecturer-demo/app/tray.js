import * as T from './three.js';

const { PI } = Math;
const radius = .14;
const faces = [3, 4, 1, 6, 2, 5]; // BoxGeometry groups in +X, -X, +Y, -Y, +Z, -Z order
const up = new T.Vector3(0, 1, 0);
const pips = [[], [4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];
export const colors = ['#06999e', '#ffbc45', '#9864cc'];

function roundedCube() {
  const box = new T.BoxGeometry(1,1,1,16,16,16);
  const { position, normal } = box.attributes;
  const point = new T.Vector3(), core = new T.Vector3(), n = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    core.copy(point).clampScalar(radius - .5, .5 - radius);
    n.subVectors(point, core).normalize();
    point.copy(core).addScaledVector(n, radius);
    position.setXYZ(i, point.x, point.y, point.z);
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return box;
}

function texture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  draw(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function material(index, face) {
  const map = texture(ctx => {
    ctx.fillStyle = colors[index];
    ctx.fillRect(0,0,256,256);
    for (const pip of pips[face]) {
      const x = 68 + (pip % 3) * 60, y = 68 + Math.floor(pip / 3) * 60;
      const shade = ctx.createLinearGradient(x,y-21,x,y+21);
      shade.addColorStop(0, index === 1 ? '#101e25' : '#739699');
      shade.addColorStop(.38, index === 1 ? '#17313a' : '#f8ffff');
      shade.addColorStop(1, index === 1 ? '#25414a' : '#ffffff');
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(x, y, face === 1 ? 26 : 20, 0, PI * 2);
      ctx.fill();
    }
  });
  return new T.MeshPhongMaterial({ map, shininess: 36, specular: 0x585858 });
}

// The experiment supplies the result. Spin around the vertical axis only after
// rotating the chosen face onto the top of the cube.
function landing(face, yaw) {
  const axis = new T.Vector3().setComponent(faces.indexOf(face) >> 1, faces.indexOf(face) % 2 ? -1 : 1);
  return new T.Quaternion().setFromAxisAngle(up, yaw)
    .multiply(new T.Quaternion().setFromUnitVectors(axis, up));
}

function topFace(mesh) {
  const m = mesh.matrix.elements;
  const heights = [m[1], -m[1], m[5], -m[5], m[9], -m[9]];
  return faces[heights.indexOf(Math.max(...heights))];
}

// Use the same scene and face textures if the browser has disabled WebGL.
// In orthographic projection a planar face maps to an affine canvas transform.
function canvasRenderer(canvas, scene, camera) {
  const ctx = canvas.getContext('2d');
  const basis = faces.map((_, i) => {
    const axis = new T.Vector3().setComponent(i >> 1, i % 2 ? -1 : 1);
    const down = i === 2 || i === 3 ? new T.Vector3(0,0,axis.y) : new T.Vector3(0,-1,0);
    return { axis, down, right: new T.Vector3().crossVectors(axis, down) };
  });
  return {
    setSize(w,h) { canvas.width = w * 2; canvas.height = h * 2; },
    render() {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      camera.updateMatrixWorld();
      const direction = camera.position.clone().normalize();
      const scale = canvas.width / (camera.right - camera.left);
      for (const obj of scene.children.filter(obj => obj.isMesh)) {
        const pos = obj.position.clone().project(camera);
        const x = (1 + pos.x) * canvas.width / 2, y = (1 - pos.y) * canvas.height / 2;
        if (!Array.isArray(obj.material)) {
          ctx.globalAlpha = obj.material.opacity;
          const size = obj.scale.x * scale;
          ctx.drawImage(obj.material.map.image,x-size/2,y-size/2,size,size);
          ctx.globalAlpha = 1;
          continue;
        }
        const turn = v => v.clone().applyQuaternion(obj.quaternion);
        const project = v => v.applyQuaternion(camera.quaternion.clone().invert()).multiplyScalar(scale);
        basis.forEach(({axis,down,right},i) => {
          const normal = turn(axis);
          if (normal.dot(direction) <= 0) return;
          const light = .61 + .39 * Math.max(0,normal.y);
          const center = project(normal).multiplyScalar(.5);
          const a = project(turn(right)), b = project(turn(down));
          ctx.save();
          ctx.setTransform(a.x,-a.y,b.x,-b.y,x+center.x,y-center.y);
          ctx.beginPath();
          ctx.roundRect(-.505,-.505,1.01,1.01,.09);
          ctx.clip();
          ctx.drawImage(obj.material[i].map.image,-.505,-.505,1.01,1.01);
          ctx.fillStyle = 'rgba(0,10,26,' + (1-light) + ')';
          ctx.fill();
          ctx.restore();
        });
      }
    },
  };
}

export function createTray(stage) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2,2,2,-2,.1,30);
  camera.position.set(0,8,3.8);
  camera.lookAt(0,0,0);
  const canvas = document.createElement('canvas');
  stage.append(canvas);
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true });
  const renderer = gl ? new T.WebGLRenderer({ canvas, context:gl, alpha:true, antialias:true })
    : canvasRenderer(canvas,scene,camera);
  stage.dataset.renderer = gl ? 'webgl' : 'canvas';
  renderer.setPixelRatio?.(2);
  scene.add(new T.HemisphereLight(0xfffaff,0xacc4d7,1.65));
  const key = new T.DirectionalLight(0xfff6e5,2.25);
  key.position.set(-3,6,2);
  const rim = new T.DirectionalLight(0xe4ffff,1.25);
  rim.position.set(2,3,-4);
  scene.add(key,rim);
  const shadowMap = texture(ctx => {
    ctx.shadowColor = '#001416';
    ctx.shadowBlur = 23;
    ctx.shadowOffsetX = 512;
    ctx.fillRect(66-512,66,124,124);
  });
  const box = roundedCube();
  const dice = colors.map((_,i) => {
    const mesh = new T.Mesh(box,faces.map(face => material(i,face)));
    const shadow = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map:shadowMap, transparent:true, depthWrite:false }));
    shadow.rotation.x = -PI/2;
    return { mesh, shadow };
  });
  scene.add(...dice.map(d=>d.shadow), ...dice.map(d=>d.mesh));
  let active = [], frame, finish;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const width = Math.max(active.length === 1 ? 2.45 : 3.18, w/h * (active.length === 3 ? 4.08 : 3.63));
    camera.right = width/2;
    camera.left = -camera.right;
    camera.top = width*h/w/2;
    camera.bottom = -camera.top + .14;
    camera.top += .14;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    renderer.render(scene,camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);

  function pose(d,i,t) {
    const {mesh,shadow,start,end} = d;
    const advance = 1 - (1-t)**2;
    const spin = new T.Euler(2*PI*advance,(i===1?-1:1)*2*PI*advance,.34*Math.sin(t*PI*3));
    mesh.quaternion.slerpQuaternions(start,end,advance).premultiply(new T.Quaternion().setFromEuler(spin));
    // The projected half-extents give the exact contact height of the rounded box.
    mesh.updateMatrix();
    const m = mesh.matrix.elements;
    const contact = radius + (.5-radius)*(Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]));
    const bounce = t < .66 ? 4*t*(.66-t)/(.66**2) : t < .9 ? .22*4*(t-.66)*(.9-t)/(.24**2) :
      .045*4*(t-.9)*(1-t)/.01;
    const [x,z] = active.length === 1 ? [0,.23] : active.length === 2
      ? [[-.56,-.39],[.56,.86]][i] : [[-.66,-.6],[.66,.08],[-.42,1.22]][i];
    const travel = Math.sin(t*PI);
    mesh.position.set(x + (i === 1 ? .08 : -.08)*travel, contact + bounce*.62, z - (i === 0 ? .08 : .38) * travel);
    shadow.position.set(mesh.position.x+.06+bounce*.12,0,mesh.position.z+.08);
    shadow.rotation.z = d.yaw;
    shadow.scale.setScalar(2.12 + bounce*.5);
    shadow.material.opacity = .78 - bounce*.54;
    mesh.updateMatrix();
  }

  function settle() {
    cancelAnimationFrame(frame);
    active.forEach((d,i)=>pose(d,i,1));
    renderer.render(scene,camera);
    stage.dataset.top = active.map(d=>topFace(d.mesh)).join(',');
    const done = finish;
    finish = null;
    done?.();
  }
  function show(values, animate, done) {
    cancelAnimationFrame(frame);
    finish = done;
    active = dice.slice(0,values.length);
    delete stage.dataset.top;
    dice.forEach(({mesh,shadow},i)=>{ mesh.visible = shadow.visible = i < values.length; });
    active.forEach((d,i) => {
      d.start = d.mesh.quaternion.clone();
      d.yaw = [-.34,.31,-.18][i] + (animate ? (Math.random()-.5)*.24 : 0);
      d.end = landing(values[i], d.yaw);
    });
    resize();
    if (!animate) return settle();
    const begin = performance.now();
    function tick(now) {
      const elapsed = now-begin;
      if (elapsed >= 790 + 45*(active.length-1)) return settle();
      active.forEach((d,i)=>pose(d,i,T.MathUtils.clamp((elapsed-i*45)/790,0,1)));
      renderer.render(scene,camera);
      frame = requestAnimationFrame(tick);
    }
    tick(begin);
  }
  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    for (const {mesh,shadow} of dice) {
      shadow.geometry.dispose();
      shadow.material.dispose();
      for (const face of mesh.material) {
        face.map.dispose();
        face.dispose();
      }
    }
    shadowMap.dispose();
    box.dispose();
    renderer.dispose?.();
  }
  return { show, settle, dispose };
}
