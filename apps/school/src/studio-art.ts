import {choices,schoolPalettes,type Appearance} from './appearance.js';

// Original vector artwork. All text and interactive content stays in the DOM.
const url=(svg:string)=>'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';

const mark=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
<defs><linearGradient id="p" x2=".82" y2="1"><stop stop-color="#9685ff"/><stop offset="1" stop-color="#5144de"/></linearGradient></defs>
<rect width="48" height="48" rx="14" fill="url(#p)"/><path d="M8 14l12 4q3 1 3 5v14L8 31z" fill="#fff"/><path d="M25 37V23q0-4 3-5l12-4v17z" fill="#e3deff"/><path d="M24 6l1.9 5 4.4 1.6L26 14l-2 5-1.8-5-4.5-1.4 4.5-1.6z" fill="#ffdd8e"/></svg>`;

const stars=Array.from({length:37},(_,i)=>'<circle cx="'+(15+((i*131+17)%684))+'" cy="'+(4+((i*i*23+19)%403))+'" r="'+(i%3===1?1.3:.85)+'" fill="white" opacity="'+(.2+i%4*.14)+'"/>').join('');
const star=(x:number,y:number,s:number,color='#fff')=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-18Q2-2 15 0Q2 2 0 18Q-2 2-15 0Q-2-2 0-18" fill="${color}"/>`;
function book(dx:number,dy:number,front:string,edge:string,spine:string){
 return `<g transform="translate(${dx},${dy})">
 <path d="M136 264L349 180L553 255Q565 259 558 267L352 355Q341 360 331 355L136 282Z" fill="${edge}"/>
 <path d="M335 302L551 214L552 259L335 348Z" fill="url(#paper)"/>
 <path d="M336 319l211-87m-211 96l204-84m-204 99l215-89" stroke="#aca6dc" stroke-width="1.3" opacity=".55"/>
 <path d="M334 303Q322 309 326 332Q328 350 341 353L143 279C121 272 117 227 139 224Z" fill="${spine}"/>
 <path d="M150 229Q137 244 153 282M160 232Q147 247 163 286M309 291Q296 306 311 341M318 294Q305 309 320 344" fill="none" stroke="#ffffff" opacity=".48" stroke-width="2"/>
 <path d="M133 226L341 143Q349 139 358 143L557 212Q564 215 555 222L341 310Q335 312 328 309Z" fill="${front}" stroke="${edge}" stroke-width="3"/>
 <path d="M148 228L335 304L547 216" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>
 </g>`;
}
const art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 494">
<defs>
 <linearGradient id="paper" x1="0" y1=".6" x2="1" y2=".3"><stop stop-color="#9a9dcc"/><stop offset=".12" stop-color="#fcf8ff"/><stop offset=".62" stop-color="#e5e3ff"/><stop offset="1" stop-color="#a9a1df"/></linearGradient>
 <linearGradient id="cap" x1=".1" y1="0" x2=".78" y2="1"><stop stop-color="#eeeaff"/><stop offset=".26" stop-color="#b9afff"/><stop offset=".62" stop-color="#8778fa"/><stop offset="1" stop-color="#4b3bc9"/></linearGradient>
 <linearGradient id="fold"><stop stop-color="#a29cff"/><stop offset=".1" stop-color="#7969ec"/><stop offset=".5" stop-color="#302891"/><stop offset=".81" stop-color="#221e76"/><stop offset="1" stop-color="#6453cb"/></linearGradient>
 <linearGradient id="edge"><stop stop-color="#7263f4"/><stop offset="1" stop-color="#3524a4"/></linearGradient>
 <linearGradient id="aqua"><stop stop-color="#6edddf"/><stop offset="1" stop-color="#2879c8"/></linearGradient>
 <linearGradient id="sun"><stop stop-color="#fff7c9"/><stop offset=".5" stop-color="#ffbf5f"/><stop offset="1" stop-color="#ff8747"/></linearGradient>
 <radialGradient id="sphere" cx=".26" cy=".18" r=".86"><stop stop-color="white"/><stop offset=".38" stop-color="#a6d5ff"/><stop offset="1" stop-color="#6761dc"/></radialGradient>
 <radialGradient id="shadow"><stop stop-color="#0c093b" stop-opacity=".64"/><stop offset="1" stop-color="#121042" stop-opacity="0"/></radialGradient>
</defs>
${stars}
<g fill="none" stroke="#d4d2ff" stroke-opacity=".28"><ellipse cx="358" cy="253" rx="352" ry="122" transform="rotate(-18 358 253)"/><ellipse cx="363" cy="234" rx="326" ry="156" transform="rotate(26 363 234)" stroke-dasharray="3 6"/></g>
<ellipse cx="346" cy="431" rx="245" ry="58" fill="url(#shadow)"/>
${book(6,66,'#a7beff','#7169f9','url(#edge)')}
${book(32,3,'#78e3e0','#3e9deb','url(#aqua)')}
<path d="M500 262l30-12q12-3 12 9l3 65-17-7-16 20-3-66q0-9-9-9" fill="url(#sun)"/>
<path d="M233 105h238l1 86q-112 94-239 0Z" fill="url(#fold)"/>
<path d="M233 181q117 82 239 0v11q-112 94-239 0Z" fill="#5649c9"/>
<path d="M130 97v14l213 93q11 4 22 0l219-93V97L343 178Z" fill="url(#edge)"/>
<path d="M130 98L342 17Q353 13 365 17L584 98L362 192Q352 196 342 192Z" fill="url(#cap)" stroke="#d6ceff" stroke-width="2"/>
<path d="M355 100L173 144q-11 3-11 24v50" stroke="#241960" stroke-opacity=".3" stroke-width="8" fill="none"/>
<path d="M355 96L174 139q-11 3-11 24v55" stroke="url(#sun)" stroke-width="6" fill="none"/>
<ellipse cx="355" cy="96" rx="16" ry="8" fill="#643eb2"/><ellipse cx="355" cy="92" rx="15" ry="8" fill="url(#sun)"/>
<path d="M152 218q10-13 22 0l8 62q-22 11-41 0Z" fill="url(#sun)"/><circle cx="163" cy="210" r="12" fill="url(#sun)"/>
<path d="M152 225l22 0" stroke="#fc7c43" stroke-width="4"/>
<circle cx="606" cy="260" r="26" fill="url(#sphere)"/><circle cx="103" cy="336" r="10" fill="url(#sun)"/><circle cx="560" cy="53" r="8" fill="url(#sphere)"/>
${star(111,173,1.2,'#ffe6ae')}${star(130,155,.48)}${star(628,125,1.05)}${star(246,35,.52)}${star(553,378,.86,'#ffe6ae')}${star(588,357,.45)}${star(129,414,.6)}
</svg>`;

const lines=Array.from({length:21},(_,i)=>`<path d="M-20 ${146+4*i} C160 ${-44+i*12},185 ${270-10*i},379 ${65+3*i} S600 ${12-i*12},760 ${22+i*3}"/>`).join('');
const wave=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 214" fill="none" stroke="#dddcff" stroke-width="1.1" opacity=".37">${lines}</svg>`;

const greens:Record<string,string>={"#9685ff":"#51c3a2","#5144de":"#086b5c","#e3deff":"#ccf6e9","#0c093b":"#022721","#121042":"#0a342e","#221e76":"#155846","#241960":"#064837","#2879c8":"#2c8396","#302891":"#0d6551","#3524a4":"#05775f","#3e9deb":"#4ac6b2","#4b3bc9":"#138268","#5649c9":"#1a8c70","#643eb2":"#178667","#6453cb":"#1c8c78","#6761dc":"#229b83","#6edddf":"#83dcda","#7169f9":"#36b597","#7263f4":"#35bc99","#78e3e0":"#c2f0da","#7969ec":"#34b39a","#8778fa":"#5fceaa","#9a9dcc":"#9ec6be","#a29cff":"#86e6c0","#a6d5ff":"#acf2df","#a7beff":"#a5e9d8","#a9a1df":"#9ad5c5","#aca6dc":"#a6d6c6","#b9afff":"#a0efcf","#d4d2ff":"#cff8e9","#d6ceff":"#cef9e7","#dddcff":"#ccf8ed","#e5e3ff":"#defff6","#eeeaff":"#edfff6","#fcf8ff":"#f8fffc"};
// Colours inside a data URL cannot inherit CSS variables. Keep the original green
// and iris drawings, and tint the same surfaces for the other school palettes.
function mix(from:string,to:string,amount:number){
  return '#'+[1,3,5].map(i=>{
    const start=parseInt(from.slice(i,i+2),16),end=parseInt(to.slice(i,i+2),16);
    return Math.round(start+(end-start)*amount).toString(16).padStart(2,'0');
  }).join('');
}
function illustration(svg:string,name:Appearance['accent']){
  if(name==='iris')return url(svg);
  const {accent,light,deep}=schoolPalettes[name];
  return url(svg.replace(/#[a-fA-F0-9]{6}/g,tone=>{
    if(!greens[tone])return tone; // keep gold highlights and white paper
    if(name==='school')return greens[tone]!;
    if(tone==='#5144de'||tone==='#4b3bc9')return accent;
    if(tone==='#9685ff')return light;
    const level=parseInt(tone.slice(1,3),16);
    if(level<36)return mix('#091223',deep,level/36);
    if(level<88)return mix(deep,accent,(level-36)/52);
    if(level<160)return mix(accent,light,(level-88)/72);
    return mix(light,'#ffffff',(level-160)/95);
  }));
}
export const studioArt=choices.accent.map(name=>{
  const selector=(name==='school'?':root:not([data-ui-accent]),':'')+':root[data-ui-accent='+name+']';
  return selector+'{--book:'+illustration(mark,name)+';--illustration:'+illustration(art,name)+';--threads:'+illustration(wave,name)+'}';
}).join('\n');
