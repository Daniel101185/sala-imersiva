/* Sala Imersiva: personagens montáveis.
   Pessoas: peças dos pacotes Ultimate Modular Men e Ultimate Modular Women, de Quaternius (CC0).
   Robôs: Animated Mech Pack, de Quaternius (CC0), e RobotExpressive, de Tomás Laulhé/Quaternius (CC0).
   Realistas: Microsoft Rocketbox (MIT), corpo inteiro com foto na pele e na roupa; não trocam de peça.
   Robozinhos: desenho próprio, em js/robozinhos.js.
   Cada pessoa junta cabeça, parte de cima, parte de baixo e calçado de roupas diferentes sobre o mesmo esqueleto.
   Os gestos das pessoas são calculados aqui (os modelos vêm sem animação); os robôs usam as animações próprias. */
(function(){
'use strict';
const T=THREE;
/* [arquivo, nome na tela, materiais de cabelo que a cor do cabelo troca] */
const PESSOA={
 m:{dir:'models/pessoas/m/',nome:'Masculino',
  cabeca:[['Casual','Cabelo castanho',['Hair','Eyebrows']],['Casual2','Cabelo curto',['Hair','Eyebrows']],['Suit','Cabelo penteado',['Hair','Eyebrows']],['Beach','Cabelo arrepiado',['Hair','Eyebrows']],['Adventurer','Cabelo e barba',['Hair','Eyebrows']],['Punk','Moicano',['Red','Red_Dark']],['Worker','Capacete de obra',['Eyebrows','Moustache']],['Farmer','Chapéu de palha',['Eyebrows']],['King','Coroa',['Hair_White']],['Spacesuit','Capacete espacial',[]]],
  cima:[['Casual','Moletom'],['Casual2','Camiseta'],['Suit','Terno e gravata'],['Beach','Regata'],['Punk','Colete de couro'],['Worker','Colete refletivo'],['Farmer','Macacão'],['Adventurer','Jaqueta com mochila'],['King','Armadura'],['Spacesuit','Traje espacial']],
  baixo:[['Casual','Bermuda'],['Casual2','Calça jeans'],['Suit','Calça social'],['Beach','Bermuda de praia'],['Punk','Jeans rasgado'],['Worker','Calça de trabalho'],['Farmer','Calça do macacão'],['Adventurer','Calça cargo'],['King','Armadura'],['Spacesuit','Traje espacial']],
  pes:[['Casual','Tênis roxo'],['Casual2','Tênis vermelho'],['Suit','Sapato social'],['Beach','Chinelo'],['Punk','Coturno'],['Worker','Bota de trabalho'],['Farmer','Bota marrom'],['King','Bota de metal'],['Spacesuit','Bota espacial']]},
 f:{dir:'models/pessoas/f/',nome:'Feminino',
  cabeca:[['Casual','Cabelo loiro',['Hair_Blond','Hair_Brown']],['Soldier','Cabelo longo',['Hair_Brown']],['Formal','Cabelo ruivo',['Red']],['SciFi','Cabelo curto',['Hair_Black']],['Adventurer','Cabelo preso',['Hair_Brown']],['Punk','Moicano',['Pink']],['Worker','Capacete de obra',['DarkBrown']],['Medieval','Capuz',[]],['Witch','Chapéu de bruxa',['Hair_Black']]],
  cima:[['Casual','Blusa'],['Formal','Vestido'],['Suit','Blazer'],['Punk','Top e jaqueta'],['Worker','Colete refletivo'],['Adventurer','Túnica'],['SciFi','Jaqueta futurista'],['Medieval','Corpete medieval'],['Witch','Roupa de bruxa']],
  baixo:[['Casual','Calça'],['Formal','Saia do vestido'],['Suit','Calça social'],['Punk','Calça rasgada'],['Worker','Calça de trabalho'],['Adventurer','Short com meias'],['SciFi','Calça futurista'],['Medieval','Calça preta'],['Witch','Saia roxa']],
  pes:[['Casual','Tênis'],['Formal','Sandália'],['Suit','Sapato'],['Punk','Coturno'],['Adventurer','Bota marrom'],['Soldier','Coturno cinza'],['SciFi','Bota futurista'],['Medieval','Bota medieval'],['Witch','Bota de cano alto']]}};
const FOFOS=window.Robozinhos?window.Robozinhos.LISTA.map(r=>({id:r.id,nome:r.nome,fofo:true})):[];
/* k = corpo (c criança, f mulher, m homem): só se trocam peças dentro do mesmo corpo. p = peças de saída, quando não são as próprias */
const REALISTAS=[
 {id:'rc1',nome:'Menina 1',file:'Female_Child_01',alt:1.5,k:'c'},{id:'rc2',nome:'Menina 2, de lenço',file:'Female_Child_02',alt:1.5,k:'c'},
 {id:'rc3',nome:'Menino 1',file:'Male_Child_01',alt:1.5,k:'c'},{id:'rc4',nome:'Menino 2',file:'Male_Child_02',alt:1.55,k:'c'},
 {id:'ra1',nome:'Moça 1',file:'Female_Adult_12',alt:1.66,k:'f'},{id:'ra2',nome:'Moça 2',file:'Female_Adult_08',alt:1.68,k:'f'},
 {id:'ra14',nome:'Moça 3',file:'Female_Party_02',alt:1.66,k:'f',p:{rt:'ra9',rp:'ra9',rs:'ra1'}},{id:'ra9',nome:'Moça 4',file:'Female_Adult_17',alt:1.67,k:'f'},
 {id:'ra3',nome:'Rapaz 1',file:'Male_Adult_04',alt:1.76,k:'m'},{id:'ra4',nome:'Rapaz 2',file:'Male_Adult_12',alt:1.78,k:'m'},
 {id:'ra5',nome:'Rapaz 3',file:'Male_Adult_16',alt:1.76,k:'m'},{id:'ra15',nome:'Rapaz 4',file:'Male_Adult_01',alt:1.75,k:'m'},
 {id:'ra16',nome:'Rapaz 5',file:'Male_Adult_06',alt:1.77,k:'m'},{id:'ra17',nome:'Rapaz 6',file:'Male_Adult_10',alt:1.74,k:'m'},
 {id:'ra13',nome:'Adulta 1',file:'Business_Female_01',alt:1.68,k:'f'},{id:'ra6',nome:'Adulta 2',file:'Female_Adult_05',alt:1.68,k:'f'},
 {id:'ra7',nome:'Adulta 3',file:'Female_Adult_14',alt:1.68,k:'f'},{id:'ra10',nome:'Adulta 4',file:'Female_Adult_13',alt:1.68,k:'f'},
 {id:'ra11',nome:'Adulta 5',file:'Female_Adult_09',alt:1.68,k:'f'},{id:'ra12',nome:'Adulta 6',file:'Female_Adult_01',alt:1.68,k:'f'},
 {id:'ra8',nome:'Adulto 1',file:'Male_Adult_07',alt:1.78,k:'m'},{id:'ra18',nome:'Adulto 2',file:'Male_Adult_20',alt:1.77,k:'m'}];
/* roupas: [de quem vem a peça, nome na tela] */
const ROUPAS={
 c:{rt:[['rc1','Blusa'],['rc2','Túnica'],['rc3','Moletom'],['rc4','Camiseta']],rp:[['rc1','Jeans claro'],['rc3','Jeans'],['rc4','Bermuda']],rs:[['rc1','Tênis roxo'],['rc3','Tênis cinza'],['rc4','Sandália'],['rc2','Sapatilha']]},
 f:{rt:[['ra9','Camiseta verde'],['ra2','Camiseta cinza'],['ra1','Moletom de zíper'],['ra12','Camisa'],['ra10','Colete'],['ra7','Cardigã'],['ra11','Casaco longo'],['ra6','Blazer'],['ra13','Terninho']],
    rp:[['ra9','Jeans claro'],['ra2','Jeans rasgado'],['ra12','Jeans'],['ra1','Bermuda jeans'],['ra7','Jeans escuro'],['ra11','Calça preta'],['ra13','Calça social']],
    rs:[['ra1','Tênis'],['ra9','Sapatilha'],['ra12','Sapato'],['ra2','Bota marrom'],['ra11','Mocassim']]},
 m:{rt:[['ra5','Camiseta'],['ra15','Polo listrada'],['ra16','Camiseta de botão'],['ra18','Moletom'],['ra3','Jaqueta com capuz'],['ra17','Agasalho'],['ra4','Jaqueta jeans'],['ra8','Paletó']],
    rp:[['ra5','Jeans'],['ra4','Jeans claro'],['ra16','Jeans escuro'],['ra15','Bermuda'],['ra3','Calça marrom'],['ra17','Calça de agasalho'],['ra18','Calça preta'],['ra8','Jeans azul']],
    rs:[['ra4','Tênis branco'],['ra5','Tênis preto'],['ra3','Tênis colorido'],['ra16','Tênis cinza'],['ra15','Tênis de lona'],['ra17','Tênis de corrida'],['ra8','Sapato social']]}};
const pecasDe=c=>{const R=REALISTAS.find(r=>r.id===c.rl),o={};for(const q of ['rt','rp','rs'])o[q]=c[q]||(R.p&&R.p[q])||R.id;
  if(o.rt==='rc2')o.rp='rc2';else if(o.rp==='rc2')o.rp='rc3';/* a túnica vem com a própria calça, que não existe sem ela */
  return o};
const ROBOS=[...FOFOS,
 {id:'amarelo',nome:'Robô amarelo',file:'models/robos/RobotExpressive.glb',alt:1.6,tint:/^Main$/,clips:{idle:'Idle',walk:'Walking',sim:'Yes',nao:'No',oi:'Wave',ajuda:'Wave',gostei:'ThumbsUp',pausa:'Sitting',pular:'Jump',acenar:'Wave',sentar:'Sitting'}},
 {id:'antena',nome:'Robô antena',file:'models/robos/George.glb',alt:1.75,clips:{idle:'Idle',walk:'Walk',sim:'Yes',nao:'No',oi:'Hello',ajuda:'Hello',gostei:'Dance',pausa:'Pickup',pular:'Jump',acenar:'Hello'}},
 {id:'olho',nome:'Robô olhão',file:'models/robos/Leela.glb',alt:1.6,clips:{idle:'Idle',walk:'Walk',sim:'Yes',nao:'No',oi:'Hello',ajuda:'Hello',gostei:'Dance',pausa:'Pickup',pular:'Jump',acenar:'Hello'}},
 {id:'grandao',nome:'Robô grandão',file:'models/robos/Mike.glb',alt:1.7,clips:{idle:'Idle',walk:'Walk',sim:'Yes',nao:'No',oi:'Hello',ajuda:'Hello',gostei:'Dance',pausa:'Pickup',pular:'Jump',acenar:'Hello'}},
 {id:'esguio',nome:'Robô esguio',file:'models/robos/Stan.glb',alt:1.8,clips:{idle:'Idle',walk:'Walk',sim:'Yes',nao:'No',oi:'Hello',ajuda:'Hello',gostei:'Dance',pausa:'Pickup',pular:'Jump',acenar:'Hello'}}];
const ACESSORIOS=[['oculos','Óculos'],['escuros','Óculos escuros'],['fones','Fones'],['bone','Boné'],['mochila','Mochila']];
const PELES=['#f6d7bb','#e8b993','#c98f63','#a8714a','#7f5135','#583624'];
const CABELOS=['#1d1714','#4b3020','#8b5a2b','#d8b46a','#b8452a','#e6e2da','#2f6fde','#e45ca0'];
const CORES=['#2f6fde','#e0553b','#22a06b','#f2b632','#8a5cd6','#e45ca0','#20a4b8','#3a3f4b','#f4f4f4'];

const has=(list,v)=>list.some(x=>x[0]===v);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function limpar(c){c=c&&typeof c==='object'?c:{};const s=(v,n)=>String(v==null?'':v).slice(0,n);
  const out={n:s(c.n,20).replace(/[\u0000-\u001f]/g,''),t:c.t==='r'?'r':c.t==='q'?'q':'p',g:c.g==='f'?'f':'m'};
  const P=PESSOA[out.g];
  out.h=has(P.cabeca,c.h)?c.h:P.cabeca[0][0];out.c=has(P.cima,c.c)?c.c:P.cima[0][0];out.l=has(P.baixo,c.l)?c.l:P.baixo[0][0];out.f=has(P.pes,c.f)?c.f:P.pes[0][0];
  out.k=PELES.includes(c.k)?c.k:PELES[1];out.hc=CABELOS.includes(c.hc)?c.hc:'';out.cc=CORES.includes(c.cc)?c.cc:'';out.lc=CORES.includes(c.lc)?c.lc:'';
  out.a=String(c.a||'').split('+').filter((x,i,a)=>has(ACESSORIOS,x)&&a.indexOf(x)===i).join('+');
  out.rl=REALISTAS.some(r=>r.id===c.rl)?c.rl:REALISTAS[0].id;{const R=REALISTAS.find(r=>r.id===out.rl);for(const q of ['rt','rp','rs'])out[q]=has(ROUPAS[R.k][q],c[q])?c[q]:'';out.fc=CORES.includes(c.fc)?c.fc:''}out.rb=ROBOS.some(r=>r.id===c.rb)?c.rb:ROBOS[0].id;out.s=CORES.includes(c.s)?c.s:CORES[0];out.rc=CORES.includes(c.rc)?c.rc:'';
  if(c.b&&!c.t){if(c.b==='robo'){out.t='r';out.rb='amarelo';out.rc=out.s}else if(c.b==='estudante'){out.g='f';out.h='Casual';out.c='Casual';out.l='Casual';out.f='Casual';out.a='oculos+fones'}}
  return out}
function sortear(n){const g=Math.random()<0.5?'m':'f',P=PESSOA[g];
  return limpar({n,t:'p',g,h:pick(P.cabeca)[0],c:pick(P.cima)[0],l:pick(P.baixo)[0],f:pick(P.pes)[0],k:pick(PELES),hc:Math.random()<0.6?'':pick(CABELOS.slice(0,6)),s:pick(CORES),a:Math.random()<0.4?pick(ACESSORIOS)[0]:''})}
const chave=c=>[c.t,c.g,c.h,c.c,c.l,c.f,c.k,c.hc,c.cc,c.lc,c.a,c.rb,c.rl,c.rt,c.rp,c.rs,c.fc,c.s,c.rc].join('|');

/* ---------- carregamento ---------- */
const DR='models/realistas/';
const loader=new T.GLTFLoader(),cache={},prog={};
function carregar(url){return cache[url]||(cache[url]=new Promise((ok,bad)=>loader.load(url,ok,x=>{if(x.total)prog[url]=x.loaded/x.total},e=>{delete cache[url];bad(e)})))}
function arquivos(c){if(c.t==='r'){const r=ROBOS.find(r=>r.id===c.rb);return r.fofo?[]:[r.file]}if(c.t==='q'){const p=pecasDe(c);return[...new Set([c.rl,p.rt,p.rp,p.rs])].map(id=>DR+REALISTAS.find(r=>r.id===id).file+'.glb')}const d=PESSOA[c.g].dir;return[...new Set([c.c,c.h,c.l,c.f])].map(f=>d+f+'.glb')}
function progresso(c){const fs=arquivos(c);if(!fs.length)return 1;return fs.reduce((a,f)=>a+(prog[f]==null?0:Math.min(1,prog[f])),0)/fs.length}
const lin=hex=>new T.Color(hex).convertSRGBToLinear();

/* ---------- superfície lisa ----------
   Os modelos de pessoa vêm facetados (cada triângulo com a sua própria sombra). Aqui as faces vizinhas passam a
   compartilhar a sombra, menos nas quinas de verdade; na cabeça, cada triângulo ainda vira quatro, com a curva refeita. */
function suavizar(g,refina){if(g.userData.lisa)return g.userData.lisa;let h=g.index?g.toNonIndexed():g.clone();const P=h.attributes.position,n=P.count,cos=Math.cos(62*Math.PI/180);
  const fn=new Float32Array(n),mapa=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),F=[];
  for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);c.fromBufferAttribute(P,i+2).sub(a);const f=b.cross(c).clone(),ar=f.length();f.multiplyScalar(1/(ar||1));F.push({x:f.x,y:f.y,z:f.z,w:ar});
    for(let j=0;j<3;j++){const k=Math.round(P.getX(i+j)*4e3)+','+Math.round(P.getY(i+j)*4e3)+','+Math.round(P.getZ(i+j)*4e3);let l=mapa.get(k);if(!l)mapa.set(k,l=[]);l.push(i/3);fn[i+j]=0;(h._k=h._k||[])[i+j]=l}}
  const N=new Float32Array(n*3),S=new Float32Array(n*3);
  for(let i=0;i<n;i++){const me=F[(i/3)|0];let x=0,y=0,z=0,X=0,Y=0,Z=0;for(const q of h._k[i]){const f=F[q];X+=f.x*f.w;Y+=f.y*f.w;Z+=f.z*f.w;if(f.x*me.x+f.y*me.y+f.z*me.z>cos){x+=f.x*f.w;y+=f.y*f.w;z+=f.z*f.w}}
    let l=Math.hypot(x,y,z)||1;N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l;l=Math.hypot(X,Y,Z)||1;S[i*3]=X/l;S[i*3+1]=Y/l;S[i*3+2]=Z/l}
  delete h._k;h.setAttribute('normal',new T.BufferAttribute(N,3));
  if(refina){const at=h.attributes,out=new T.BufferGeometry(),V=[[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5]],TRI=[0,3,5,3,1,4,5,4,2,3,4,5];
    for(const k in at){const s=at[k].itemSize,A=new at[k].array.constructor(n*4*s);out.setAttribute(k,new T.BufferAttribute(A,s,at[k].normalized))}
    const g3=(arr,i)=>[arr[i*3],arr[i*3+1],arr[i*3+2]],pos=at.position.array;let o=0;
    for(let i=0;i<n;i+=3)for(const v of TRI){const w=V[v],solo=v<3?v:-1;
      for(const k in at){const s=at[k].itemSize,A=at[k].array,B=out.attributes[k].array;if(k==='skinIndex'||k==='skinWeight')continue;for(let q=0;q<s;q++)B[o*s+q]=A[i*s+q]*w[0]+A[(i+1)*s+q]*w[1]+A[(i+2)*s+q]*w[2]}
      if(at.skinIndex){const m={};for(let j=0;j<3;j++)if(w[j])for(let q=0;q<4;q++){const wt=at.skinWeight.getX?at.skinWeight.array[(i+j)*4+q]:0;if(wt)m[at.skinIndex.array[(i+j)*4+q]]=(m[at.skinIndex.array[(i+j)*4+q]]||0)+wt*w[j]}
        const l=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,4);for(let q=0;q<4;q++){out.attributes.skinIndex.array[o*4+q]=l[q]?+l[q][0]:0;out.attributes.skinWeight.array[o*4+q]=l[q]?l[q][1]:0}}
      if(solo<0){const B=out.attributes.position.array,p=g3(B,o),d=[0,0,0];for(let j=0;j<3;j++)if(w[j]){const pj=g3(pos,i+j),nj=g3(S,i+j),t=(p[0]-pj[0])*nj[0]+(p[1]-pj[1])*nj[1]+(p[2]-pj[2])*nj[2];for(let q=0;q<3;q++)d[q]-=w[j]*t*nj[q]}for(let q=0;q<3;q++)B[o*3+q]+=0.7*d[q]}
      const NB=out.attributes.normal.array,l=Math.hypot(NB[o*3],NB[o*3+1],NB[o*3+2])||1;NB[o*3]/=l;NB[o*3+1]/=l;NB[o*3+2]/=l;o++}
    h=out}
  g.userData.lisa=h;return h}

/* ---------- pessoa ---------- */
const PARTE={cabeca:/_Head$/,baixo:/_(Legs|Pants)$/,pes:/_Feet$/};
const parteDe=n=>/_Head$/.test(n)?'cabeca':/_(Legs|Pants)$/.test(n)?'baixo':/_Feet$/.test(n)?'pes':/_(Body|Backpack)$/.test(n)?'cima':null;
function triPorMaterial(obj){const m=new Map();obj.traverse(x=>{if(x.isMesh){const n=x.geometry.index?x.geometry.index.count:x.geometry.attributes.position.count;m.set(x.material.name,(m.get(x.material.name)||0)+n)}});return m}
function corPrincipal(obj){let best=null,bn=0;for(const [k,n] of triPorMaterial(obj))if(!/^Skin/.test(k)&&n>bn){bn=n;best=k}return best}
async function montarPessoa(c){const P=PESSOA[c.g],url=f=>P.dir+f+'.glb';
  const G={};await Promise.all([...new Set([c.c,c.h,c.l,c.f])].map(async f=>{G[f]=await carregar(url(f))}));
  const o=T.SkeletonUtils.clone(G[c.c].scene);
  const ossos={};o.traverse(x=>{if(x.isBone)ossos[x.name]=x});
  const tirar=[];o.traverse(x=>{const p=parteDe(x.name);if(p&&p!=='cima'&&x.parent&&parteDe(x.parent.name)!==p)tirar.push(x)});tirar.forEach(x=>x.parent.remove(x));
  const partes={cima:o.children.length?null:null};
  for(const [parte,f] of [['cabeca',c.h],['baixo',c.l],['pes',c.f]]){
    const src=T.SkeletonUtils.clone(G[f].scene);let peca=null;src.traverse(x=>{if(!peca&&PARTE[parte].test(x.name))peca=x});if(!peca)continue;
    const destino=o.getObjectByName(peca.parent.name)||o;destino.add(peca);partes[parte]=peca;
    peca.traverse(m=>{if(m.isSkinnedMesh){const bs=m.skeleton.bones.map(b=>ossos[b.name]);if(bs.every(Boolean))m.bind(new T.Skeleton(bs,m.skeleton.boneInverses),m.bindMatrix)}})}
  o.traverse(x=>{if(parteDe(x.name)==='cima'&&!(x.parent&&parteDe(x.parent.name)==='cima')){(partes.cimas=partes.cimas||[]).push(x)}});
  const mats=[];
  const naCabeca=new Set();if(partes.cabeca)partes.cabeca.traverse(m=>naCabeca.add(m));
  o.traverse(m=>{if(m.isMesh){m.geometry=suavizar(m.geometry,naCabeca.has(m));m.frustumCulled=false;m.material=m.material.clone();mats.push(m.material);if(/^Skin$/.test(m.material.name))m.material.color.copy(lin(c.k))}});
  const cabelo=(P.cabeca.find(x=>x[0]===c.h)||[])[2]||[];
  if(c.hc&&partes.cabeca)partes.cabeca.traverse(m=>{if(m.isMesh&&cabelo.includes(m.material.name))m.material.color.copy(lin(c.hc)).multiplyScalar(m.material.name==='Eyebrows'?0.8:1)});
  if(c.cc&&partes.cimas){for(const p of partes.cimas){const k=corPrincipal(p);p.traverse(m=>{if(m.isMesh&&m.material.name===k)m.material.color.copy(lin(c.cc)).multiplyScalar(0.85)})}}
  if(c.lc&&partes.baixo){const k=corPrincipal(partes.baixo);partes.baixo.traverse(m=>{if(m.isMesh&&m.material.name===k)m.material.color.copy(lin(c.lc)).multiplyScalar(0.85)})}
  for(const m of mats){m.metalness=Math.min(m.metalness,0.3);m.roughness=/^Eye$/.test(m.name)?0.15:/^Skin/.test(m.name)?0.58:Math.max(m.roughness,0.7)}
  o.updateMatrixWorld(true);
  const B=n=>ossos[n];
  const b={hips:B('Hips'),abd:B('Abdomen'),torso:B('Torso'),chest:B('Chest'),neck:B('Neck'),head:B('Head'),
    ua:{L:B('UpperArmL'),R:B('UpperArmR')},la:{L:B('LowerArmL'),R:B('LowerArmR')},hand:{L:B('HandL'),R:B('HandR')},
    ul:{L:B('UpperLegL'),R:B('UpperLegR')},ll:{L:B('LowerLegL'),R:B('LowerLegR')},ft:{L:B('FootL'),R:B('FootR')}};
  acessorios(o,b,c,mats);
  const hp=new T.Vector3();b.head.getWorldPosition(hp);o.scale.multiplyScalar(1.47/hp.y);
  const rest=new Map();o.traverse(x=>{if(x.isBone)rest.set(x,x.quaternion.clone())});
  const hipY=b.hips.position.clone();o.updateMatrixWorld(true);const hw=new T.Vector3();b.hips.getWorldPosition(hw);
  return{model:o,mats,yaw:Math.PI,alto:1.7,anim:{tipo:'p',b,rest,hipY,hipH:hw.y,ph:0,mv:0,emo:null,emoT:0,emoAte:0,senta:null,sv:0,puloT:-1e9}}}

/* acessórios em geometria simples, presos ao osso da cabeça ou do peito; medidas na escala original (cabeça em y≈1,59) */
function acessorios(o,b,c,mats){if(!c.a)return;const set=new Set(c.a.split('+'));const hp=new T.Vector3();b.head.getWorldPosition(hp);const cp=new T.Vector3();b.chest.getWorldPosition(cp);
  const M=(col,o2={})=>{const m=new T.MeshStandardMaterial(Object.assign({color:lin(col),roughness:0.6,metalness:0.1},o2));mats.push(m);return m};
  const cor=c.s,add=(osso,g,pos)=>{g.position.copy(pos);g.traverse(x=>{if(x.isMesh){x.frustumCulled=false}});o.add(g);g.updateMatrixWorld(true);osso.attach(g)};
  if(set.has('oculos')||set.has('escuros')){const g=new T.Group(),esc=set.has('escuros'),fm=M(esc?'#15181d':'#20242b');
    for(const s of [-1,1]){const r=new T.Mesh(new T.TorusGeometry(0.03,0.006,8,24),fm);r.position.set(s*0.042,0,0);g.add(r);
      if(esc){const l=new T.Mesh(new T.CircleGeometry(0.029,20),M('#0d0f14',{transparent:true,opacity:0.88,metalness:0.4,roughness:0.2}));l.position.set(s*0.042,0,0.001);g.add(l)}
      const h=new T.Mesh(new T.BoxGeometry(0.006,0.006,0.13),fm);h.position.set(s*0.078,0.004,-0.065);g.add(h)}
    const ponte=new T.Mesh(new T.BoxGeometry(0.025,0.006,0.006),fm);ponte.position.set(0,0.008,0);g.add(ponte);
    add(b.head,g,new T.Vector3(0,hp.y+0.115,0.183))}
  if(set.has('fones')){const g=new T.Group(),m=M(cor),d=M('#2b2f38');
    const arco=new T.Mesh(new T.TorusGeometry(0.128,0.012,8,32,Math.PI),m);arco.rotation.z=0;g.add(arco);
    for(const s of [-1,1]){const cup=new T.Mesh(new T.CylinderGeometry(0.045,0.045,0.035,20),d);cup.rotation.z=Math.PI/2;cup.position.set(s*0.122,0,0);g.add(cup);const cap=new T.Mesh(new T.CylinderGeometry(0.036,0.036,0.012,20),m);cap.rotation.z=Math.PI/2;cap.position.set(s*0.143,0,0);g.add(cap)}
    add(b.head,g,new T.Vector3(0,hp.y+0.1,0.035))}
  if(set.has('bone')){const g=new T.Group(),m=M(cor);
    const cop=new T.Mesh(new T.SphereGeometry(0.136,24,12,0,Math.PI*2,0,Math.PI/2),m);cop.scale.set(1.07,0.86,1.14);g.add(cop);
    const aba=new T.Mesh(new T.CylinderGeometry(0.11,0.11,0.012,24,1,false,-Math.PI/2,Math.PI),m);aba.scale.set(1,1,0.95);aba.position.set(0,0.004,0.11);g.add(aba);
    const bot=new T.Mesh(new T.SphereGeometry(0.014,8,6),M('#f4f4f4'));bot.position.set(0,0.103,0);g.add(bot);
    add(b.head,g,new T.Vector3(0,hp.y+0.165,0.03))}
  if(set.has('mochila')){const g=new T.Group(),m=M(cor),d=M('#2b2f38');
    const corpo=new T.Mesh(new T.BoxGeometry(0.3,0.36,0.14),m);g.add(corpo);
    const bolso=new T.Mesh(new T.BoxGeometry(0.22,0.14,0.05),m);bolso.position.set(0,-0.09,-0.09);g.add(bolso);
    const tampa=new T.Mesh(new T.BoxGeometry(0.31,0.06,0.15),d);tampa.position.set(0,0.17,0);g.add(tampa);
    for(const s of [-1,1]){const al=new T.Mesh(new T.BoxGeometry(0.04,0.38,0.012),d);al.position.set(s*0.1,0.0,0.2);g.add(al);const al2=new T.Mesh(new T.BoxGeometry(0.04,0.012,0.14),d);al2.position.set(s*0.1,0.19,0.13);g.add(al2)}
    add(b.chest,g,new T.Vector3(0,cp.y-0.06,cp.z-0.155))}}

/* ---------- realista ---------- */
let infoP=null;const peleT={},geoP={};
const infoPecas=()=>infoP||(infoP=fetch(DR+'pecas.json').then(r=>{if(!r.ok)throw new Error('pecas');return r.json()}).catch(e=>{infoP=null;throw e}));
const mascara=f=>peleT[f]||(peleT[f]=new Promise((ok,bad)=>new T.TextureLoader().load(DR+f+'_pele.png',t=>{t.flipY=false;t.needsUpdate=true;ok(t)},null,e=>{delete peleT[f];bad(e)})));
const corpoDe=g=>{let m=null;g.scene.traverse(x=>{if(x.isSkinnedMesh&&x.material.name==='body')m=x});return m};
/* recorta do corpo inteiro só os triângulos de uma peça (0 cima, 1 baixo, 2 calçado) */
function recorte(f,malha,r,reg){if(geoP[f+reg])return geoP[f+reg];const I=malha.geometry.index.array,out=[];let i=0;for(let q=0;q<r.length;q+=2){const n=r[q+1]*3;if(r[q]===reg)for(let j=0;j<n;j++)out.push(I[i+j]);i+=n}
  const g=new T.BufferGeometry();for(const a in malha.geometry.attributes)g.setAttribute(a,malha.geometry.attributes[a]);g.setIndex(out);return geoP[f+reg]=g}
/* fecha os vãos entre peças de corpos diferentes: prolonga a borda aberta da malha por dentro da peça vizinha.
   q(z médio da borda / altura) escolhe a borda (qual=1: só a mais baixa, e abre mais para os ombros que para o peito); passos = [abre para fora (cm), sobe (cm)] */
function emendar(chave,g0,qual,passos){if(geoP[chave])return geoP[chave];const at=g0.attributes,P=at.position,I=g0.index.array,w=new Map(),W=new Int32Array(P.count);let alt=0;
  for(let i=0;i<P.count;i++)alt=Math.max(alt,P.getZ(i));
  const us=new Set(I);for(const i of us){const k=Math.round(P.getX(i)*20)+','+Math.round(P.getY(i)*20)+','+Math.round(P.getZ(i)*20);if(!w.has(k))w.set(k,i);W[i]=w.get(k)}
  const E=new Map();for(let t=0;t<I.length;t+=3)for(let j=0;j<3;j++){const a=I[t+j],b=I[t+(j+1)%3],x=W[a],y=W[b];if(x===y)continue;const k=x<y?x+'_'+y:y+'_'+x;if(E.has(k))E.set(k,null);else E.set(k,[a,b])}
  const bor=[...E.values()].filter(Boolean),pai=new Map(),acha=x=>{while(pai.get(x)!==x)x=pai.get(x);return x};for(const [a,b] of bor)for(const x of [W[a],W[b]])if(!pai.has(x))pai.set(x,x);for(const [a,b] of bor)pai.set(acha(W[a]),acha(W[b]));
  const an=new Map();for(const e of bor){const r=acha(W[e[0]]);if(!an.has(r))an.set(r,[]);an.get(r).push(e)}
  const zm=l=>l.reduce((t,e)=>t+P.getZ(e[0]),0)/l.length,baixa=[...an.values()].filter(l=>l.length>=8).sort((p,q)=>zm(p)-zm(q))[0],idx=Array.from(I),novo=[];let n=P.count;
  for(const l of an.values()){if(l.length<8)continue;let x=0,y=0,z=0;for(const [a] of l){x+=P.getX(a);y+=P.getY(a);z+=P.getZ(a)}x/=l.length;y/=l.length;z/=l.length;const ps=passos.find(p=>p.q(z/alt));if(!ps||(qual&&l!==baixa))continue;
    const cria=(i,[o,up])=>{const dx=P.getX(i)-x,dy=P.getY(i)-y,d=Math.hypot(dx,dy)||1;if(qual)o*=0.3+0.7*Math.abs(dx)/d;novo.push([i,dx/d*o,dy/d*o,up]);return n++};
    const an2=ps.p.map(()=>new Map()),v=(i,k)=>{if(k<0)return i;if(!an2[k].has(i))an2[k].set(i,cria(i,ps.p[k]));return an2[k].get(i)};
    for(const [a,b] of l)for(let k=0;k<ps.p.length;k++){const a0=v(a,k-1),b0=v(b,k-1),a1=v(a,k),b1=v(b,k);idx.push(b0,a0,a1,b0,a1,b1)}}
  const g=new T.BufferGeometry();for(const k in at){const a=at[k],s=a.itemSize,A=new a.array.constructor(n*s);A.set(a.array.subarray(0,P.count*s));novo.forEach((q,j)=>{for(let c=0;c<s;c++)A[(P.count+j)*s+c]=a.array[q[0]*s+c];if(k==='position'){A[(P.count+j)*3]+=q[1];A[(P.count+j)*3+1]+=q[2];A[(P.count+j)*3+2]+=q[3]}});g.setAttribute(k,new T.BufferAttribute(A,s,a.normalized))}
  g.setIndex(idx);return geoP[chave]=g}
/* mantém a camada de baixo (colo, cós da calça) por dentro da peça de cima: mede o raio da roupa em volta do corpo, em faixas de 1 cm e 5 graus */
const raioP={};
/* posições já na pose do personagem que veste a peça, em cm e com z para cima */
function vestido(m,inv){const p=m.geometry.attributes.position,A=new Float32Array(p.count*3),v=new T.Vector3(),M=inv.clone().multiply(m.matrixWorld);for(const i of new Set(m.geometry.index.array)){v.fromBufferAttribute(p,i);m.boneTransform(i,v);v.applyMatrix4(M);A[i*3]=v.x;A[i*3+1]=v.y;A[i*3+2]=v.z}return new T.BufferAttribute(A,3)}
function raios(chave,P,I,x0,y0){if(raioP[chave])return raioP[chave];const m=new Map(),a=[0,0,0],b=[0,0,0],c=[0,0,0],le=(o,i)=>{o[0]=P.getX(i);o[1]=P.getY(i);o[2]=P.getZ(i)},ds=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  for(let t=0;t<I.length;t+=3){le(a,I[t]);le(b,I[t+1]);le(c,I[t+2]);const n=Math.min(12,Math.max(1,Math.ceil(Math.max(ds(a,b),ds(b,c),ds(a,c))/0.6)));
    for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,w=1-u-v,x=a[0]*w+b[0]*u+c[0]*v-x0,y=a[1]*w+b[1]*u+c[1]*v-y0,z=a[2]*w+b[2]*u+c[2]*v,r=Math.hypot(x,y);if(r<0.5)continue;const k=Math.round(z)*100+(Math.floor((Math.atan2(y,x)/Math.PI+1)*36)%72),q=m.get(k);if(q===undefined||r<q)m.set(k,r)}}
  return raioP[chave]=m}
function prender(chave,g0,V,mapa,x0,y0,folga,zMax,min){const g=new T.BufferGeometry();for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.setIndex(g0.index);const p=g0.attributes.position.clone();
  for(const i of new Set(g0.index.array)){const z=V.getZ(i);if(z>zMax)continue;const x=V.getX(i)-x0,y=V.getY(i)-y0,r=Math.hypot(x,y),an=Math.floor((Math.atan2(y,x)/Math.PI+1)*36);let l=1e9;
    for(let dz=-1;dz<=1;dz++)for(let da=-1;da<=1;da++){const q=mapa.get((Math.round(z)+dz)*100+((an+da+72)%72));if(q!==undefined&&q<l)l=q}
    if(r>l-folga){const f=Math.max(min,(l-folga)/r);p.setX(i,p.getX(i)+x*(f-1));p.setY(i,p.getY(i)+y*(f-1))}}
  g.setAttribute('position',p);return g}
/* tecido na cor escolhida, mantendo dobras e costuras; a pele que aparece acompanha o tom do rosto */
function tecido(mat,masc,cor,lum,ganho,teto){mat.onBeforeCompile=sh=>{sh.uniforms.uPele={value:masc};sh.uniforms.uCor={value:cor||new T.Color(1,1,1)};sh.uniforms.uUsa={value:cor?1:0};sh.uniforms.uLum={value:lum};sh.uniforms.uGan={value:ganho};sh.uniforms.uTeto={value:teto};
  sh.fragmentShader='uniform sampler2D uPele;uniform vec3 uCor;uniform float uUsa;uniform float uLum;uniform vec3 uGan;uniform vec3 uTeto;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float pl=texture2D(uPele,vUv).r;vec3 b0=diffuseColor.rgb;float lz=pow(max(dot(b0,vec3(0.2126,0.7152,0.0722)),0.0004)/uLum,0.75);diffuseColor.rgb=mix(mix(b0,min(uCor*clamp(lz,0.12,1.7),vec3(1.0)),uUsa),min(b0*uGan,uTeto),pl);}')}}
async function montarRealista(c){const R=REALISTAS.find(r=>r.id===c.rl),ps=pecasDe(c),arq=id=>REALISTAS.find(r=>r.id===id).file,[gltf,info,...doa]=await Promise.all([carregar(DR+R.file+'.glb'),infoPecas(),...['rt','rp','rs'].map(q=>Promise.all([carregar(DR+arq(ps[q])+'.glb'),mascara(arq(ps[q]))]))]);const o=T.SkeletonUtils.clone(gltf.scene),mats=[],O={};
  let velho=null;o.traverse(x=>{if(x.isBone)O[x.name]=x;if(x.isSkinnedMesh&&x.material.name==='body')velho=x});
  const pai=velho.parent,calc=[],pecas=[];pai.remove(velho);
  /* o pé acompanha o calçado (salto ou sola reta) */
  if(ps.rs!==R.id)doa[2][0].scene.traverse(x=>{if(x.isBone&&/_(Foot|Toe0)$/.test(x.name)&&O[x.name]){O[x.name].quaternion.copy(x.quaternion)}});
  ['rt','rp','rs'].forEach((q,i)=>{const f=arq(ps[q]),m0=corpoDe(doa[i][0]),d=info[f],geo0=i===0&&ps.rt==='ra4'&&ps.rp!=='ra4'?emendar(f+'0b',recorte(f,m0,d.r,0),0,[{q:h=>h<0.8,p:[[0,-4],[0,-8]]}]):recorte(f,m0,d.r,i),
      geo=i===1&&ps.rt!==ps.rp?emendar(f+'1a',geo0,0,[{q:h=>h>0.8,p:[[-0.4,5],[-0.8,16]]},{q:h=>h<0.3,p:[[-0.3,-4],[-0.6,-8]]}]):i===1&&ps.rs!==ps.rp?emendar(f+'1b',geo0,0,[{q:h=>h<0.3,p:[[-0.3,-4],[-0.6,-8]]}]):geo0,
      m=new T.SkinnedMesh(geo,m0.material.clone());m.material.name='body';m.name=q;m.position.copy(m0.position);m.quaternion.copy(m0.quaternion);m.scale.copy(m0.scale);
    const cr=c[['cc','lc','fc'][i]],mA=info[R.file].m;tecido(m.material,doa[i][1],cr?lin(cr):null,Math.max(0.004,d.l[i]),new T.Vector3(...mA.map((v,j)=>Math.min(8,Math.max(0.05,v/d.m[j])))),new T.Vector3(...mA.map(v=>f===R.file?1:Math.min(1,v*1.18))));
    pai.add(m);m.bind(new T.Skeleton(m0.skeleton.bones.map(b=>O[b.name]),m0.skeleton.boneInverses),m0.bindMatrix);if(i===2)calc.push(m);if(i<2)m.material.side=T.DoubleSide;pecas.push(m)});
  /* gola mais aberta que a original: o pescoço continua por baixo da roupa */
  {const rosto=[];o.traverse(x=>{if(x.isSkinnedMesh&&x.material.name==='head')rosto.push(x)});const h=rosto[0],troca=(m,k,f)=>{m.geometry=geoP[k]||(geoP[k]=f())};
    if(ps.rt!==R.id)troca(h,R.file+'g',()=>emendar(R.file+'g',h.geometry,1,[{q:()=>true,p:[[2,-1.5],[4.5,-4.6],[6,-9]]}]));
    if(ps.rt!==R.id||ps.rt!==ps.rp){o.updateMatrixWorld(true);const inv=h.matrixWorld.clone().invert(),kr=R.id+ps.rt,kf=h=>h.reduce((t,v)=>t+v,0)/(h.length||1);let vt=null;const topo=()=>vt||(vt=vestido(pecas[0],inv)),I0=pecas[0].geometry.index.array;
      if(ps.rt!==R.id)troca(h,kr+'gola',()=>{const V=vestido(h,inv),l=[...new Set(h.geometry.index.array)];let mn=1e9,mx=0;for(const i of l){mn=Math.min(mn,V.getZ(i));mx=Math.max(mx,V.getZ(i))}const n=l.filter(i=>{const z=V.getZ(i);return z>mn+(mx-mn)*0.34&&z<mn+(mx-mn)*0.46}),x=kf(n.map(i=>V.getX(i))),Q=topo(),tr=[...new Set(I0)].filter(i=>Math.abs(Q.getX(i)-x)<9&&Q.getZ(i)>mn-9&&Q.getZ(i)<mn+1),y=R.k==='c'?kf(tr.map(i=>Q.getY(i))):kf(n.map(i=>V.getY(i)));return prender('',h.geometry,V,raios(kr+'n',topo(),I0,x,y),x,y,0.5,mn+(mx-mn)*0.48,0.05)});
      if(ps.rt!==ps.rp)troca(pecas[1],kr+ps.rp+(ps.rs!==ps.rp?'b':'a')+'cos',()=>{const V=vestido(pecas[1],inv),l=[...new Set(pecas[1].geometry.index.array)],mx=l.reduce((t,i)=>Math.max(t,V.getZ(i)),0),n=l.filter(i=>V.getZ(i)>mx-22),x=kf(n.map(i=>V.getX(i))),y=kf(n.map(i=>V.getY(i)));return prender('',pecas[1].geometry,V,raios(kr+ps.rp+'q',topo(),I0,x,y),x,y,0.7,1e9,0.84)})}}
  o.traverse(x=>{if(x.isMesh){x.frustumCulled=false;if(!/^r[tps]$/.test(x.name))x.material=x.material.clone();x.material.roughness=x.material.name==='head'?0.62:0.82;if(x.material.map)x.material.map.anisotropy=8;mats.push(x.material)}});
  const g=new T.Group();g.add(o);g.updateMatrixWorld(true);const B=n=>O['B_'+n];
  const b={hips:B('Pelvis'),abd:B('Spine'),torso:B('Spine1'),chest:B('Spine2'),neck:B('Neck'),head:B('Head'),ua:{L:B('L_UpperArm'),R:B('R_UpperArm')},la:{L:B('L_Forearm'),R:B('R_Forearm')},hand:{L:B('L_Hand'),R:B('R_Hand')},ul:{L:B('L_Thigh'),R:B('R_Thigh')},ll:{L:B('L_Calf'),R:B('R_Calf')},ft:{L:B('L_Foot'),R:B('R_Foot')}};
  let topo=0;const v=new T.Vector3();
  {let mn=1e9;const m=calc[0],p=m.geometry.attributes.position,I=m.geometry.index.array;for(let i=0;i<I.length;i+=3){v.fromBufferAttribute(p,I[i]);m.boneTransform(I[i],v);v.applyMatrix4(m.matrixWorld);mn=Math.min(mn,v.y)}if(mn<1e8){o.position.y-=mn;g.updateMatrixWorld(true)}}
  o.traverse(m=>{if(m.isSkinnedMesh){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=5){v.fromBufferAttribute(p,i);m.boneTransform(i,v);v.applyMatrix4(m.matrixWorld);topo=Math.max(topo,v.y)}}});
  g.scale.setScalar(R.alt/(topo||1));g.updateMatrixWorld(true);const rest=new Map();for(const n in O)rest.set(O[n],O[n].quaternion.clone());const hw=new T.Vector3();b.hips.getWorldPosition(hw);
  const limpa=[];acessoriosReal(g,b,B,c,mats,limpa);
  /* pálpebras: ossos que descem para piscar */
  const palp=[];for(const L of ['L','R']){const c1=B(L+'EyeBlinkTop'),c2=B(L+'EyeBlinkBottom');if(c1&&c2)palp.push({o:c1,p0:c1.position.clone(),d:c1.parent.worldToLocal(c2.getWorldPosition(new T.Vector3())).sub(c1.position)})}
  return{model:g,mats,limpa,yaw:Math.PI,alto:R.alt,anim:{tipo:'p',b,rest,palp,pisca:performance.now()+2000,hipY:b.hips.position.clone(),hipH:hw.y,ph:0,mv:0,emo:null,emoT:0,emoAte:0,senta:null,sv:0,puloT:-1e9}}}

/* acessórios dos realistas: medidos no corpo de cada um (em metros, de frente para +z) e presos ao osso */
function acessoriosReal(g,b,B,c,mats,limpa){if(!c.a)return;const set=new Set(c.a.split('+')),v=new T.Vector3(),cab=[],tro=[],cra=[];g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),k=g.scale.x;
  const le=B('LEye').getWorldPosition(new T.Vector3()),re=B('REye').getWorldPosition(new T.Vector3()),E=le.clone().add(re).multiplyScalar(0.5),de=Math.abs(le.x-re.x)/2,cp=b.chest.getWorldPosition(new T.Vector3());
  g.traverse(m=>{if(!m.isSkinnedMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);m.boneTransform(i,v);v.applyMatrix4(m.matrixWorld);if(v.y>E.y-0.06&&Math.abs(v.x-E.x)<0.25){const q=[v.x-E.x,v.y,v.z];cab.push(q);if(m.material.name==='head')cra.push(q)}else if(Math.abs(v.y-cp.y)<0.16&&Math.abs(v.x-E.x)<0.11)tro.push([v.x-E.x,v.y,v.z])}});
  const mx=(l,f)=>l.reduce((a,p)=>Math.max(a,f(p)),-1e9),faixa=(y0,y1,l=cab)=>l.filter(p=>p[1]>y0&&p[1]<y1);
  const M=(col,o={})=>{const m=new T.MeshStandardMaterial(Object.assign({color:lin(col),roughness:0.55,metalness:0.08},o));mats.push(m);return m};
  const cor=c.s,mesh=(p,ge,m,x=0,y=0,z=0)=>{const o=new T.Mesh(ge,m);o.frustumCulled=false;o.position.set(x,y,z);p.add(o);return o};
  const por=(osso,o,x,y,z)=>{o.position.set(x,y,z).applyMatrix4(inv);o.scale.setScalar(1/k);g.add(o);g.updateMatrixWorld(true);osso.attach(o)};
  const topo=mx(cab,p=>p[1]),olhos=faixa(E.y-0.02,E.y+0.02),lado=mx(olhos,p=>Math.abs(p[0]));
  if(set.has('oculos')||set.has('escuros')){const o=new T.Group(),esc=set.has('escuros'),fm=M(esc?'#15181d':'#20242b',{roughness:0.35}),rl=de*0.8,frente=mx(olhos.filter(p=>Math.abs(p[0])<de*1.5),p=>p[2])+0.004;
    const lente=M(esc?'#0d0f14':'#dcecff',{transparent:true,opacity:esc?0.9:0.14,roughness:0.12});lente.userData.op=lente.opacity;
    for(const s of [-1,1]){const r=mesh(o,new T.TorusGeometry(rl,0.0028,10,36),fm,s*de*1.04);r.scale.y=0.86;const l=mesh(o,new T.CircleGeometry(rl,32),lente,s*de*1.04,0,0.0005);l.scale.y=0.86;
      const x0=de*1.04+rl,x1=Math.max(x0,lado*0.93),h=mesh(o,new T.BoxGeometry(0.0035,0.005,Math.hypot(0.1,x1-x0)),fm,s*(x0+x1)/2,0.006,-0.05);h.rotation.y=-s*Math.atan2(x1-x0,0.1)}
    mesh(o,new T.BoxGeometry(Math.max(0.006,2*(de*1.04-rl)+0.004),0.004,0.004),fm,0,0.006,0);por(b.head,o,E.x,E.y-0.003,frente)}
  if(set.has('bone')){const o=new T.Group(),m=M(cor,{roughness:0.8}),y0=E.y+0.05,rx=mx(faixa(y0,y0+0.05,cra),p=>Math.abs(p[0]))+0.012,zf=mx(faixa(y0,y0+0.035,cra),p=>p[2])+0.012,zt=mx(faixa(y0+0.01,y0+0.06,cra),p=>-p[2])+0.012,rz=(zf+zt)/2,ry=mx(cra,p=>p[1])-y0+0.02,zc=(zf-zt)/2;
    /* o cabelo que passaria para fora do boné é recolhido para dentro */
    const u=new T.Vector3();g.traverse(q=>{if(!q.isSkinnedMesh||q.material.name==='body')return;const p0=q.geometry.attributes.position;let ge=null;for(let i=0;i<p0.count;i++){v.fromBufferAttribute(p0,i);q.boneTransform(i,v);v.applyMatrix4(q.matrixWorld);if(v.y<y0-0.004)continue;const f=Math.hypot((v.x-E.x)/rx,(v.z-zc)/rz,Math.max(0,v.y-y0)/ry);if(f<0.95)continue;
      if(!ge){ge=q.geometry.clone();limpa.push(ge)}const t=0.95/f;u.set(E.x+(v.x-E.x)*t,y0+(v.y-y0)*t,zc+(v.z-zc)*t);q.worldToLocal(u);ge.attributes.position.setXYZ(i,u.x,u.y,u.z)}if(ge)q.geometry=ge});
    const cp2=mesh(o,new T.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI/2),m);cp2.scale.set(rx,ry,rz);const ab=mesh(o,new T.SphereGeometry(1,32,8,0,Math.PI,Math.PI*0.36,Math.PI*0.14),m,0,0,rz*0.42);ab.material=m.clone();ab.material.side=T.DoubleSide;mats.push(ab.material);ab.scale.set(rx*0.86,0.035,rz*0.42+0.085);ab.position.y=-0.002;
    const fx=mesh(o,new T.TorusGeometry(1,0.02,8,48),m);fx.rotation.x=Math.PI/2;fx.scale.set(rx,rz,0.25);mesh(o,new T.SphereGeometry(0.009,12,8),m,0,ry,0);por(b.head,o,E.x,y0,zc)}
  if(set.has('fones')){const o=new T.Group(),m=M(cor),d=M('#2b2f38'),bn=set.has('bone')?0.012:0,ye=E.y-0.012,zo=E.z-0.075,rx=mx(cab.filter(p=>p[1]>ye-0.02&&Math.abs(p[2]-zo)<0.05),p=>Math.abs(p[0]))+0.008+bn,ry=mx(cab.filter(p=>Math.abs(p[2]-zo)<0.06),p=>p[1])-ye+0.012+bn;
    const n=[];for(let i=0;i<=32;i++){const a=Math.PI*i/32;n.push(new T.Vector3(Math.cos(a)*rx,Math.sin(a)*ry,0))}mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(n),48,0.008,10),m).scale.z=1.7;
    for(const s of [-1,1]){const q=mesh(o,new T.CylinderGeometry(0.036,0.038,0.026,28),d,s*(rx-0.002),0,0);q.rotation.z=Math.PI/2;const t=mesh(o,new T.CylinderGeometry(0.03,0.033,0.01,28),m,s*(rx+0.015),0,0);t.rotation.z=-s*Math.PI/2}
    por(b.head,o,E.x,ye,zo)}
  if(set.has('mochila')){const o=new T.Group(),m=M(cor,{roughness:0.8}),d=M('#2b2f38'),zt=-mx(tro,p=>-p[2]),fr=mx(tro.filter(p=>p[1]>cp.y-0.05),p=>p[2]),e=topo/1.75;
    const cx=(p,w,h,z,m2,x,y,zz)=>{const ge=new T.SphereGeometry(1,32,24),a=ge.attributes.position,nn=ge.attributes.normal,R=[w/2,h/2,z/2];for(let i=0;i<a.count;i++){const u=[a.getX(i),a.getY(i),a.getZ(i)],l=Math.pow(u.reduce((t,q)=>t+q*q*q*q*q*q,0),1/6),q=u.map(t=>t/l),t=q.map((r,j)=>r*r*r*r*r/R[j]),L=Math.hypot(...t)||1;a.setXYZ(i,q[0]*R[0],q[1]*R[1],q[2]*R[2]);nn.setXYZ(i,t[0]/L,t[1]/L,t[2]/L)}return mesh(p,ge,m2,x,y,zz)};
    cx(o,0.29*e,0.38*e,0.14,m,0,-0.06,-0.065);cx(o,0.21*e,0.15*e,0.06,m,0,-0.14*e,-0.14);cx(o,0.2*e,0.02,0.03,d,0,0.02,-0.135);
    const sup=faixa(cp.y-0.05,cp.y+0.4,(()=>{const l=[];g.traverse(q=>{if(q.isSkinnedMesh&&q.material.name==='body'){const p=q.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.boneTransform(i,v);v.applyMatrix4(q.matrixWorld);l.push([v.x-E.x,v.y,v.z])}}});return l})());
    const xs=0.1*e,col=sup.filter(p=>Math.abs(Math.abs(p[0])-xs)<0.03),om=mx(col,p=>p[1]);
    for(const s of [-1,1]){const pt=[[xs,0.1*e,-0.03],[xs,om-cp.y+0.004,(zt+fr)/2-zt-0.02],[xs,om-cp.y-0.06,mx(col.filter(p=>Math.abs(p[1]-om+0.06)<0.025),p=>p[2])-zt+0.006],[xs*1.05,-0.02,mx(col.filter(p=>Math.abs(p[1]-cp.y+0.02)<0.03),p=>p[2])-zt+0.006],[xs*1.45,-0.17,(fr-zt)*0.55],[xs*1.2,-0.2,0]].map(p=>new T.Vector3(s*p[0],p[1],p[2]));
      const cv=new T.CatmullRomCurve3(pt),N=40,P=[],I=[];for(let i=0;i<=N;i++){const q=cv.getPoint(i/N);P.push(q.x-0.017,q.y,q.z,q.x+0.017,q.y,q.z);if(i<N){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setIndex(I);ge.computeVertexNormals();d.side=T.DoubleSide;mesh(o,ge,d)}
    por(b.chest,o,E.x,cp.y,zt)}}

/* ---------- robô ---------- */
async function montarRobo(c){const R=ROBOS.find(r=>r.id===c.rb);if(R.fofo)return window.Robozinhos.montar(c);const gltf=await carregar(R.file);
  const o=T.SkeletonUtils.clone(gltf.scene);const mats=[];
  o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.material=m.material.clone();mats.push(m.material);
    if(c.rc&&(R.tint?R.tint.test(m.material.name):true)){if(R.tint)m.material.color.copy(lin(c.rc));else m.material.color.copy(lin(c.rc)).lerp(new T.Color(1,1,1),0.15)}}});
  const mx=new T.AnimationMixer(o),acts={};for(const k in R.clips){const cl=gltf.animations.find(a=>a.name===R.clips[k]);if(cl)acts[k]=mx.clipAction(cl)}
  acts.idle.play();mx.update(0);o.updateMatrixWorld(true);
  const bb=new T.Box3();o.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))}});
  const h=Math.max(0.01,bb.max.y-Math.min(0,bb.min.y));o.scale.multiplyScalar(R.alt/h);
  return{model:o,mats,yaw:Math.PI,alto:R.alt,anim:{tipo:'r',mx,acts,cur:'idle',emote:null,emoteUntil:0,senta:null,sv:0,puloT:-1e9}}}

async function montar(c){c=limpar(c);const r=c.t==='r'?await montarRobo(c):c.t==='q'?await montarRealista(c):await montarPessoa(c);r.model.rotation.y=r.yaw;
  r.model.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true}});return r}

/* ---------- animação ---------- */
const v1=new T.Vector3(),v2=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),qm=new T.Quaternion(),AX=new T.Vector3(),AY=new T.Vector3();
const dir=(x,y,z)=>new T.Vector3(x,y,z).normalize().applyQuaternion(qm);
function mirar(osso,filho,d){osso.getWorldPosition(v1);filho.getWorldPosition(v2);v2.sub(v1).normalize();q1.setFromUnitVectors(v2,d);osso.getWorldQuaternion(q2);q1.multiply(q2);osso.parent.getWorldQuaternion(q2);osso.quaternion.copy(q2.invert().multiply(q1));osso.updateMatrixWorld(true)}
function girar(osso,eixo,ang){if(!ang)return;osso.parent.getWorldQuaternion(q2);v1.copy(eixo).applyQuaternion(q2.invert());q1.setFromAxisAngle(v1,ang);osso.quaternion.premultiply(q1);osso.updateMatrixWorld(true)}
const DUR={oi:2600,sim:2000,nao:2000,ajuda:4500,gostei:2600,pausa:3500};
function gesto(r,k){const a=r.anim,now=performance.now();
  if(a.tipo==='r'){const act=a.acts[k];if(!act)return;if(a.emote&&a.emote!==act)a.emote.fadeOut(0.25);act.reset().setLoop(T.LoopRepeat,Infinity).fadeIn(0.25).play();a.emote=act;a.emoteUntil=now+Math.min(4000,Math.max(1800,act.getClip().duration*1000));if(a.cur)a.acts[a.cur].fadeOut(0.25);a.cur=null;return}
  if(k==='pular'){a.puloT=now;return}
  if(k==='acenar')k='oi';
  a.emo=k;a.emoT=now;a.emoAte=now+(DUR[k]||2000)}
/* sentar: altura do assento em metros (0 = chão); null = de pé */
function sentar(r,h){const a=r.anim;a.senta=h==null?null:Math.max(0,Math.min(0.6,+h||0));
  if(a.tipo==='r'&&a.acts.sentar){if(a.senta!=null){if(a.cur)a.acts[a.cur].fadeOut(0.25);a.acts.sentar.reset().setLoop(T.LoopRepeat,Infinity).fadeIn(0.25).play();a.cur='sentar'}}}
function passo(r,andando,dt,now,calmo){const a=r.anim;
  if(a.tipo==='f'){window.Robozinhos.passo(r,andando,dt,now,calmo);return}
  if(a.tipo==='r'){if(a.emote&&now>a.emoteUntil){a.emote.fadeOut(0.3);a.emote=null}
    if(!a.emote){const want=a.senta!=null&&a.acts.sentar?'sentar':andando&&a.acts.walk?'walk':'idle';if(want!==a.cur){if(a.cur)a.acts[a.cur].fadeOut(0.25);a.acts[want].reset().fadeIn(0.25).play();a.cur=want}}
    if(a.acts.walk)a.acts.walk.timeScale=1.35;
    a.sv+=((a.senta!=null?1:0)-a.sv)*Math.min(1,dt*6);
    const pt=(now-a.puloT)/1000,pulo=pt>=0&&pt<0.75?Math.sin(Math.PI*pt/0.75)*(calmo?0.3:0.5):0;
    r.model.position.y=pulo+(a.acts.sentar?(a.senta||0)*0.85:-0.28)*a.sv;
    a.mx.update(calmo?dt*0.85:dt);return}
  const o=r.model,b=a.b;
  if(a.palp){if(now>a.pisca+150)a.pisca=now+2600+Math.random()*3000;const f=now>a.pisca?Math.sin(Math.PI*Math.min(1,(now-a.pisca)/150)):0;for(const p of a.palp)p.o.position.copy(p.p0).addScaledVector(p.d,f*0.9)}
  for(const [bone,q] of a.rest)bone.quaternion.copy(q);
  b.hips.position.copy(a.hipY);
  a.mv+=((andando?1:0)-a.mv)*Math.min(1,dt*8);
  if(andando)a.ph+=dt*Math.PI*2*(calmo?1.35:2.05);
  a.sv+=((a.senta!=null?1:0)-a.sv)*Math.min(1,dt*6);const sv=a.sv;
  const pt=(now-a.puloT)/1000,noAr=pt>=0&&pt<0.75,pulo=noAr?Math.sin(Math.PI*pt/0.75)*(calmo?0.3:0.5):0,agacha=pt>0.6&&pt<0.95?Math.sin(Math.PI*(pt-0.6)/0.35):0;
  o.position.y=pulo-(a.hipH-((a.senta||0)+0.07))*sv-0.08*agacha;
  const mv=a.mv,s=Math.sin(a.ph),t=now/1000,amp=calmo?0.75:1;
  o.updateMatrixWorld(true);o.getWorldQuaternion(qm);
  AX.set(1,0,0).applyQuaternion(qm);AY.set(0,1,0).applyQuaternion(qm);
  /* corpo: respiração e balanço da caminhada */
  girar(b.chest,AX,0.02*Math.sin(t*1.7)*(1-mv));
  girar(b.hips,AY,0.08*s*mv*amp);girar(b.chest,AY,-0.12*s*mv*amp);
  b.hips.position.y=a.hipY.y*(1-0.012*mv*Math.abs(Math.cos(a.ph)));
  /* pernas */
  const mvp=mv*(1-sv);
  for(const [L,sg] of [['L',1],['R',-1]]){const sw=sg*s;girar(b.ul[L],AX,-0.55*sw*mvp*amp-1.5*sv-0.35*agacha-(noAr?0.25:0));girar(b.ll[L],AX,Math.max(0,Math.sin(a.ph+(sg>0?0:Math.PI)-0.6))*0.95*mvp*amp+1.5*sv*(a.senta>0.2?1:0.15)+0.6*agacha+(noAr?0.45:0));girar(b.ul[L],AY,-sg*0.12*sv)}
  girar(b.chest,AX,0.1*sv+0.08*mvp);
  /* braços: abaixados, balançando ao andar */
  const e=now<a.emoAte?a.emo:null,et=(now-a.emoT)/1000,ent=Math.min(1,et*4,(a.emoAte-now)/250);
  for(const [L,sg] of [['L',1],['R',-1]]){const sw=-sg*s*mvp*amp;
    if(noAr){mirar(b.ua[L],b.la[L],dir(sg*0.5,0.85,0.1));mirar(b.la[L],b.hand[L],dir(sg*0.2,1,0.05))}
    else if(sv>0.5){mirar(b.ua[L],b.la[L],dir(sg*0.1,-0.95,0.32));mirar(b.la[L],b.hand[L],dir(-sg*0.08,-0.55,0.85))}
    else{mirar(b.ua[L],b.la[L],dir(sg*0.16,-1,0.05+0.75*sw));mirar(b.la[L],b.hand[L],dir(sg*0.06,-1,0.22+0.8*sw+0.45*mvp))}}
  if(e&&ent>0){const k=ent;const mix=(d1,d2)=>d1.lerp(d2,k).normalize();
    if(e==='oi'){const R='R',sg=-1;mirar(b.ua[R],b.la[R],dir(sg*0.62,0.72,0.12));mirar(b.la[R],b.hand[R],dir(sg*(0.18+(calmo?0.18:0.42)*Math.sin(et*9)),1,0.12))}
    else if(e==='ajuda'){mirar(b.ua.R,b.la.R,dir(-0.18,1,0.05));mirar(b.la.R,b.hand.R,dir(-0.04,1,0.02));girar(b.head,AX,-0.08*k)}
    else if(e==='sim'){girar(b.head,AX,(0.12+0.22*Math.max(0,Math.sin(et*8)))*k*amp)}
    else if(e==='nao'){girar(b.head,AY,0.42*Math.sin(et*7.5)*k*amp)}
    else if(e==='gostei'){const cl=Math.abs(Math.sin(et*(calmo?6:9)));
      for(const [L,sg] of [['L',1],['R',-1]]){mirar(b.ua[L],b.la[L],dir(sg*0.35,-0.35,0.85));mirar(b.la[L],b.hand[L],dir(-sg*(0.2+0.5*cl),0.42,0.8))}}
    else if(e==='pausa'){mirar(b.ua.R,b.la.R,dir(-0.35,-0.35,0.85));mirar(b.la.R,b.hand.R,dir(0.12,1,0.12));
      mirar(b.ua.L,b.la.L,dir(0.25,0.15,0.95));mirar(b.la.L,b.hand.L,dir(-1,0.02,0.05));girar(b.head,AX,0.08*k)}}}

/* sorteio só entre peças do mesmo corpo */
function sortearRealista(n){const R=pick(REALISTAS),L=ROUPAS[R.k],q=k=>Math.random()<0.35?'':pick(L[k])[0],k=()=>Math.random()<0.55?'':pick(CORES);return limpar({n,t:'q',rl:R.id,rt:q('rt'),rp:q('rp'),rs:q('rs'),cc:k(),lc:k(),fc:k(),s:pick(CORES),a:Math.random()<0.4?pick(ACESSORIOS)[0]:''})}
window.Avatares={sortearRealista,PESSOA,ROBOS,REALISTAS,ROUPAS,pecasDe,ACESSORIOS,PELES,CABELOS,CORES,limpar,sortear,chave,montar,gesto,passo,sentar,progresso,arquivos};
})();
