import{r as E,h as le,T as Q,j as b}from"./index-DsCK3Add.js";import{S as Z,P as ue,W as de,O as fe,C as A,V as ee,a as me,b as he,M as pe,c as ve,B as we,d as te,e as ge,N as xe,A as Me,f as ye,g as be}from"./three.module-DHFx4rPl.js";import{a as Ce}from"./audioManager-R__eyELd.js";const Ee=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Ae=`
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uEnergy;
  uniform float uCharge;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec2 mouseOffset = (uMouse - 0.5) * 0.35;
    float t = uTime * 0.16;

    vec2 q = vec2(
      fbm(uv * 2.4 + vec2(t, -t * 0.6) + mouseOffset),
      fbm(uv * 2.4 + vec2(-t * 0.7, t * 0.9))
    );
    float f = fbm(uv * 2.8 + 1.6 * q + vec2(t * 0.4, uCharge * 0.8));

    vec3 col = mix(uColorA, uColorB, smoothstep(0.18, 0.78, f));
    col = mix(col, uColorC, smoothstep(0.52, 0.96, q.x * f * 1.45 + uEnergy * 0.28 + uCharge * 0.35));

    // Gentle luminous bloom at center when charging wax seal
    float dist = length(uv - vec2(0.5));
    float centerGlow = exp(-dist * 3.2) * (0.14 + uCharge * 0.45 + uEnergy * 0.18);
    col += uColorC * centerGlow;

    gl_FragColor = vec4(col, 1.0);
  }
`,Pe=({themeId:L,intensity:S="calm",chargeProgress:T=0,bursting:W=!1,className:oe=""})=>{const G=E.useRef(null),[k,ne]=E.useState(!1),{mode:ae}=le(),r=ae==="light",a=Q[L]??Q.love,B=E.useRef(T),j=E.useRef(W);return B.current=T,j.current=W,E.useEffect(()=>{const s=G.current;if(!s)return;let e=null,N=0;const P=[];try{const z=s.clientWidth||window.innerWidth||1024,U=s.clientHeight||window.innerHeight||768,_=new Z,i=new ue(55,z/U,.1,120);i.position.z=11,e=new de({alpha:!0,antialias:!0,powerPreference:"high-performance"}),e.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),e.setSize(z,U),s.innerHTML="",s.appendChild(e.domElement);const q=new Z,re=new fe(-1,1,1,-1,0,1),v={uTime:{value:0},uMouse:{value:new ee(.5,.5)},uColorA:{value:new A(r?"#fff1f5":"#09070f")},uColorB:{value:new A(r?"#ffd6e4":"#1b0f22")},uColorC:{value:new A(r?"#f9a8d4":a.primaryHex)},uEnergy:{value:0},uCharge:{value:0}},I=new me(2,2),D=new he({vertexShader:Ee,fragmentShader:Ae,uniforms:v,depthWrite:!1,depthTest:!1});q.add(new pe(I,D)),P.push(I,D);const O=z<768,h=O?1200:3200,H=new Float32Array(h*3),x=new Float32Array(h*3),M=new Float32Array(h*3),R=new Float32Array(h*3),ie=new A(r?"#e11d74":a.primaryHex),se=new A(r?"#f472b6":a.secondaryHex);for(let t=0;t<h;t++){const o=t*3,f=t/h*Math.PI*2;let p=0,m=0,l=(Math.random()-.5)*6;if(a.particleShape==="heart"&&t<h*.62){const u=Math.random()*Math.PI*2,y=.74+Math.random()*.36;p=.24*16*Math.pow(Math.sin(u),3)*y,m=.24*(13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u))*y,l=(Math.random()-.5)*2.2}else if(a.particleShape==="galaxy"){const u=t%3,y=Math.random()*7.5,J=y*.9+u*Math.PI*2/3;p=Math.cos(J)*y+(Math.random()-.5)*.8,m=(Math.random()-.5)*2.4,l=Math.sin(J)*y+(Math.random()-.5)*.8}else if(a.particleShape==="lotus"){const u=1.6+Math.abs(Math.sin(f*6))*4.2+Math.random()*1.4;p=Math.cos(f)*u,m=Math.sin(f)*u*.82,l=(Math.random()-.5)*3.5}else p=(Math.random()-.5)*18,m=(Math.random()-.5)*12,l=(Math.random()-.5)*8;H[o]=x[o]=p,H[o+1]=x[o+1]=m,H[o+2]=x[o+2]=l;const w=new ve(p,m,l+3).normalize(),g=8+Math.random()*14;M[o]=w.x*g,M[o+1]=w.y*g,M[o+2]=w.z*g+6;const n=ie.clone().lerp(se,Math.random());R[o]=n.r,R[o+1]=n.g,R[o+2]=n.b}const C=new we;C.setAttribute("position",new te(H,3)),C.setAttribute("color",new te(R,3));const V=new ge({size:O?.095:.085,vertexColors:!0,transparent:!0,opacity:r?S==="climax"?.68:.52:S==="climax"?.94:.8,blending:r?xe:Me,depthWrite:!1}),F=new ye(C,V);_.add(F),P.push(C,V);const c={x:0,y:0,nx:.5,ny:.5},$=t=>{c.nx=t.clientX/(window.innerWidth||1),c.ny=1-t.clientY/(window.innerHeight||1),c.x=(c.nx-.5)*1.4,c.y=(c.ny-.5)*1.4};window.addEventListener("pointermove",$,{passive:!0});const K=()=>{if(!e||!s)return;const t=s.clientWidth||window.innerWidth,o=s.clientHeight||window.innerHeight;i.aspect=t/o,i.updateProjectionMatrix(),e.setSize(t,o)};window.addEventListener("resize",K),e.autoClear=!1;const ce=new be;let d=0;const X=typeof window.matchMedia=="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,Y=()=>{if(N=window.requestAnimationFrame(Y),document.hidden||!e)return;const t=ce.getElapsedTime(),o=Ce.getEnergyLevel(),f=B.current;if(j.current?d=Math.min(1,d+.032):d=Math.max(0,d-.05),v.uTime.value=X?t*.2:t,v.uMouse.value.lerp(new ee(c.nx,c.ny),.05),v.uEnergy.value+=(o-v.uEnergy.value)*.12,v.uCharge.value+=(f-v.uCharge.value)*.15,f>.01||d>.01){const m=C.getAttribute("position"),l=m.array,w=1-f*.48;for(let g=0;g<h;g++){const n=g*3;l[n]=x[n]*w+M[n]*d,l[n+1]=x[n+1]*w+M[n+1]*d,l[n+2]=x[n+2]*w+M[n+2]*d}m.needsUpdate=!0}const p=X?.02:S==="climax"?.22:.09+f*.65;F.rotation.y+=.004+p*.012,F.rotation.x=Math.sin(t*.25)*.12,i.position.x+=(c.x-i.position.x)*.035,i.position.y+=(c.y-i.position.y)*.035,i.position.z+=(11-f*2.2-d*4.5-i.position.z)*.08,i.lookAt(0,0,0),e.clear(),e.render(q,re),e.clearDepth(),e.render(_,i)};return Y(),()=>{window.cancelAnimationFrame(N),window.removeEventListener("pointermove",$),window.removeEventListener("resize",K),P.forEach(t=>t.dispose()),e==null||e.dispose(),e!=null&&e.domElement&&e.domElement.parentNode===s&&s.removeChild(e.domElement)}}catch{ne(!0);return}},[L,S,r,a.primaryHex,a.secondaryHex,a.particleShape]),b.jsxs("div",{className:`pointer-events-none layer-backdrop fixed inset-0 overflow-hidden bg-gradient-to-b transition-colors duration-700 ${r?"from-[#fff2f6] via-[#ffe6ef] to-[#fff9fb]":a.bgGradient} ${oe}`,"aria-hidden":"true",children:[k&&b.jsxs(b.Fragment,{children:[b.jsx("div",{className:"absolute left-1/2 top-1/3 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[130px] opacity-35",style:{background:`radial-gradient(circle, ${r?"#f9a8d4":a.primaryHex}, transparent 70%)`}}),b.jsx("div",{className:"absolute right-1/4 bottom-1/4 h-[380px] w-[380px] rounded-full blur-[120px] opacity-30",style:{background:`radial-gradient(circle, ${r?"#fbcfe8":a.secondaryHex}, transparent 70%)`}})]}),!k&&b.jsx("div",{ref:G,className:"h-full w-full"})]})};export{Pe as WebGLBackdrop};
