// Decorative vector only. The illustration contains no school or pupil data.
const windows=Array.from({length:5},(_,i)=>`<use x="${i*43}" xlink:href="#window"/>`).join('');
const columns=Array.from({length:6},(_,i)=>`<path d="M${i*43} 0v100"/>`).join('');
const leaf='<path d="M0 0Q3 -48 46 -63Q28 -52 31 -38L25 -42L25 -32L19 -36Q15 -13 0 0"/>';
const palm=[-111,-79,-46,0,42,85].map((a,i)=>`<g transform="rotate(${a}) scale(${i%2?.91:1.12})" fill="${['#104e4b','#207569','#469573','#23695e','#165354','#247766'][i]}">${leaf}</g>`).join('');

export const campusScene=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="840" height="440" viewBox="0 0 840 440">
<defs>
 <linearGradient id="lawn" x2="0" y2="1"><stop stop-color="#bace87"/><stop offset="1" stop-color="#6ead7c"/></linearGradient>
 <linearGradient id="roof" x2="0" y2="1"><stop stop-color="#f59c68"/><stop offset="1" stop-color="#dc6447"/></linearGradient>
 <g id="window"><rect width="25" height="32" rx="1" fill="#154f58"/><path d="M2 2h21v27H2z" fill="#31707b"/><path fill="#225662" d="M2 29L23 2v26z"/><path d="M12.5 0v31M0 9h25" stroke="#ffe4b7" stroke-width="1.7"/><path d="M-2 32h29" stroke="#c9966b" stroke-width="3"/></g>
 <g id="wing"><path fill="#f2ca90" d="M0 0h224v103H0z"/><path fill="#bc7e53" opacity=".47" d="M0 0h224v7H0zm0 44h224v13H0z"/>
 <g transform="translate(13 9)">${windows}</g><g transform="translate(13 59)">${windows}</g>
 <path d="M0 44h224M0 98h224" stroke="#fff7df" stroke-width="8"/><g stroke="#ffefd4" stroke-width="6" transform="translate(4 0)">${columns}</g>
 <path d="M-8 0L15 -31H224V0Z" fill="url(#roof)"/><path d="M-7 0h231" stroke="#ad5142" stroke-width="5"/></g>
 <g id="tree"><path fill="#347766" d="M0 94C-54 94 -62 35 -38 14C-30 -36 33 -36 39 6C75 32 54 92 0 94Z"/><path fill="#529a70" d="M-43 60Q-59 44 -38 14C-30 -36 33 -36 39 6Q10 1 3 25Q-34 26 -43 60"/><path fill="#244e45" d="M-4 138L-2 83L-29 53L-2 74L0 19L3 59L24 37L3 68L5 138z"/></g>
 <g id="palm"><path d="M-4 178Q9 82 0 0Q20 65 8 178Z" fill="#715341"/>${palm}</g>
 <g id="bush"><path d="M0 51C-8 35 -1 17 23 17C33 -8 76 -8 78 23C105 17 120 27 118 51Z"/></g>
 <g id="leaves"><path d="M0 0Q-47 -110 -101 -101Q-88 -52 0 0M0 0Q-5 -108 -36 -143Q-67 -102 0 0M0 0Q-15 -86 32 -110Q41 -61 0 0M0 0Q29 -78 89 -78Q80 -38 0 0M0 0Q-75 -56 -135 -37Q-91 1 0 0"/></g>
</defs>
<circle cx="615" cy="133" r="92" fill="#ffcd69"/>
<g fill="#fff" opacity=".82"><path d="M126 103q13-13 33-10c5-26 38-35 55-10q26-6 32 12l37 8Z"/><path d="M623 110q23-7 39-8 13-30 44-12 24-5 34 11l46 9Z"/><path d="M48 159l51-11q11-26 39-10l44 21Z"/></g>
<g stroke-linecap="round" stroke="#317264" stroke-width="3" fill="none"><path d="M266 65q11-3 16 8 5-11 17-12M307 46q7 0 10 6 4-9 12-9M507 86q8 0 11 6 3-10 12-10"/></g>
<path fill="#a4d4bd" d="M0 188Q112 119 246 214T542 205Q716 82 840 158V329H0Z"/>
<path fill="#71b39d" d="M0 212Q85 139 266 235T593 215Q731 168 840 197V336H0Z"/>
<g fill="#4f9d80"><use xlink:href="#bush" transform="translate(-45 199) scale(2.1)"/><use xlink:href="#bush" transform="translate(606 183) scale(2.3)"/></g>
<path fill="url(#lawn)" d="M0 293H840V440H0Z"/><path fill="#dbe096" d="M87 328h701l-253 34H18Z"/>
<path d="M418 161V56" stroke="#406153" stroke-width="4"/><circle cx="418" cy="56" r="4" fill="#eda74a"/>
<path fill="#db5c40" d="M420 60c21-8 36 9 64 1v12c-28 8-43-9-64-1z"/><path fill="#ffcc49" d="M420 72c21-8 36 9 64 1v12c-28 8-43-9-64-1z"/><path fill="#197851" d="M420 84c21-8 36 9 64 1v12c-28 8-43-9-64-1z"/><path fill="#153536" d="M452 73l1.7 4.1 4.6.2-3.6 3 1.1 4.4-3.8-2.4-3.8 2.4 1.1-4.4-3.6-3 4.6-.2z"/>
<path fill="#447960" opacity=".45" d="M59 339l116-35h564l56 32-375 14z"/>
<use xlink:href="#wing" transform="translate(120 213)"/><use xlink:href="#wing" transform="translate(720 213) scale(-1 1)"/>
<path fill="#a64f41" opacity=".42" d="M478 182h25l42 133h-70z"/><path fill="#ffebc0" d="M336 168l84-46 84 46v155H336z"/>
<path fill="#d09863" d="M336 169l84-49 84 49v17l-84-47-84 47z"/>
<path d="M313 180l107-63 107 63" fill="none" stroke="#b74f39" stroke-width="11"/><path d="M313 175l107-63 107 63" stroke="#f78454" stroke-width="7" fill="none"/>
<path d="M348 193h144v127H348z" fill="#e5b67f"/><path d="M351 203h138v15H351z" fill="#cd9262"/>
<g fill="#fffae8"><path d="M328 190h184v15H328zM337 250h166v10H337zM338 204h13v116h-13zM377 204h12v116h-12zM451 204h12v116h-12zM489 204h13v116h-13z"/></g>
<circle cx="420" cy="166" r="20" fill="#174a47"/><circle cx="420" cy="166" r="16" fill="#fff9dc"/><path d="M420 154v12l9 5" stroke="#164849" stroke-width="3" fill="none" stroke-linecap="round"/>
<use xlink:href="#window" x="352" y="217"/><use xlink:href="#window" x="464" y="217"/><use xlink:href="#window" x="352" y="273"/><use xlink:href="#window" x="464" y="273"/>
<path fill="#185155" d="M395 250v-33h50v33zM395 319v-34a25 25 0 0 1 50 0v34z"/><path d="M420 217v32m0 12v58m-25-32h50m-50-60h50" stroke="#ffe7bf" stroke-width="3"/>
<path fill="#fff4d8" d="M315 316h210v8H315zM304 325h232v7H304z"/><path fill="#e0ab7a" d="M315 322h210v4H315zM304 331h232v4H304z"/>
<path fill="#f3d59c" d="M359 335h122l162 105H195Z"/><path fill="#fae4b9" d="M359 335h122l58 39H301Z"/><path fill="#ffd598" d="M287 393l45 9-87 38h-50z"/>
<use xlink:href="#tree" transform="translate(102 193) scale(1.05)"/><use xlink:href="#tree" transform="translate(769 178) scale(1.12)"/>
<use xlink:href="#palm" transform="translate(42 118) scale(1.32)"/><use xlink:href="#palm" transform="translate(696 157) scale(.96)"/>
<use xlink:href="#tree" transform="translate(265 244) scale(.66)"/><use xlink:href="#tree" transform="translate(576 234) scale(.72)"/>
<g fill="#2c795c"><use xlink:href="#bush" x="93" y="299"/><use xlink:href="#bush" x="655" y="301"/></g>
<g fill="#1e6251"><path d="M0 345Q82 334 168 365Q232 388 306 376L164 440H0ZM840 334Q748 370 613 367L731 440H840Z"/><use xlink:href="#bush" x="12" y="319"/><use xlink:href="#bush" x="728" y="311"/></g>
<g fill="#418f67"><use xlink:href="#leaves" transform="translate(165 433) scale(.75)"/><use xlink:href="#leaves" transform="translate(665 438) scale(.7)"/></g>
<g fill="#103f3d"><use xlink:href="#leaves" transform="translate(42 445) scale(1.23)"/><use xlink:href="#leaves" transform="translate(797 442) scale(-1.25 1.25)"/><use xlink:href="#bush" transform="translate(60 390) scale(1.37)"/><use xlink:href="#bush" transform="translate(564 406) scale(1.7)"/></g>
<g fill="#fcbb5b"><circle cx="108" cy="409" r="5"/><circle cx="119" cy="398" r="4"/><circle cx="130" cy="409" r="3"/><circle cx="757" cy="386" r="4"/><circle cx="744" cy="397" r="5"/></g>
</svg>`;

const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="14" fill="#086759"/><path fill="#ffd674" d="M24 7l4 7-4 7-4-7z"/><path fill="#fffefa" d="M8 14q10 1 14 9v15q-6-6-14-7z"/><path fill="#a5e6cb" d="M40 14q-10 1-14 9v15q6-6 14-7z"/></svg>';
const background=(svg:string)=>'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
export const campusArt=`:root{--campus:${background(campusScene)};--book:${background(mark)}}`;
