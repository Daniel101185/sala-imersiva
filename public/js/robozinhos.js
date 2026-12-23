/* Sala Imersiva: robozinhos com rosto na tela.
   Desenho próprio, feito em geometria pelo código (nenhum arquivo para baixar).
   Cada reação tem uma expressão fixa, sempre a mesma, para o rosto dizer o que o balão escreve. */
(function(){
'use strict';
const T=THREE;
const LISTA=[
 {id:'pipoca',nome:'Pipoca',cor:'#f4a340',cor2:'#fff3df',olho:'#ffe08a',alt:1.3},
 {id:'bolota',nome:'Bolota',cor:'#63c39a',cor2:'#e9f8ef',olho:'#b8ffd9',alt:1.2},
 {id:'miau',nome:'Miau',cor:'#a58be0',cor2:'#f3edff',olho:'#e3d3ff',alt:1.3},
 {id:'orelhudo',nome:'Orelhudo',cor:'#f08fb0',cor2:'#fff0f4',olho:'#ffd0e0',alt:1.45},
 {id:'nuvem',nome:'Nuvem',cor:'#6fb4ea',cor2:'#f2f9ff',olho:'#c5ecff',alt:1.4},
 {id:'rodinha',nome:'Rodinha',cor:'#e8705a',cor2:'#ffeae4',olho:'#ffd3a8',alt:1.3}];
const lin=h=>new T.Color(h).convertSRGBToLinear();
const cacheG={};
/* esfera "quadradinha": n=2 é esfera, n=4 é um cubo bem arredondado */
function bola(rx,ry,rz,n=2,seg=40){const k=[rx,ry,rz,n,seg].join();if(cacheG[k])return cacheG[k];const g=new T.SphereGeometry(1,seg,Math.round(seg*0.7)),p=g.attributes.position,m=g.attributes.normal,R=[rx,ry,rz],s=[0,0,0],d=[0,0,0];
  for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],l=Math.pow(v.reduce((a,x)=>a+Math.pow(Math.abs(x),n),0),1/n);let q=0;
    for(let j=0;j<3;j++){s[j]=v[j]/l;d[j]=Math.sign(s[j])*Math.pow(Math.abs(s[j]),n-1)/R[j];q+=d[j]*d[j]}q=Math.sqrt(q)||1;p.setXYZ(i,s[0]*rx,s[1]*ry,s[2]*rz);m.setXYZ(i,d[0]/q,d[1]/q,d[2]/q)}
  g.userData.fixa=true;return cacheG[k]=g}
/* visor: calota da frente de uma "bola", com o desenho do rosto projetado de frente */
function visor(rx,ry,rz,n){const k='v'+[rx,ry,rz,n].join();if(cacheG[k])return cacheG[k];const g=bola(rx,ry,rz,n,56).clone(),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,0.5+p.getX(i)/(2*rx),0.5+p.getY(i)/(2*ry));return cacheG[k]=g}
const cil=(a,b,h,s=24)=>{const k='c'+[a,b,h,s].join();return cacheG[k]||(cacheG[k]=new T.CylinderGeometry(a,b,h,s))};
const rosca=(R,r)=>{const k='r'+[R,r].join();return cacheG[k]||(cacheG[k]=new T.TorusGeometry(R,r,14,40))};

/* ---------- rosto ---------- */
function rosto(cor){const c=document.createElement('canvas');c.width=384;c.height=288;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;let atual='';
  return{t,pinta(exp){if(exp===atual)return;atual=exp;const g=c.getContext('2d');const f=g.createLinearGradient(0,0,0,288);f.addColorStop(0,'#1d2a40');f.addColorStop(1,'#111a2a');g.fillStyle=f;g.fillRect(0,0,384,288);
    g.fillStyle=g.strokeStyle=cor;g.lineCap='round';g.lineJoin='round';g.shadowColor=cor;g.shadowBlur=14;const Y=128,E=[118,266];
    const oval=(x,y,a,b)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()},arco=(x,y,r,a,b,w=13)=>{g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke()},traco=(x1,y1,x2,y2,w=13)=>{g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
    const brilho=(x,y,s=1)=>{g.shadowBlur=0;g.fillStyle='#ffffff';oval(x-9*s,y-15*s,8*s,9*s);g.fillStyle=cor;g.shadowBlur=14};
    const bochecha=()=>{g.shadowBlur=0;g.globalAlpha=0.55;g.fillStyle='#ff8fa3';oval(66,192,24,14);oval(318,192,24,14);g.globalAlpha=1;g.fillStyle=cor;g.shadowBlur=14};
    if(exp==='normal'){for(const x of E){oval(x,Y,25,36);brilho(x,Y)}arco(192,176,24,0.25*Math.PI,0.75*Math.PI,10);bochecha()}
    else if(exp==='piscar'){for(const x of E)traco(x-24,Y+6,x+24,Y+6);arco(192,176,24,0.25*Math.PI,0.75*Math.PI,10);bochecha()}
    else if(exp==='feliz'){for(const x of E)arco(x,Y+18,30,1.12*Math.PI,1.88*Math.PI,15);g.beginPath();g.arc(192,178,34,0.05*Math.PI,0.95*Math.PI);g.closePath();g.fill();bochecha()}
    else if(exp==='nao'){for(const x of E){oval(x,Y,25,30);brilho(x,Y)}traco(164,204,220,204,11)}
    else if(exp==='ajuda'){for(const x of E){oval(x,Y-4,32,42);brilho(x,Y-4,1.2)}g.lineWidth=11;g.beginPath();g.ellipse(192,212,15,19,0,0,7);g.stroke()}
    else if(exp==='pausa'){for(const x of E)arco(x,Y-10,28,0.14*Math.PI,0.86*Math.PI);traco(172,204,212,204,10)}
    t.needsUpdate=true}}}

/* ---------- montagem ---------- */
function montar(c){const R=LISTA.find(r=>r.id===c.rb)||LISTA[0],mats=[],limpa=[];
  const M=(cor,o={})=>{const m=new T.MeshStandardMaterial(Object.assign({color:typeof cor==='string'?lin(cor):cor,roughness:0.36,metalness:0.04},o));mats.push(m);return m};
  const casca=M(c.rc||R.cor),claro=M(R.cor2,{roughness:0.5}),escuro=M('#39424f',{roughness:0.5}),luz=M(R.olho,{emissive:lin(R.olho),emissiveIntensity:0.55});
  const f=rosto(R.olho);limpa.push(f.t);f.pinta('normal');const tela=M('#000000',{map:null,emissive:new T.Color(1,1,1),emissiveMap:f.t,roughness:0.16,metalness:0});
  const model=new T.Group(),corpo=new T.Group(),cab=new T.Group();model.add(corpo);corpo.add(cab);
  const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const bracos={},pernas={},extra={};
  const braco=(y,x,comp,mao=0.062)=>{for(const [L,s] of [['L',1],['R',-1]]){const b=new T.Group();b.position.set(s*x,y,0);corpo.add(b);add(b,bola(0.062,0.062,0.062),claro);const h=add(b,bola(0.052,comp/2+0.03,0.052,2.6),casca,0,-comp/2);h.name='antebraco';add(b,bola(mao,mao*1.05,mao),claro,0,-comp-0.02);bracos[L]=b}};
  const perna=(y,x,comp,pe=[0.1,0.06,0.135])=>{for(const [L,s] of [['L',1],['R',-1]]){const b=new T.Group();b.position.set(s*x,y,0);corpo.add(b);add(b,cil(0.045,0.05,comp),escuro,0,-comp/2);add(b,bola(pe[0],pe[1],pe[2],2.8),casca,0,-comp-pe[1]*0.35,0.03);pernas[L]=b}};
  const face=(rx,ry,rz,n,y,z)=>{add(cab,bola(rx*1.09,ry*1.1,rz,n),claro,0,y,z-0.012);add(cab,visor(rx,ry,rz,n),tela,0,y,z)};
  const peito=(y,z,r=0.034)=>{const b=add(corpo,cil(r,r,0.02),luz,0,y,z);b.rotation.x=Math.PI/2;const a=add(corpo,rosca(r+0.008,0.009),claro,0,y,z)};
  let quadril=0.3;
  if(R.id==='pipoca'){quadril=0.24;perna(0.24,0.105,0.17);add(corpo,bola(0.2,0.2,0.17,2.6),casca,0,0.41);add(corpo,bola(0.15,0.13,0.05,2.6),claro,0,0.4,0.135);peito(0.42,0.188);braco(0.5,0.225,0.15);
    cab.position.y=0.6;add(cab,cil(0.06,0.07,0.06),escuro,0,0.0);add(cab,bola(0.32,0.25,0.25,4),casca,0,0.25);face(0.245,0.175,0.07,4,0.245,0.215);
    for(const s of [-1,1]){const o=add(cab,cil(0.075,0.075,0.05),claro,s*0.33,0.25);o.rotation.z=Math.PI/2;const p=add(cab,cil(0.045,0.045,0.07),casca,s*0.335,0.25);p.rotation.z=Math.PI/2}
    const an=extra.antena=new T.Group();an.position.set(0,0.49,0);cab.add(an);add(an,cil(0.012,0.016,0.13,10),escuro,0,0.065);add(an,bola(0.045,0.045,0.045),luz,0,0.15)}
  else if(R.id==='bolota'){quadril=0.2;perna(0.2,0.14,0.13,[0.115,0.06,0.15]);cab.position.y=0.2;add(cab,bola(0.38,0.37,0.34,2.3),casca,0,0.36);add(cab,bola(0.2,0.075,0.05,2.4),claro,0,0.155,0.262).rotation.x=0.52;face(0.255,0.17,0.08,3,0.41,0.292);braco(0.5,0.375,0.13);
    const br=extra.antena=new T.Group();br.position.set(0,0.71,0);cab.add(br);const verde=M('#4c9a4e',{roughness:0.55});add(br,cil(0.012,0.017,0.12,10),verde,0,0.06);for(const s of [-1,1]){const l=add(br,bola(0.095,0.018,0.05,2),verde,s*0.085,0.15);l.rotation.z=s*0.45}}
  else if(R.id==='miau'){quadril=0.24;perna(0.24,0.1,0.17,[0.09,0.058,0.12]);add(corpo,bola(0.185,0.21,0.16,2.3),casca,0,0.41);add(corpo,bola(0.13,0.15,0.05,2.2),claro,0,0.4,0.128);braco(0.51,0.2,0.15);
    const co=add(corpo,rosca(0.115,0.02),escuro,0,0.585);co.rotation.x=Math.PI/2;add(corpo,bola(0.034,0.034,0.034),luz,0,0.565,0.13);
    cab.position.y=0.6;add(cab,bola(0.32,0.255,0.26,2.7),casca,0,0.24);face(0.245,0.165,0.075,3.2,0.235,0.21);
    const ore=new T.LatheGeometry([[0.13,-0.11],[0.122,-0.04],[0.1,0.03],[0.07,0.09],[0.042,0.128],[0.02,0.145],[0,0.15]].map(v=>new T.Vector2(v[0],v[1])),32);for(const s of [-1,1]){const g=new T.Group();g.position.set(s*0.185,0.44,0.0);g.rotation.z=-s*0.32;cab.add(g);const a=add(g,ore,casca,0,0.05);a.scale.z=0.55;const b=add(g,ore,claro,0,0.032,0.024);b.scale.set(0.62,0.7,0.5);extra['o'+(s>0?'L':'R')]=g;}
    const ra=extra.rabo=new T.Group();ra.position.set(0,0.3,-0.15);corpo.add(ra);const cv=new T.CatmullRomCurve3([[0,0,0],[0,0.0,-0.13],[0,0.12,-0.2],[0,0.27,-0.17]].map(v=>new T.Vector3(...v)));const tb=new T.TubeGeometry(cv,24,0.032,12);add(ra,tb,casca);add(ra,bola(0.043,0.05,0.043),claro,0,0.28,-0.17);limpa.push(ore,tb)}
  else if(R.id==='orelhudo'){quadril=0.23;perna(0.23,0.105,0.15,[0.1,0.06,0.17]);add(corpo,bola(0.2,0.19,0.17,2.2),casca,0,0.38);add(corpo,bola(0.14,0.13,0.05,2.1),claro,0,0.37,0.138);braco(0.47,0.21,0.13);add(corpo,bola(0.07,0.07,0.07),claro,0,0.31,-0.19);
    cab.position.y=0.55;add(cab,bola(0.3,0.26,0.26,2.4),casca,0,0.24);face(0.235,0.165,0.075,3,0.235,0.212);
    for(const s of [-1,1]){const g=new T.Group();g.position.set(s*0.12,0.45,-0.02);g.rotation.z=-s*0.16;cab.add(g);add(g,bola(0.065,0.2,0.045,2.3),casca,0,0.16);add(g,bola(0.036,0.145,0.02,2.2),claro,0,0.16,0.033);extra['o'+(s>0?'L':'R')]=g}}
  else if(R.id==='nuvem'){quadril=0.42;extra.flutua=true;add(corpo,bola(0.19,0.2,0.17,2.2),casca,0,0.55);add(corpo,bola(0.13,0.12,0.05,2.1),claro,0,0.57,0.135);peito(0.57,0.187,0.03);braco(0.65,0.215,0.13);
    for(const [x,y,z,r] of [[0,0.34,0,0.15],[0.13,0.36,0.02,0.105],[-0.13,0.36,0.02,0.105],[0.05,0.35,0.11,0.1],[-0.06,0.35,-0.1,0.11]])add(corpo,bola(r,r*0.75,r),claro,x,y,z);
    cab.position.y=0.74;add(cab,bola(0.3,0.245,0.255,2.8),casca,0,0.23);face(0.235,0.165,0.075,3.2,0.225,0.208);
    add(cab,cil(0.014,0.018,0.09,10),escuro,0,0.51);const h=extra.helice=new T.Group();h.position.set(0,0.565,0);cab.add(h);add(h,bola(0.03,0.024,0.03),luz);for(const s of [-1,1]){const p=add(h,bola(0.13,0.012,0.04,2.2),claro,s*0.14,0,0);p.rotation.x=s*0.25}}
  else{quadril=0.3;const rd=extra.roda=new T.Group();rd.position.set(0,0.16,0);corpo.add(rd);const pn=add(rd,rosca(0.105,0.055),escuro);pn.rotation.y=Math.PI/2;const cb=add(rd,cil(0.065,0.065,0.1),claro);cb.rotation.z=Math.PI/2;for(let i=0;i<4;i++){const a=i*Math.PI/2;for(const s of [-1,1])add(rd,bola(0.012,0.012,0.012),casca,s*0.052,Math.cos(a)*0.042,Math.sin(a)*0.042)}
    for(const s of [-1,1])add(corpo,bola(0.026,0.1,0.045,2.6),casca,s*0.098,0.23);add(corpo,bola(0.205,0.17,0.175,2.8),casca,0,0.42);add(corpo,bola(0.15,0.1,0.05,2.6),claro,0,0.42,0.14);peito(0.42,0.192);braco(0.49,0.225,0.14);
    cab.position.y=0.58;add(cab,cil(0.055,0.07,0.05),escuro,0,0.01);add(cab,bola(0.3,0.25,0.26,2.5),casca,0,0.245);face(0.235,0.16,0.075,3,0.235,0.212);const fa=add(cab,rosca(0.29,0.026),claro,0,0.25,-0.02);fa.rotation.y=0;for(const s of [-1,1]){const o=add(cab,bola(0.05,0.095,0.095,2.5),claro,s*0.31,0.24,-0.01);add(cab,bola(0.02,0.05,0.05),luz,s*0.352,0.24,-0.01)}}
  const bb=new T.Box3().setFromObject(model),k=R.alt/bb.max.y;model.scale.setScalar(k);
  model.traverse(x=>{if(x.isMesh)x.frustumCulled=false});
  return{model,mats,limpa,yaw:Math.PI,alto:R.alt,anim:{tipo:'f',f,corpo,cab,cabY:cab.position.y,bracos,pernas,extra,quadril,k,mv:0,ph:0,sv:0,emo:null,emoT:0,emoAte:0,senta:null,puloT:-1e9,pisca:performance.now()+1500+Math.random()*2500}}}

/* ---------- movimento ---------- */
const ROSTO={oi:'feliz',sim:'feliz',gostei:'feliz',nao:'nao',ajuda:'ajuda',pausa:'pausa'};
function passo(r,andando,dt,now,calmo){const a=r.anim,t=now/1000,amp=calmo?0.55:1,sua=(x,alvo,v)=>x+(alvo-x)*Math.min(1,dt*v);
  a.mv=sua(a.mv,andando?1:0,8);a.sv=sua(a.sv,a.senta!=null?1:0,6);if(andando)a.ph+=dt*Math.PI*2*(calmo?1.5:2.2);
  const mv=a.mv*(1-a.sv),s=Math.sin(a.ph),e=now<a.emoAte?a.emo:null,et=(now-a.emoT)/1000,ent=e?Math.max(0,Math.min(1,et*4,(a.emoAte-now)/250)):0;
  const pt=(now-a.puloT)/1000,noAr=pt>=0&&pt<0.75,pulo=noAr?Math.sin(Math.PI*pt/0.75)*(calmo?0.3:0.5):0,agacha=pt>0.68&&pt<0.98?Math.sin(Math.PI*(pt-0.68)/0.3):0;
  if(now>a.pisca+130)a.pisca=now+2600+Math.random()*2800;
  a.f.pinta(e?ROSTO[e]||'normal':noAr?'feliz':now>a.pisca?'piscar':'normal');
  const o=r.model,x=a.extra,q=a.quadril*a.k,flut=x.flutua?0.035*Math.sin(t*1.9)*amp:0;
  /* sentado: o quadril desce até o assento; no chão as pernas ficam à frente */
  o.position.y=pulo+(x.flutua?flut*(1-a.sv):0)+((a.senta||0)+0.03-q+(x.roda?0.25:0.06))*a.sv;
  const c=a.corpo;c.position.y=0.03*Math.abs(Math.cos(a.ph))*mv*amp*(x.flutua||x.roda?0:1);c.rotation.z=(x.flutua||x.roda?0.02:0.075)*s*mv*amp;c.rotation.x=(x.flutua?0.2:x.roda?0.13:0.05)*mv*amp;
  const resp=1+0.012*Math.sin(t*2)*(1-mv);c.scale.set(1/Math.sqrt(resp),resp*(1-0.14*agacha),1/Math.sqrt(resp));
  let hx=0.03*Math.sin(t*1.1)-0.03*mv,hy=0.07*Math.sin(t*0.55)*amp*(1-ent),hz=-0.05*s*mv*amp,bl=0.16,br=0.16,fl=-0.6*s*mv*amp,fr=0.6*s*mv*amp;/* b = abre para o lado, f = para a frente */
  let el=1,er=1;/* o braço erguido estica um pouco, para a mão aparecer ao lado da cabeça grande */
  if(noAr){bl=br=2.1;el=er=1.4}
  if(a.sv>0.05){fl+=(0.5-fl)*a.sv;fr+=(0.5-fr)*a.sv}
  if(ent){const m=(v,alvo)=>v+(alvo-v)*ent;
    if(e==='oi'){br=m(br,2.05+0.34*Math.sin(et*9)*amp);er=m(1,1.75);hz=m(hz,0.08)}
    else if(e==='sim')hx=m(hx,0.05+0.26*Math.sin(et*8)*amp);
    else if(e==='nao')hy=0.5*Math.sin(et*7.5)*amp*ent;
    else if(e==='ajuda'){br=m(br,2.42+0.05*Math.sin(et*5)*amp);er=m(1,2.1);hz=m(hz,0.1)}
    else if(e==='gostei'){bl=br=m(0.16,2.1+0.28*Math.sin(et*10)*amp);el=er=m(1,1.6);c.position.y+=0.05*Math.abs(Math.sin(et*6))*amp*ent}
    else if(e==='pausa'){fl=m(fl,1.25);fr=m(fr,1.25);bl=br=m(0.16,-0.32);hx=m(hx,0.16)}}
  a.cab.rotation.set(hx,hy,hz);
  a.bracos.L.scale.y=el;a.bracos.R.scale.y=er;a.bracos.L.children[2].scale.y=1/el;a.bracos.R.children[2].scale.y=1/er;a.bracos.L.rotation.set(-fl,0,bl);a.bracos.R.rotation.set(-fr,0,-br);
  const P=a.pernas;if(P.L){const se=-1.45*a.sv,j=noAr?0.35:0;P.L.rotation.x=-0.6*-s*mv*amp+se+j;P.R.rotation.x=-0.6*s*mv*amp+se+j}
  if(x.antena){x.antena.rotation.z=0.1*Math.sin(t*2.3)*amp+0.12*s*mv*amp;x.antena.rotation.x=-0.16*mv*amp}
  if(x.oL){const b=0.05*Math.sin(t*1.6)*amp,d=e==='pausa'?0.35*ent:0,w=0.18*mv*Math.abs(s)*amp;const base=a.or||(a.or=x.oL.rotation.z);x.oL.rotation.z=base-b-d-w;x.oR.rotation.z=-base+b+d+w}
  if(x.rabo){x.rabo.rotation.y=0.35*Math.sin(t*(e==='gostei'||e==='oi'?6:1.8))*amp}
  if(x.helice&&!calmo)x.helice.rotation.y+=dt*(4+6*a.mv);else if(x.helice)x.helice.rotation.y+=dt*1.5;
  if(x.roda)x.roda.rotation.x+=dt*(andando?(calmo?9:14):0)}
window.Robozinhos={LISTA,montar,passo};
})();
