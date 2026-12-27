// One light post chain: half-res blur for tilt-shift, quarter-res glow, then a graded composite.
import * as THREE from 'three';
import { TONE_GLSL } from './shared.js';
import { WARP_GLSL } from './trip.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function createPost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(g); quad.frustumCulled = false; scene.add(quad);
  const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4);
  const h1 = new THREE.WebGLRenderTarget(4, 4, opt), h2 = h1.clone(), q1 = h1.clone(), q2 = h1.clone(); let e1 = h1.clone(), e2 = h1.clone(), ghosts = false; // where things were a moment ago
  const down = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float thr; void main(){ vec3 c=min(texture2D(t,vUv+px*vec2(.5,.5)).rgb,vec3(6.))+min(texture2D(t,vUv+px*vec2(-.5,.5)).rgb,vec3(6.))+min(texture2D(t,vUv+px*vec2(.5,-.5)).rgb,vec3(6.))+min(texture2D(t,vUv+px*vec2(-.5,-.5)).rgb,vec3(6.)); c*.25; c*=.25; float l=max(c.r,max(c.g,c.b)); if(thr>0.) c*=smoothstep(thr,thr+.7,l); gl_FragColor=vec4(c,1.); }`.replace('c*.25; ', ''));
  const blur = mat({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316; c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }');
  const comp = mat({ t: { value: main.texture }, dep: { value: main.depthTexture }, b: { value: h1.texture }, gl: { value: q1.texture }, near: { value: 1 }, far: { value: 1 }, focus: { value: 30 }, uTime: { value: 0 }, fade: { value: 0 }, fadeC: { value: new THREE.Color(0x120c18) }, warm: { value: 0 }, asp: { value: 1 }, ec: { value: null }, tEye: { value: new THREE.Vector2(.5, .5) }, ...Object.fromEntries(['tLens', 'tBend', 'tSplit', 'tDrip', 'tTurn', 'tTrail', 'tTint', 'tT', 'tHurt'].map((k) => [k, { value: 0 }])) }, /* glsl */`
    varying vec2 vUv; uniform sampler2D t,dep,b,gl,ec; uniform float near,far,focus,uTime,fade,warm,asp; uniform vec3 fadeC; ${TONE_GLSL} ${WARP_GLSL}
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ bool trip=tLens+tBend+tSplit+tDrip+tTurn+tTrail+tTint+tHurt>.004; vec2 at=trip?tWarp(vUv):vUv; float z=texture2D(dep,at).x; float vz=near*far/(far-z*(far-near));
      float off=abs(vz-focus); float coc=smoothstep(13.,34.,off)*.9; coc=max(coc,smoothstep(.36,.62,abs(vUv.y-.47))*.62);
      vec3 c=mix(texture2D(t,at).rgb,texture2D(b,at).rgb,coc);
      if(trip){ float fr=tFar(vUv); vec2 dr=(at-tEye)*tSplit*(.0035+.020*fr)*(1.+.35*sin(tT*1.9)); // colours come apart away from the traveller
        vec2 ar=at+dr, ab=at-dr; c.r=mix(texture2D(t,ar).r,texture2D(b,ar).r,coc); c.b=mix(texture2D(t,ab).b,texture2D(b,ab).b,coc);
        vec3 e=texture2D(ec,at).rgb; float hot0=smoothstep(.10,.45,e.r-max(e.g,e.b)); c=mix(c,max(c,e*vec3(.80,1.,.95)),tTrail*(.25+.75*fr)*(1.-hot0));
        float l=dot(c,vec3(.3,.55,.15)), hot=smoothstep(.06,.34,c.r-max(c.g,c.b*.92)); // whatever burns keeps its colour
        float w=.5+.5*sin(length((vUv-tEye)*vec2(asp,1.))*7.-tT*.7+l*4.+sin(vUv.x*5.+tT*.3)); vec3 k=l*mix(vec3(1.05,.42,1.75),vec3(.42,1.55,.66),w); c=mix(c,k,tTint*(1.-hot)*(.22+.78*fr)); }
      c+=texture2D(gl,at).rgb*.42;
      vec2 q=(vUv-.5)*vec2(min(asp,1.6)*.62,1.); float v=dot(q,q); c*=1.-smoothstep(.12,.62,v)*(.46+warm*.4);
      c=mix(c,c*vec3(.80,.60,.46),warm*.8); c=selvageTone(c); c=mix(c,fadeC,fade);
      c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c)); c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.014; gl_FragColor=vec4(c,1.); }`);
  const echo = mat({ t: { value: null }, p: { value: null }, k: { value: 0 }, T: { value: 0 } }, 'varying vec2 vUv; uniform sampler2D t,p; uniform float k,T; void main(){ vec2 q=(vUv-.5)*(.992+.003*sin(T*.7))+.5; q+=vec2(sin(q.y*9.+T),cos(q.x*8.-T*.8))*.0012; vec3 o=texture2D(p,q).rgb; o=mix(o,o.brg,.045)*k; gl_FragColor=vec4(max(texture2D(t,vUv).rgb*.86,o),1.); }');
  let W = 4, H = 4; const run = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return {
    target: main, comp,
    size(w, h, samples = 0) { W = w; H = h; if (main.samples !== samples) { main.samples = samples; main.dispose(); } main.setSize(w, h); h1.setSize(w >> 1, h >> 1); h2.setSize(w >> 1, h >> 1); q1.setSize(w >> 2, h >> 2); q2.setSize(w >> 2, h >> 2); e1.setSize(w >> 1, h >> 1); e2.setSize(w >> 1, h >> 1); ghosts = false; },
    render(camera, focus, time) {
      const u = comp.uniforms; down.uniforms.t.value = main.texture; down.uniforms.px.value.set(2 / W, 2 / H); down.uniforms.thr.value = 0; run(down, h1);
      const k = H / 900; blur.uniforms.t.value = h1.texture; blur.uniforms.d.value.set(1.15 * k * 2 / W, 0); run(blur, h2); blur.uniforms.t.value = h2.texture; blur.uniforms.d.value.set(0, 1.15 * k * 2 / H); run(blur, h1);
      down.uniforms.t.value = h1.texture; down.uniforms.px.value.set(4 / W, 4 / H); down.uniforms.thr.value = .95; run(down, q1);
      for (const s of [1, 2.4]) { blur.uniforms.t.value = q1.texture; blur.uniforms.d.value.set(s * k * 4 / W, 0); run(blur, q2); blur.uniforms.t.value = q2.texture; blur.uniforms.d.value.set(0, s * k * 4 / H); run(blur, q1); }
      if (u.tTrail.value > .004) { echo.uniforms.t.value = h1.texture; echo.uniforms.p.value = e1.texture; echo.uniforms.k.value = ghosts ? .86 + .1 * Math.min(1, u.tTrail.value) : 0; echo.uniforms.T.value = time; run(echo, e2); [e1, e2] = [e2, e1]; ghosts = true; } else ghosts = false;
      u.ec.value = e1.texture; u.near.value = camera.near; u.far.value = camera.far; u.focus.value = focus; u.uTime.value = time; u.asp.value = W / H; run(comp, null);
    },
    dispose() { for (const o of [main, h1, h2, q1, q2, e1, e2, down, blur, echo, comp, g]) o.dispose(); main.depthTexture.dispose(); },
  };
}
