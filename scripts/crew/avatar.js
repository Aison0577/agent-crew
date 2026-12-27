import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
const W=390,H=720; let R,env,bump,rib;
function noiseTex(f){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const d=g.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const v=f(x,y);const i=(y*256+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}
 g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function init(){R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,H);R.setPixelRatio(2);
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.86;
 env=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
 bump=noiseTex(()=>110+Math.random()*90);bump.repeat.set(3,3);
 rib=noiseTex((x,y)=>128+100*Math.sin(x/256*Math.PI*2*32)+Math.random()*20);rib.repeat.set(2,1)}
const mat=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.9,sheen:.12,sheenRoughness:.6,sheenColor:new T.Color(c).lerp(new T.Color('#fff'),.4),bumpMap:bump,bumpScale:.5,envMapIntensity:.38,...o});
export function draw(o){ if(!R)init();
 const S=new T.Scene();S.environment=env;const g=new T.Group();S.add(g);
 const add=(geo,m,p=[0,0,0],s=[1,1,1],r=[0,0,0],par=g)=>{const q=new T.Mesh(geo,m);q.position.set(...p);q.scale.set(...s);q.rotation.set(...r);q.castShadow=q.receiveShadow=true;par.add(q);return q};
 const sph=new T.SphereGeometry(1,96,72);
 const tube=(pts,r,m,closed=false,par=g)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed),closed?160:40,r,14,closed),m,[0,0,0],[1,1,1],[0,0,0],par);
 // head
 const hd=new T.Group();g.add(hd);hd.scale.set(1.04,.98,1);
 const hm=mat(o.hat,o.gloss?{roughness:.32,clearcoat:.5,clearcoatRoughness:.3,bumpMap:null,sheen:0}:o.knit?{bumpMap:rib,bumpScale:3}:{});
 const A=.72,B=.35,Y=-.38,N=2.7;
 const cut=hm.clone();cut.side=T.DoubleSide;cut.onBeforeCompile=s=>{s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader='varying vec3 vO;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`if(vO.z>0.&&pow(abs(vO.x/${A.toFixed(2)}),${N})+pow(abs((vO.y-(${Y.toFixed(2)}))/${B.toFixed(2)}),${N})<1.)discard;`)};
 const shell=add(sph,cut,[0,0,0],[1,1,1],[0,0,0],hd);shell.castShadow=false;
 const cap=add(new T.SphereGeometry(1,64,40,0,7,0,1.62),hm,[0,0,0],[.99,.99,.99],[0,0,0],hd);cap.receiveShadow=false;
 const pts=[];for(let i=0;i<120;i++){const t=i/120*Math.PI*2,c=Math.cos(t),s=Math.sin(t);const x=A*Math.sign(c)*Math.abs(c)**(2/N),y=Y+B*Math.sign(s)*Math.abs(s)**(2/N);pts.push([x,y,Math.sqrt(Math.max(0,1-x*x-y*y))])}
 tube(pts,.042,hm,true,hd);
 const skin=mat(o.skin,{roughness:.5,bumpMap:null,sheen:.2});add(sph,skin,[0,-.06,.03],[.9,.86,.88],[0,0,0],hd);
 const eye=new T.MeshPhysicalMaterial({color:'#17100d',roughness:.15,clearcoat:1}),wh=new T.MeshBasicMaterial({color:'#fff'});
 for(const s of[-1,1]){const x=.3*s,y=-.35;const z=.03+.88*Math.sqrt(1-(x/.9)**2-((y+.06)/.86)**2);add(sph,eye,[x,y,z],[.082,.15,.042],[.3,x*1.1,0],hd);add(sph,wh,[x+.025,y+.05,z+.036],[.018,.022,.01],[0,0,0],hd)}
 if(o.turban){for(let i=0;i<7;i++){const a=-1.0+i*.33,p=[];for(let k=0;k<=30;k++){const t=-.2+k/30*(Math.PI+.4);p.push(new T.Vector3(Math.cos(t)*1,.02+Math.sin(t)*.98*Math.cos(a),Math.sin(t)*Math.sin(-a)*.98+.05))}
   add(new T.TubeGeometry(new T.CatmullRomCurve3(p),50,.2,12),hm,[0,.06,0],[.9,.92,.9],[0,.25,.12],hd)}}
 if(o.phones){const pm=mat(o.phones,{roughness:.35,bumpMap:null});tube([[-1.02,-.1,0],[-.95,.55,0],[-.52,.9,0],[0,1.04,0],[.52,.9,0],[.95,.55,0],[1.02,-.1,0]],.07,pm,false,hd);
  for(const s of[-1,1])add(new T.CylinderGeometry(.3,.3,.2,40),pm,[1.03*s,-.15,0],[1,1,1],[0,0,Math.PI/2],hd)}
 if(o.pom)add(sph,mat(o.pom,{bumpScale:5}),[0,1.12,0],[.25,.25,.25],[0,0,0],hd);
 if(o.folded)add(new T.TorusGeometry(.93,.12,20,80),hm,[0,.12,0],[1.03,1.03,1.5],[Math.PI/2,0,0],hd);
 // body
 const top=mat(o.top,o.knitTop?{bumpMap:rib,bumpScale:2}:{}),pant=mat(o.pants),shoe=mat(o.shoe||'#efece6',{roughness:.5}),inner=mat(o.inner||'#efe9dd');
 const long=o.fit==='coat'||o.fit==='dress',hem=long?-2.75:-2.15,hw=long?.78:.62;
 const prof=[[.001,-.78],[.3,-.8],[.46,-.93],[.54,-1.15],[.58,-1.6],[hw,hem+.1],[hw-.03,hem],[.001,hem]].map(p=>new T.Vector2(...p));
 const sp=new T.SplineCurve(prof.slice(1,6)).getPoints(40);
 add(new T.LatheGeometry([prof[0],...sp,prof[6],prof[7]].reverse(),72),top,[0,0,0],[1,1,.8]);
 const limb=(p,r,m)=>{tube(p,r,m);for(const q of[p[0],p[p.length-1]])add(sph,m,q,[r,r,r])};
 for(const s of[-1,1]){limb([[.44*s,-1.08,0],[.68*s,-1.45,.03],[.74*s,-1.9,.12]],o.fit==='puffer'?.23:.19,top);
  if(o.fit==='puffer')for(let i=0;i<4;i++)add(sph,top,[(.52+i*.075)*s,-1.2-i*.21,.03+i*.03],[.26,.14,.26]);
  add(sph,skin,[.75*s,-2.08,.15],[.13,.15,.13]);
  limb([[.27*s,-2.1,0],[.31*s,-2.6,.01],[.34*s,-3.02,.02]],.29,pant);for(const[y,q,w]of[[-2.93,.262,.05],[-3.08,.268,.06],[-3.21,.27,.07]])add(new T.TorusGeometry(q,w,16,48),pant,[(.32+(-2.7-y)*.03)*s,y,.03],[1,1.04,1.15],[Math.PI/2+.1*s,.06*s,0]);
  if(o.cargo)add(new T.CapsuleGeometry(.1,.18,8,16),pant,[.55*s,-2.65,.05],[.6,1,1.4]);
  add(sph,shoe,[.33*s,-3.38,.12],[.27,.17,.38]);add(new T.CylinderGeometry(.27,.27,.06,40),mat('#d9d4ca'),[.33*s,-3.5,.12],[1,1,1.4])}
 const fz=(y)=>{const r=y>-1.15?.46+(-.93-y)*.36:.54+(-1.15-y)*.08;return r*.8};
 const collar=(r,t,m,y=-.88)=>add(new T.TorusGeometry(r,t,20,60),m,[0,y,.02],[1,.9,1],[Math.PI/2-.12,0,0]);
 if(o.fit==='hoodie'||o.fit==='puffer'){collar(.42,.17,top,-.98);if(o.fit==='hoodie'){for(const s of[-1,1]){tube([[.13*s,-1.08,.52],[.14*s,-1.3,.52],[.13*s,-1.5,.52]],.022,inner);add(sph,inner,[.13*s,-1.52,.52],[.035,.05,.035])}
   add(new T.CapsuleGeometry(.16,.4,8,20),top,[0,-1.9,.44],[1,1,.45],[0,0,Math.PI/2])}
  else{for(let i=0;i<5;i++)add(new T.TorusGeometry(.47+i*.016,.13,16,60),top,[0,-1.12-i*.23,0],[1,.84,1],[Math.PI/2,0,0]);add(new T.CapsuleGeometry(.16,.8,12,24),inner,[0,-1.56,.545],[1,1,.42]);for(const s of[-1,1])tube([[.15*s,-1.05,.55],[.17*s,-1.5,.6],[.18*s,-2.08,.61]],.028,mat('#e9e4da'))}add(new T.TorusGeometry(.5,.2,20,60),top,[0,-.98,-.16],[1.05,.9,1],[Math.PI/2+.35,0,0])}
 if(o.fit==='turtle'||o.fit==='dress'){collar(.33,.13,top,-.9);if(o.fit==='turtle')collar(.35,.11,top,-1.03);if(o.fit==='turtle')collar(.57,.05,top,-2.1)}
 if(o.fit==='suit'||o.fit==='coat'){
  const yb=o.fit==='suit'?-1.62:-1.5;const plane=(poly,m,z,t=.04)=>{const sh=new T.Shape(poly.map(p=>new T.Vector2(...p)));const ge=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:4,steps:1,curveSegments:8});return add(ge,m,[0,0,z],[1,1,1],[-.09,0,0])};
  plane([[-.24,-.86],[.24,-.86],[0,yb]],inner,.27);const lm=mat(o.lapel||o.top);
  for(const s of[-1,1])plane([[.2*s,-.84],[.42*s,-1.02],[.36*s,-1.16],[.4*s,-1.22],[.02*s,yb-.05]],lm,.31);
  collar(.3,.07,inner,-.86);
  if(o.tie){const tm=mat(o.tie);plane([[-.05,-.98],[.05,-.98],[.075,-1.4],[0,-1.5],[-.075,-1.4]],tm,.34)}
  for(let i=0;i<2;i++)add(sph,mat('#2b211b',{roughness:.3}),[.03,yb-.14-i*.24,fz(yb-.14)+.05],[.035,.035,.02]);
}
 if(o.scarf){const sm=mat(o.scarf,{bumpMap:rib,bumpScale:3});collar(.4,.16,sm,-.94);add(new T.CapsuleGeometry(.13,.5,8,16),sm,[.24,-1.4,.5],[1,1,.45],[0,0,.08])}
 g.rotation.y=o.turn??-.3;
 const key=new T.DirectionalLight('#fff4e6',2.3);key.position.set(-3,4,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=7;key.shadow.bias=-.0006;key.shadow.normalBias=.03;Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-5});key.target.position.set(0,-1.2,0);S.add(key,key.target);
 const rim=new T.DirectionalLight('#bcd4ff',1.6);rim.position.set(4,2,-3);S.add(rim);S.add(new T.AmbientLight('#fff',.12));
 const cam=new T.PerspectiveCamera(16,W/H,.1,60);cam.position.set(0,-.6,18);cam.lookAt(0,-1.17,0);
 R.render(S,cam);return R.domElement.toDataURL('image/png')}
