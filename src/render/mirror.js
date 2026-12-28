// A real looking glass for a floor: the scene is drawn once more from under the ground, and the floor shows that picture.
// Every shard lies a little askew, so what stands on it is broken along the cracks.
import * as THREE from 'three';
import { U } from './shared.js';

const UNI = { uMir: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirK: { value: 0 } };
const P = new THREE.Vector3(), D = new THREE.Vector3(), PL = new THREE.Plane(), CP = new THREE.Vector4(), Q4 = new THREE.Vector4(), LIFT = .05;

/** Makes an already patched floor material into looking glass. `k` is how much of it is mirror. */
export function mirrorFloor(mat, k = 1) {
  const base = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s, gl) => {
    base(s, gl); Object.assign(s.uniforms, UNI);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirK;')
      .replace('#include <opaque_fragment>', `if (uMirK > .01) {
        vec3 dc_ = diffuseColor.rgb; vec4 mp_ = uMirM*vec4(vWPos.x,0.,vWPos.z,1.); vec2 mu_ = mp_.xy/mp_.w + vec2(dc_.r-dc_.g*.8,dc_.b-dc_.r-.12)*.16;
        vec3 rf_ = vec3(texture2D(uMir,mu_+vec2(.0016,0.)).r,texture2D(uMir,mu_).g,texture2D(uMir,mu_-vec2(.0016,0.)).b);
        float glass_ = smoothstep(.012,.05,dot(dc_,vec3(.3,.55,.15))), edge_ = 1.-abs(dot(normalize(vViewPosition),normal));
        float lum_g = dot(dc_,vec3(.3,.55,.15)), id_ = smoothstep(.05,.62,lum_g); vec3 tint_ = mix(vec3(1.),dc_/max(.001,max(dc_.r,max(dc_.g,dc_.b))),.3)*mix(.42,1.5,id_);
        float rl_ = dot(rf_,vec3(.3,.55,.15)); rf_ = mix(rf_,vec3(rl_)*vec3(.98,1.,1.08),.42); // silver takes some of the colour out
        float sw_ = dot(vWPos.xz-uCam.xz*.55,vec2(.83,.56))*.21+id_*2.7, b_ = abs(fract(sw_)-.5); // gleams, that slide from shard to shard as you walk
        float gleam_ = smoothstep(.060,.046,abs(b_-.14))*.55+smoothstep(.020,.012,abs(b_-.25))*.4;
        outgoingLight = mix(outgoingLight, outgoingLight*.10 + rf_*tint_*1.15 + vec3(.86,.93,1.)*gleam_*(.16+.30*id_), glass_*uMirK*${k.toFixed(2)}*(.80+.2*edge_)*(1.-ff_));
      }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `${key}|mirror${k}`; mat.needsUpdate = true; return mat;
}

export function createMirror() {
  const cam = new THREE.PerspectiveCamera(), res = new THREE.Vector2(); let target = null;
  return {
    /** Draws what the floor sees. Costs a second, smaller picture, so only where there is glass. */
    draw(gl, scene, camera, w, h, on) {
      UNI.uMirK.value = on ? 1 : 0; if (!on) return;
      const tw = Math.max(2, Math.round(w * .6)), th = Math.max(2, Math.round(h * .6));
      if (!target) { target = new THREE.WebGLRenderTarget(tw, th, { type: THREE.HalfFloatType }); UNI.uMir.value = target.texture; } else if (target.width !== tw || target.height !== th) target.setSize(tw, th);
      camera.updateMatrixWorld(); P.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(D);
      cam.position.set(P.x, -P.y, P.z); cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion); cam.up.y *= -1; cam.up.negate(); cam.lookAt(P.x + D.x, -P.y - D.y, P.z + D.z);
      cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      UNI.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // cut away everything under the floor
      PL.set(D.set(0, 1, 0), -LIFT).applyMatrix4(cam.matrixWorldInverse); CP.set(PL.normal.x, PL.normal.y, PL.normal.z, PL.constant); const e = cam.projectionMatrix.elements;
      Q4.set((Math.sign(CP.x) + e[8]) / e[0], (Math.sign(CP.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); CP.multiplyScalar(2 / CP.dot(Q4)); e[2] = CP.x; e[6] = CP.y; e[10] = CP.z + 1; e[14] = CP.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const shadows = gl.shadowMap.autoUpdate; res.copy(U.uRes.value); U.uRes.value.set(tw, th); UNI.uMirK.value = 0; UNI.uMir.value = null; gl.shadowMap.autoUpdate = false;
      gl.setRenderTarget(target); gl.render(scene, cam);
      gl.shadowMap.autoUpdate = shadows; U.uRes.value.copy(res); UNI.uMir.value = target.texture; UNI.uMirK.value = 1;
    },
    dispose() { target?.dispose(); target = null; },
  };
}
