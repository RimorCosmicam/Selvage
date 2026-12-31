// Shared uniforms, the material patch (mist, sinking light, felt fuzz) and small maths helpers.
import * as THREE from 'three';

export const HOSTILE = 0xff2456;   // reserved: only things that hurt the doll use this colour
export const THREAD = 0xffa62b;    // the doll's warm accent: thread, scarf, aim guide

export const U = {
  uTime: { value: 0 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uTop: { value: new THREE.Color() },
  uMid: { value: new THREE.Color() },
  uBot: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },
  uFog: { value: new THREE.Vector4(44, 95, -2.5, -34) }, // near, far, height start, height end
  uCam: { value: new THREE.Vector3() },
  uDark: { value: 0 },
  uDoll: { value: new THREE.Vector3() },
  uCold: { value: 0 },
  uSpot: { value: new THREE.Vector4(0, 0, 3.8, 0) }, // limelight: x, z, radius, strength
  uSet: { value: new THREE.Vector4(0, 0, 9, 0) }, // a lamp standing on the floor: x, z, radius, strength
  uSea: { value: 0 }, // The Tide: how much daylight still comes down through the water
  uTrip: { value: new THREE.Vector4(0, 0, 0, 0) }, // The Way In: how alive the air is, how many times it is folded, its own time
  uLamp: { value: 0 }, // the Night Light widens the lit ground around it
};

export const BACKDROP_GLSL = /* glsl */`
uniform vec2 uRes; uniform vec3 uTop, uMid, uBot, uGlow, uCam; uniform float uTime, uDark, uSea; uniform vec4 uTrip;
float seaNet(vec2 p){ float T=uTime*.55, v=0.; vec2 q=p*.5; for(int n=0;n<3;n++){ q=mat2(.8,.6,-.6,.8)*q*1.18+vec2(T*.3,-T*.22); v+=abs(sin(q.x+1.7*sin(q.y+T*.7+float(n)))+sin(q.y*1.1-1.3*sin(q.x*.9-T*.5))); } return pow(clamp(1.-v*.30,0.,1.),2.2); }
vec3 tripHue(float t){ return vec3(.44,.34,.56)+vec3(.42,.32,.40)*cos(6.2832*(t+vec3(.0,.36,.62))); }
vec3 tripGlass(vec2 p, float T){ // the end of the tube: six mirrors, and coloured glass that slides between them
  float r=length(p), s=3.14159/6., a=atan(p.y,p.x)+T*.11; a=abs(mod(a,2.*s)-s); vec2 q=vec2(cos(a),sin(a))*r*1.5+vec2(T*.055,-T*.035); float id=0., lead=1.;
  for(int i=0;i<4;i++){ float g=float(i)*1.9+.4+T*.035*(mod(float(i),2.)*2.-1.); vec2 n=vec2(cos(g),sin(g)); float d=dot(q,n)*1.35, f=fract(d); id+=floor(d)*(.37+float(i)*.21); lead=min(lead,min(f,1.-f)); q=abs(q-.35)-.12; }
  vec3 k=tripHue(id*.31)*(.62+.38*sin(id*3.+T*.6)); k+=pow(max(0.,1.-lead*3.4),2.)*.10; k*=smoothstep(.012,.05,lead); return k*(.62+.5*exp(-r*r*.7));
}
float tripHash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float tripStar(vec2 p, float n, float k, float R, float w){ // a star drawn without lifting the hand: n points, joined k apart
  float s=6.28318/n, a=mod(atan(p.y,p.x)+s*.5,s)-s*.5, r=length(p), d=R*cos(3.14159*k/n), l=0.;
  for(int j=-3;j<=3;j++) l=max(l,smoothstep(w,w*.25,abs(cos(a+(float(j)+.5*mod(k,2.))*s)*r-d))); return l*smoothstep(R*1.01,R*.99,r);
}
vec3 tripBloom(vec2 p, float T){ // out past the edge: a galaxy turning, stars going by, and a spell opening round all of it
  float r=length(p)+1e-3, a=atan(p.y,p.x), l=log(r); float w=l*1.3-T*.07; vec2 q=mat2(cos(w),sin(w),-sin(w),cos(w))*p;
  vec2 u=q*1.15+vec2(3.,-1.7); float n=0., m=0., A=.5; for(int i=0;i<5;i++){ u=mat2(.8,.6,-.6,.8)*u*1.72+vec2(T*.03,1.3); float s=abs(sin(u.x+1.4*sin(u.y+T*.13))); n+=A*s; m+=A*(1.-s)*s*2.; A*=.54; }
  vec3 k=mix(vec3(.012,.012,.06),vec3(.20,.08,.50),smoothstep(.40,.92,n)); k+=vec3(.03,.38,.60)*pow(clamp(m*1.5,0.,1.),2.4)*.9; k+=vec3(.95,.34,.62)*pow(clamp(n-.5,0.,1.)*2.,4.)*.42;
  float arm=pow(.5+.5*cos(2.*a+l*4.6-T*.22),3.); k+=mix(vec3(.45,.60,1.),vec3(1.,.72,.86),smoothstep(.2,1.2,r))*arm*exp(-r*1.25)*.62*(.55+.6*n); k+=vec3(1.,.86,.60)*exp(-r*r*16.)*.8;
  for(int i=0;i<4;i++){ float z=fract(float(i)*.25+T*.045), s=mix(10.,.8,z), f=smoothstep(0.,.25,z)*smoothstep(1.,.8,z); vec2 g=p*s+float(i)*17.3, id=floor(g), c=fract(g)-.5; float h=tripHash(id); vec2 o=(vec2(h,fract(h*57.31))-.5)*.62, e=(c-o)/s; float d=length(e), b=step(.52,h)*f*(.6+.4*sin(T*3.+h*40.)); float big=step(.93,h);
    k+=mix(vec3(.75,.88,1.),vec3(1.,.86,.62),fract(h*9.7))*b*(exp(-d*d/(.00004+.00016*z))+big*.7*(exp(-abs(e.x)*260.-abs(e.y)*30.)+exp(-abs(e.y)*260.-abs(e.x)*30.))); }
  float L=0.; for(int i=0;i<3;i++){ float z=fract(float(i)/3.+T*.035), R=mix(.12,2.6,z*z), f=smoothstep(0.,.2,z)*smoothstep(1.,.7,z), t=T*(.09+.03*float(i))*(mod(float(i),2.)*2.-1.), W=.006+.008*z; vec2 e=mat2(cos(t),sin(t),-sin(t),cos(t))*p;
    float g=tripStar(e,i==1?7.:12.,i==1?3.:5.,R,W)*.7; g=max(g,smoothstep(W,W*.25,abs(r-R))); g=max(g,smoothstep(W,W*.25,abs(r-R*1.13))); float tick=step(.55,fract(atan(e.y,e.x)*5.7296)); g=max(g,tick*smoothstep(R*1.02,R*1.035,r)*smoothstep(R*1.11,R*1.095,r)*.55); L+=g*f; }
  k=k*k*(1.1-.35*smoothstep(.5,2.,r))+k*.22; k=k/(1.+.9*max(k.r,max(k.g,k.b))); return k+mix(vec3(1.,.80,.42),vec3(.45,.90,1.),.5+.5*sin(r*3.-T*.5))*L*.42;
}
vec3 tripSky(vec2 uv, vec3 c){ // rings, petals and veins that open for ever; folded into so many mirrors
  vec2 p=(uv-vec2(.5,.62))*vec2(uRes.x/uRes.y,1.)*2.1+uCam.xz*.008; float T=uTrip.z; if(uTrip.w>.5) return mix(c,(uTrip.w<1.5?tripGlass(p,T):tripBloom(p,T))*(.5+.6*smoothstep(-.2,.9,uv.y)),min(1.,uTrip.x*.82)); float r=length(p)+1e-4, a=atan(p.y,p.x)+T*.05;
  if(uTrip.y>1.5){ float s=3.14159/uTrip.y; a=abs(mod(a+sin(r*2.-T*.3)*.22,2.*s)-s); }
  vec2 q=vec2(cos(a),sin(a))*r; float z=log(r)*3.2-T*.42;
  float n=sin(q.x*3.1+sin(q.y*2.7+T*.31)*1.7)+sin(q.y*3.7-sin(q.x*2.3-T*.23)*1.9);
  float w=.5+.5*sin(z*2.+n*1.5+a*(uTrip.y>1.5?6.:3.)), v=pow(1.-abs(sin(z*1.3+n*1.9)),7.), d=pow(1.-abs(sin(n*2.4+a*4.)),12.);
  vec3 A=mix(vec3(.20,.03,.42),vec3(.03,.34,.20),w), k=A*(.55+.5*w)+vec3(.30,1.,.48)*v*.42+vec3(.80,.30,1.)*d*.38;
  return mix(c,k*(.35+.75*smoothstep(-.2,.9,uv.y)),uTrip.x*.82);
}
vec3 backdrop(vec2 uv){
  float y = uv.y + .035*sin(uv.x*5.+uTime*.07+uCam.x*.02) + .02*sin(uv.x*11.-uTime*.05+uCam.z*.03);
  vec3 c = mix(uBot, uMid, smoothstep(-.05,.62,y));
  c = mix(c, uTop, smoothstep(.55,1.12,y));
  vec2 g = vec2((uv.x-.62)*uRes.x/uRes.y, uv.y-1.02);
  c += uGlow*exp(-dot(g,g)*2.6);
  vec2 q = uv*vec2(uRes.x/uRes.y,1.)*3. + uCam.xz*.03;
  float n = sin(q.x*1.7+sin(q.y*2.1+uTime*.06)*1.4)*sin(q.y*1.9+sin(q.x*1.3-uTime*.05)*1.6);
  c *= 1.+.10*n;
  if(uTrip.x>.004) c=tripSky(uv,c);
  if(uSea>.004){ float a=atan(uv.x-.62-uCam.x*.002,1.35-uv.y); float s=sin(a*23.+uTime*.16)*.5+sin(a*41.-uTime*.23+1.3)*.32+sin(a*9.+uTime*.09)*.4; c+=mix(uTop,vec3(1.),.45)*smoothstep(.1,1.1,s)*smoothstep(-.1,1.05,uv.y)*uSea*.30; }
  return c*mix(1.,.16,uDark);
}`;

const patchCache = new Map();
/** opts: fuzz (0..1 felt halo), bright (ignores the sinking light), eye (glows in the dark), bob (hanging sway), noFog */
export function patch(mat, opts = {}) {
  const key = JSON.stringify(opts);
  let fn = patchCache.get(key);
  if (!fn) {
    const { fuzz = 0, bright = false, eye = false, bob = 0, noFog = false, near = false, doll = false } = opts;
    fn = (s) => {
      for (const k in U) s.uniforms[k] = U[k];
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uTime;')
        .replace('#include <project_vertex>', /* glsl */`
          ${bob ? `
          #ifdef USE_INSTANCING
            float bph = instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;
            float arm = (24.-transformed.y)*${bob.toFixed(3)};
            transformed.x += arm*sin(uTime*.55+bph);
            transformed.z += arm*.6*sin(uTime*.43+bph*1.7);
          #endif` : ''}
          #include <project_vertex>
          vec4 wp0 = vec4(transformed,1.);
          #ifdef USE_INSTANCING
            wp0 = instanceMatrix*wp0;
          #endif
          vWPos = (modelMatrix*wp0).xyz;`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWPos; uniform vec4 uFog; uniform vec3 uDoll; uniform float uCold, uLamp; uniform vec4 uSpot, uSet;\n${BACKDROP_GLSL}`)
        .replace('#include <opaque_fragment>', /* glsl */`
          ${near || bob ? `if (fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))) > smoothstep(15.,25.,distance(vWPos,uCam))) discard; // never hang in front of the lens` : ''}
          #ifdef STANDARD
            vec3 em_ = totalEmissiveRadiance;
          #else
            vec3 em_ = vec3(0.);
          #endif
          vec3 li_ = outgoingLight - em_;
          ${fuzz ? `float rim_ = 1.-clamp(dot(normalize(vViewPosition), normal),0.,1.);
          li_ += (diffuseColor.rgb*.75+.06)*pow(rim_,2.4)*${fuzz.toFixed(3)}*(uMid+uTop+.35);` : ''}
          ${bright ? '' : `
          if (uSpot.w > .002) { float sp_ = smoothstep(uSpot.z+.35,uSpot.z-.45,distance(vWPos.xz,uSpot.xy)); li_ *= mix(vec3(1.), mix(vec3(.74,.76,.88), vec3(1.62,1.46,1.14), sp_), uSpot.w); }
          float dk_ = uDark*(.35+.65*smoothstep(mix(1.2,3.6,uLamp),mix(5.5,10.5,uLamp),distance(vWPos.xz,uDoll.xz)));
          dk_ *= 1.-uSet.w*(1.-smoothstep(uSet.z*.55,uSet.z,distance(vWPos.xz,uSet.xy)));
          float lum_ = dot(li_,vec3(.3,.55,.15));
          ${doll ? 'dk_ *= .45;' : 'li_ = mix(li_, vec3(lum_)*vec3(.62,.76,1.02), uCold*.55);'}
          li_ *= mix(vec3(1.), vec3(.055,.065,.11), dk_);
          if (uSea > .004) { float se_ = seaNet(vWPos.xz+vWPos.y*vec2(.45,-.3)); li_ *= 1.+uSea*(se_*1.5-.16); li_ += diffuseColor.rgb*mix(uTop,vec3(1.),.6)*se_*uSea*.30; }`}
          ${eye ? 'em_ += vec3(1.,.80,.50)*uDark*1.1;' : ''}
          outgoingLight = li_ + em_;
          ${noFog ? '' : `
          float fd_ = smoothstep(uFog.x,uFog.y,distance(vWPos,uCam));
          float fh_ = smoothstep(uFog.z,uFog.w,vWPos.y);
          float ff_ = 1.-(1.-fd_)*(1.-fh_*.93);
          if (ff_ > .004) outgoingLight = mix(outgoingLight, backdrop(gl_FragCoord.xy/uRes), ff_);`}
          #include <opaque_fragment>`);
    };
    patchCache.set(key, fn);
  }
  mat.onBeforeCompile = fn;
  mat.customProgramCacheKey = () => key;
  return mat;
}

export const TONE_GLSL = /* glsl */`
vec3 selvageTone(vec3 c){
  c = max(c,0.)*1.28;
  c = c*(1.+c*.11)/(1.+c*.62);
  float l = dot(c,vec3(.2126,.7152,.0722));
  c = mix(vec3(l),c,1.10);
  c = mix(c, c*c*(3.-2.*clamp(c,0.,1.)), .30);
  return clamp(c,0.,1.);
}`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `${TONE_GLSL}\nvec3 CustomToneMapping( vec3 color ) { return selvageTone( color * toneMappingExposure ); }`);

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const angDamp = (a, b, k, dt) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-k * dt));
};
export function rng(seed) {
  let a = 2166136261;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
