// The sky, in three passes:
//  1. noise  – fills a small tiling 3D texture once, on the GPU
//  2. clouds – walks through the cloud layer at low resolution and blends with the last frame
//  3. final  – at full resolution: sky, stars, sun, the name, and the clouds in front of it.
//     While the site opens, all of that is seen through the dot of the i in the name, which the
//     camera flies into; around the dot is a night with the name written on it.

export const QUAD = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`

export const NOISE = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o; uniform float z;
vec3 h33(vec3 p){ uvec3 q=uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u);
  uint n=q.x^q.y^q.z; q=n*uvec3(1597334673u,3812015801u,2798796415u); return vec3(q)*(1./float(0xffffffffu)); }
float grad(vec3 x, float f){
  vec3 i=floor(x), w=fract(x), u=w*w*w*(w*(w*6.-15.)+10.); float r=0.;
  for(int k=0;k<8;k++){ vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1);
    vec3 g=h33(mod(i+c,f))*2.-1.; vec3 m=mix(1.-u,u,c); r+=dot(g,w-c)*m.x*m.y*m.z; }
  return r; }
float worley(vec3 x, float f){
  vec3 i=floor(x), w=fract(x); float d=9.;
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){
    vec3 n=vec3(a,b,c); vec3 q=h33(mod(i+n,f)); vec3 r=n+q-w; d=min(d,dot(r,r)); }
  return 1.-min(d,1.); }
float wf(vec3 p, float f){ return worley(p*f,f)*.625+worley(p*f*2.,f*2.)*.25+worley(p*f*4.,f*4.)*.125; }
void main(){
  vec3 p=vec3(uv,z); float s=0.,a=1.,n=0.;
  for(int i=0;i<4;i++){ float f=4.*exp2(float(i)); s+=a*grad(p*f,f); n+=a; a*=.55; }
  float pn=clamp(s/n*1.6+.5,0.,1.);
  float w=wf(p,4.);
  float pw=clamp((pn-(w-1.))/(1.-(w-1.)),0.,1.);
  o=vec4(pw, wf(p,6.), pn, wf(p,12.));
}`

const RAY = `
uniform vec2 R; uniform float pitch, fov, roll;
vec3 rayDir(vec2 uv){
  vec2 q=(uv*2.-1.)*vec2(R.x/R.y,1.)*fov;
  float c=cos(roll),s=sin(roll); q=mat2(c,-s,s,c)*q;
  vec3 d=normalize(vec3(q,-1.)); float a=cos(pitch),b=sin(pitch);
  return vec3(d.x,d.y*a-d.z*b,d.y*b+d.z*a); }
`

export const CLOUDS = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 uv; layout(location=0) out vec4 oNear; layout(location=1) out vec4 oFar;
uniform sampler3D N; uniform sampler2D H0,H1;
uniform float T, seed, keep, cover, clear, lid, nameZ, haze; uniform vec3 cam, sunDir, sunCol, lit, shade, hor;
${RAY}
const float B=0., U=2.6;
// reads the noise with rounded corners, so clouds close to us never show its grid
vec4 soft(vec3 p, float lod){ vec3 q=p*96.+.5, i=floor(q), f=q-i; f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(N,(i+f-.5)/96.,lod); }
float dens(vec3 p, float lod, bool fine){
  float h=(p.y-B)/(U-B); if(h<=0.||h>=1.) return 0.;
  vec3 w=vec3(T*.012,0.,T*.02);
  float big=soft((p*vec3(1.,.3,1.)+w)*.043,lod).b;            // where clouds pile up
  float top=mix(.22,1.,smoothstep(.46,.74,big));                      // how tall they are here
  float g=smoothstep(0.,.08,h)*(1.-smoothstep(top*.35,top,h));
  if(g<=0.) return 0.;
  float b=soft((p+w)*.19,lod).r;
  float d=b*g-(1.-cover)*(1.-.3*smoothstep(.45,.7,big));
  if(d<=0.) return 0.;
  if(fine){ vec4 e=soft((p+w*1.6)*.62,lod);
    d-=(1.-e.g)*.26*(1.-d);
    d-=(1.-textureLod(N,(p+w*2.)*1.7,lod).a)*.1*(1.-d); }
  float r=length(p-cam); d*=1.-lid*smoothstep(.02,.1,(p.y-cam.y)/r)*step(r,nameZ+1.);
  d*=smoothstep(clear*.4,clear,r);              // keep the air near us open
  return clamp(d*3.4,0.,1.); }
float hg(float c,float g){ float k=1.+g*g-2.*g*c; return (1.-g*g)/(k*sqrt(k)*4.); }
void main(){
  vec3 rd=rayDir(uv); vec3 near=vec3(0.), far=vec3(0.); float Tn=1., Tf=1.;
  float t0=0.02,t1=60.;
  if(abs(rd.y)>1e-4){ float a=(B-cam.y)/rd.y,b=(U-cam.y)/rd.y; float lo=min(a,b),hi=max(a,b); t0=max(t0,lo); t1=min(t1,hi); }
  else if(cam.y<B||cam.y>U) t1=-1.;
  if(t1>t0){
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+seed*5.588238,vec2(.06711056,.00583715))));
    float mu=dot(rd,sunDir);
    float ph=mix(hg(mu,.62),hg(mu,-.15),.45)*1.5+.35;
    float t=t0+j*max(.07,t0*.06);
    for(int i=0;i<64;i++){
      float dt=max(.075,t*.06); if(t>t1||Tn*Tf<.012) break;
      vec3 p=cam+rd*t; float lod=clamp(log2(t*.12),0.,3.);
      float d=dens(p,lod,true);
      if(d>.002){
        float s=.09,o=0.; vec3 q=p;
        for(int k=0;k<5;k++){ q+=sunDir*s; o+=dens(q,lod+.5,k<2)*s; s*=1.75; }
        o*=5.; float e=max(exp(-o),.42*exp(-o*.22));
        float pow_=1.-.55*exp(-d*7.);
        float h=clamp((p.y-B)/(U-B),0.,1.);
        vec3 c=sunCol*e*ph*pow_*1.55+mix(shade,lit,smoothstep(0.,.75,h));
        c=mix(hor,c,exp(-t*haze));                                    // far clouds melt into the horizon
        float a=1.-exp(-d*dt*11.);
        if(t<nameZ){ near+=Tn*a*c; Tn*=1.-a; } else { far+=Tf*a*c; Tf*=1.-a; }
      }
      t+=dt; }
  }
  oNear=mix(vec4(near,1.-Tn),texture(H0,uv),keep);
  oFar=mix(vec4(far,1.-Tf),texture(H1,uv),keep);
}`

export const FINAL = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D C0,C1,NM; uniform vec2 L; uniform vec4 box; uniform vec2 sunAt; uniform float disc, nameA, stars, T, sunR, haze, veil, grain;
uniform vec3 zen, mid, hor, sunDir, sunCol, glow, nameTop, nameBot, veilC;
uniform vec4 spot, gate; uniform vec2 peek; uniform float written, low;      // spot: the dot (x, y, radius, how open); gate: where it is on screen, zoom, on/off
${RAY}
vec4 cubic(sampler2D s, vec2 u){                                      // smooth upscale of the clouds
  vec2 x=u*L-.5, f=fract(x); x-=f;
  vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f);
  w0=(1.-f)*(1.-f)*(1.-f)/6.; w1=(4.-6.*f*f+3.*f*f*f)/6.; w3=f*f*f/6.; w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3,h0=(x-.5+w1/g0+.0)/L,h1=(x+1.5+w3/g1)/L;
  return (texture(s,vec2(h0.x,h0.y))*g0.x+texture(s,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(s,vec2(h0.x,h1.y))*g0.x+texture(s,h1)*g1.x)*g1.y; }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 starry(vec3 d){
  vec2 q=vec2(atan(d.x,-d.z),asin(d.y))*58.; vec3 c=vec3(0.);
  for(int k=0;k<2;k++){ vec2 g=q*(k==0?1.:2.3), i=floor(g), f=fract(g)-.5; float r=h21(i+float(k)*71.);
    if(r>.72){ vec2 a=(vec2(h21(i+3.1),h21(i+9.7))-.5)*.7; float m=(r-.72)/.28;
      float tw=.7+.3*sin(T*(1.+3.*h21(i+5.))+r*60.); float sz=mix(.028,.075,m*m*m)*(k==0?1.:1.6);
      c+=mix(vec3(.75,.85,1.),vec3(1.,.88,.74),h21(i+1.7))*smoothstep(sz,0.,length(f-a))*tw*mix(.3,1.3,m*m*m); } }
  return c*smoothstep(-.02,.35,d.y); }
vec3 night(float r, float d){
  float Z=gate.z; vec2 q=spot.xy+(uv-gate.xy)/Z;
  vec3 c=mix(vec3(.0042,.0085,.036),vec3(.0004,.0009,.008),smoothstep(0.,.95,mix(.5,uv.y,1./Z)));
  c+=starry(rayDir(spot.xy+(uv-gate.xy)/pow(Z,.45)))*smoothstep(26.,6.,Z);   // far stars drift past more slowly
  vec2 n=(q-box.xy)/box.zw; float a=0.;
  if(n.x>.002&&n.x<.998&&n.y>.002&&n.y<.998){ a=textureLod(NM,vec2(n.x,1.-n.y),0.).a; float s=.5/max(1.,Z*.8); a=mix(a,smoothstep(.5-s,.5+s,a),smoothstep(1.,1.6,Z)); }
  float spill=exp(-max(d-r,0.)/(min(r*1.5,.085)+.003))*spot.w;                  // the morning shines out onto the letters
  c=mix(c,mix(vec3(.86,.9,1.),vec3(1.,.8,.6),clamp(spill*1.5,0.,1.)),a*written);
  return c+mix(vec3(.62,.26,.105),vec3(.4,.13,.13),smoothstep(1.,9.,Z))*spill; }
void main(){
  float ring=length((uv-gate.xy)*vec2(R.x/R.y,1.)), rad=spot.z*1.05*gate.z*spot.w;
  float inside=gate.w>.5?(1.-smoothstep(rad-1./R.y,rad+1./R.y,ring))*step(.001,spot.w):1.;
  if(inside<=0.){ vec3 c=night(rad,ring); c=pow(max(c/(1.+max(c-.8,0.)*.55),0.),vec3(1./2.2)); o=vec4(c+(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*grain,1.); return; }
  vec2 uv=uv+peek;                                                    // a small hole looks straight at the sun
  vec3 rd=rayDir(uv); float e=max(rd.y,-.02);
  vec3 c=mix(hor,mid,smoothstep(-.02,.22,e)); c=mix(c,zen,smoothstep(.12,.62,e));
  float mu=max(dot(rd,sunDir),0.);
  c+=glow*(pow(mu,5.)*.35+pow(mu,32.)*.45+pow(mu,220.)*.6);
  vec2 px=(uv*2.-1.)*vec2(R.x/R.y,1.);                                // a round sun, wherever it is
  float sd=length(px-sunAt), sv=clamp((px.y-sunAt.y)/sunR*.5+.5,0.,1.);
  c+=vec3(1.,.36,.16)*low*disc*exp(-max(sd-sunR,0.)*9.)*.42*smoothstep(-.1,.02,rd.y);               // evening glow around it
  float sunA=disc*smoothstep(sunR+1.5/R.y,sunR-1.5/R.y,sd)*smoothstep(-.085,-.04,rd.y);             // it sinks into the cloud tops, and never shows through gaps lower down
  c=mix(c,mix(c+sunCol*.9+.25,mix(vec3(1.5,.4,.2),vec3(1.75,1.02,.5),sv),low),sunA);
  if(stars>.003) c+=starry(rd)*stars;
  vec4 f=cubic(C1,uv); c=c*(1.-f.a)+f.rgb;
  vec4 n=cubic(C0,uv);
  vec2 q=(uv-box.xy)/box.zw; float a=texture(NM,vec2(q.x,1.-q.y)).a*nameA;
  if(q.x>.002&&q.x<.998&&q.y>.002&&q.y<.998) c=mix(c,mix(nameBot,nameTop,smoothstep(.05,.8,q.y)),a);
  c=c*(1.-n.a)+n.rgb;
  c=mix(c,veilC*(.93+.07*uv.y),veil);
  if(inside<1.) c=mix(night(rad,ring),c,inside);
  c=c/(1.+max(c-.8,0.)*.55);                                          // soften the brightest light
  c=pow(max(c,0.),vec3(1./2.2));
  c+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*grain;
  o=vec4(c,1.);
}`

// the stars that gather into words
export const DUST_V = `#version 300 es
in vec2 star; in vec2 nm; in vec4 rnd;
uniform vec4 box, gate; uniform vec2 spot; uniform float name, T, px, fade;
out float al; out float hot;
float es(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
void main(){
  vec2 s=star+.012*vec2(sin(T*.3+rnd.y*30.),cos(T*.27+rnd.z*30.));
  vec2 n=(box.xy+vec2(nm.x,1.-nm.y)*box.zw)*2.-1.;
  float m=es(name*1.75-rnd.z*.4-nm.x*.35);
  vec2 v=n-s; vec2 p=mix(s,n,m)+vec2(-v.y,v.x)*sin(m*3.1416)*.22*(rnd.x*.8+.2);
  p=(gate.xy+(p*.5+.5-spot)*gate.z)*2.-1.;                              // the camera moves in
  gl_Position=vec4(p,0.,1.);
  hot=step(.965,rnd.w);
  gl_PointSize=min(gate.z,3.)*px*(rnd.y*1.5+1.3)*mix(1.,2.4,hot*(1.-m*.5));
  al=fade*mix(.16+.5*rnd.x*rnd.x,.85,m)*(.65+.35*sin(T*2.2+rnd.z*50.));
}`
export const DUST_F = `#version 300 es
precision highp float; in float al; in float hot; out vec4 o; uniform vec3 tint;
void main(){ float r=length(gl_PointCoord-.5)*2.; float g=pow(max(1.-r,0.),2.); float core=smoothstep(.35,.1,r)*mix(.25,1.,hot);
  o=vec4((tint*g+core)*al,1.); }`
