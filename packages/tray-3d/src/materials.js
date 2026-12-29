// Cómo se ve cada ingrediente. Un solo material físico con un pedacito de GLSL por comida:
// color, brillo y relieve se calculan por píxel, por eso no se notan texturas repetidas ni costuras.
import {
  Color,
  Data3DTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  MeshPhysicalMaterial,
  RepeatWrapping,
  RGBAFormat,
  ShaderChunk,
  Vector2,
} from "three";
import { SIZE } from "./noise.js";

const C = (hex) => {
  const c = new Color(hex);
  return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(",")})`;
};
const glsl = (parts, ...values) =>
  parts.reduce(
    (s, p, i) =>
      s +
      p +
      (i < values.length
        ? typeof values[i] === "string" && values[i][0] === "#"
          ? C(values[i])
          : values[i]
        : ""),
    "",
  );

function noiseTexture(data) {
  const t = new Data3DTexture(data, SIZE, SIZE, SIZE);
  t.format = RGBAFormat;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
export const setNoise = (data) => {
  uniforms.uNoise.value ??= noiseTexture(data);
};

export const uniforms = {
  uNoise: { value: null },
  uHeight: { value: null },
  uToTray: { value: new Matrix4() },
  uFrame: { value: 0 },
  uTexel: { value: new Vector2(1 / 512, 1 / 352) },
};
export const HEIGHT = { w: 6.6, d: 4.6, top: 9 };

/* Variables que reciben: P posición, NN normal, U uv, cv arista(+)/hueco(−), tg marca, sd azar de la pieza, a b c ruidos (grueso, medio, fino).
   Variables que devuelven: col, rgh, hgt (relieve), sss (luz que atraviesa), trn (traslucidez de hojas), wet (película brillante). */
const FOOD = {
  romaine: glsl`float u=U.x,v=U.y,m=abs(u); float rib=1.-smoothstep(.03+.05*(1.-v),.09+.1*(1.-v),m);
    float br=abs(sin((v*1.3-m*.45+.045*b.r)*21.+step(0.,u)*1.3)); float vein=(1.-smoothstep(.02,.34,br))*(1.-m*.75)*smoothstep(.05,.14,m);
    float net=1.-smoothstep(.0,.2,abs(b.b-.5)); float dk=smoothstep(.1,1.,m*.65+v*.5+(b.r-.5)*.5+sd*.35-.15);
    col=mix(${"#cfe07c"},${"#6ba22f"},smoothstep(0.,.55,dk)); col=mix(col,${"#2c661b"},smoothstep(.45,1.,dk)); col=mix(col,${"#f0f3cf"},clamp(max(rib*(1.05-v*.6),vein*.42+net*.07),0.,1.)); col=mix(col,${"#e9efc0"},smoothstep(.3,.0,v+sd*.12)*.75);
    { vec4 dz=N(P*.36+sd); float dr=1.*smoothstep(.6,.74,dz.b*.8+dz.a*.2); col=mix(col,${"#fdf3d6"},dr*.68); if(1.>.5&&N(P*2.7).a>.87) col=mix(col,${"#2a2015"},.6); hgt=.045*dr; } rgh=.38+.18*b.g; hgt+=.05*b.b+.012*net-.028*vein+.04*rib; trn=.7*(1.-rib*.7); sss=vec3(.2,.26,.04); wet=.35;`,
  lettuce: glsl`float u=U.x,v=U.y,m=abs(u); float rib=1.-smoothstep(.03+.05*(1.-v),.09+.1*(1.-v),m);
    float br=abs(sin((v*1.3-m*.45+.045*b.r)*21.+step(0.,u)*1.3)); float vein=(1.-smoothstep(.02,.34,br))*(1.-m*.75)*smoothstep(.05,.14,m);
    float net=1.-smoothstep(.0,.2,abs(b.b-.5)); float dk=smoothstep(.1,1.,m*.65+v*.5+(b.r-.5)*.5+sd*.35-.15);
    col=mix(${"#cfe07c"},${"#6ba22f"},smoothstep(0.,.55,dk)); col=mix(col,${"#2c661b"},smoothstep(.45,1.,dk)); col=mix(col,${"#f0f3cf"},clamp(max(rib*(1.05-v*.6),vein*.42+net*.07),0.,1.)); col=mix(col,${"#e9efc0"},smoothstep(.3,.0,v+sd*.12)*.75);
    { vec4 dz=N(P*.36+sd); float dr=0.*smoothstep(.6,.74,dz.b*.8+dz.a*.2); col=mix(col,${"#fdf3d6"},dr*.82); if(0.>.5&&N(P*2.7).a>.87) col=mix(col,${"#2a2015"},.6); hgt=.045*dr; } rgh=.38+.18*b.g; hgt+=.05*b.b+.012*net-.028*vein+.04*rib; trn=.7*(1.-rib*.7); sss=vec3(.2,.26,.04); wet=.35;`,
  basil: glsl`float u=U.x,v=U.y,m=abs(u); float rib=1.-smoothstep(.015,.05,m); float br=abs(sin((v*1.05-m*.42)*17.)); float vein=(1.-smoothstep(.0,.22,br))*(1.-m)*smoothstep(.03,.1,m);
    col=mix(${"#2f7a22"},${"#58a035"},smoothstep(.25,.8,b.r*.6+(1.-v)*.4)); col=mix(col,${"#a3cc72"},max(rib*.7,vein*.3)); rgh=.3+.12*b.g; hgt=.07*sin(br*1.5)*(1.-m)-.05*rib; trn=.5; sss=vec3(.12,.22,.03); wet=.6;`,
  spinach: glsl`float u=U.x,v=U.y,m=abs(u); float rib=1.-smoothstep(.02,.07,m); float br=abs(sin((v*1.2-m*.5+.04*b.r)*14.)); float vein=(1.-smoothstep(.0,.25,br))*(1.-m)*smoothstep(.04,.12,m);
    col=mix(${"#1f5418"},${"#3f8527"},b.r*.7+sd*.3); col=mix(col,${"#a9c97c"},max(rib*.75,vein*.32)); rgh=.32+.14*b.g; hgt=.05*b.b-.05*vein; trn=.4; sss=vec3(.1,.18,.03); wet=.55;`,
  crouton: glsl`float t=smoothstep(.05,.95,cv*.42+a.r*.6+b.b*.35-.22+sd*.18); float pore=smoothstep(.56,.74,b.a*.55+b.b*.45); float crumb=c.b*.6+c.a*.4;
    col=mix(${"#f3d79c"},${"#d69340"},smoothstep(0.,.6,t)); col=mix(col,${"#8d4a17"},smoothstep(.55,1.05,t)); col*=1.-.5*pore; col*=.84+.32*crumb; if(c.a>.76&&b.g>.55) col=mix(col,${"#4c6b22"},.7);
    rgh=.86-.12*t; hgt=-.13*pore+.05*crumb; sss=vec3(.18,.11,.05);`,
  chicken: glsl`float cut=smoothstep(.45,.7,tg); float fib=.5+.5*sin(P.x*9.+P.y*62.+b.r*21.+b.b*7.); float fib2=smoothstep(.55,.8,c.b*.5+fib*.5);
    vec3 meat=mix(${"#f6e3c6"},${"#e8c79b"},a.g*.5+b.b*.4); meat=mix(meat,${"#fdf3e2"},fib2*.4); meat=mix(meat,${"#c98d50"},smoothstep(-.1,.7,cv)*.5);
    float g=abs(fract((P.x*.9+P.y*.35+.035*b.r)*1.65+.2)-.5)*2.; float bar=smoothstep(.36,.2,g+(b.b-.5)*.2);
    vec3 skin=mix(${"#dc9c50"},${"#9c5018"},smoothstep(.2,.85,b.r*.55+c.b*.3+cv*.3)); skin=mix(skin,${"#2e1407"},bar*.86); skin=mix(skin,${"#1f0e05"},step(.8,c.a)*.5);
    col=mix(skin,meat,cut); rgh=mix(.42+.25*c.b,.46+.12*b.b,cut); hgt=mix(.035*c.b+.02*c.a-.03*bar,.01*fib2+.014*c.b,cut); sss=mix(vec3(.1,.05,.02),vec3(.3,.2,.13),cut); wet=mix(.45,.4,cut);`,
  parmesan: glsl`col=mix(${"#fbe9b4"},${"#eccb78"},b.r*.6+c.b*.3); col=mix(col,${"#fff8df"},smoothstep(.72,.85,c.a)*.7); rgh=.55; hgt=.02*c.b+.012*c.a; trn=.3; sss=vec3(.32,.24,.12);`,
  quiche: glsl`if(tg<.5){ float t=smoothstep(.25,.95,b.r*.4+smoothstep(.1,.42,P.y)*.4+cv*.28+c.b*.15); col=mix(${"#e9c07a"},${"#b8702a"},t); col=mix(col,${"#7d3f12"},smoothstep(.8,1.1,t+cv*.2)); col*=.88+.24*c.b; rgh=.72; hgt=.035*c.b+.02*c.a; sss=vec3(.16,.09,.04); }
    else if(tg<1.5){ vec4 q=N(P*vec3(.5,1.15,.5)+3.); vec4 r=N(P*vec3(1.1,2.6,1.1)); float gr=smoothstep(.43,.56,q.b*.6+r.r*.4); vec3 leafy=mix(${"#23510f"},${"#5b8a24"},r.b); vec3 egg=mix(${"#f4e2a0"},${"#dcc06a"},r.g); col=mix(egg,leafy,gr); float on=smoothstep(.62,.7,N(P*.62+1.7).r); col=mix(col,${"#f3ecd2"},on*.75); rgh=.42+.15*c.b; hgt=.07*gr*r.b+.03*c.b-.02*on; sss=vec3(.18,.16,.06); wet=.4; }
    else { float e=smoothstep(1.35,2.05,length(P.xz+vec2(1.14,0.))); float t=b.r*.45+N(P*.8).b*.45+e*.22; col=mix(${"#fbe7a6"},${"#eab14c"},smoothstep(.3,.5,t)); col=mix(col,${"#b0581a"},smoothstep(.5,.66,t)); col=mix(col,${"#5e260a"},smoothstep(.66,.8,t+c.b*.12-.05)); float gr=smoothstep(.62,.72,N(P*.9+5.).b); col=mix(col,${"#38591a"},gr*.85); rgh=.36+.3*c.b; hgt=.05*N(P*.8).b+.03*c.b; sss=vec3(.2,.13,.05); wet=.55; }`,
  noodles: glsl`float t=tg*.55+b.r*.45; col=mix(${"#f3d489"},${"#d59a42"},t); col=mix(col,${"#8d4c17"},smoothstep(.62,.95,N(P*.35).r*.6+c.b*.45)*.6); if(c.a>.8) col=mix(col,${"#2a1608"},.45); rgh=.26+.16*c.b; hgt=.004*c.b; sss=vec3(.32,.2,.08); wet=.85;`,
  carrot: glsl`col=mix(${"#f58a22"},${"#e2600d"},b.r*.6+c.b*.3); col=mix(col,${"#ffb457"},smoothstep(.3,1.,cv)*.35); rgh=.3+.12*c.b; hgt=.02*c.b; sss=vec3(.42,.16,.03); wet=.7;`,
  pepper: glsl`float inn=smoothstep(.1,-.5,NN.z); col=mix(${"#c9170f"},${"#8f0a08"},b.r); col=mix(col,${"#ee6a45"},inn*.75); rgh=.2+.1*c.b; hgt=.012*b.b; sss=vec3(.35,.05,.02); wet=.95;`,
  scallion: glsl`float r=length(P.xz); col=mix(${"#e4efb4"},${"#4d9a2c"},smoothstep(.8,.98,r+(sd-.5)*.12)); col=mix(col,${"#2c741d"},step(.6,sd)*.5*smoothstep(.8,1.,r)); rgh=.3; hgt=.03*c.b; trn=.3; sss=vec3(.22,.3,.08); wet=.6;`,
  peanut: glsl`col=mix(${"#ecc78a"},${"#b87a34"},smoothstep(.25,.85,b.r*.5+c.b*.3+cv*.25+sd*.2)); col=mix(col,${"#f3dcae"},tg*.6); rgh=.45+.2*c.b; hgt=.05*c.b; sss=vec3(.2,.12,.05); wet=.3;`,
  drumstick: glsl`float t=b.r*.35+N(P*.25+2.).r*.45+cv*.28+smoothstep(.35,1.,P.y)*.32+smoothstep(-.7,-1.1,P.y)*.2; col=mix(${"#eda64a"},${"#c2661a"},smoothstep(.25,.5,t)); col=mix(col,${"#7c300c"},smoothstep(.48,.72,t)); col=mix(col,${"#2f1206"},smoothstep(.84,1.06,t+c.b*.1));
    float pim=smoothstep(.5,.95,c.b); float herb=step(.79,c.a)*step(.5,b.g); col=mix(col,${"#3b4a17"},herb*.75); col=mix(col,${"#1c0f07"},step(.83,N(P*1.9+4.).a)*.7); rgh=.24+.22*c.b+.1*b.b; hgt=.014*pim+.03*b.b+.01*c.a+.02*herb; sss=vec3(.26,.1,.03); wet=.95;`,
  bone: glsl`col=mix(${"#efe1c6"},${"#c99f73"},smoothstep(.15,-.25,P.y)*.8+b.r*.25); col=mix(col,${"#a8683f"},smoothstep(.0,-.3,P.y)*.6); rgh=.42; hgt=.03*c.b; sss=vec3(.3,.2,.12); wet=.4;`,
  potato: glsl`float sk=smoothstep(.5,.8,tg)*step(.35,sd); float t=smoothstep(.1,1.,cv*.55+b.r*.4+N(P*.3).g*.5-.12); vec3 f=mix(${"#f7da82"},${"#e2a33a"},smoothstep(0.,.55,t)); f=mix(f,${"#a9601a"},smoothstep(.5,.85,t)); f=mix(f,${"#5c2c0b"},smoothstep(.85,1.1,t)); vec3 s=mix(${"#a56e34"},${"#6d4119"},b.b); col=mix(f,s,sk); col=mix(col,${"#4a5a20"},step(.8,c.a)*step(.56,b.g)*.8); col=mix(col,${"#22140a"},step(.84,N(P*2.1).a)*.6); rgh=.4+.25*c.b; hgt=.045*c.b+.03*b.b*t; sss=vec3(.28,.18,.06); wet=.5;`,
  rosemary: glsl`col=mix(${"#3c5f33"},${"#6f8c55"},b.r*.5+sd*.4); col=mix(col,${"#574a2a"},step(length(P.xy-vec2(0.)),.05)*.4); rgh=.55; sss=vec3(.08,.12,.04); wet=.2;`,
  rice: glsl`col=mix(${"#e9d3a3"},${"#c69a5c"},smoothstep(.2,1.,sd*.75+c.b*.3)); col=mix(col,${"#f7ead0"},smoothstep(.45,.68,abs(P.x))*.55); rgh=.34; sss=vec3(.38,.28,.15); wet=.5;`,
  squash: glsl`float t=cv*.3+b.r*.45+N(P*.3).b*.4+c.b*.12; col=mix(${"#fba638"},${"#ea7c14"},smoothstep(.2,.6,t)); col=mix(col,${"#c25a0e"},smoothstep(.55,.8,t)); col=mix(col,${"#5a260a"},smoothstep(.8,1.02,t)*.85); if(c.a>.84) col=mix(col,${"#23150b"},.5); rgh=.3+.3*c.b; hgt=.035*c.b+.02*b.a; sss=vec3(.46,.2,.03); wet=.65;`,
  chickpea: glsl`col=mix(${"#e9c581"},${"#b98440"},smoothstep(.2,.95,b.r*.55+c.b*.2+sd*.35-cv*.35)); col=mix(col,${"#f4dfae"},smoothstep(.6,.9,b.g)*.4); if(c.a>.85) col=mix(col,${"#7a3d14"},.6); rgh=.32+.14*c.b; hgt=.02*c.b; sss=vec3(.28,.18,.08); wet=.65;`,
  fish: glsl`float up=smoothstep(-.04,.09,P.y+(b.b-.5)*.06); float t=b.r*.4+N(P*.8).b*.36+c.b*.24+smoothstep(.5,1.1,abs(P.x))*.2+smoothstep(.25,.5,abs(P.z))*.14+max(0.,cv)*.12-.05; vec3 w=mix(${"#fdf6e8"},${"#f1dfc0"},b.g); w=mix(w,${"#ffffff"},smoothstep(.7,.95,.5+.5*sin(P.x*44.+abs(P.z)*30.+b.r*8.))*.5); vec3 g=mix(${"#f7e6bb"},${"#e2b25a"},smoothstep(.38,.58,t)); g=mix(g,${"#ab7a2c"},smoothstep(.58,.76,t)); g=mix(g,${"#5f2c0c"},smoothstep(.78,.98,t)); g=mix(g,w,smoothstep(-.35,-1.,cv)*.55); col=mix(w,g,up); float herb=step(.81,c.a)*step(.5,b.g); col=mix(col,${"#46651f"},herb*.8); if(N(P*2.3).a>.85) col=mix(col,${"#22140a"},.6); rgh=.34+.3*c.b; hgt=.03*c.b+.025*N(P*.8).b+.012*sin(P.x*44.+abs(P.z)*30.+b.r*8.)*(1.-up*.6); sss=vec3(.3,.22,.13); wet=.6;`,
  lemon: glsl`float rind=step(.5,tg); float u=U.x, r=U.y; vec4 f=N(vec3(u*2.6,r*.22,sd)), g=N(vec3(u*5.5,r*.5,sd+.4)); float cell=f.b*.6+g.b*.4; vec3 pulp=mix(${"#f3bd1a"},${"#fbdc55"},smoothstep(.3,.65,cell)); pulp=mix(pulp,${"#fff3b0"},smoothstep(.62,.8,cell)*.55); float pith=smoothstep(.84,.9,r+(b.b-.5)*.03); pulp=mix(pulp,${"#fdf2c6"},max(pith,smoothstep(.09,.02,r)*.9)); pulp=mix(pulp,${"#efc01f"},smoothstep(.95,.985,r)); vec3 skin=mix(${"#f7cc1c"},${"#e6ac06"},b.r*.7); col=mix(pulp,skin,rind); rgh=mix(.18+.12*g.b,.36,rind); hgt=mix(.05*cell*(1.-pith),-.022*smoothstep(.5,.85,c.b),rind); sss=mix(vec3(.5,.36,.04),vec3(.2,.13,.0),rind); wet=mix(.95,.6,rind);`,
  gnocchi: glsl`vec4 s=N(P*.27+sd*3.); float k=s.r*.6+s.b*.28+smoothstep(-.2,.6,P.y)*.1+(sd-.5)*.22+c.b*.05-cv*.04; float film=smoothstep(.36,.5,k), sauce=smoothstep(.47,.58,k); vec3 d=mix(${"#fcefc9"},${"#efd294"},b.r*.6+c.b*.25); d=mix(d,${"#d9aa5e"},smoothstep(.4,1.2,cv)*.25); d=mix(d,${"#e58a4a"},film*.62); vec3 t=mix(${"#c5330f"},${"#8f1d08"},b.b*.55+c.b*.45); t=mix(t,${"#e4703a"},smoothstep(.62,.85,c.b)*.45); col=mix(d,t,sauce); if(c.a>.86&&b.g>.5) col=mix(col,${"#3b5a1c"},.8*film); rgh=mix(.4+.1*c.b-.1*film,.2+.16*c.b,sauce); hgt=.035*sauce+.016*c.b*(1.+sauce); sss=mix(vec3(.36,.26,.13),vec3(.4,.08,.02),sauce); wet=mix(.35+.4*film,1.,sauce);`,
  tomato: glsl`float cut=1.-step(.5,tg); float r=length(P.xz); vec3 skin=mix(${"#c9190c"},${"#930b06"},b.r*.8); skin=mix(skin,${"#e2551a"},smoothstep(.45,1.,P.z*.7+b.g*.5)*.35); skin=mix(skin,${"#f0a070"},step(.8,c.a)*.12);
    vec2 k=vec2(abs(P.x)-.44,P.z+.1*sign(P.x)); float loc=length(k*vec2(1.25,.72)); float gel=smoothstep(.36,.3,loc+(b.b-.5)*.09); float an=atan(k.y,k.x)/6.2832*7.+sign(P.x)*.2; float sr=length(k*vec2(1.,.62)); float seeds=smoothstep(.055,.03,length(vec2((fract(an)-.5)*sr*.95,(sr-.2)*.62)))*gel;
    vec3 flesh=mix(${"#d8402a"},${"#ee7f63"},smoothstep(.3,.7,c.b*.4+b.b*.6)); flesh=mix(flesh,${"#c5210f"},smoothstep(.8,.97,r)); flesh=mix(flesh,${"#f3a88c"},smoothstep(.16,.04,abs(P.x))*smoothstep(.6,.2,abs(P.z))*.7); vec3 g=mix(${"#b8260c"},${"#d9531c"},b.g); vec3 inside=mix(flesh,g,gel); inside=mix(inside,${"#ecc98a"},seeds*.85); col=mix(skin,inside,cut); rgh=mix(.15+.05*b.b,mix(.3,.1,gel)+.1*c.b,cut); hgt=cut*(-.02*gel+.016*seeds+.01*c.b); sss=vec3(.42,.07,.03); wet=1.;`,
  mozzarella: glsl`float cut=smoothstep(.45,.7,tg); col=mix(${"#fffaf0"},${"#f3e8d3"},b.r*.5+c.b*.2); col=mix(col,${"#e8dcc2"},cut*smoothstep(.55,.8,b.b)*.5); rgh=mix(.28,.4,cut)+.08*c.b; hgt=mix(.03*b.b,.05*b.b+.03*c.b,cut); sss=vec3(.42,.36,.28); wet=.7;`,
  olive: glsl`col=mix(${"#3b1f2c"},${"#170d14"},b.r*.7+sd*.3); col=mix(col,${"#6a4a35"},smoothstep(.42,.28,length(P.xz))*step(.6,abs(P.y))); rgh=.2+.1*c.b; hgt=.03*b.b; sss=vec3(.1,.03,.05); wet=1.;`,
  milanesa: glsl`float cut=smoothstep(.45,.72,tg)*smoothstep(.17,.11,abs(P.y+(b.r-.5)*.05)); vec4 e=N(P*2.1); float t=b.r*.35+N(P*.3).r*.35+cv*.22+c.b*.25; vec3 cr=mix(${"#e9ae52"},${"#c87a22"},smoothstep(.3,.55,t)); cr=mix(cr,${"#8a430f"},smoothstep(.55,.85,t)); cr=mix(cr,${"#f6d590"},smoothstep(.62,.8,e.a)*.55); cr*=.72+.5*smoothstep(.2,.7,c.b*.5+e.b*.5); if(c.a>.82&&b.g>.5) cr=mix(cr,${"#4a5f1e"},.75);
    float fib=.5+.5*sin(P.x*34.+b.r*11.+P.y*9.); vec3 meat=mix(${"#d9ab86"},${"#b27d5c"},b.b*.6+fib*.35); meat=mix(meat,${"#efd3b4"},smoothstep(.75,.95,fib)*.4); col=mix(cr,meat,cut); rgh=mix(.52+.25*c.b,.42,cut); hgt=mix(.085*c.b+.06*e.b+.05*e.a,.012*fib+.02*c.b,cut); sss=mix(vec3(.16,.08,.02),vec3(.32,.16,.1),cut); wet=mix(.25,.5,cut);`,
  fry: glsl`float t=smoothstep(.1,1.05,cv*.6+b.r*.3+smoothstep(1.1,2.2,abs(P.x))*.35+sd*.25-.05); col=mix(${"#f8d777"},${"#ecb040"},smoothstep(0.,.5,t)); col=mix(col,${"#b86a1c"},smoothstep(.5,1.,t)); col*=.9+.2*c.b; rgh=.42+.25*c.b; hgt=.05*c.b+.04*b.b; sss=vec3(.32,.2,.06); wet=.35;`,
  mash: glsl`col=mix(${"#fbeab3"},${"#efcf7c"},b.r*.4+c.b*.2-cv*.3); vec4 l=N(P*vec3(.42,.0,.42)+.31); float but=smoothstep(.57,.63,l.r)*smoothstep(.2,-.5,cv+.1); col=mix(col,${"#f2b92c"},but*.6); col=mix(col,${"#24170c"},step(.84,N(P*3.1).a)*.55); rgh=mix(.46+.12*c.b,.14,but); hgt=.018*c.b*(1.-but)+.008*c.a; sss=vec3(.36,.27,.12); wet=mix(.3,1.,but);`,
  ricebed: glsl`float t=smoothstep(.1,1.,tg*.8+c.b*.25); col=mix(${"#ecd8ab"},${"#c79d60"},t); col*=mix(.45,1.,step(0.,tg)); rgh=.34; sss=vec3(.38,.28,.15); wet=.5;`,
  sauce: glsl`col=mix(${"#c43414"},${"#861805"},b.b*.5+c.b*.5); col=mix(col,${"#e56a2c"},smoothstep(.68,.86,c.b)*.5); col=mix(col,${"#f0a04a"},smoothstep(.64,.7,N(P*.7+2.).r)*.35); if(c.a>.83) col=mix(col,${"#33501a"},.75); rgh=.36+.2*c.b; hgt=.013*c.b+.02*b.b; sss=vec3(.4,.07,.02); wet=.5;`,
  juices: glsl`col=mix(${"#6d3a10"},${"#2f1707"},b.r); col=mix(col,${"#b5742a"},smoothstep(.55,.75,N(P*.6).b)*.6); rgh=.42+.2*c.b; hgt=.01*b.b; sss=vec3(.2,.08,.02); wet=.3;`,
  fleck: glsl`col=mix(${"#fdf1cc"},${"#f0d692"},b.r*.6+sd*.4); rgh=.55; hgt=.05*c.b; sss=vec3(.34,.26,.13); wet=.15;`,
  fusilli: glsl`vec4 s=N(P*.27+sd*3.); float k=s.r*.55+s.b*.3-cv*.13+c.b*.1+(sd-.5)*.16; float oil=smoothstep(.24,.48,k), pes=smoothstep(.44,.68,k)*.9; vec3 d=mix(${"#f8e3a6"},${"#e8c069"},b.r*.6+c.b*.25); d=mix(d,${"#fff2cc"},smoothstep(.3,1.,cv)*.4); d=mix(d,${"#c0c45e"},oil*.75); vec3 g=mix(${"#7f9d2e"},${"#456f19"},c.b*.6+b.b*.4); col=mix(d,g,pes); float bit=smoothstep(.66,.74,N(P*1.5+sd).b*.7+c.a*.3)*max(oil,.25); col=mix(col,${"#244a10"},bit*.9); if(N(P*1.1+sd+5.).a>.86) col=mix(col,${"#f0dba4"},.8*oil); rgh=mix(.36,.22,oil)+.14*c.b; hgt=.02*pes+.03*bit+.008*c.b; sss=mix(vec3(.34,.25,.11),vec3(.16,.2,.04),pes); wet=mix(.45,1.,oil);`,
  broccoli: glsl`if(tg<.5){ float t=smoothstep(-.9,1.,cv+(b.r-.5)*.7+(c.b-.5)*.5); col=mix(${"#16400f"},${"#3f7d22"},t); col=mix(col,${"#8bb64c"},smoothstep(.62,1.,t+c.b*.18)*.75); float ro=smoothstep(.6,.76,N(P*.3+sd*2.).r*.6+t*.32)*smoothstep(.1,.6,P.y); col=mix(col,${"#6d4a18"},ro*.7); rgh=.55+.2*c.b; hgt=.05*c.b+.03*c.a; sss=vec3(.1,.18,.03); wet=.35; }
    else { float fib=.5+.5*sin(atan(P.z,P.x)*22.+b.r*9.); col=mix(${"#bfd584"},${"#86ad4c"},smoothstep(.25,.8,b.r*.6+fib*.25+smoothstep(-.6,.2,P.y)*.3)); col=mix(col,${"#e6eebf"},smoothstep(-.96,-1.02,P.y)*.8); rgh=.34+.12*c.b; hgt=.012*fib+.012*c.b; sss=vec3(.24,.32,.09); wet=.6; }`,
  almond: glsl`float skin=smoothstep(.55,.8,tg); float t=b.r*.45+c.b*.25+smoothstep(.55,1.15,length(P.xz))*.4+(sd-.5)*.3; vec3 f=mix(${"#fdf0d2"},${"#f0cf95"},smoothstep(.2,.6,t)); f=mix(f,${"#bd7a35"},smoothstep(.6,.95,t)); f=mix(f,${"#fff8e6"},smoothstep(.09,.03,abs(P.z))*.5); vec3 k=mix(${"#a5683a"},${"#6b3a1b"},c.b); col=mix(f,k,skin); rgh=.48+.15*c.b; hgt=.012*c.b+.03*skin*c.b; sss=vec3(.32,.23,.12); wet=.25;`,
  beet: glsl`vec2 q=P.xy+vec2(.5+sd*.6,.35-sd*.5); float ring=.5+.5*sin(length(q)*22.+b.r*5.); col=mix(${"#8c1244"},${"#4d0526"},b.r*.6+c.b*.25+(sd-.5)*.3); col=mix(col,${"#b3205a"},smoothstep(.55,1.,ring)*.3); col=mix(col,${"#b8316a"},smoothstep(.5,1.3,cv)*.22); rgh=.3+.08*c.b; hgt=.004*ring+.005*c.b; sss=vec3(.42,.04,.12); wet=.75;`,
  orange: glsl`float u=U.x, r=U.y; vec3 rind=mix(${"#f58a0e"},${"#dc6503"},b.r*.7);
    if(tg<.5){ float an=u*5.+.045*(b.r-.5); float side=abs(fract(an)-.5)*2.; float arc=(1.-side)*r*.62; float mem=smoothstep(.05,.018,arc)*step(.05,r); vec4 f=N(vec3(u*3.4,r*.3,sd)), g=N(vec3(u*8.,r*.62,sd+.4)); float cell=f.b*.55+g.b*.45; vec3 pulp=mix(${"#ef7407"},${"#ffa62b"},smoothstep(.3,.62,cell)); pulp=mix(pulp,${"#ffd684"},smoothstep(.6,.8,cell)*.6); float pith=smoothstep(.86,.9,r+(b.b-.5)*.03); col=mix(pulp,${"#fde3ae"},max(mem*.85,smoothstep(.1,.04,r))); col=mix(col,${"#fdeccb"},pith); col=mix(col,rind,smoothstep(.955,.98,r)); float in_=(1.-mem)*(1.-pith); rgh=mix(.42,.15+.12*g.b,in_); hgt=in_*(.05*cell+.03); sss=vec3(.55,.28,.03); wet=mix(.4,1.,in_); }
    else if(tg<1.5){ col=rind; rgh=.36; hgt=-.02*smoothstep(.5,.85,c.b); sss=vec3(.22,.1,.0); wet=.6; }
    else { float cell=N(P*vec3(.5,1.4,.5)+sd).b; float e=smoothstep(.86,.9,abs(P.x)); col=mix(mix(${"#ef7407"},${"#ffb142"},cell),${"#fdeccb"},e); col=mix(col,rind,smoothstep(.955,.98,abs(P.x))); rgh=.2+.1*c.b; hgt=.04*cell*(1.-e); sss=vec3(.5,.26,.03); wet=.95; }`,
  feta: glsl`float pore=smoothstep(.6,.74,b.a*.5+b.b*.5); col=mix(${"#fffdf5"},${"#efe6d0"},b.r*.5+c.b*.25); col=mix(col,${"#d9ccb0"},pore*.6+smoothstep(-.2,-1.,cv)*.3); rgh=.62+.15*c.b; hgt=-.07*pore+.045*c.b+.02*c.a; sss=vec3(.4,.36,.28); wet=.2;`,
  arugula: glsl`float u=U.x,v=U.y,m=abs(u); float rib=1.-smoothstep(.03+.05*(1.-v),.08+.09*(1.-v),m); float br=abs(sin((v*1.1-m*.4+.04*b.r)*19.)); float vein=(1.-smoothstep(.0,.24,br))*(1.-m)*smoothstep(.04,.12,m);
    col=mix(${"#2b6a1a"},${"#5b9a30"},b.r*.6+sd*.35); col=mix(col,${"#c3d68c"},max(rib*(1.1-v*.7),vein*.35)); col=mix(col,${"#d5dfa6"},smoothstep(.22,.0,v)*.8); rgh=.34+.14*b.g; hgt=.04*b.b-.035*vein+.03*rib; trn=.5; sss=vec3(.13,.21,.03); wet=.45;`,
  shrimp: glsl`float s=U.y, st=fract(s*6.+.25); if(tg<.5){ float back=smoothstep(.42,.78,length(P.xz)+(b.r-.5)*.12); float band=smoothstep(.05,.4,st)*smoothstep(1.02,.6,st); float t=band*.55+back*.42+(b.r-.5)*.5+s*.22; vec3 f=mix(${"#fdeadb"},${"#f8c7a6"},smoothstep(.15,.5,t)); f=mix(f,${"#ee7f4c"},smoothstep(.45,.85,t)); f=mix(f,${"#d8481f"},smoothstep(.85,1.2,t)); f=mix(f,${"#fff6ec"},smoothstep(.06,.0,st)*.5); col=f; float ch=smoothstep(.66,.78,N(P*.7+sd*4.).r*.7+c.b*.3); col=mix(col,${"#a14a17"},ch*.6); if(c.a>.85&&b.g>.5) col=mix(col,${"#3f6a1e"},.8); rgh=.24+.14*c.b; hgt=.016*c.b; sss=vec3(.42,.2,.12); wet=.95; }
    else { col=mix(${"#f0673a"},${"#b92c10"},b.r*.6+c.b*.4); col=mix(col,${"#f9a77f"},smoothstep(.2,1.,cv)*.35); rgh=.22; hgt=.012*c.b; sss=vec3(.4,.1,.03); wet=1.; }`,
  pea: glsl`col=mix(${"#86bb3a"},${"#4d8c1e"},smoothstep(.2,.8,b.r*.6+c.b*.2+sd*.3)); col=mix(col,${"#b9d873"},smoothstep(.6,.9,b.g)*.4); rgh=.26+.12*c.b; hgt=.03*b.b+.01*c.b; sss=vec3(.24,.34,.06); wet=.8;`,
  empanada: glsl`float up=smoothstep(-.02,.36,P.y); float big=N(P*.3+sd*3.).r, mid=N(P*.75+sd).b; float t=up*.34+big*.42+mid*.2+cv*.12+(tg>.5?.12+cv*.2:0.); col=mix(${"#f3d59a"},${"#dea14e"},smoothstep(.25,.52,t)); col=mix(col,${"#b86a26"},smoothstep(.52,.74,t)); col=mix(col,${"#74360f"},smoothstep(.76,1.,t+c.b*.08)); float bl=smoothstep(.55,.85,N(P*1.1+sd*5.).b); col=mix(col,${"#a35a20"},bl*up*.35); col=mix(col,${"#f7e2b4"},smoothstep(-.1,-.8,cv)*.35); rgh=.36+.22*c.b-.1*up; hgt=.012*bl+.012*c.b+.03*mid; sss=vec3(.24,.14,.05); wet=.25+.5*up;`,
  strawberry: glsl`float cut=1.-step(.5,tg); vec3 skin=mix(${"#d8160f"},${"#a00a0c"},b.r*.7+(sd-.5)*.4); skin=mix(skin,${"#f0704a"},smoothstep(.62,.95,P.z+(b.g-.5)*.2)*.7); skin=mix(skin,${"#f8cdb0"},smoothstep(.84,1.02,P.z)*.6);
    float z=(P.z+1.1)*5.6, row=floor(z), n=floor(mix(5.,14.,smoothstep(0.,6.,row))); float an=atan(P.x,-P.y)/6.2832*n+row*.5; vec2 q=vec2((fract(an)-.5)*6.2832*length(P.xy)/n,(fract(z)-.5)/5.6); float d=length(q*vec2(1.5,1.)); float seed=smoothstep(.04,.026,d), dim=smoothstep(.09,.035,d); skin=mix(skin,${"#f2cf66"},seed*.95); skin*=1.-.25*dim*(1.-seed);
    float k=1.-U.y; float ray=.5+.5*sin(U.x*6.2832*17.+b.r*4.); vec3 f=mix(${"#fff0e2"},${"#f79d86"},smoothstep(.12,.5,k+(b.b-.5)*.12)); f=mix(f,${"#e5392b"},smoothstep(.42,.82,k+(b.r-.5)*.1)); f=mix(f,${"#fde0d0"},ray*smoothstep(.2,.45,k)*smoothstep(.9,.6,k)*.34); f=mix(f,${"#bd120e"},smoothstep(.93,.99,k)); f=mix(f,${"#e88f78"},smoothstep(.16,.05,k)*.7);
    col=mix(skin,f,cut); rgh=mix(.2+.08*b.b,.24+.14*c.b,cut); hgt=mix(-.055*dim+.04*seed,.012*ray+.014*c.b-.03*smoothstep(.16,.05,k),cut); sss=mix(vec3(.4,.05,.03),vec3(.5,.18,.12),cut); wet=mix(1.,.9,cut);`,
  kiwi: glsl`float u=U.x, r=U.y; if(tg<.5){ float ray=.5+.5*sin(u*6.2832*30.+b.r*3.); float core=smoothstep(.3,.2,r+(b.b-.5)*.07+.03*ray); vec3 f=mix(${"#a5cf3c"},${"#6da51d"},smoothstep(.3,.95,r+(b.r-.5)*.2)); f=mix(f,${"#d3e68a"},ray*smoothstep(.95,.3,r)*.5); f=mix(f,${"#f4f2cd"},core); float seeds=0.; for(int i=0;i<2;i++){ float n=i==0?23.:29., at=i==0?.36:.5; float an=u*n+float(i)*.5+sd*3.; vec2 q=vec2((fract(an)-.5)*6.2832*r/n,r-at-.05*(fract(sin(floor(an)*12.9)*43.7)-.5)); seeds=max(seeds,smoothstep(.036,.026,length(q*vec2(1.9,1.)))); } col=mix(f,${"#1a130c"},seeds); col=mix(col,${"#5d8f1c"},smoothstep(.95,.99,r)); rgh=mix(.2+.14*c.b,.14,seeds); hgt=.014*ray*(1.-core)+.03*seeds+.012*c.b; sss=vec3(.3,.4,.06); wet=1.; }
    else { col=mix(${"#8fbc36"},${"#6d9a26"},b.r); col=mix(col,${"#7a6330"},step(.8,c.b)*.5); rgh=.35; hgt=.02*c.b; sss=vec3(.24,.32,.05); wet=.7; }`,
  blueberry: glsl`float r=length(P.xz), top=smoothstep(.3,.7,P.y); float crown=top*smoothstep(.5,.4,r); col=mix(${"#27356e"},${"#141a3a"},b.r*.6+sd*.4); float bloom=smoothstep(.3,.75,b.r*.4+b.b*.35+c.b*.2+(1.-crown)*.05); col=mix(col,${"#8796c9"},bloom*.55*(1.-crown*.7)); col=mix(col,${"#0d0f22"},top*smoothstep(.27,.17,r)*.85); rgh=.42+.22*bloom; hgt=.012*c.b; sss=vec3(.06,.07,.2); wet=.35*(1.-bloom*.6);`,
  paella: glsl`float t=smoothstep(.1,1.,tg*.75+c.b*.25); vec4 big=N(P*vec3(.35,.0,.35)+.4); col=mix(${"#fbd24e"},${"#e79a1d"},t); col=mix(col,${"#c9641a"},smoothstep(.52,.7,big.r)*.4); float grain=step(0.,tg); col=mix(${"#9a5a0c"},col,grain); if(N(P*1.7).a>.87) col=mix(col,${"#4a7a22"},.75); rgh=mix(.9,.32+.1*c.b,grain); sss=vec3(.42,.28,.06); wet=.6*grain;`,
  enamel: glsl`col=mix(${"#17304f"},${"#142a47"},b.r); rgh=.5+.05*c.a; wet=.28;`,
};
const TWO_SIDED = new Set([
  "romaine",
  "lettuce",
  "basil",
  "spinach",
  "arugula",
  "parmesan",
  "rosemary",
  "mash",
  "sauce",
  "stream",
]);

const HEAD = glsl`
precision highp sampler3D;
uniform sampler3D uNoise; uniform sampler2D uHeight; uniform mat4 uToTray; uniform float uFrame; uniform vec2 uTexel;
varying vec3 vP, vNo, vTray; varying vec2 vU; varying vec4 vF;
vec3 gSss = vec3(0.); float gTrn = 0.;
const mat3 TURN=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6); /* girado, para que no se note la grilla */
vec4 N(vec3 p){ return texture(uNoise,TURN*p); }
vec3 bumpBy(vec3 p, vec3 n, vec2 h, float face){ vec3 sx=dFdx(p), sy=dFdy(p); vec3 r1=cross(sy,n), r2=cross(n,sx); float d=dot(sx,r1)*face; vec3 g=sign(d)*(h.x*r1+h.y*r2); return normalize(abs(d)*n-g+1e-9); }
/* Cuánto cielo ve cada punto. La altura de todo lo que hay en la bandeja se dibuja desde arriba y acá se busca qué lo tapa. */
float sky(vec3 p, float seed){
  vec2 c=vec2(p.x/${HEIGHT.w.toFixed(1)}+.5,.5-p.z/${HEIGHT.d.toFixed(1)}); float s=0.; float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFrame,vec2(.06711056,.00583715))))*6.2832;
  for(int i=0;i<8;i++){ float f=float(i), an=(rot+f*6.2832)/8., m=0.; vec2 dir=vec2(cos(an),sin(an));
    for(int j=0;j<3;j++){ float d=(j==0?.045:j==1?.15:.42)*(.7+.6*fract(f*.618+rot)); vec2 q=c+dir*d/vec2(${HEIGHT.w.toFixed(1)},${HEIGHT.d.toFixed(1)}); float h=texture2D(uHeight,q).r-p.y-.02; h*=1.-smoothstep(1.3,2.6,h); m=max(m,h>0.?h*h/(h*h+d*d):0.); }
    s+=m; }
  return .1+.9*pow(1.-s/8.,.85); }
`;
const LIGHTS = ShaderChunk.lights_physical_pars_fragment
  .replace(
    "vec3 irradiance = dotNL * directLight.color;",
    "float rawNL = dot( geometryNormal, directLight.direction ); vec3 irradiance = dotNL * directLight.color; vec3 softLight = directLight.color * ( clamp( ( rawNL + gSss ) / ( ( 1. + gSss ) * ( 1. + gSss ) ), 0., 1. ) + gTrn * max( 0., -rawNL ) );",
  )
  .replace(
    "reflectedLight.directDiffuse += irradiance * diffuseBRDF",
    "reflectedLight.directDiffuse += softLight * diffuseBRDF",
  );

const cache = {};
export function material(kind) {
  if (kind === "stream") kind = "sauce";
  if (cache[kind]) return cache[kind];
  const m = new MeshPhysicalMaterial({
    roughness: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
    side: TWO_SIDED.has(kind) ? DoubleSide : 0,
    shadowSide: DoubleSide,
  });
  if (kind === "enamel") m.specularIntensity = 0.45;
  m.customProgramCacheKey = () => "noon-" + kind;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform mat4 uToTray; attribute float aCurve, aTag; attribute vec2 aPiece; varying vec3 vP, vNo, vTray; varying vec2 vU; varying vec4 vF;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvP=position; vNo=normal; vU=uv; vF=vec4(aCurve,aTag,aPiece);\n{ vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvTray=(uToTray*modelMatrix*w).xyz; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${HEAD}
void look(vec3 P, vec3 NN, vec2 U, float cv, float tg, float sd, out vec3 col, out float rgh, out float hgt, out vec3 sss, out float trn, out float wet){ col=vec3(.5); sss=vec3(0.); rgh=.5; hgt=0.; trn=0.; wet=0.; vec3 Z=P+sd*vec3(3.1,5.7,1.9); vec4 a=N(Z*.09), b=N(Z*.31), c=N(Z*.93); ${FOOD[kind]} }`,
      )
      .replace("#include <lights_physical_pars_fragment>", LIGHTS)
      .replace(
        "#include <color_fragment>",
        `vec3 col,sss,kc,ks; float rgh,hgt,trn,wet,k1_,k2_,k3_,hx,hy; vec3 NN=normalize(vNo); float sd=vF.z;
        look(vP,NN,vU,vF.x,vF.y,sd,col,rgh,hgt,sss,trn,wet); col*=.92+.16*fract(sd*17.3);
        look(vP+dFdx(vP),NN,vU+dFdx(vU),vF.x+dFdx(vF.x),vF.y+dFdx(vF.y),sd,kc,k1_,hx,ks,k2_,k3_); look(vP+dFdy(vP),NN,vU+dFdy(vU),vF.x+dFdy(vF.x),vF.y+dFdy(vF.y),sd,kc,k1_,hy,ks,k2_,k3_);
        diffuseColor.rgb=col; gSss=sss; gTrn=trn;`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(rgh,.06,1.);")
      .replace(
        "#include <normal_fragment_maps>",
        "normal = bumpBy(-vViewPosition, normal, clamp((vec2(hx,hy)-hgt)*vF.w, -.02, .02), faceDirection);",
      )
      .replace(
        "#include <clearcoat_normal_fragment_begin>",
        "vec3 clearcoatNormal = normalize(mix(nonPerturbedNormal, normal, .55));",
      )
      .replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\nmaterial.clearcoat = wet; material.clearcoatRoughness = clamp(rgh*.62,.05,1.);",
      )
      .replace(
        "#include <aomap_fragment>",
        `{ float ao=sky(vTray,sd); vec3 al=material.diffuseColor; vec3 k1=2.0404*al-.3324,k2=-4.7951*al+.6417,k3=2.7552*al+.6903; vec3 mb=max(vec3(ao),((ao*k1+k2)*ao+k3)*ao);
        reflectedLight.indirectDiffuse*=mb; float nv=saturate(dot(geometryNormal,geometryViewDir)); float so=saturate(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao); so*=smoothstep(0.,.7,ao); reflectedLight.indirectSpecular*=so; clearcoatSpecularIndirect*=so; reflectedLight.directDiffuse*=mix(vec3(1.),mb,.35); }`,
      );
  };
  return (cache[kind] = m);
}
