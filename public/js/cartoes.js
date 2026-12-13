/* Sala Imersiva: cartões de comunicação alternativa.
   Desenhos próprios, em SVG simples, para não depender de bancos de pictogramas com licença restrita.
   Cada cartão tem chave, texto, grupo e desenho. O texto aparece sempre junto do desenho. */
(function(){
'use strict';
const GRUPOS=[{k:'sent',nome:'Como estou',cor:'#8a5cd6'},{k:'ped',nome:'Pedidos',cor:'#d99a0b'},{k:'resp',nome:'Respostas',cor:'#22a06b'},{k:'conv',nome:'Conversa',cor:'#2f6fde'}];
const L='stroke="#1d2433" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const rosto=(boca,extra='',cor='#ffd66b')=>`<circle cx="32" cy="33" r="22" fill="${cor}" ${L}/><circle cx="24" cy="29" r="2.8" fill="#1d2433"/><circle cx="40" cy="29" r="2.8" fill="#1d2433"/>${boca}${extra}`;
const SORRISO='<path d="M22 39 Q32 47 42 39" fill="none" '+L+'/>';
const RISO='<path d="M20 37 Q32 52 44 37 Z" fill="#fff" '+L+'/>';
const TRISTE='<path d="M22 45 Q32 37 42 45" fill="none" '+L+'/>';
const RETA='<path d="M23 43 L41 43" fill="none" '+L+'/>';
const ONDA='<path d="M21 43 Q26 39 31 43 T41 43" fill="none" '+L+'/>';
const mao=(x=0,y=0,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot} 32 34)"><rect x="20" y="28" width="24" height="24" rx="9" fill="#f6c99c" ${L}/>${[21,27,33,39].map((fx,i)=>`<rect x="${fx}" y="${12+(i===0||i===3?4:0)}" width="6" height="${20-(i===0||i===3?4:0)}" rx="3" fill="#f6c99c" ${L}/>`).join('')}<rect x="10" y="32" width="14" height="6" rx="3" transform="rotate(-35 17 35)" fill="#f6c99c" ${L}/></g>`;
const pessoa=(x,c)=>`<circle cx="${x}" cy="20" r="7" fill="${c}" ${L}/><path d="M${x-11} 52 Q${x-11} 31 ${x} 31 Q${x+11} 31 ${x+11} 52 Z" fill="${c}" ${L}/>`;
const SET={
 bem:rosto(SORRISO),
 feliz:rosto(RISO,'','#ffcf4a'),
 triste:rosto(TRISTE,'<path d="M42 33 Q45 39 42 41 Q39 39 42 33 Z" fill="#6cc1ff" stroke="#1d2433" stroke-width="2"/>','#cfe0f5'),
 confuso:rosto(ONDA,'<text x="48" y="20" font-size="20" font-weight="700" font-family="sans-serif" fill="#1d2433">?</text>'),
 cansado:rosto('<path d="M24 44 a4 3 0 1 0 0.1 0" fill="#1d2433"/>','<text x="44" y="18" font-size="13" font-weight="700" font-family="sans-serif" fill="#1d2433">z z</text>','#e9e2c9'),
 bravo:rosto(TRISTE,'<path d="M18 22 L29 26 M46 22 L35 26" '+L+'/>','#ff9b7a'),
 nervoso:rosto(ONDA,'<path d="M50 20 Q53 27 50 29 Q47 27 50 20 Z" fill="#6cc1ff" stroke="#1d2433" stroke-width="2"/>','#ffe08f'),
 ajuda:mao(),
 pausa:`<circle cx="32" cy="32" r="24" fill="#d8ccf5" ${L}/><rect x="22" y="20" width="7" height="24" rx="2" fill="#1d2433"/><rect x="35" y="20" width="7" height="24" rx="2" fill="#1d2433"/>`,
 repetir:`<path d="M46 26 A16 16 0 1 0 47 40" fill="none" ${L} stroke-width="5"/><path d="M40 16 L48 26 L37 29" fill="none" ${L} stroke-width="5"/>`,
 naoentendi:`<circle cx="32" cy="32" r="24" fill="#ffe7a8" ${L}/><text x="32" y="44" text-anchor="middle" font-size="34" font-weight="700" font-family="sans-serif" fill="#1d2433">?</text>`,
 agua:`<path d="M18 14 L46 14 L42 54 L22 54 Z" fill="#fff" ${L}/><path d="M20 30 L44 30 L42 52 L22 52 Z" fill="#6cc1ff"/><path d="M18 14 L46 14 L42 54 L22 54 Z" fill="none" ${L}/>`,
 banheiro:`<rect x="16" y="8" width="32" height="48" rx="3" fill="#cfe0f5" ${L}/><text x="32" y="38" text-anchor="middle" font-size="16" font-weight="700" font-family="sans-serif" fill="#1d2433">WC</text>`,
 barulho:`<path d="M10 26 L20 26 L32 15 L32 49 L20 38 L10 38 Z" fill="#cfd5df" ${L}/><path d="M40 24 L54 40 M54 24 L40 40" ${L} stroke="#c0392b" stroke-width="5"/>`,
 sim:`<circle cx="32" cy="32" r="24" fill="#bfeccd" ${L}/><path d="M20 33 L29 42 L45 23" fill="none" ${L} stroke-width="6"/>`,
 nao:`<circle cx="32" cy="32" r="24" fill="#ffc9bd" ${L}/><path d="M22 22 L42 42 M42 22 L22 42" ${L} stroke-width="6"/>`,
 naosei:rosto(RETA,'<path d="M8 40 L14 30 M56 40 L50 30" '+L+'/>'),
 terminei:`<path d="M18 56 L18 8" ${L} stroke-width="4"/><path d="M18 10 L48 16 L18 30 Z" fill="#22a06b" ${L}/>`,
 espera:`<path d="M18 8 L46 8 L46 12 Q46 26 34 32 Q46 38 46 52 L46 56 L18 56 L18 52 Q18 38 30 32 Q18 26 18 12 Z" fill="#fff3c9" ${L}/><path d="M24 52 Q32 42 40 52 Z" fill="#d99a0b"/>`,
 minhavez:pessoa(32,'#2f6fde')+`<path d="M32 4 L32 10" ${L}/><path d="M50 14 L42 20 M50 14 L52 24" ${L}/><path d="M56 6 L42 20" ${L} stroke-width="4"/>`,
 suavez:pessoa(46,'#22a06b')+`<path d="M6 34 L28 34" ${L} stroke-width="5"/><path d="M20 26 L29 34 L20 42" fill="none" ${L} stroke-width="5"/>`,
 oi:mao(0,2,-12)+`<path d="M8 14 Q4 22 8 30 M56 14 Q60 22 56 30" fill="none" ${L}/>`,
 tchau:mao(0,2,12)+`<path d="M6 46 L14 42 M50 42 L58 46" fill="none" ${L}/>`,
 obrigado:`<path d="M32 54 C10 40 8 26 16 18 C23 11 30 15 32 21 C34 15 41 11 48 18 C56 26 54 40 32 54 Z" fill="#ff7aa8" ${L}/>`,
 comigo:pessoa(21,'#2f6fde')+pessoa(43,'#e45ca0'),
 legal:rosto(RISO,'<path d="M50 8 L52 14 L58 15 L53 19 L55 25 L50 21 L45 25 L47 19 L42 15 L48 14 Z" fill="#f2b632" stroke="#1d2433" stroke-width="2"/>'),
 gostei:`<path d="M32 6 L39 23 L57 24 L43 35 L48 53 L32 43 L16 53 L21 35 L7 24 L25 23 Z" fill="#f2b632" ${L}/>`,
 desculpa:rosto(TRISTE,'<path d="M18 24 L28 22 M46 24 L36 22" '+L+'/>','#ffe0cf')};
const CARTOES=[
 ['bem','Estou bem','sent'],['feliz','Estou feliz','sent'],['triste','Estou triste','sent'],['confuso','Estou confuso','sent'],['cansado','Estou cansado','sent'],['bravo','Estou bravo','sent'],['nervoso','Estou nervoso','sent'],
 ['ajuda','Preciso de ajuda','ped'],['pausa','Quero uma pausa','ped'],['naoentendi','Não entendi','ped'],['repetir','Pode repetir?','ped'],['barulho','Barulho demais','ped'],['agua','Quero beber água','ped'],['banheiro','Preciso ir ao banheiro','ped'],
 ['sim','Sim','resp'],['nao','Não','resp'],['naosei','Não sei','resp'],['espera','Espera um pouco','resp'],['terminei','Terminei','resp'],['minhavez','Minha vez','resp'],['suavez','Sua vez','resp'],
 ['oi','Oi!','conv'],['tchau','Tchau!','conv'],['comigo','Quer fazer comigo?','conv'],['obrigado','Obrigado','conv'],['gostei','Gostei!','conv'],['legal','Que legal!','conv'],['desculpa','Desculpa','conv']
].map(([k,t,g])=>({k,t,g,cor:GRUPOS.find(x=>x.k===g).cor}));
const svg=k=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">${SET[k]||''}</svg>`;
const imgs={};
function imagem(k){if(!imgs[k]){const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(k));imgs[k]=i}return imgs[k]}
CARTOES.forEach(c=>imagem(c.k));
window.Cartoes={GRUPOS,CARTOES,svg,imagem,acha:k=>CARTOES.find(c=>c.k===k)};
})();
