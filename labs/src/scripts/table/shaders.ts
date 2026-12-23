// La lumière vient des rendus de Blender : une image par source (ciel, porte,
// lampe), projetée depuis la caméra du rendu, puis dosée et étalonnée ici.
export const HDR = 'vec3 hdr(vec3 e,float a){vec3 q=pow(e,vec3(2.2));return a*q/max(vec3(1.)-q,vec3(.004));}';

export const PEINT_V = /* glsl */ `
uniform mat4 uProj,uRepos;uniform float uEnfle,uVib;uniform vec3 uFrappe;varying vec4 vP;varying vec3 vM,vN;
// uVib : la lèvre frappée vibre, l'image projetée reste collée au bois.
void main(){vec3 p=position+normal*uEnfle;vP=uProj*uRepos*vec4(p,1.);vec4 m=modelMatrix*vec4(p,1.);vec3 df=m.xyz-uFrappe;m.y+=uVib*(exp(-dot(df,df)*28.)+.18);vM=m.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*m;}`;

export const PEINT_F = /* glsl */ `
precision highp float;
uniform sampler2D uCiel,uPorte,uLampe,uLampeB,uAlpha,uFin,uSans,uEcranL;uniform vec4 uA,uZone;uniform vec3 uDose;uniform float uB,uFinOn,uSansOn,uOpaque,uEcrOn,uFris,uMob,uLeve;
uniform vec4 uZoneE;uniform vec3 uEcrC,uTelA,uTelB,uVerre,uR0a,uR0b,uR1a,uR1b;uniform vec2 uLeves;uniform vec3 uFlamme,uCapA,uCapB;uniform float uCapO;uniform vec3 uFrappe;uniform vec4 uMsg;
varying vec4 vP;varying vec3 vM,vN;
${HDR}
// Ombre douce d'une mailloche en vol : un segment entre le point et la flamme.
float ombre(vec3 p){vec3 u=uFlamme-p,v=uCapB-uCapA,w=p-uCapA;float a=dot(u,u),b=dot(u,v),c=dot(v,v),d=dot(u,w),e=dot(v,w),D=a*c-b*b;float s=clamp((b*e-c*d)/max(D,1e-6),0.,1.),t=clamp((a*e-b*d)/max(D,1e-6),0.,1.);
  s=clamp((b*t-d)/a,0.,1.);float r=length(w+v*t-u*s)*-1.;r=length(p+u*s-uCapA-v*t);float f=.006+.05*s;float g=.013+.006*t;return smoothstep(g+f,g-f*.55,r)*step(.012,s*length(u));}
float seg(vec3 p,vec3 a,vec3 b){vec3 u=b-a;return length(p-a-u*clamp(dot(p-a,u)/max(dot(u,u),1e-6),0.,1.));}
float lu(vec3 c){return dot(c,vec3(.3,.55,.15));}
void main(){
  vec2 uv=vP.xy/vP.w*.5+.5;
  // Le bissap frissonne quand on frappe.
  if(uFris>0.){float g=smoothstep(.07,.03,length(vM.xz-uVerre.xz))*step(uVerre.y+.004,vM.y);uv.x+=g*uFris*.0022*sin(vM.y*260.+uFris*42.);}
  vec3 ci=hdr(texture2D(uCiel,uv).rgb,uA.x),po=hdr(texture2D(uPorte,uv).rgb,uA.y),la=hdr(texture2D(uLampe,uv).rgb,uA.z),l0=la;
  if(uFinOn>.5){vec2 z=(uv-uZone.xy)/(uZone.zw-uZone.xy);vec2 b=smoothstep(vec2(0.),vec2(.06),z)*smoothstep(vec2(1.),vec2(.94),z);float k=b.x*b.y;if(k>0.)la=mix(la,hdr(texture2D(uFin,z).rgb,uA.z),k);}
  // La flamme bouge : deux rendus de la lampe, à deux places, et les ombres suivent.
  vec3 lb=hdr(texture2D(uLampeB,uv).rgb,uA.z);la=max(la*.4,la+(lb-l0)*uB);
  // Sous les mailloches levées, la table sans leur ombre ni leur silhouette.
  if(uSansOn>.5){float d0=seg(vM,uR0a,uR0b),d1=seg(vM,uR1a,uR1b);float s=mix(uLeves.y,uLeves.x,smoothstep(-.018,.018,d1-d0));if(s>0.)la=mix(la,hdr(texture2D(uSans,uv).rgb,uA.z),s);}
  float al=mix(texture2D(uAlpha,uv).r,1.,uOpaque);
  vec3 alb=(ci/max(uDose.x,.3)*2.+la*.4);alb=.25*alb/(max(alb.r,max(alb.g,alb.b))+.05);
  if(uMob>.5){vec3 L=uFlamme-vM;float n=.35+.65*max(0.,dot(normalize(vN),normalize(L)));la*=mix(1.,clamp(n*.30/(dot(L,L)+.08),.75,1.8),uLeve);}
  else if(uCapO>0.)la*=1.-.86*uCapO*ombre(vM);
  vec3 c=ci*uDose.x+po*uDose.y+la*uDose.z;
  // La lueur du téléphone, rendue à part : elle ne vacille pas avec la flamme.
  if(uEcrOn>0.){vec2 z=(uv-uZoneE.xy)/(uZoneE.zw-uZoneE.xy);vec2 b=smoothstep(vec2(0.),vec2(.05),z)*smoothstep(vec2(1.),vec2(.95),z);c+=min(hdr(texture2D(uEcranL,z).rgb,uA.w),vec3(.002))*uEcrC*uEcrOn*b.x*b.y;
    // Le halo bleu sur le bois : la passe garde la forme, celui-ci la rend visible ; la dalle elle-même n'en prend pas.
    float d=seg(vM,uTelA,uTelB)-.036;c+=alb*vec3(.10,.30,1.)*.30*uEcrOn*smoothstep(-.004,.006,d)*exp(-max(d,0.)*20.);}
  // Le message : trois anneaux fins. Ils accrochent les arêtes et passent au-dessus des creux.
  if(uMsg.y>0.){float d=length(vM-uFrappe),x=uMsg.x-d,f=uMsg.z;float o=exp(-x*x*f)+.5*exp(-pow(x-uMsg.w,2.)*f)+.25*exp(-pow(x-2.*uMsg.w,2.)*f)+
      .035*exp(-max(x,0.)*7.)*step(0.,x);
    float rel=lu(l0)/max(lu(hdr(texture2D(uLampe,uv,3.5).rgb,uA.z)),.002);rel=clamp(rel*rel,.06,1.9);
    float on=clamp(o*uMsg.y,0.,1.);c*=mix(vec3(1.),vec3(.30,.55,1.),on);c+=vec3(.0,.34,1.)*(dot(alb,vec3(.5,.35,.15))*.74+.016)*rel*o*uMsg.y*al;}
  gl_FragColor=vec4(c*mix(1.,al,uOpaque*0.),al);
}`;

export const CIEL_V = 'varying vec4 vP;uniform mat4 uCamInv,uVille;void main(){vec4 w=uCamInv*vec4(position.xy,1.,1.);vP=uVille*vec4(w.xyz/w.w,0.);gl_Position=vec4(position.xy,.99999,1.);}';
export const CIEL_F = /* glsl */ `
precision highp float;uniform sampler2D uFond,uHalo;uniform vec3 uTeinte,uVilleT;uniform vec4 uLueurs,uAv;uniform float uHalA,uBande;uniform vec2 uB1;varying vec4 vP;
${HDR}
void main(){vec2 p=vP.xy/vP.w;vec2 uv=p*.5+.5;uv.x=1.-abs(mod(uv.x,2.)-1.);vec3 h=hdr(texture2D(uHalo,uv).rgb,uHalA);
  vec3 c=hdr(texture2D(uFond,uv).rgb,uAv.x)*uVilleT+uTeinte*dot(h,uLueurs.xyz);gl_FragColor=vec4(c*uBande,0.);}`;

export const LUM_V = /* glsl */ `
attribute vec4 aC;attribute vec3 aQ;attribute vec2 aR;uniform mat4 uVilleInv,uCamVP;uniform float uK,uT,uCourant,uNiv,uEcl,uMont,uMontF;uniform vec2 uG;uniform vec4 uLueurs;varying vec3 vC;varying float vR;
void main(){int h=int(aC.w);float r=aR.x,so=aR.y;float l=h==0?uLueurs.x:h==1?uLueurs.y:h==2?uLueurs.z:uLueurs.w;
  // aQ.x : l'heure à laquelle ce quartier tombe ; aQ.y : hasard ; aQ.z : rang, du plus proche (0) au plus lointain (1).
  float on=smoothstep(aQ.x+.05,aQ.x-.02,1.-uCourant);on*=1.-.5*step(.0,1.-uCourant-aQ.x+.06)*step(1.-uCourant,aQ.x)*step(.5,fract(uT*17.+aQ.y*5.));
  on=max(on,step(aQ.z,uNiv));float g=step(uG.x,aQ.z)*step(aQ.z,uG.y)*uEcl;
  float vac=1.+.10*sin(uT*(.6+aQ.y*1.7)+aQ.y*40.)*step(.55,aQ.y);
  // L'onde remonte la vallée : même éteintes, les fenêtres prennent un instant le bleu du message.
  float b=exp(-pow((uMont-aQ.z)*11.,2.))*uMontF;float m=dot(aC.rgb,vec3(.33))/so*l;
  vC=aC.rgb/so*l*on*vac*(1.+1.2*g)*(1.-.6*b)+vec3(.03,.22,1.)*m*b*1.5;vR=r*(1.+.12*g);
  vec4 w=uVilleInv*vec4(position.xy,1.,1.);gl_Position=uCamVP*vec4(w.xyz/w.w,0.);gl_Position.z=gl_Position.w*.9999;
  gl_PointSize=2.*(vR+.7)*uK;if(on+b<.004)gl_Position=vec4(9.,9.,9.,1.);}`;
export const LUM_F = 'precision highp float;uniform float uK,uBande;varying vec3 vC;varying float vR;void main(){float d=length(gl_PointCoord-.5)*2.*(vR+.7);float a=1./uK;float k=smoothstep(vR+.5+a*.4,vR+.5-a-.25,d)*(1.+.22*pow(min(d/vR,1.),4.));gl_FragColor=vec4(vC*k*uBande,0.);}';

// L'écran du téléphone, dessiné par-dessus la dalle noire.
export const ECRAN_V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
export const ECRAN_F = 'precision highp float;varying vec2 vUv;uniform sampler2D uX;uniform float uOn;void main(){vec2 k=vec2(1.,2.22),q=abs(vUv-.5)*k-(k*.5-.02-.13);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.13,w=max(fwidth(d),.004);float a=(1.-smoothstep(-w,w,d))*uOn;vec3 c=pow(texture2D(uX,vUv).rgb,vec3(2.2));gl_FragColor=vec4(c*.30*a,a);}';

export const FLAMME_F = /* glsl */ `
precision highp float;varying vec2 q;uniform float uT,uF,uP;
float h(float n){return fract(sin(n)*43758.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
void main(){float y=q.y/max(uP,.05);float pli=(n1(uT*3.1+y*1.4)-.5)*.10*y+(n1(uT*7.3-y*2.6)-.5)*.07*y*y;float x=q.x-pli;
  float l=.235*pow(max(0.,sin(3.14159*pow(clamp(y*.93+.07,0.,1.),.62))),.9)*(1.-.25*y);float d=abs(x)/max(l,.001);float c=smoothstep(1.,.25,d)*step(0.,y)*step(y,1.);
  vec3 k=y<.12?mix(vec3(.05,.12,.6),vec3(.45,.2,.14),y/.12):y<.3?mix(vec3(.45,.2,.14),vec3(1.,.52,.16),(y-.12)/.18):y<.6?vec3(1.,.64,.27):mix(vec3(1.,.64,.27),vec3(1.,.36,.08),(y-.6)/.4);
  gl_FragColor=vec4(k*c*smoothstep(-.02,.30,y)*24.*uF,0.);}`;

export const POUSSIERE_V = 'attribute vec4 aP;uniform float uT,uK;uniform vec3 uFlamme;varying float vA;void main(){vec3 p=aP.xyz+vec3(sin(uT*.11+aP.w*30.),sin(uT*.07+aP.w*17.)*.7,cos(uT*.09+aP.w*23.))*.09;p.y+=mod(uT*.006+aP.w,1.)*.12;vec3 L=p-uFlamme;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;vA=.010/(dot(L,L)+.02)*(.4+.6*sin(uT*.8+aP.w*60.));gl_PointSize=(1.6+aP.w*2.6)*uK/-m.z;}';
export const POUSSIERE_F = 'varying float vA;uniform float uLa;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.62,.28)*smoothstep(.5,.1,d)*max(vA,0.)*uLa,0.);}';

/** L'étalonnage AgX de l'artiste. Attend `uniform vec4 uEtal` (exposition, puissance, saturation, vignettage). */
export const AGX = /* glsl */ `vec3 agx(vec3 x){
  mat3 M=mat3(.842479,.0423283,.0423757,.0784336,.878468,.0784336,.0792237,.0791661,.879142),Mi=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  x=max(M*x,vec3(1e-10));x=(clamp(log2(x),-12.47393,4.026069)+12.47393)/16.5;vec3 x2=x*x,x4=x2*x2;
  vec3 y=clamp(15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232,0.,1.);float l=dot(y,vec3(.2126,.7152,.0722));y=pow(y,vec3(uEtal.y));l=pow(l,uEtal.y);y=l+uEtal.z*(y-l);return clamp(Mi*y,0.,1.);}`;
export const FINAL_F = /* glsl */ `
precision highp float;uniform sampler2D uS,uTitre;uniform vec2 uR;uniform vec4 uEtal,uFl,uTi;uniform vec3 uFlC;uniform float uGrain,uT,uLettres,uChaud,uNoir,uTOn,uBan,uNuitT,uRal,uEteint;uniform vec2 uBa;uniform vec4 uCadre;varying vec2 v;
${AGX}
float hz(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec4 s=texture2D(uS,v);vec3 c=max(s.rgb,0.)*uEtal.x;
  // Halo de la flamme : les trois flous de l'étalonnage, écrits directement.
  float d=length((v-uFl.xy)*uR)/uFl.z;c+=uFlC*uEtal.x*uFl.w*(.10*exp(-d*d/50.)/157.+.075*exp(-d*d/968.)/3041.+.055*exp(-d*d/14450.)/45396.)*520.;
  vec2 f=(v-uCadre.xy)*uCadre.zw+.5;c*=1.-uEtal.w*(pow(f.x-.5,2.)*1.1+pow(f.y-.5,2.));
  // Derrière le titre, la ville baisse d'un tiers : les lettres gardent leurs contours.
  float by=1.-v.y;c*=1.-.32*uBan*(1.-.8*uNuitT)*(1.-s.a)*smoothstep(uBa.x-.07,uBa.x+.01,by)*smoothstep(uBa.y+.07,uBa.y-.01,by);
  vec3 o=agx(c);
  if(uTOn>.5){vec2 t=(vec2(v.x,1.-v.y)*uR-uTi.xy)/uTi.zw;if(t.x>0.&&t.y>0.&&t.x<1.&&t.y<1.){vec4 e=texture2D(uTitre,vec2(t.x,1.-t.y));float n=e.g/max(e.r,.01)*32.;float k=clamp((uLettres-n)*.55+.0,0.,1.);
    vec3 iv=vec3(.953,.933,.902),ch=mix(vec3(1.,.698,.42),iv,smoothstep(0.,.45,v.x));vec3 q=mix(iv,ch,uChaud);q=mix(vec3(1.,.55,.2),q,smoothstep(.0,1.,k));
    // Ville éteinte : seule la lampe éclaire les lettres. Chaque rythme en rallume deux.
    float ra=clamp(uRal-n,0.,1.);// Éteinte, une lettre garde son contour : elle se lit, et la ville se voit au travers.
    vec2 px=2.1/uTi.zw;float mi=1.;for(int i=0;i<8;i++){float a=float(i)*.7854;mi=min(mi,texture2D(uTitre,vec2(t.x,1.-t.y)+vec2(cos(a),sin(a))*px).r);}float tr=e.r*(1.-mi);
    float op=mix(1.,mix(mix(.95,max(uEteint,.82*tr),smoothstep(.10,.45,v.x)),1.,ra),uNuitT);o=mix(o,q,e.r*smoothstep(0.,.55,k)*op*(1.-s.a));}}
  float l=(o.r+o.g+o.b)/3.;o+=(hz(v*uR+fract(uT)*61.)+hz(v*uR+fract(uT)*37.+7.)-1.)*2.2*uGrain*(.35+2.6*l*(1.-l));
  gl_FragColor=vec4(o*uNoir,1.);}`;

// Les anneaux de la fin : un par coup entendu dans la vallée, tous dans un seul appel de dessin. aN : place dans le fond, âge (0 à 1), force.
export const ANNEAU_V = 'attribute vec4 aN;uniform mat4 uVilleInv,uCamVP;uniform float uK;varying float vA,vF,vP;void main(){vA=aN.z;vF=aN.w;vec4 w=uVilleInv*vec4(aN.xy,1.,1.);gl_Position=uCamVP*vec4(w.xyz/w.w,0.);gl_Position.z=gl_Position.w*.9999;gl_PointSize=2.*uK*mix(8.,70.,1.-pow(1.-vA,2.));vP=gl_PointSize;if(vF<=0.)gl_Position=vec4(9.,9.,9.,1.);}';
export const ANNEAU_F = 'precision highp float;varying float vA,vF,vP;void main(){float d=length(gl_PointCoord-.5)*2.;float l=max(.045,3./vP);float a=exp(-pow((d-.86)/l,2.))+.10*smoothstep(.9,.2,d);gl_FragColor=vec4(vec3(.02,.24,1.)*a*vF*pow(1.-vA,1.6)*smoothstep(1.,.96,d),0.);}';

// La ville de la fin, peinte par l'artiste : le lieu sans lampe, plus ce que chaque rythme ajoute (lampes, sol éclairé, brume).
// Chaque pixel attend le tour de sa colline. uCol : niveau (0 à 5 rythmes), rythme en cours, éclat ; une valeur par colline.
export const VALLEE_F = /* glsl */ `
precision highp float;uniform sampler2D uFond,uR0,uR1,uR2,uR3,uR4,uCollines;uniform vec4 uAv;uniform vec3 uVilleT,uCol[5];uniform float uAr,uForce,uMont,uMontF;varying vec4 vP;
${HDR}
void main(){vec2 uv=vP.xy/vP.w*.5+.5;uv.x=1.-abs(mod(uv.x,2.)-1.);
  vec3 a=texture2D(uCollines,vec2(min(uv.x*.5,.4985),uv.y)).rgb;float p[5];p[0]=a.r;p[1]=a.g;p[2]=a.b;p[3]=texture2D(uCollines,vec2(max(.5015,.5+uv.x*.5),uv.y)).r;p[4]=max(0.,1.-p[0]-p[1]-p[2]-p[3]);
  float l[5];float b=0.;for(int i=0;i<5;i++)l[i]=0.;
  for(int c=0;c<5;c++){vec3 q=uCol[c];for(int i=0;i<5;i++){float f=float(i);l[i]+=p[c]*clamp(q.x-f,0.,1.)*(1.+1.1*q.z*step(abs(q.y-f),.5));}
    b+=p[c]*exp(-pow((uMont*5.-float(c)-.5)*1.5,2.));}
  vec3 r0=hdr(texture2D(uR0,uv).rgb,uAr),r1=hdr(texture2D(uR1,uv).rgb,uAr),r2=hdr(texture2D(uR2,uv).rgb,uAr),r3=hdr(texture2D(uR3,uv).rgb,uAr),r4=hdr(texture2D(uR4,uv).rgb,uAr);
  // L'onde passe : les fenêtres encore éteintes prennent un instant le bleu du message.
  float t=dot(r0+r1+r2+r3+r4,vec3(.33));
  vec3 c=hdr(texture2D(uFond,uv).rgb,uAv.x)*uVilleT+uForce*(r0*l[0]+r1*l[1]+r2*l[2]+r3*l[3]+r4*l[4])*(1.-.5*b*uMontF)+vec3(.03,.24,1.)*t*b*uMontF*1.1;gl_FragColor=vec4(c,0.);}`;

// Le scintillement : les lampes sont déjà peintes, on n'ajoute que leur variation (en plus ou en moins). aF : colline, rythme, hasard.
export const FEUX_V = /* glsl */ `
attribute vec3 aF;uniform mat4 uVilleInv,uCamVP;uniform sampler2D uR0,uR1,uR2,uR3,uR4;uniform vec3 uCol[5];uniform float uAr,uForce,uT,uDpr;varying vec3 vC;
${HDR}
void main(){vec2 u=position.xy*.5+.5;float i=aF.y;vec3 k=i<.5?textureLod(uR0,u,0.).rgb:i<1.5?textureLod(uR1,u,0.).rgb:i<2.5?textureLod(uR2,u,0.).rgb:i<3.5?textureLod(uR3,u,0.).rgb:textureLod(uR4,u,0.).rgb;
  float l=clamp(uCol[int(aF.x+.5)].x-i,0.,1.);float s=sin(uT*(1.1+aF.z*2.7)+aF.z*60.)*.6+sin(uT*(3.1+aF.z*4.1)+aF.z*23.)*.4;
  vC=hdr(k,uAr)*uForce*l*s*.34;vec4 w=uVilleInv*vec4(position.xy,1.,1.);gl_Position=uCamVP*vec4(w.xyz/w.w,0.);gl_Position.z=gl_Position.w*.9999;gl_PointSize=2.*uDpr+1.;if(l<.01)gl_Position=vec4(9.,9.,9.,1.);}`;
export const FEUX_F = 'precision highp float;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.2,d),0.);}';
