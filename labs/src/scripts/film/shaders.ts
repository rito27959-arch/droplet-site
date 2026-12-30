// Les passes de la séquence : la ville, le bois vu du dedans, la mise au point, le flou de mouvement, l'étalonnage.
import { AGX, HDR } from '../table/shaders';
const PLEIN = 'void main(){gl_Position=vec4(position.xy,.99999,1.);}';
const HAS = 'float hz(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}';
export { PLEIN };

/** Trois bandes par coup, au plus trois coups à la fois. uOn : origine (px), âge 0 à 1, force. */
export const ONDES = `uniform vec4 uOn[3];uniform vec2 uTa;float ondes(vec2 p){float M=0.;for(int i=0;i<3;i++){vec4 w=uOn[i];if(w.w<=0.||w.z>=1.)continue;float U=uTa.y/720.,r=length(uTa)*.86*(1.-pow(1.-w.z,1.9)),x=r-distance(p,w.xy),t=max(78.*U*w.w*pow(1.-w.z,.9),1.5),a=1.1;float b=smoothstep(-a,a,x)*smoothstep(-a,a,t-x);b=max(b,smoothstep(-a,a,x-t*1.4)*smoothstep(-a,a,t*1.95-x));b=max(b,smoothstep(-a,a,x-t*2.35)*smoothstep(-a,a,t*2.55-x));M=max(M,b*smoothstep(1.,.8,w.z));}return M;}`;
/** La ville de la véranda : seule la direction du regard compte. Chaque colline a son courant (uVil) et son front de message (uFr : place, force). */
export const VILLE_V = 'varying vec4 vP;uniform mat4 uCamInv,uVille;void main(){vec4 w=uCamInv*vec4(position.xy,1.,1.);vP=uVille*vec4(w.xyz/w.w,0.);gl_Position=vec4(position.xy,.99999,1.);}';
export const VILLE_F = /* glsl */ `
precision highp float;uniform sampler2D uFond,uFeux,uCol,uRel;uniform vec3 uVilleT;uniform float uAv,uAf,uLu,uVil[5],uT;uniform vec2 uFr[5];uniform vec3 uPhare;varying vec4 vP;
${HDR}${HAS}${ONDES}
float bande(float x,float l,float e){return smoothstep(-e,e,x)*exp(-max(x,0.)/l*2.6)*smoothstep(l*1.6,l,x);}
void main(){if(vP.w<=0.){gl_FragColor=vec4(.004,.004,.006,0.);return;}vec2 uv=vP.xy/vP.w*.5+.5;uv=clamp(1.-abs(mod(uv,2.)-1.),.002,.998);
  vec3 a=texture2D(uCol,vec2(min(uv.x*.5,.4990),uv.y)).rgb,b=texture2D(uCol,vec2(max(.5010,.5+uv.x*.5),uv.y)).rgb,rl=texture2D(uRel,uv).rgb;float p[5];p[0]=a.r;p[1]=a.g;p[2]=a.b;p[3]=b.r;p[4]=b.g;
  vec3 fo=hdr(texture2D(uFond,uv).rgb,uAv),fe=hdr(texture2D(uFeux,uv).rgb,uAf);float on=0.,bl=0.,e=max(.012,1.6*fwidth(rl.r));
  for(int i=0;i<5;i++){on+=p[i]*uVil[i];float x=uFr[i].x-rl.r;bl+=p[i]*(bande(x,.62,e)+.5*bande(x-.55,.30,e)+.25*bande(x-.86,.16,e))*uFr[i].y*smoothstep(.0,.28,rl.g);}
  on+=b.b*uVil[4];// Le ciel garde la lueur de la dernière crête.
  // Les lampes vivent : chaque quartier respire à son heure.
  vec2 k=floor(uv*vec2(90.,150.));float v=1.+.16*sin(uT*(.7+hz(k)*2.6)+hz(k+3.)*40.);
  // Le relief accroche le bleu ; les fenêtres le renvoient.
  float gr=clamp(dot(fo,vec3(.33))/max(dot(hdr(texture2D(uFond,uv,5.).rgb,uAv),vec3(.33)),.001),.35,1.9);
  vec3 c=fo*uVilleT+fe*uLu*on*v*(1.-.45*min(bl,1.))+bl*(vec3(.002,.055,.42)*(.22+.78*gr*gr)*.9+vec3(.03,.36,1.7)*min(dot(fe,vec3(.33))*2.2,2.));
  // Un phare suit la route de la colline ; le même tracé avance à l'écran du portable.
  if(uPhare.z>0.){vec2 e=(uv-uPhare.xy)*vec2(1.,1.6);float d=dot(e,e);c+=vec3(1.,.86,.6)*uPhare.z*(exp(-d*900000.)*9.+exp(-d*26000.)*.55+exp(-abs(e.y)*900.-max(-e.x,0.)*900.-max(e.x,0.)*46.)*.9);}
  // La grande vague, dans le ciel : trois bandes franches, nées du coup.
  float o=ondes(gl_FragCoord.xy)*b.b;c=mix(c,vec3(.012,.17,1.02),o*.92);
  gl_FragColor=vec4(c,0.);}`;

/** Un texte posé dans le décor : lettres blanches sur fond transparent. uOnde : la frappe les bouscule. */
export const TEXTE_V = 'varying vec2 vUv;varying vec4 vC;void main(){vUv=uv;vC=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=vC;}';
export const TEXTE_F = `precision highp float;uniform sampler2D uX;uniform vec3 uC;uniform float uO,uMont,uChoc,uEf;${ONDES}varying vec2 vUv;void main(){vec2 u=vUv;u.y+=uChoc*sin(u.x*9.-uChoc*30.)*.06;float a=texture2D(uX,u).a;// Il se lève ligne à ligne, de gauche à droite, comme éclairé.
  float l=smoothstep(0.,.35,uMont*1.45-vUv.x-(1.-vUv.y)*.1);float ef=vUv.x+.05*sin(vUv.y*7.),bo=uEf<0.?0.:smoothstep(.16,.0,abs(ef-uEf));a*=uO*l*smoothstep(uEf-.05,uEf,ef);float in_=ondes(gl_FragCoord.xy);vec3 co=mix(uC,vec3(.10,.55,2.4),bo);co=mix(co,dot(uC,vec3(.33))>.6?vec3(.012,.02,.06):vec3(1.45,1.34,1.18),in_);a=mix(a,min(1.,texture2D(uX,u).a),in_);gl_FragColor=vec4(co*a,a);}`;

/** Le bois. Rayons lancés dans le repère du tambour : cavité elliptique, fente et deux ouïes percées dans une paroi épaisse, lumière qui entre pour de vrai par ces trous. */
export const BOIS_F = /* glsl */ `
precision highp float;uniform sampler2D uW,uBois,uRelief;uniform highp sampler2D uZ;uniform float uPix;uniform mat4 uProjInv;uniform mat3 uRotL;uniform vec3 uO,uAmp,uAmpC,uLam,uLamC,uCielC;uniform vec2 uR,uNF;uniform vec3 uMsg;uniform vec4 uDeh;uniform float uFente,uActif,uMsgF,uT,uLoin,uChoc,uPoudre;
${HAS}
const float YI=.112,YO=.137,RZ=.150,LO=.545;
// Le contour réel de l'instrument : fente de 22 mm, ouïes de 34 mm de rayon. uFente l'écarte quand la caméra y passe.
float trou(vec2 p){float w=.011+uFente,r=.034+uFente*.75;p.x=abs(p.x);// L'angle entre l'ouïe et la fente est usé, donc rond.
  float a=max(p.x-.40,abs(p.y)-w),b=length(p-vec2(.40,0.))-r,k=.020,h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1.,0.)),f.x),mix(hz(i+vec2(0.,1.)),hz(i+vec2(1.,1.)),f.x),f.y);}
// Une lampe du dehors, vue à travers les trous : part visible, avec une pénombre qui grandit avec la distance.
float jour(vec3 q,vec3 l,float r){vec3 d=l-q;if(d.y<=.001)return 0.;float t=(YO-q.y)/d.y,t1=(YI-q.y)/d.y;float a=trou((q+d*t).xz),b=trou((q+d*max(t1,0.)).xz);float e=.0016+r*(YO-q.y);return smoothstep(e,-e,a)*smoothstep(e,-e,b);}
vec3 lumiere(vec3 q,vec3 n,vec3 rd,float gl){
  vec3 c=vec3(0.),d=uAmp-q;float l2=dot(d,d);vec3 L=d/sqrt(l2);float j=jour(q,uAmp,.050);c+=uAmpC*j*(max(dot(n,L),0.)+gl*pow(max(dot(reflect(rd,n),L),0.),22.)*1.2)/l2;
  d=uLam-q;l2=dot(d,d);L=d/sqrt(l2);c+=uLamC*jour(q,uLam,.055)*max(dot(n,L),0.)/l2;
  // Le ciel par la fente : une source en ligne, puis les deux ouïes.
  vec2 h=vec2(YI,0.)-q.yz;float r=length(h);h/=max(r,.001);float w=.011+uFente;c+=uCielC*max(dot(n.yz,h),0.)*h.x*w/(r+.012)*2.2*smoothstep(.50,.36,abs(q.x))*step(q.y,YI+.002);
  for(int i=0;i<2;i++){vec3 o=vec3(i==0?-.40:.40,YI,0.)-q;float o2=dot(o,o)+.0004;o/=sqrt(o2);c+=uCielC*max(dot(n,o),0.)*max(o.y,0.)*.0036/o2;}
  return c;}
// Le message : une lueur qui court dans l'axe, et un front fin qui suit les fibres.
vec3 message(vec3 q,vec3 n,float fil,float creux){if(uMsgF<=0.)return vec3(0.);vec3 d=uMsg-q;float l2=dot(d,d)+.0016;d/=sqrt(l2);float x=uMsg.x-q.x+.010*(fil-.5);
  float f=exp(-x*x*9000.)+.5*exp(-pow(x-.030,2.)*7000.)+.25*exp(-pow(x-.062,2.)*5200.)+.10*exp(-max(x,0.)*11.)*smoothstep(-.004,.03,x);
  return uMsgF*(vec3(.008,.115,.72)*(max(dot(n,d),0.)+.05)*.0075/l2+vec3(.03,.34,1.55)*f*(.25+1.3*fil*fil)*creux*.55);}
vec3 matiere(vec3 q,float th,vec3 n0,vec3 tx,vec3 tt,vec3 rd,float t,vec2 u){float g=clamp(log2(t*uPix/.00054/sqrt(max(abs(dot(rd,n0)),.06))),0.,6.);
  vec3 a=textureLod(uBois,u,g).rgb,r=textureLod(uRelief,u,max(g-.4,0.)).rgb;a=pow(a,vec3(2.2));vec2 p=(r.rg-.5)/.9;
  // De très près, le fil fin prend le relais de l'image.
  float pr=smoothstep(.30,.06,t),fi=n1(vec2(q.x*160.,u.y*2600.));a*=1.+pr*(fi-.5)*.7;p.y+=pr*(n1(vec2(q.x*170.+9.,u.y*2600.+.6))-fi)*.8;
  vec3 n=normalize(n0-tx*p.x*1.15-tt*p.y*1.15);float cr=r.b*2.;cr=mix(.45,1.,smoothstep(.2,1.,cr))*mix(1.,cr,.5);
  vec3 c=lumiere(q,n,rd,.10*r.b);// Rebonds : le bois rougit la lumière qu'il renvoie.
  vec3 am=(uAmpC*.0125+uLamC*.03+uCielC*.10)*vec3(1.,.62,.38)*(.35+.65*max(dot(n,normalize(vec3(-q.x*.2,-q.y+.05,-q.z))),0.));
  // Sous le bleu, le rouge du bois s'éteint : sinon tout vire au violet.
  vec3 me=message(q,n,clamp(r.b*1.1+(r.g-.5)*.8,0.,1.),cr)*(dot(a,vec3(.40,.45,.15))*2.6+.02);return a*cr*(c+am)*mix(vec3(1.),vec3(.16,.50,.95),clamp(me.b*11.,0.,1.))+me;}
vec3 levre(vec3 q,vec3 rd,vec3 ro){vec2 e=vec2(.0008,0.);vec2 g=normalize(vec2(trou(q.xz+e.xy)-trou(q.xz-e.xy),trou(q.xz+e.yx)-trou(q.xz-e.yx))+1e-5);vec3 n=normalize(vec3(-g.x,0.,-g.y));float k=smoothstep(YI,YO,q.y);
  float fi=n1(vec2(q.x*70.,q.y*900.))*.6+n1(vec2(q.x*190.,q.y*2100.))*.4;n=normalize(n+vec3(0.,(fi-.5)*.5+k*k*.8,0.));vec3 a=mix(vec3(.20,.075,.028),vec3(.50,.235,.095),fi);
  vec3 L=uAmp-q;float l2=dot(L,L);L/=sqrt(l2);vec3 M=uLam-q;float m2=dot(M,M);M/=sqrt(m2);
  return a*(uAmpC*max(dot(n,L),0.)/l2*mix(.35,1.,k)+uLamC*max(dot(n,M),0.)/m2*k+uCielC*(.12+.5*k)+uAmpC*.02)+uMsgF*dot(a,vec3(.4,.45,.15))*vec3(.008,.115,.80)*.0085*(.25+.75*max(dot(n,normalize(uMsg-q)),0.))/(dot(uMsg-q,uMsg-q)+.0016);}
float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
void main(){vec2 uv=gl_FragCoord.xy/uR;vec4 v=uProjInv*vec4(uv*2.-1.,1.,1.);vec3 cd=normalize(v.xyz/v.w),rd=normalize(uRotL*cd);float ck=-cd.z;
  vec4 W=texture2D(uW,uv);float zb=texture2D(uZ,uv).r,tw=(zb>.99998?400.:lin(zb))/ck;vec3 col=W.rgb;float dist=tw*ck;if(zb>.99998)dist=uLoin;
  if(uActif>.5){vec3 o=uO;float t=0.;bool dans=false,monte=rd.y>0.;int etat=0;// 0 : le décor ; 1 : dans l'épaisseur ; 2 : dans la cavité.
    vec2 el=vec2(o.y/YI,o.z/RZ);bool cav=dot(el,el)<1.&&abs(o.x)<LO&&o.y<YI;bool gor=!cav&&o.y>=YI-.004&&o.y<=YO&&trou(o.xz)<0.;
    bool cav0=cav;if(cav)etat=2;else if(gor)etat=1;else if(o.y>YO&&rd.y<0.){float a=(YO-o.y)/rd.y;vec3 p=o+rd*a;if(trou(p.xz)<0.&&(a<tw+.05||o.y<.6)){t=a;o=p;etat=1;}}
    float touche=0.;vec3 c2=vec3(0.);
    if(etat==1&&!monte){float b=(YI-o.y)/rd.y;vec3 p=o+rd*b;if(trou(p.xz)<0.){t+=b;o=p;etat=2;}else touche=b;}
    else if(etat==1&&monte){float b=(YO-o.y)/rd.y;vec3 p=o+rd*b;if(trou(p.xz)<0.)etat=0;else touche=b;}
    if(etat==2){// Paroi elliptique et fonds.
      vec3 s=vec3(0.,1./YI,1./RZ);vec2 O=o.yz*s.yz,D=rd.yz*s.yz;float A=dot(D,D),B=dot(O,D),C=dot(O,O)-1.,tt=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-6),bt=0.;vec3 cc=vec3(0.);
      // Les bouts sont arrondis, comme les laisse l'herminette.
      if(abs(o.x+rd.x*tt)>.4004){cc.x=rd.x>0.?.40:-.40;s.x=1./.155;vec3 Q=(o-cc)*s,E=rd*s;float a3=dot(E,E),b3=dot(Q,E),c3=dot(Q,Q)-1.;tt=(-b3+sqrt(max(b3*b3-a3*c3,0.)))/a3;bt=1.;}
      float ty=monte?(YI-.0015-o.y)/rd.y:-1.;vec3 pt=o+rd*ty;
      if(ty>0.&&ty<tt+.02&&trou(pt.xz)<0.){float b=(YO-pt.y)/rd.y;vec3 p=pt+rd*b;if(trou(p.xz)<0.)etat=0;else{o=pt;t+=ty;touche=b;}}
      else{vec3 q=o+rd*tt;vec3 n=normalize(-vec3(0.,q.y/(YI*YI),q.z/(RZ*RZ)));float th=atan(q.z/RZ,-q.y/YI);if(bt>.5)n=-normalize((q-cc)*s*s);float po=smoothstep(.35,.80,abs(n.x));col=vec3(0.);if(po<1.)col+=(1.-po)*matiere(q,th,n,vec3(1.,0.,0.),normalize(vec3(0.,-n.z,n.y)*-1.),rd,t+tt,vec2(q.x/1.1+.5,th/6.2831853));if(po>0.)col+=po*matiere(q,th,n,vec3(0.,0.,1.),vec3(0.,1.,0.),rd,t+tt,vec2(q.z*.9+.33,q.y*1.2+.4));t+=tt;dist=t*ck;}}
    // Par la fente, tant qu'on regarde le long du bois : la tôle, floue, que l'ampoule éclaire.
    if(cav0&&etat==0&&touche<=0.&&uDeh.w>0.){// Le ciel du soir, trop clair pour l'œil habitué au noir : il déborde.
    vec3 z=uDeh.rgb*(.80+.45*rd.y+.22*(n1(rd.xz*4.+3.)-.5))+vec3(1.,.55,.24)*.9*pow(max(dot(rd,normalize(uAmp-uO)),0.),7.);col=mix(col,z,uDeh.w);dist=mix(dist,2.,uDeh.w);}
    if(touche>0.){float a=0.,b=touche;for(int i=0;i<9;i++){float m=.5*(a+b);if(trou((o+rd*m).xz)<0.)a=m;else b=m;}t+=b;col=levre(o+rd*b,rd,uO);dist=t*ck;}
    // La poussière dans la lame de lumière : douze pas le long du rayon, tant qu'on est dans la cavité.
    if(uPoudre>0.){float T=min(etat==0?tw:t,.9),h=hz(gl_FragCoord.xy+fract(uT)*91.);vec3 s=vec3(0.);for(int i=0;i<12;i++){vec3 q=uO+rd*T*(float(i)+h)/12.;if(q.y<YI&&abs(q.x)<LO){vec3 d=uAmp-q;s+=uAmpC*jour(q,uAmp,.05)/dot(d,d)*(.55+.9*n1(q.xz*26.+vec2(uT*.13,q.y*31.)));if(uMsgF>0.){vec3 m=q-uMsg;s+=vec3(.012,.15,.85)*uMsgF*.0022/(dot(m,m)+.0010);}}}col+=s*T/12.*uPoudre;}}
  gl_FragColor=vec4(col,dist);}`;

/** Demi-définition : couleur, et rayon de flou signé (négatif : devant le point). uFlou : (point, ouverture, limite, échelle). */
export const COC = 'float coc(float d){if(d<0.)return 0.;return clamp((1./uFlou.x-1./max(d,.004))*uFlou.y,-uFlou.z,uFlou.z*.75)*uFlou.w;}';
export const DEMI_F = `precision highp float;uniform sampler2D uC;uniform vec2 uP;uniform vec4 uFlou;${COC}
void main(){vec2 u=gl_FragCoord.xy*uP;vec2 e=uP*.25;vec4 a=texture2D(uC,u+e*vec2(-1.,-1.)),b=texture2D(uC,u+e*vec2(1.,-1.)),c=texture2D(uC,u+e*vec2(-1.,1.)),d=texture2D(uC,u+e*vec2(1.,1.));
  // Une seule valeur brûlée ne doit pas clignoter : chaque point pèse moins s'il est plus vif.
  vec4 w=vec4(1./(1.+dot(a.rgb,vec3(.33))),1./(1.+dot(b.rgb,vec3(.33))),1./(1.+dot(c.rgb,vec3(.33))),1./(1.+dot(d.rgb,vec3(.33))));gl_FragColor=vec4((a.rgb*w.x+b.rgb*w.y+c.rgb*w.z+d.rgb*w.w)/dot(w,vec4(1.)),coc(a.a));}`;
/** Le disque de l'objectif : 56 prises en spirale. Un premier plan flou déborde sur ce qui est net derrière lui ; jamais l'inverse. */
export const DISQUE_F = `precision highp float;uniform sampler2D uC;uniform vec2 uP;uniform float uK;
void main(){vec2 u=gl_FragCoord.xy*uP;vec4 c=texture2D(uC,u);float pres=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;pres=max(pres,-texture2D(uC,u+vec2(cos(a),sin(a))*uP*uK*.55,4.).a);}pres=max(pres,-texture2D(uC,u,4.).a);
  float r=max(abs(c.a),pres);if(r<.6){gl_FragColor=vec4(c.rgb,0.);return;}
  vec3 s=vec3(0.);float n=0.,dev=0.,lod=max(0.,log2(r*.24));for(int i=0;i<56;i++){float k=(float(i)+.5)/56.,q=sqrt(k)*r,a=float(i)*2.399963;vec4 x=texture2D(uC,u+vec2(cos(a),sin(a))*q*uP,lod);float o=x.a<0.?-x.a:min(x.a,max(c.a,0.));if(x.a<0.&&c.a>=0.)o=-x.a;float w=smoothstep(q-1.5,q+1.,o)+.0001;w/=(3.14*max(o*o,1.));w*=1.+.35*k;s+=x.rgb*w;n+=w;dev+=(x.a<0.?1.:0.)*smoothstep(q-1.5,q+1.,-x.a);}
  gl_FragColor=vec4(s/n,max(smoothstep(.6,2.2,abs(c.a)),clamp(dev/56.*2.2,0.,1.)));}`;
export const VIF_F = `precision highp float;uniform sampler2D uC;uniform vec2 uP;uniform float uE;void main(){vec3 c=texture2D(uC,gl_FragCoord.xy*uP).rgb*uE;gl_FragColor=vec4(min(max(c-1.1,0.),vec3(14.)),1.);}`;

/** Le dernier passage : flou de mouvement d'après la vitesse réelle de chaque point, halo, vignettage, étalonnage, grain. */
export const FINAL_F = /* glsl */ `
precision highp float;uniform sampler2D uC,uD,uV;uniform mat4 uProjInv,uAvant;uniform mat3 uRotM;uniform vec3 uOeil;uniform vec2 uR;uniform vec4 uEtal,uFlou;uniform float uT,uGrain,uObt,uNoir,uAb;uniform sampler2D uPo;uniform mat3 uPoM;uniform vec4 uPoA;uniform vec2 uPoK;
${HAS}${AGX}${COC}
// Le halo : chaque niveau lu en croix, sinon la lampe se dessine en carré.
vec3 halo(vec2 u,float l){l=max(0.,l-2.+log2(uR.y/1500.));vec2 e=vec2(4.*exp2(l)*.6)/uR,f=vec2(e.x,-e.y);return (textureLod(uV,u,l).rgb*2.+textureLod(uV,u+e,l).rgb+textureLod(uV,u-e,l).rgb+textureLod(uV,u+f,l).rgb+textureLod(uV,u-f,l).rgb+(textureLod(uV,u+vec2(e.x*1.6,0.),l).rgb+textureLod(uV,u-vec2(e.x*1.6,0.),l).rgb+textureLod(uV,u+vec2(0.,e.y*1.6),l).rgb+textureLod(uV,u-vec2(0.,e.y*1.6),l).rgb)*.7)/8.8;}
vec3 lire(vec2 u){vec4 a=texture2D(uC,u),b=texture2D(uD,u);return mix(a.rgb,b.rgb,b.a);}
void main(){vec2 u=gl_FragCoord.xy/uR;vec4 v=uProjInv*vec4(u*2.-1.,1.,1.);vec3 cd=v.xyz/v.w;cd/=-cd.z;float d=abs(texture2D(uC,u).a);vec4 q=uAvant*vec4(uOeil+uRotM*cd*min(d,400.),1.);vec2 m=(u-(q.xy/max(q.w,.001)*.5+.5))*uObt;m*=.5*smoothstep(.003,.016,length(m*uR)/uR.y);// Rien sous une vitesse lente, puis un demi-temps de pose.if(q.w<=.001)m=vec2(0.);
  // Borné à 7 % de l'image : au-delà, on ne lit plus la direction.
  float l=length(m*uR)/uR.y;m*=min(1.,.07/max(l,1e-5));vec3 c;float px=length(m*uR);
  if(px<.7)c=lire(u);else{float h=hz(gl_FragCoord.xy+fract(uT)*53.)-.5,n=0.;c=vec3(0.);for(int i=0;i<13;i++){float k=(float(i)+h)/12.-.5;vec2 w=u+m*k;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;float d2=abs(texture2D(uC,w).a),g=d2<d*1.02+.02||i==6?1.:.35;c+=lire(w)*g;n+=g;}c/=n;}
  c=max(c,0.)*uEtal.x;c+=texture2D(uV,u,1.).rgb*.055+halo(u,3.)*.055+halo(u,5.)*.045;
  vec2 f=u-.5;c*=1.-uEtal.w*(f.x*f.x*1.1+f.y*f.y);vec3 o=agx(c);float y=(o.r+o.g+o.b)/3.;o+=(hz(gl_FragCoord.xy+fract(uT)*61.)+hz(gl_FragCoord.xy+fract(uT)*37.+7.)-1.)*2.2*uGrain*(.35+2.6*y*(1.-y));
  // L'image de la porte, déjà étalonnée : une rotation pure, donc exacte pour tous ses pixels. Sa photo n'y est pas encore éclairée.
  if(uPoK.x>0.){vec3 p=uPoM*(uRotM*cd);if(p.z>.05){vec2 w=uPoA.xy+p.xy/p.z*uPoA.zw,e=smoothstep(vec2(0.),vec2(.10),w)*smoothstep(vec2(1.),vec2(.90),w);float k=mix(e.x*step(-.4,w.y)*step(w.y,1.4),1.,uPoK.y)*uPoK.x;if(k>0.){vec3 s=vec3(0.);for(int i=0;i<7;i++)s+=texture2D(uPo,clamp(w+m*(float(i)/6.-.5),.001,.999)).rgb;o=mix(o,s/7.,k);}}}
  gl_FragColor=vec4(o*uNoir,1.);}`;

/** Une image de nuit posée sur la véranda : projetée depuis sa caméra, ou en panorama. */
export const NUIT = /* glsl */ `
uniform sampler2D uN0,uN1,uN2;uniform mat4 uM0,uM1,uM2;uniform vec3 uNk,uPan;uniform float uNp,uNv,uHb;uniform vec3 uGlP,uGlN,uGlC;
void poserN(inout vec3 c,inout float al,sampler2D t,vec2 z,float w,float a){vec2 b=smoothstep(vec2(0.),vec2(.05),z)*smoothstep(vec2(1.),vec2(.95),z);float k=b.x*b.y*w;if(k<=0.)return;vec4 x=texture2D(t,z);c=mix(c,hdr(x.rgb,a)*uNv,k);al=mix(al,x.a,k);}
void nuit(inout vec3 c,inout float al,float a){
  if(uNk.x>0.){if(uNp>.5){vec3 d=vM-uPan;float cap=atan(d.x,-d.z),si=atan(d.y,length(d.xz));poserN(c,al,uN0,vec2((cap+1.91986)/2.96706+.5,(si+.785398)/1.396263),uNk.x,a);}
    else{vec4 q=uM0*vec4(vM,1.);if(q.w>0.)poserN(c,al,uN0,q.xy/q.w*.5+.5,uNk.x,a);}}
  if(uNk.y>0.){vec4 q=uM1*vec4(vM,1.);if(q.w>0.)poserN(c,al,uN1,q.xy/q.w*.5+.5,uNk.y,a);}
  if(uNk.z>0.){vec4 q=uM2*vec4(vM,1.);if(q.w>0.)poserN(c,al,uN2,q.xy/q.w*.5+.5,uNk.z,a);}
  // L'écran allumé éclaire ce qui l'entoure, à la couleur du projet.
  if(dot(uGlC,uGlC)>0.){vec3 d=uGlP-vM;float l=dot(d,d)+.004;vec3 L=d/sqrt(l);vec3 m=c/(max(c.r,max(c.g,c.b))+.02);c+=(m*.7+.3)*.35*uGlC*(.25+.75*max(dot(normalize(vN),L),0.))*max(dot(uGlN,-L)*.8+.2,0.)*.012/l;}}`;
/** Un écran : la vraie capture, coins ronds, cadre noir du téléphone autour. uA, uB : deux images que l'on enchaîne. */
export const ECRAN_V = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const ECRAN_F = `precision highp float;varying vec2 u;uniform sampler2D uA,uB;uniform float uMel,uOn,uRa,uCo,uNet;uniform vec3 uK;
void main(){vec2 k=vec2(1.,uRa),q=abs(u-.5)*k-(k*.5-uCo);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uCo,w=max(fwidth(d),.0005),a=1.-smoothstep(-w,w,d);if(a<.01)discard;
  // Le nouvel écran arrive de bas en haut, comme un message.
  vec3 c=mix(texture2D(uA,u,uNet).rgb,texture2D(uB,u,uNet).rgb,smoothstep(0.,.12,uMel*1.12-u.y));c=pow(c,vec3(2.2));c=c*(1.+.55*c*c)*uK;gl_FragColor=vec4((c*uOn+vec3(.0008,.001,.0015))*a,a);}`;
/** Le projecteur : la lumière prend le grain du crépi. */
export const PROJ_F = `precision highp float;varying vec2 u;uniform sampler2D uA,uMur;uniform mat4 uM1;uniform float uOn,uT;varying vec3 vW;
void main(){vec4 q=uM1*vec4(vW,1.);vec2 z=q.xy/q.w*.5+.5;float r=dot(texture2D(uMur,z).rgb,vec3(.33))/max(dot(texture2D(uMur,z,4.5).rgb,vec3(.33)),.02);r=clamp(r*r*r,.25,1.8);
  vec2 e=min(u,1.-u)*vec2(1.,1.2);float b=smoothstep(.0,.035,min(e.x,e.y)),v=1.-1.1*dot(u-.5,u-.5);vec3 c=pow(texture2D(uA,u).rgb,vec3(2.2))*vec3(1.,.90,.74);gl_FragColor=vec4(c*r*b*v*uOn*(1.+.025*sin(uT*31.)+.02*sin(uT*17.)),0.);}`;
export const PROJ_V = 'varying vec2 u;varying vec3 vW;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
/** Les blocs de Drop : petites plaques de lumière, et leur reflet sur la table. aB : rang, hasard. */
export const BLOC_V = 'attribute vec2 aB;uniform vec3 uDe,uVe;uniform float uQ,uTable;varying float vA;varying vec2 u;void main(){float k=clamp((uQ*1.6-aB.x*.6),0.,1.);k=k*k*(3.-2.*k);vec3 c=mix(uDe,uVe,k);float h=sin(k*3.1416)*(.13+.05*aB.y);vec3 r=normalize(cross(uVe-uDe,vec3(0.,1.,0.)));c+=r*(aB.y-.5)*.10*sin(k*3.1416);vA=smoothstep(0.,.06,k)*smoothstep(1.,.94,k);u=uv-.5;vec4 m;if(uTable>.5){c.y=.9222;m=viewMatrix*vec4(c+vec3(position.x,0.,-position.y)*(.05+h*.45),1.);vA*=.35/(1.+h*14.);}else{c.y+=h;m=viewMatrix*vec4(c,1.);m.xyz+=position*.0125;}gl_Position=projectionMatrix*m;}';
export const BLOC_F = 'precision highp float;varying float vA;varying vec2 u;uniform float uTable;void main(){vec2 q=abs(u);float a=uTable>.5?smoothstep(.5,.0,length(u)):1.-smoothstep(.40,.44,max(q.x,q.y));gl_FragColor=vec4((uTable>.5?vec3(.05,.34,1.3):mix(vec3(.08,.42,1.9),vec3(.15,1.1,1.3),u.y+.5))*a*vA,0.);}';
