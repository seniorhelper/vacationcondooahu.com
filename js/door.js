/* Open the door to Oahu: one full-screen shader. A shaded room, two louvered doors, the sea beyond.
   Everything is computed: the light on the floor is traced through the door slats, the curtain and the palm. */
(function () {
  "use strict";
  var hero = document.getElementById("hero"), cv = document.getElementById("door");
  if (!hero || !cv) { return; }
  var root = document.documentElement, still = window.DOOR_STILL || null;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches && !still;
  var range = document.getElementById("tod"), clock = document.getElementById("clock");
  var gl = null, U = {}, prog, W = 0, H = 0, ratio = 1, raf = 0, seen = true, t0 = 0, last = 0, clockT = 0;
  var START = 8.35, REST = 9.1, hour = START, want = REST, touched = false, open = 0, vel = 0, gust = 0, look = 0, lookW = 0, adapt = 0, slow = 0, frames = 0;

  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
"precision highp float;",
"uniform vec2 R,Off;uniform vec4 LA,LB;uniform float Up,K,T,Op,Gu,Wd,Ht,Cx,Lk,Ex,Ngt,Lamp,Q;",
"uniform vec3 S,Sc,Zen,Hor,Glo,Amb,Shal,Deep;uniform sampler2D Nz,Pm,Dh;",
"const float D=4.6;const float EY=1.52;const float SEA=-11.;const float RZ=6.7;",
"vec4 nz(vec2 p){return texture2D(Nz,p);}",
"float ign(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
"float sat(float x){return clamp(x,0.,1.);}",
"float band(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}",
/* fraction of light that passes between tilted slats, for a ray with vertical slope m */
"float louver(float v,float m,float b){float a=v/.098,dl=(m-.78)*.92;float lo=max(0.,-dl)+.07,hi=1.-max(0.,dl)-.07;",
" if(hi<=lo)return 0.;float f=fract(a);float g=smoothstep(lo-b,lo+b,f)*(1.-smoothstep(hi-b,hi+b,f));return mix(g,(hi-lo),smoothstep(.25,.7,b));}",
"float leafT(float h,float v,float m,float b){float bb=b*.098;",
" float c=band(h,.11,Wd-.10,bb)*(band(v,.24,1.02,bb)+band(v,1.16,Ht-.13,bb));return c*louver(v,m,b);}",
/* ray against one door leaf: returns (t, h, v, slope) */
"vec4 leafHit(vec3 o,vec3 d,float s){vec4 lf=s>0.?LB:LA;vec2 u=lf.xy,n=lf.zw;",
" vec2 e=vec2(s*Wd-o.x,D-o.z);float dn=dot(d.xz,n);if(abs(dn)<1e-4)dn=1e-4;float t=dot(e,n)/dn;",
" vec3 P=o+d*t;return vec4(t,dot(P.xz-vec2(s*Wd,D),u),P.y,d.y/dn);}",
"float notr(vec2 u){return 1.-(1.-smoothstep(.545,.565,u.y))*(1.-smoothstep(.055,.10,abs(u.x-.505-max(.55-u.y,0.)*.10)));}",
"float palmA(vec2 q,float w,float b){float sw=sin(T*.8+q.y*.35+w)*.10+sin(T*1.7+q.x*1.3)*.035;q.x+=sw*(1.+Gu)*(.4+abs(q.y)*.25);vec2 uv=q/vec2(7.6)+.5;",
" if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)return 0.;return texture2D(Pm,uv,b).a*(w>1.?notr(uv):1.);}",
"float edgeL(float y){return -Wd-.05+.26+(.16+.26*Gu)*sin(T*.9+y*1.1)*pow(sat(1.-y/Ht),1.3)*.6;}",
"float edgeR(float y){float k=pow(sat(1.-y/Ht),1.25);return Wd+.05-.34-k*(.10+.42*Gu+.10*sin(T*.72)+.05*sin(T*1.5+y*2.4));}",
"float sunVis(vec3 P,float full){",
" float v=1.;float k=(D-P.z)/S.z;vec3 q=P+S*k;",
" if(P.z<D){float b=k*.007+.004;v=band(q.x,-Wd,Wd,b)*band(q.y,-.2,Ht,b);if(v<.002)return 0.;",
"  float cu=max(1.-smoothstep(edgeL(q.y)-.05,edgeL(q.y)+.05,q.x),smoothstep(edgeR(q.y)-.05,edgeR(q.y)+.05,q.x));v*=1.-cu*.62;}",
" for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec4 l=leafHit(P,S,s);if(l.x>0.&&l.z<Ht){float b=l.x*.05+.05;float bb=b*.05;float in1=band(l.y,0.,Wd,bb);v*=mix(1.,leafT(l.y,l.z,l.w,b),in1);}}",
" if(P.z<RZ){float kr=(RZ-P.z)/S.z;vec3 r=P+S*kr;float b=kr*.007+.004;float rl=band(r.y,1.0,1.065,b);float pk=band(abs(fract(r.x/1.5+.5)-.5)*1.5,-1.,.022,b);rl=max(rl,pk*(1.-smoothstep(1.,1.03,r.y))*.9);v*=1.-rl;}",
" if(full>.5){float kp=(15.-P.z)/S.z;vec3 r=P+S*kp;v*=1.-.92*palmA(vec2(r.x-Wd*2.0-1.0,r.y-3.05),0.,2.2);v*=1.-.88*palmA(vec2(r.x+2.35,r.y-6.5),2.,2.2);}",
" return v;}",
"vec3 sky(vec3 d,float cl){",
" float y=max(d.y,0.);vec3 c=mix(Hor,Zen,1.-exp(-y*4.2));",
" vec3 sd=S;float g=max(dot(d,sd),0.);c+=Glo*(pow(g,7.)*.34+pow(g,60.)*.55)*(1.-Ngt*.75);",
" if(cl>.5){vec2 p=vec2(d.x/d.z,y/d.z);float n=nz(vec2(p.x*.55+T*.0011,p.y*1.5)).r*.56+nz(vec2(p.x*1.5+T*.0019,p.y*3.6+.3)).g*.28+nz(vec2(p.x*4.1+T*.0026,p.y*8.+.7)).b*.16;",
"  float cv=smoothstep(.50,.70,n+.13*exp(-pow((p.y-.10)/.075,2.))-.07);float und=nz(vec2(p.x*.55+T*.0011+.012,p.y*1.5+.05)).r;",
"  vec3 cc=mix(Hor*.80+Glo*.05,Sc*.30+Hor*.72,sat(.55+(n-und)*3.2));cc=mix(cc,vec3(.028,.04,.075),Ngt);c=mix(c,cc,cv*.86*smoothstep(-.01,.03,p.y));",
"  if(Ngt>.02){vec2 sp=d.xy/d.z*92.;vec2 id=floor(sp);vec4 r=vec4(ign(id+3.),ign(id+41.),ign(id+77.),ign(id+113.));vec2 of=fract(sp)-.5-(r.gb-.5)*.7;float st=smoothstep(.07+.09*r.a*r.a,.0,length(of))*step(.80,r.r)*(.35+.65*r.a);float tw=.75+.25*sin(T*(1.+r.g*3.)+r.b*40.);c+=vec3(.86,.93,1.)*st*tw*1.1*Ngt*(1.-cv)*smoothstep(.0,.10,y);",
"   float mg=dot(d,sd);c+=vec3(.9,.95,1.)*smoothstep(.99965,.99978,mg)*1.5*Ngt*(.86+.14*nz(d.xy*9.).r);}",
"  c+=Sc*smoothstep(.99955,.99985,g)*9.*(1.-Ngt);}",
" return c;}",
"vec3 outside(vec3 o,vec3 d){",
" vec3 c;float lum=dot(Sc,vec3(.33))*.8+.05;",
" if(d.y<-.0012){",
"  float t=(SEA-o.y)/d.y;vec2 q=o.xz+d.xz*t;float z=q.y;float far=sat(z/900.);",
"  float w=nz(q*.0042+vec2(T*.0016,0.)).r;float shore=33.+(w-.5)*9.+q.x*.12;float sw=sin(T*.42+w*5.)*1.5+sin(T*.23)*.8;",
"  float ph=z*.185+(nz(vec2(q.x*.0042+.3,z*.0016)).g-.5)*8.5+(nz(vec2(q.x*.021,z*.006)).a-.5)*1.5+T*.62;float s0=.5+.5*sin(ph);float cr=pow(s0,7.);float slope=cos(ph)*s0*s0;",
"  float inz=band(z,shore+3.,118.,11.);",
"  vec2 a=nz(q*.055+vec2(T*.021,T*.034)).rg+nz(q.yx*.021+vec2(-T*.012,T*.017)).ba-1.;vec2 a2=nz(q*.0066+vec2(T*.0051,T*.0083)).rg-.5;vec2 a3=nz(q*.21+vec2(-T*.05,T*.07)).gb-.5;",
"  float fd=1./(1.+t*.0052);vec3 n=normalize(vec3((a.x*.26+a3.x*.20)*fd+a2.x*.20,1.,(a.y*.40+a3.y*.24)*fd+a2.y*.30-slope*.34*inz));",
"  vec3 v=-d;float fr=.02+.98*pow(1.-sat(dot(n,v)),5.);fr=min(fr*.80,.46);vec3 r=reflect(d,n);r.y=abs(r.y)+.015;",
"  float dep=sat((z-shore)/210.);vec3 body=mix(Shal,Deep,pow(dep,.62));",
"  float reef=smoothstep(.50,.64,nz(q*.0105+.17).r*.7+nz(q*.031).g*.3);body*=1.-.42*reef*band(z,shore+13.,230.,16.);",
"  body*=.62+.72*sat(.5-n.z*1.5);body+=Shal*cr*.42*inz*(1.-reef*.3);",
"  c=mix(body,sky(normalize(r),0.)*.92,fr);",
"  vec3 hv=normalize(S+v);float sp=pow(max(dot(n,hv),0.),260.);float gl=smoothstep(.60,.92,nz(q*.16+vec2(T*.045,-T*.06)).r*.5+nz(q.yx*.33-vec2(T*.07,0.)).a*.5+sp*.35);",
"  c+=Sc*sp*(1.2+7.*gl);c+=Sc*gl*pow(max(dot(normalize(vec3(r.x,r.y,r.z)),S),0.),26.)*1.4;",
"  float ft=nz(q*vec2(.045,.075)+vec2(0.,T*.012)).r*.5+nz(q*vec2(.16,.24)).g*.5;float cc=fract((ph-1.5708)/6.2832);float set=smoothstep(.40,.54,nz(vec2(q.x*.0085+.2,z*.0021+.1)).b);float foam=(smoothstep(.885+.07*(ft-.5),.975,cc)+smoothstep(.085+.12*(ft-.4),.0,cc))*inz*set*smoothstep(.20,.46,ft+.10);",
"  float trail=smoothstep(.42,.02,cc)*smoothstep(.50,.62,ft)*inz*set*.55;",
"  c=mix(c,(Sc*.60+Hor*.42)*(.70+.6*ft),sat(foam+trail*.75)*.93*(.82+.18*ft*2.));",
"  float sd=z-shore-sw;float wet=1.-smoothstep(-5.,-.3,sd);float lace=band(sd+(ft-.5)*3.6,-.7,.7,.45);",
"  float sandn=nz(q*.3).r*.10;vec3 sand=vec3(.84,.70,.50)*(.94+sandn)*(Sc*.55+Hor*.42);sand=mix(sand*vec3(.66,.62,.60),sand,smoothstep(1.,7.,-sd));",
"  c=mix(sand,c,smoothstep(-1.,.55,sd+(ft-.5)*2.));c=mix(c,(Sc*.62+Hor*.42),lace*.85);",
"  c=mix(c,Hor*.94+Glo*.03,far*far*.62);",
"  c+=vec3(1.,.72,.38)*Ngt*0.;",
" }else c=sky(d,1.);",
/* the crater, far away over the water */
" vec2 m=vec2(d.x/d.z,d.y/d.z);vec2 uv=vec2((m.x-Lk*.02+.400+(Wd-1.12)*-.04)/.60,(m.y+.0062)/.150);",
" if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){vec4 e=texture2D(Dh,uv);float side=sat(.5-S.x*1.9);float lit=mix(e.g,e.r,side);float dw=max(S.y,0.);",
"  vec3 alb=mix(vec3(.205,.245,.095),vec3(.40,.285,.17),e.b);vec3 mc=alb*(Sc*(.10+.98*lit)*(.45+dw*1.2)+(Zen+Hor)*.30);",
"  float base=1.-smoothstep(.0,.34,uv.y);mc=mix(mc,Hor*.80+Glo*.05,.11+.20*base);",
"  mc=mix(mc,vec3(.012,.020,.035)+Zen*.4,Ngt*.75);float ln=step(.80,nz(floor(uv*vec2(190.,60.))/256.+.013).r)*step(uv.y,.175)*step(.09,uv.y);",
"  vec2 lf=fract(uv*vec2(190.,60.))-.5;mc+=vec3(1.,.70,.34)*ln*exp(-dot(lf,lf)*9.)*1.6*Ngt;c=mix(c,mc,e.a);}",
/* palms */
" for(int i=0;i<2;i++){float zz=15.;float k=(zz-o.z)/d.z;vec3 p=o+d*k;vec2 q=i==0?vec2(p.x-Wd*2.0-1.0,p.y-3.05):vec2(p.x+2.35,p.y-6.5);",
"  float sw=sin(T*.8+q.y*.35+float(i)*2.)*.10+sin(T*1.7+q.x*1.3)*.035;vec2 qq=q;qq.x+=sw*(1.+Gu)*(.4+abs(q.y)*.25);vec2 pu=qq/7.6+.5;",
"  if(pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.){vec4 e=texture2D(Pm,pu);if(i==1)e*=notr(pu);float a=e.a;vec3 al=e.rgb/max(a,.02);vec3 pc=al*(Sc*(.30+.34*max(S.z,0.))+(Zen+Hor)*.40)+al*vec3(1.,1.05,.2)*Sc*al.g*.55;pc=mix(vec3(dot(pc,vec3(.35,.5,.15))),pc,.80)*vec3(.80,.82,.80);pc*=1.-.72*Ngt;c=mix(c,pc,smoothstep(.12,.7,a));}}",
" return c;}",
"void main(){",
" vec2 uv=(gl_FragCoord.xy-R*.5)/R.y*2.*K-Off;vec3 o=vec3(Cx+Lk*.16,EY,0.);vec3 d=normalize(vec3(uv.x-Lk*.034,uv.y,1.));",
" float amb0=.55+.45*Op;",
/* nearest room surface */
" float tw=(D-o.z)/d.z;float t=tw;int id=0;float XL=-Wd-3.9,XR=Wd+2.3,CY=Ht+Up;",
" if(d.y<0.){float k=-o.y/d.y;if(k<t){t=k;id=1;}}else{float k=(CY-o.y)/max(d.y,1e-4);if(k<t){t=k;id=2;}}",
" if(d.x<0.){float k=(XL-o.x)/min(d.x,-1e-4);if(k<t){t=k;id=3;}}else{float k=(XR-o.x)/max(d.x,1e-4);if(k<t){t=k;id=4;}}",
" vec3 P=o+d*t;vec3 c=vec3(0.);float day=dot(Sc,vec3(.333));",
" vec3 glow=(Hor*.55+Zen*.35+Sc*.20)*(.10+.90*Op);",
" bool hole=id==0&&abs(P.x)<Wd&&P.y<Ht;",
" if(hole){",
"  vec3 od=d;bool lan=false;float tl=1e5;",
"  if(d.y<0.){tl=-o.y/d.y;if(o.z+d.z*tl<RZ+.12){lan=true;}}",
"  if(lan){vec3 q=o+d*tl;float sv=sunVis(q,1.);float gr=smoothstep(.0,.012,abs(fract(q.x/.6)-.5)*.6-.004)*smoothstep(.0,.014,abs(fract(q.z/.6)-.5)*.6-.004);",
"   float n=nz(q.xz*.33).r;c=vec3(.62,.55,.47)*(.86+.2*n)*(.72+.28*gr)*(Sc*sv*S.y*1.25+(Zen+Hor)*.34);}",
"  else c=outside(o,d)*.60;",
/* railing */
"  float kr=(RZ-o.z)/d.z;vec3 r=o+d*kr;if(kr<tl){float px=2.*K*kr/R.y;float bar=band(r.y,1.0,1.065,px*.6);float bt=band(r.y,.06,.10,px*.6);float pk=band(abs(fract(r.x/1.5+.5)-.5)*1.5,-1.,.022,px*.6)*band(r.y,.0,1.02,px);if(r.y<1.&&r.y>.1){float gz=nz(vec2(r.x*.12+r.y*.10,.4)).r;c=c*vec3(.93,.975,.965)+(Hor*.5+Zen*.3)*.045*smoothstep(.48,.62,gz);}",
"   float rl=max(max(bar,bt),pk*.92);float hl=smoothstep(1.02,1.06,r.y)*bar;vec3 rc=vec3(.50,.52,.53)*((Zen+Hor)*.22+Sc*.10)+Sc*hl*.42;c=mix(c,rc,rl);}",
/* door leaves */
"  float px=2.*K*tw/R.y/.098;",
"  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec4 l=leafHit(o,d,s);if(l.x>tw-.02&&l.y>0.&&l.y<Wd&&l.z<Ht&&l.z>0.){",
"   float tr=leafT(l.y,l.z,l.w,px*.75);float f=fract(l.z/.098);float slat=band(l.y,.11,Wd-.10,.004)*(band(l.z,.24,1.02,.004)+band(l.z,1.16,Ht-.13,.004));",
"   vec2 nn=s>0.?LB.zw:LA.zw;vec3 n=vec3(nn.x,0.,nn.y);float sn=dot(n,S);float grain=nz(vec2(l.y*2.2,l.z*.35)).g;",
"   vec3 pt=vec3(.80,.86,.83)*(.92+.12*grain);",
"   vec3 q=o+d*l.x;float shut=1.-Op;vec3 li=glow*(.10+.62*Op)+(Amb*.9+Sc*.012)*shut;",
"   float bev=mix(1.,.50+.85*pow(f,1.6),slat);li+=slat*pow(f,4.)*Sc*.30*shut;",
"   li+=Op*max(-sn,0.)*Sc*.55*sunVis(q-n*.03,1.);",
"   float e1=1.-smoothstep(.0,.014,abs(l.y-.11));float e2=1.-smoothstep(0.,.012,abs(l.z-1.02))+1.-smoothstep(0.,.012,abs(l.z-1.16));float gapc=smoothstep(Wd-.012,Wd,l.y);",
"   vec3 lc=pt*li*bev*(1.-.35*sat(e1+e2))*(1.-gapc*.7);",
"   if(l.y>Wd-.075&&l.y<Wd-.045&&l.z>1.05&&l.z<1.14&&s<0.)lc=vec3(.55,.42,.20)*(li*1.6+.02);",
"   c=mix(lc,c,tr);}}",
/* reveal edge of the wall thickness */
" }else if(id==1){",
"  float pw=.165;float col=floor(P.x/pw);float off=nz(vec2(col*.137,.31)).r*3.;float row=floor((P.z+off)/1.7);float idn=nz(vec2(col*.071+.03,row*.193+.02)).g;",
"  vec2 g=vec2(P.x*3.1+idn*7.,P.z*.23+idn);float gr=nz(g*.5).r*.55+nz(g*vec2(1.7,1.)).b*.45;",
"  vec3 wd=mix(vec3(.33,.175,.085),vec3(.60,.355,.185),sat(gr*.95+(idn-.5)*.55));",
"  float jx=abs(fract(P.x/pw)-.5)*pw,jz=abs(fract((P.z+off)/1.7)-.5)*1.7;float pxs=2.*K*t/R.y;float jn=smoothstep(pw*.5-.0035-pxs,pw*.5-.001,jx)+.8*smoothstep(.85-.004-pxs,.85-.001,jz);wd*=1.-.55*sat(jn);",
"  float sv=sunVis(P,1.);float win=exp(-(D-P.z)*.52)*(1./(1.+pow(max(abs(P.x)-Wd,0.),2.)*1.2));",
"  c=wd*(Amb*(.55+.5*win)+glow*win*.62+Sc*sv*(.50+S.y*1.35)*.86);",
/* polished floor mirrors the doorway */
"  vec2 bn=(nz(P.xz*vec2(1.1,.35)).rg-.5)*.030+(gr-.5)*.010;vec3 r=vec3(d.x+bn.x,-d.y+bn.y,d.z);float k=(D-P.z)/r.z;vec3 q=P+r*k;float b=.05+k*.055;",
"  float inn=band(q.x,-Wd,Wd,b)*band(q.y,-.3,Ht,b);float fr=.035+.65*pow(1.-sat(-d.y),5.);",
"  if(inn>.01){vec3 rr=normalize(r);vec3 oc=mix(sky(vec3(rr.x,max(rr.y,.02),rr.z),0.),Shal*.8,.18*smoothstep(1.4,.4,q.y));float cl=.16+.84*smoothstep(.05,.8,Op);",
"   c+=oc*inn*fr*cl*1.05;}",
" }else{",
"  vec3 n=id==0?vec3(0,0,-1):id==2?vec3(0,-1,0):id==3?vec3(1,0,0):vec3(-1,0,0);",
"  vec2 g=id==0?P.xy:id==2?P.xz:P.zy;float pl=nz(g*.42).r*.5+nz(g*1.9).g*.3+nz(g*6.1).b*.2;",
"  vec3 wall=id==2?vec3(.42,.66,.70):vec3(.40,.62,.64);wall*=.95+.10*pl;",
/* light bounced up from the bright floor */
"  float reach=min(Ht/max(S.y/S.z,.12),4.2);vec3 bp=vec3(-S.x/S.z*reach*.5,0.,D-reach*.45);vec3 bd=bp-P;float bl=dot(bd,bd);float bn=max(dot(n,normalize(bd)),0.)*.75+.25;",
"  float bounce=bn*reach*Wd/(bl+1.6)*(.16+.84*Op);",
"  c=wall*(Amb*(1.05-.18*sat(P.y/CY))+vec3(1.,.70,.46)*Sc*bounce*.19+glow*.05);",
"  if(id==0){",
"   float ex=max(abs(P.x)-Wd,P.y-Ht);float tr=1.-smoothstep(.0,.13,ex);vec3 tc=vec3(.74,.80,.78);float ed=smoothstep(.0,.012,ex)*(1.-.45*(smoothstep(.10,.13,ex)-smoothstep(.13,.16,ex)));",
"   c=mix(c,tc*(Amb*1.15+glow*.13+vec3(1.,.70,.46)*Sc*bounce*.20),tr);c*=mix(.72,1.,ed);c+=glow*.30*(1.-smoothstep(0.,.018,ex));",
"   float sk=1.-smoothstep(.13,.135,P.y);c=mix(c,tc*(Amb+glow*.10+Sc*bounce*.10),sk*step(.13,ex));",
/* curtain rod */
"   float rod=band(P.y,Ht+.205,Ht+.235,.004)*band(P.x,-Wd-.35,Wd+.35,.004);c=mix(c,vec3(.34,.24,.13)*(Amb*2.+glow*.3+.01),rod);",
"  }",
"  if(id==2){float bx=abs(fract(P.x/.24)-.5)*.24;float pxs=2.*K*t/R.y;c*=1.-.36*smoothstep(.11-pxs,.119,bx);c*=.84+.20*nz(vec2(floor(P.x/.24)*.13,P.z*.12)).r;}",
"  if(id==3){float sh=.6+.4*sat((D-P.z)*.6);c*=sh;}",
"  c*=.72+.28*smoothstep(0.,.5,CY-P.y);",
" }",
/* night lamp from the right, behind us */
" {vec3 lp=vec3(XR-.7,1.35,2.5);vec3 ld=lp-P;float a=1./(1.+dot(ld,ld)*.55);if(!hole)c+=vec3(1.,.55,.22)*(id==1?vec3(.26,.20,.13):vec3(.52,.60,.58))*a*Lamp*.62;}",
/* sheer curtain, just inside the opening */
" {float k=(D-.17-o.z)/d.z;if(k<t+.4){vec3 q=o+d*k;float y=q.y;if(y>.03&&y<Ht+.20){",
"  float l=edgeL(y),r=edgeR(y);float outer=Wd+.30+.012*sin(q.y*3.+T*.5);float px=2.*K*k/R.y+.004;",
"  float mL=band(q.x,-outer,l,px),mR=band(q.x,r,outer,px);float m=max(mL,mR);if(m>.001){",
"   float u=mL>mR?(q.x+outer)/(l+outer):(outer-q.x)/(outer-r);float bil=pow(sat(1.-y/Ht),1.2);",
"   float ph=u*(mL>mR?25.:33.)+sin(y*1.7+T*.8)*.55*bil+sin(y*.7)*.5;float f=.5+.5*sin(ph);float f2=.5+.5*sin(ph*2.3+1.+y*.6);float fold=f*.72+f2*.28;",
"   float weave=.96+.04*sin(q.x*900.)*0.;float dens=mix(.50,.93,pow(1.-fold,1.3))+.10*smoothstep(.93,1.,u);",
"   bool ov=abs(q.x)<Wd&&y<Ht;float sv=ov?sunVis(vec3(q.xy,D-.01),1.):0.;",
"   vec3 cc=vec3(.94,.95,.92)*(Amb*.9+glow*(ov?.40:.12)*(.28+.85*fold)+Sc*sv*(.20+.62*fold)*max(S.z,.2));cc+=vec3(1.,.55,.22)*Lamp*.020;",
"   float hem=1.-smoothstep(.0,.012,abs(y-.10));cc*=1.-.18*hem;c=mix(c,cc,m*sat(ov?dens*.90:.80+dens*.22));}}}}",
/* light hanging in the air */
" if(Q>.01){float js=ign(gl_FragCoord.xy);float acc=0.;for(int i=0;i<12;i++){float k=(float(i)+js)/12.;float tt=min(t,tw)*(.22+.78*k);acc+=sunVis(o+d*tt,0.);}",
"  float ph=.35+.65*pow(max(dot(d,S),0.),5.);c+=Sc*acc/12.*ph*.098*Q;}",
/* the doorway blooms while the eye adjusts */
" {vec2 e=vec2(max(abs((o+d*tw).x)-Wd,0.),max(max((o+d*tw).y-Ht,-(o+d*tw).y),0.));float g=exp(-length(e)*1.9);c+=(Hor*.6+Sc*.35)*g*(hole?.008:.040)*(.12+.88*Op)*(1.+Ex*.9);}",
" c*=1.+Ex;",
" c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(sat3(c),vec3(.4545));float lm=dot(c,vec3(.3,.59,.11));c=mix(vec3(lm),c,1.24);c=mix(c,c*c*(3.-2.*c),.30);",
" vec2 vg=gl_FragCoord.xy/R-.5;c*=1.-dot(vg,vg)*.30;c+=(ign(gl_FragCoord.xy+17.)-.5)*.010;",
" gl_FragColor=vec4(c,1.);}"
  ].join("\n").replace("float sat(float x)", "vec3 sat3(vec3 x){return clamp(x,0.,1.);}\nfloat sat(float x)");

  /* ---- textures made in the browser ---- */
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function noiseTex() {
    var n = 256, out = new Uint8Array(n * n * 4), r = rnd(9137);
    for (var ch = 0; ch < 4; ch++) {
      var acc = new Float32Array(n * n), amp = 1, tot = 0;
      for (var g = 16; g <= 128; g *= 2) {
        var lat = new Float32Array(g * g); for (var i = 0; i < lat.length; i++) { lat[i] = r(); }
        for (var y = 0; y < n; y++) {
          var fy = y * g / n, y0 = fy | 0, ty = fy - y0; ty = ty * ty * (3 - 2 * ty); var y1 = (y0 + 1) % g;
          for (var x = 0; x < n; x++) {
            var fx = x * g / n, x0 = fx | 0, tx = fx - x0; tx = tx * tx * (3 - 2 * tx); var x1 = (x0 + 1) % g;
            var a = lat[y0 * g + x0], b = lat[y0 * g + x1], c = lat[y1 * g + x0], d = lat[y1 * g + x1];
            acc[y * n + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
          }
        }
        tot += amp; amp *= 0.55;
      }
      for (i = 0; i < acc.length; i++) { out[i * 4 + ch] = Math.max(0, Math.min(255, ((acc[i] / tot - 0.5) * 1.45 + 0.5) * 255)); }
    }
    return { d: out, n: n };
  }
  function palmTex(n) {
    var c = document.createElement("canvas"); c.width = c.height = n; var g = c.getContext("2d"), r = rnd(4242), k = n / 1024;
    g.scale(k, k); g.lineCap = "round";
    var cx = 500, cy = 415;
    /* trunk */
    var tr = g.createLinearGradient(480, 0, 540, 0); tr.addColorStop(0, "#4b3a28"); tr.addColorStop(0.55, "#a08a6a"); tr.addColorStop(1, "#5a4631");
    g.fillStyle = tr; g.beginPath(); g.moveTo(cx - 13, cy); g.bezierCurveTo(cx - 8, 640, cx + 26, 820, cx + 40, 1024); g.lineTo(cx + 80, 1024); g.bezierCurveTo(cx + 62, 820, cx + 24, 640, cx + 15, cy); g.fill();
    g.strokeStyle = "rgba(40,28,18,.45)"; g.lineWidth = 3;
    for (var y = cy + 20; y < 1024; y += 17) { var q = (y - cy) / 610, xo = cx - 11 + q * q * 50; g.beginPath(); g.moveTo(xo - 2, y); g.quadraticCurveTo(xo + 16, y + 7, xo + 30 + q * 10, y - 2); g.stroke(); }
    function frond(a, len, droop, light) {
      var ca = Math.cos(a), sa = Math.sin(a), pts = [], N = 58, x = cx, y0 = cy, dx = ca, dy = -sa;
      for (var i = 0; i <= N; i++) { pts.push([x, y0, dx, dy]); var st = len / N; x += dx * st; y0 += dy * st; dy += droop / N * (0.5 + 1.4 * i / N); var m = Math.hypot(dx, dy); dx /= m; dy /= m; }
      var h = 78 + r() * 22;
      for (i = 3; i <= N; i++) {
        var p = pts[i], u = i / N, L = 118 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.13 + u * 0.83)), 0.75) * (0.86 + r() * 0.24);
        for (var s = -1; s <= 1; s += 2) {
          if (r() < 0.05) { continue; }
          var bx = -p[3] * s, by = p[2] * s, fw = 0.55 + u * 0.85, ex = bx + p[2] * fw, ey = by + p[3] * fw + 0.34 + r() * 0.22, mm = Math.hypot(ex, ey); ex = ex / mm * L; ey = ey / mm * L;
          var li = light * (0.72 + r() * 0.5) * (s * ca > 0 ? 1 : 0.82);
          g.fillStyle = "hsl(" + (h + 8 + r() * 12) + "," + (40 + r() * 16) + "%," + (li * 25) + "%)";
          var wx = -ey / L * 4.6, wy = ex / L * 4.6, qx = p[0] + ex * 0.45, qy = p[1] + ey * 0.36;
          g.beginPath(); g.moveTo(p[0] - wx * 0.4, p[1] - wy * 0.4); g.quadraticCurveTo(qx - wx, qy - wy, p[0] + ex, p[1] + ey + L * 0.10); g.quadraticCurveTo(qx + wx, qy + wy, p[0] + wx * 0.4, p[1] + wy * 0.4); g.fill();
        }
      }
      g.strokeStyle = "hsl(74,38%," + (light * 27) + "%)"; for (i = 1; i <= N; i++) { g.lineWidth = 8 * (1 - i / N) + 1.6; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
    }
    var A = [[-0.75, 300, .7, .5], [3.95, 300, .7, .5], [-0.12, 440, 1.3, .7], [3.28, 450, 1.2, .7], [0.34, 470, 1.55, .95], [2.72, 480, 1.6, .95], [0.86, 430, 1.75, 1.15], [2.2, 440, 1.8, 1.15], [1.5, 370, 1.5, 1.3]];
    A.forEach(function (f) { frond(f[0] + (r() - 0.5) * 0.12, f[1], f[2], f[3]); });
    [[-20, 14], [10, 22], [26, 6], [-2, 30]].forEach(function (o) { var q = g.createRadialGradient(cx + o[0] - 6, cy + o[1] - 8, 2, cx + o[0], cy + o[1], 19); q.addColorStop(0, "#b59a4e"); q.addColorStop(1, "#4a3a1c"); g.fillStyle = q; g.beginPath(); g.ellipse(cx + o[0], cy + o[1], 15, 18, 0, 0, 7); g.fill(); });
    return c;
  }
  function crater(noise) {
    /* Lēʻahi from the Waikīkī side: a long rim on the left climbing to the seaward summit, then the drop to the point. */
    var w = 1024, h = 256, K = [[0, .10], [.03, .15], [.07, .30], [.12, .43], [.17, .505], [.22, .53], [.28, .50], [.34, .515], [.40, .485], [.45, .50], [.50, .56], [.545, .645], [.565, .665], [.60, .80], [.625, .865], [.645, .955], [.662, .95], [.678, .875], [.70, .80], [.73, .625], [.775, .47], [.82, .30], [.865, .20], [.91, .145], [.96, .115], [1, .06]];
    var N = noise.d, n = noise.n, out = new Uint8Array(w * h * 4), top = new Float32Array(w);
    function s(x, y, c) { x = ((x % n) + n) % n; y = ((y % n) + n) % n; var a = x | 0, b = y | 0, fx = x - a, fy = y - b, a1 = (a + 1) % n, b1 = (b + 1) % n; return ((N[(b * n + a) * 4 + c] * (1 - fx) + N[(b * n + a1) * 4 + c] * fx) * (1 - fy) + (N[(b1 * n + a) * 4 + c] * (1 - fx) + N[(b1 * n + a1) * 4 + c] * fx) * fy) / 255; }
    for (var x = 0; x < w; x++) { var u = x / (w - 1), i = 0; while (i < K.length - 2 && u > K[i + 1][0]) { i++; } var f = (u - K[i][0]) / (K[i + 1][0] - K[i][0]); f = f * f * (3 - 2 * f) * .2 + f * .8; top[x] = K[i][1] + (K[i + 1][1] - K[i][1]) * f + (s(x * .22, 9, 0) - .5) * .06 + (s(x * .8, 40, 1) - .5) * .034; }
    function rg(x, y, c) { return 1 - Math.abs(2 * s(x, y, c) - 1); }
    function ht(x, v) { var t = top[Math.max(0, Math.min(w - 1, x | 0))], q = Math.max(0, Math.min(1, v / t)), fan = (x - 655) * (1 - q) * .22, wob = (s(x * .3, v * 60, 3) - .5) * 26, X = x - fan + wob; return Math.pow(rg(X * .30, v * 9 + 3, 0), 1.6) * .95 + Math.pow(rg(X * .74 + 50, v * 22, 1), 1.3) * .36 + s(X * 1.9, v * 120, 2) * .16; }
    for (var y = 0; y < h; y++) {
      var v = y / (h - 1);
      for (x = 0; x < w; x++) {
        var o = (y * w + x) * 4, t2 = top[x], a = Math.max(0, Math.min(1, (t2 - v) * h * .8 + .5));
        var gx = ht(x + 2.5, v) - ht(x - 2.5, v), slope = ((top[Math.min(w - 1, x + 9)] - top[Math.max(0, x - 9)]) * 3.2), q2 = v / t2;
        var trees = v < .135 + s(x * 1.5, 77, 2) * .075;
        var l = .50 + gx * 2.5 + slope * .9 * q2, rr = .50 - gx * 2.5 - slope * .9 * q2;
        var br = Math.max(0, Math.min(1, .20 + q2 * .45 + (s(x * .5, v * 90, 3) - .5) * 1.7));
        if (trees) { var tn = s(x * 3, v * 300, 1); l = rr = .16 + tn * .34; br = .05; if (s(Math.floor(x / 5) * 5.3, 3, 0) > .66 && x > 500 && v > .055 && v < .10 + s(Math.floor(x / 5) * 9.1, 55, 1) * .075) { l = rr = .95; br = .8; } }
        out[o] = Math.max(0, Math.min(255, l * 200)); out[o + 1] = Math.max(0, Math.min(255, rr * 200)); out[o + 2] = br * 255; out[o + 3] = a * 255;
      }
    }
    return { d: out, w: w, h: h };
  }

  /* ---- light through the day ---- */
  /* hour, sun, zenith, horizon, glow, room, shallow, deep, night, lamp */
  var DAY = [
    [6.7, [.05, .035, .03], [.055, .085, .20], [.62, .34, .27], [.95, .42, .18], [.030, .036, .052], [.10, .24, .27], [.035, .085, .14], .22, .55],
    [7.2, [1.25, .62, .28], [.14, .25, .47], [1.0, .62, .40], [1.5, .72, .28], [.040, .050, .062], [.16, .46, .46], [.04, .15, .23], 0, .16],
    [8.0, [1.9, 1.35, .82], [.13, .33, .66], [.86, .82, .74], [1.1, .78, .42], [.046, .064, .074], [.12, .66, .62], [.018, .20, .33], 0, 0],
    [9.2, [2.1, 1.80, 1.36], [.085, .30, .70], [.62, .80, .92], [.6, .56, .44], [.050, .072, .080], [.09, .76, .71], [.010, .215, .38], 0, 0],
    [12.5, [2.25, 2.12, 1.86], [.055, .25, .68], [.52, .76, .95], [.35, .36, .34], [.054, .078, .086], [.08, .82, .76], [.008, .23, .42], 0, 0],
    [15.6, [2.15, 1.80, 1.30], [.075, .27, .65], [.66, .78, .86], [.7, .55, .36], [.052, .070, .076], [.09, .74, .68], [.010, .21, .37], 0, 0],
    [17.2, [1.95, 1.02, .42], [.14, .22, .50], [1.05, .64, .36], [1.7, .75, .25], [.048, .052, .060], [.20, .50, .47], [.04, .15, .26], 0, .05],
    [17.95, [1.1, .36, .14], [.13, .13, .36], [1.05, .40, .27], [1.7, .48, .18], [.036, .036, .054], [.26, .28, .33], [.06, .10, .20], 0, .45],
    [18.5, [.02, .01, .02], [.05, .065, .22], [.46, .20, .28], [.65, .20, .14], [.022, .026, .046], [.10, .15, .24], [.03, .055, .13], .45, .85],
    [19.2, [.16, .20, .27], [.010, .020, .060], [.045, .062, .12], [.05, .06, .09], [.014, .020, .034], [.022, .062, .092], [.007, .018, .042], .95, 1],
    [20.5, [.22, .27, .36], [.006, .014, .045], [.032, .050, .100], [.05, .06, .09], [.013, .019, .033], [.020, .062, .092], [.006, .017, .040], 1, 1]
  ];
  function mix(a, b, f) { return a.length ? a.map(function (v, i) { return v + (b[i] - v) * f; }) : a + (b - a) * f; }
  function at(h) { var i = 0; while (i < DAY.length - 2 && h > DAY[i + 1][0]) { i++; } var a = DAY[i], b = DAY[i + 1], f = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return a.map(function (v, k) { return mix(v, b[k], f); }); }
  function sun(h) {
    if (h > 18.5) { var m = (h - 18.5) / 2, el = (8.2 + m * 2.2) * Math.PI / 180, az = (9.5 - m * 2) * Math.PI / 180; return [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; }
    var f = (h - 7.05) / 10.9, e = Math.sin(Math.PI * Math.max(-.03, Math.min(1.03, f))) * 45 * Math.PI / 180, a = (-17 + 55 * Math.pow(Math.max(0, f), .8)) * Math.PI / 180; e = Math.max(e, -.03);
    return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  }
  function label(h) { var m = Math.round(h * 12) * 5, hh = Math.floor(m / 60), mm = m % 60, p = hh >= 12 ? "pm" : "am"; hh = hh % 12 || 12; return hh + ":" + (mm < 10 ? "0" : "") + mm + " " + p; }

  /* ---- GL plumbing ---- */
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  function tex(unit, img, w, h, rep) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    if (img.getContext) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var wr = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
  }
  function fail() { root.classList.add("no-gl"); cv.style.display = "none"; gl = null; }
  function start() {
    var opt = { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: !!still };
    try { gl = cv.getContext("webgl", opt); } catch (e) { gl = null; }
    if (!gl) { fail(); return false; }
    var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || !hp.precision) { fail(); return false; }
    prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); var f = shader(gl.FRAGMENT_SHADER, FS); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (window.DOOR_STILL) { console.error(gl.getShaderInfoLog(f)); } fail(); return false; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    "Up R Off LA LB K T Op Gu Wd Ht Cx Lk Ex Ngt Lamp Q S Sc Zen Hor Glo Amb Shal Deep Nz Pm Dh".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var nt = noiseTex(), cr = crater(nt); tex(0, nt.d, nt.n, nt.n, true); tex(1, palmTex(1024)); tex(2, cr.d, cr.w, cr.h);
    gl.uniform1i(U.Nz, 0); gl.uniform1i(U.Pm, 1); gl.uniform1i(U.Dh, 2);
    size(); return true;
  }
  function size() {
    if (!gl) { return; }
    var b = hero.getBoundingClientRect(), dpr = still ? (still.dpr || 1) : Math.min(window.devicePixelRatio || 1, 1.75) * ratio;
    /* very large screens do not need every pixel */
    var cap = Math.sqrt(2300000 / (b.width * b.height * dpr * dpr)); if (cap < 1 && !still) { dpr *= cap; }
    W = Math.max(2, Math.round(b.width * dpr)); H = Math.max(2, Math.round(b.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
  }
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function leaf(u, s, full) { var a = open * full; gl.uniform4f(u, -s * Math.cos(a), Math.sin(a), s * Math.sin(a), Math.cos(a)); }
  function draw() {
    if (!gl) { return; }
    var a = W / H, tall = Math.max(0, Math.min(1, (1.15 - a) / .5)), L = at(hour);
    /* wide screens: doorway to the right of the words. Tall screens: words above the doorway. */
    var K = .5 + .20 * tall, Wd = 1.78 - .56 * tall, Ht = 2.62 + .34 * tall;
    var center = (.70 * (1 - tall) + .5 * tall) - .5, offx = center * 2 * a * K, offy = -.02 - .07 * tall * K;
    if (a > 2) { offx = .19 * 2 * a * K; }
    gl.uniform2f(U.R, W, H); gl.uniform2f(U.Off, offx, offy); gl.uniform1f(U.K, K); gl.uniform1f(U.T, clockT); gl.uniform1f(U.Op, open); gl.uniform1f(U.Gu, gust);
    gl.uniform1f(U.Wd, Wd); gl.uniform1f(U.Ht, Ht); gl.uniform1f(U.Cx, 0); gl.uniform1f(U.Up, .95 - .35 * tall); gl.uniform1f(U.Lk, look); gl.uniform1f(U.Ex, adapt); gl.uniform1f(U.Q, 1 - smooth(.15, .92, open)); leaf(U.LA, -1, 1.80); leaf(U.LB, 1, 1.72);
    gl.uniform3fv(U.S, sun(hour)); gl.uniform3fv(U.Sc, L[1]); gl.uniform3fv(U.Zen, L[2]); gl.uniform3fv(U.Hor, L[3]); gl.uniform3fv(U.Glo, L[4]); gl.uniform3fv(U.Amb, L[5]); gl.uniform3fv(U.Shal, L[6]); gl.uniform3fv(U.Deep, L[7]); gl.uniform1f(U.Ngt, L[8]); gl.uniform1f(U.Lamp, L[9]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function show() { if (clock) { clock.textContent = label(hour); } if (range && !range.matches(":active")) { range.value = String(hour); } if (range) { range.setAttribute("aria-valuetext", label(hour)); } }
  function frame(now) {
    raf = 0; if (!seen || document.hidden) { last = 0; return; }
    var dt = last ? Math.min(.05, (now - last) / 1000) : .016, real = last ? now - last : 16; last = now; if (!t0) { t0 = now; }
    var el = (now - t0) / 1000; clockT += dt;
    /* a light push, then the doors swing on their own weight and settle */
    var target = el > .12 ? 1 : 0, wind = Math.sin(clockT * .5) * .006;
    vel += ((target + wind - open) * 5.2 - vel * 3.7) * dt; open += vel * dt;
    gust += ((.18 + Math.max(0, vel) * 1.5 + .16 * Math.sin(clockT * .31)) - gust) * Math.min(1, dt * 1.6);
    /* the eye is used to the dark, so the first light is too bright, then it settles */
    var eye = 1.5 * Math.exp(-Math.max(0, el - .5) * 1.15); adapt += (eye - adapt) * Math.min(1, dt * 5);
    hour += (want - hour) * Math.min(1, dt * (touched ? 7 : .75)); look += (lookW - look) * Math.min(1, dt * 3);
    draw(); show();
    if (!cv.classList.contains("on")) { cv.classList.add("on"); }
    frames++; if (frames > 25) { slow += real > 24 ? 1 : -.5; slow = Math.max(0, slow); if (slow > 22 && ratio > .5) { ratio = Math.max(.5, ratio * .82); slow = 0; size(); } }
    raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf && gl && !still && !calm) { last = 0; raf = requestAnimationFrame(frame); } }
  function setHour(h) { want = Math.max(6.7, Math.min(20.5, h)); touched = true; hero.classList.add("touched"); if (calm) { hour = want; if (!gl && !start()) { return; } open = 1; adapt = 0; gust = .15; clockT = 4; draw(); cv.classList.add("on"); show(); } }

  window.addEventListener("resize", function () { size(); if (calm && gl) { draw(); } });
  if (range) { range.addEventListener("input", function () { setHour(parseFloat(range.value)); }); }
  var drag = null;
  hero.addEventListener("pointerdown", function (e) { if (e.target.closest("a,button,input,label")) { return; } drag = { x: e.clientX, h: want }; });
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse") { lookW = Math.max(-1, Math.min(1, e.clientX / window.innerWidth * 2 - 1)); }
    if (drag) { var dx = e.clientX - drag.x; if (Math.abs(dx) > 6) { hero.classList.add("dragging"); setHour(drag.h + dx / hero.clientWidth * 13); } }
  }, { passive: true });
  function end() { drag = null; hero.classList.remove("dragging"); }
  window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
  document.addEventListener("visibilitychange", go);
  if (window.IntersectionObserver) { new IntersectionObserver(function (en) { seen = en[0].isIntersecting; go(); }).observe(hero); }
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail(); });

  if (still) { hour = still.h; open = still.o; adapt = still.e || 0; gust = still.g == null ? .2 : still.g; clockT = still.t || 6; if (start()) { draw(); cv.classList.add("on"); root.setAttribute("data-still", "1"); } return; }
  if (calm) { hour = want = REST; show(); return; }
  if (start()) { hour = START; go(); }
})();
