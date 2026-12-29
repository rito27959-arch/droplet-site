// Le passage : tout ce qui relie la table à la porte. Une seule toile légère : le tambour vu du dedans, la véranda, le noir à la lampe.
// Six images de taille moyenne ; elle reste en place pendant que les scènes lourdes se relaient.
import { LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, Vector2, Vector4, WebGLRenderer } from 'three';
import { VERANDA } from './reglages';

export async function creerPassage(toile: HTMLCanvasElement, vue: 'K' | 'M') {
  const r = new WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' }), V = VERANDA[vue];
  const m = new ShaderMaterial({ blending: NoBlending, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
precision highp float;uniform sampler2D uS,uV,uN,uNb,uCa,uCb;uniform vec2 uR,uFv;uniform vec4 uCadre,uFl;uniform float uBat,uT,uTun,uX,uPitch,uY,uLarge,uSoir,uBleu,uVer,uFlou,uVil[5],uMai,uNuit,uVac,uSerre,uHalo;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
const vec3 BLEU=vec3(.145,.175,.315);
// Le tambour vu du dedans : un cylindre creusé à la main, une fente au-dessus, deux ouïes, et le message qui court sur les fibres.
vec3 tambour(vec2 p,vec3 soir){
  float c=cos(uPitch),s=sin(uPitch);vec3 rd=normalize(vec3(c,s,0.)*1.05+vec3(0.,0.,1.)*p.x+vec3(-s,c,0.)*p.y),ro=vec3(uX,uY,0.);
  float A=dot(rd.yz,rd.yz),B=dot(ro.yz,rd.yz),D=dot(ro.yz,ro.yz)-.0196,t=(-B+sqrt(max(B*B-A*D,0.)))/max(A,1e-5),fond=0.;
  float tc=rd.x>0.?(.5-ro.x)/rd.x:(-.5-ro.x)/min(rd.x,-1e-4);if(tc<t){t=tc;fond=1.;}
  vec3 q=ro+rd*t;float r2=length(vec2((abs(q.x)-.4)*1.,q.z)),l=uLarge*(1.+.12*sin(q.x*31.)),aa=.0012+t*.0016;
  vec3 chaud=mix(vec3(1.,.62,.30),vec3(.42,.52,1.),uSoir),dehors=mix(vec3(1.25,.80,.42),soir,uSoir);
  float th=atan(q.z,-q.y);vec2 u=vec2(q.x,th);if(fond>.5)u=q.zy*vec2(3.,3.);float dv=n1(u*vec2(5.,2.5))*.5;
  float fil=n1(vec2(u.x*7.,(u.y+dv)*30.))*.45+n1(vec2(u.x*16.,(u.y+dv)*74.))*.3+n1(vec2(u.x*2.2,(u.y+dv)*9.))*.25,go=smoothstep(.15,.85,n1(vec2(u.x*13.,u.y*5.))*.7+n1(vec2(u.x*29.+3.,u.y*11.))*.3);
  vec3 bois=mix(vec3(.10,.042,.018),vec3(.50,.26,.115),smoothstep(.08,.92,fil))*(.62+.7*go);
  float sol=smoothstep(.02,-.09,q.y),bande=(exp(-q.z*q.z/.0011)+.32*exp(-q.z*q.z/.0075))*sol*(.55+.45*sin(q.x*23.+sin(q.x*9.)*2.)),levre=smoothstep(.02,.13,q.y)*exp(-q.z*q.z/.0022);
  float o=0.;for(int i=0;i<3;i++){float e=q.x-(-.45+fract(uT*.30+float(i)*.333)*1.05);o+=exp(-e*e*1500.)*1.5+.55*exp(-e*e*160.)*step(e,0.)+.16*exp(-e*e*40.);}o*=1.-fond;
  float prof=.22+.78*smoothstep(.75,.05,t);vec3 col=bois*(chaud*(bande*2.7+levre*1.7+.30+.16*sol)*prof*(1.-fond*.65)+vec3(.012,.17,1.)*o*2.5)+vec3(.003,.06,.36)*o*.16*(.3+fil);
  col=1.-exp(-col*1.9);
  float trou=max(smoothstep(l+aa,l-aa,abs(q.z))*step(abs(q.x),.4),smoothstep(.027+aa,.027-aa,r2))*step(0.,q.y)*(1.-fond);
  return mix(col,dehors,trou);}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y),p=(gl_FragCoord.xy-.5*uR)/uR.y*2.;vec3 c=vec3(0.);
  vec3 dehors=BLEU;
  if(uVer>.001||uSoir>.001){vec2 a=(s-uCadre.xy)/uCadre.zw,uv=vec2(a.x,1.-a.y);vec3 S=texture2D(uS,uv,uFlou).rgb,N=mix(texture2D(uN,uv,uFlou).rgb,texture2D(uNb,uv,uFlou).rgb,uBat),A=texture2D(uCa,uv).rgb,B=texture2D(uCb,uv).rgb;
    // La coupure, en deux temps : chaque colline passe à la même image, ville éteinte ; puis toute l'image passe à la nuit. Le ciel, presque pareil dans les deux, suit la colline du fond, les objets la plus proche : aucune lueur ne reste sur la crête.
    float eteint=(1.-uVil[0])*A.r+(1.-uVil[1])*A.g+(1.-uVil[2])*A.b+(1.-uVil[3])*B.r+(1.-uVil[4])*(B.g+B.b)+(1.-uVil[0])*max(0.,1.-A.r-A.g-A.b-B.r-B.g-B.b);S=mix(S,texture2D(uV,uv,uFlou).rgb,clamp(eteint,0.,1.));
    vec2 f=(a-uFv)*vec2(uCadre.z/uCadre.w,1.);float d=dot(f,f);N*=mix(uNuit,1.,exp(-d*60.))*(1.+uVac*exp(-d*30.));
    vec3 q=mix(N,S,uMai);q*=mix(1.,exp(-d/max(.0004,.5*pow(1.-uSerre,3.))),smoothstep(0.,.25,uSerre))*(1.-smoothstep(.72,1.,uSerre));dehors=mix(BLEU,q,uBleu);}
  // Par la fente, on devine déjà la véranda et ses lumières ; puis elle prend tout l'écran.
  c=dehors*uVer;if(uTun>.001&&uVer<.999)c=mix(tambour(p,dehors)*uTun,dehors,uVer);
  // La flamme, seule dans le noir.
  if(uFl.w>.001){vec2 h=(s-uFl.xy)/uFl.z;h.x+=.10*sin(uT*5.+h.y*2.)*smoothstep(.3,-1.2,h.y);float w=mix(.40,.05,smoothstep(.25,-1.25,h.y))*smoothstep(.62,.25,h.y),b=smoothstep(w+.10,w-.12,abs(h.x))*smoothstep(-1.35,-1.,h.y)*smoothstep(.62,.35,h.y);
    float l=length(h*vec2(1.,.8)+vec2(0.,.25));vec3 fe=mix(vec3(1.,.50,.14),vec3(1.,.90,.66),smoothstep(-1.1,.1,h.y)*smoothstep(w,0.,abs(h.x)))*b+vec3(1.,.52,.18)*(.36*exp(-l*1.3)+.17*exp(-l*.30)*uHalo);c=c+fe*uFl.w*(1.+uVac)*(1.-c*.6);}
  c+=(h1(s+fract(uT)*61.)+h1(s+fract(uT)*37.+7.)-1.)*.012;gl_FragColor=vec4(c,1.);}`, uniforms: {
    uS: { value: null }, uV: { value: null }, uN: { value: null }, uNb: { value: null }, uCa: { value: null }, uCb: { value: null }, uR: { value: new Vector2() }, uFv: { value: new Vector2(...(V.flamme as [number, number])) }, uCadre: { value: new Vector4(0, 0, 1, 1) }, uFl: { value: new Vector4(0, 0, 1, 0) }, uVil: { value: [1, 1, 1, 1, 1] },
    ...Object.fromEntries(['uBat', 'uT', 'uTun', 'uX', 'uPitch', 'uY', 'uLarge', 'uSoir', 'uBleu', 'uVer', 'uFlou', 'uMai', 'uNuit', 'uVac', 'uSerre', 'uHalo'].map((n) => [n, { value: 0 }])) } });
  const u = m.uniforms as Record<string, { value: any }>, sc = new Scene(), q = new Mesh(new PlaneGeometry(2, 2), m), cam = new OrthographicCamera(); q.frustumCulled = false; sc.add(q);
  let dpr = 1, k = 1, L = 1, H = 1;
  function taille() { L = innerWidth; H = toile.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5, 2200 / L); r.setPixelRatio(dpr); r.setSize(L, H, false); u.uR.value.set(toile.width, toile.height); }
  /** Cadre de la véranda : couvre l'écran, avance de z autour du tambour. Rend la flamme en px CSS. */
  function cadrer(z: number, px: number, py: number) {
    k = Math.max(L / V.ratio, H) * z; const w = k * V.ratio, x = (L - w) * V.garde - px, y = (H - k) * 0.55 - py; u.uCadre.value.set(x * dpr, y * dpr, w * dpr, k * dpr); return [x + V.flamme[0] * w, y + V.flamme[1] * k, (k / 1080) * V.taille]; }
  taille(); await r.compileAsync(sc, cam);
  let pret = false;
  async function charger() {
    if (pret) return; const tex = async (n: string, masque = false) => { const x = await fetch(`/voyage/${vue.toLowerCase()}-veranda-${n}`); if (!x.ok) throw new Error(`${n} : ${x.status}`); const b = await createImageBitmap(await x.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new Texture(b as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = !masque; t.minFilter = masque ? LinearFilter : LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; r.initTexture(t); b.close(); return t; };
    // Les masques sont doux et sans perte, une colline par couleur : on peut les lisser sans traverser la valeur d'une autre.
    const l = await Promise.all([tex('soir.avif'), tex('vallee.avif'), tex('nuit.avif'), tex('nuit-b.avif'), tex('collines-a.webp', true), tex('collines-b.webp', true)]); ['uS', 'uV', 'uN', 'uNb', 'uCa', 'uCb'].forEach((n, i) => { u[n].value = l[i]; }); pret = true;
  }
  return { u, taille, cadrer, charger, pret: () => pret, dpr: () => dpr, image: () => r.render(sc, cam), info: r.info };
}
