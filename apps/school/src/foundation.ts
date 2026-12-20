import {studioArt} from './studio-art.js';
import {choices,schoolPalettes} from './appearance.js';
const paletteRules=choices.accent.map(name=>{
  const {accent,deep,light}=schoolPalettes[name];
  const selector=(name==='school'?':root:not([data-ui-accent]),':'')+'[data-ui-accent='+name+']';
  return selector+'{--accent:'+accent+';--deep:'+deep+';--light:'+light+'}';
}).join('\n');
const fonts=['dm-sans','inter','manrope'].flatMap(family=>[400,700].map(weight=>
  `@font-face{font-family:rx-${family};src:url('/school-fonts/${family}-${weight}.woff') format('woff');font-display:swap;font-weight:${weight}}`
)).join('\n');
export const foundation=fonts+studioArt+String.raw`
@media screen{
:root,.prefs-preview{
 --font:rx-dm-sans,system-ui,sans-serif;
 --rail-bg:#15192c;--rail-fg:#d4d8ea;--rail-sub:#a9b0cd;--rail-line:#30364c;
 --space:22px;--cell:13px;--radius:16px;--control:10px;--gap:16px;
 --text:#171d33;--ink:#171d33;--muted:#5d677e;--line:#e1e5ef;--panel2:#f7f8fc;--bg:#f6f7fb;
 --blue:#315ba9;--gold:#93510c;--red:#b32b46;--pine:var(--text);
 --shadow:0 1px 2px #1e265708,0 3px 8px #30346603;
 --story:radial-gradient(105% 87% at 89% 105%,var(--accent),transparent 79%),radial-gradient(110% 96% at 0 96%,var(--deep),transparent 72%),linear-gradient(145deg,#121b2c,var(--deep));
}
[data-ui-font=inter]{--font:rx-inter,system-ui,sans-serif}
[data-ui-font=manrope]{--font:rx-manrope,system-ui,sans-serif}
[data-ui-font=system]{--font:system-ui,"Segoe UI",sans-serif}
[data-ui-font=georgia]{--font:Georgia,Cambria,"Liberation Serif",serif}

${paletteRules}
:root:not([data-ui-accent]),[data-ui-accent=school]{
 --text:#162f32;--ink:#162f32;--muted:#536b6c;--line:#dce6e3;--bg:#f4f7f6;--panel2:#f6f9f8;
 --rail-bg:#103937;--rail-fg:#f7fffc;--rail-sub:#a9d6ca;--rail-line:#2e5451;
 --story:radial-gradient(105% 87% at 89% 105%,#15866c,transparent 79%),radial-gradient(110% 96% at 0 96%,#0b5b50,transparent 72%),linear-gradient(145deg,#0e302f,#144f48);
}
[data-ui-accent=iris]{--story:radial-gradient(105% 87% at 89% 105%,#7650e0,transparent 79%),radial-gradient(110% 96% at 0 96%,#2938a6,transparent 72%),linear-gradient(145deg,#141735,#292365)}
[data-ui-navigation=light]{--rail-bg:#fff;--rail-fg:#434c65;--rail-sub:#626d86;--rail-line:#e4e6ef}
[data-ui-spacing=compact]{--space:15px;--cell:9px;--gap:12px}
[data-ui-corners=square]{--radius:7px;--control:5px}
:root,.prefs-preview{
 --accent-soft:#f1f4f6;--accent-soft:color-mix(in srgb,var(--accent) 9%,white);
 --green:var(--accent);--soft:var(--accent-soft);--focus:color-mix(in srgb,var(--accent) 28%,white);
 --banner:radial-gradient(70% 130% at 95% 100%,var(--accent),transparent),linear-gradient(117deg,#171d39,color-mix(in srgb,var(--deep) 58%,#232446));
}
html body{font:400 14px/1.55 var(--font);font-variant-numeric:tabular-nums;background:var(--bg);color:var(--text);letter-spacing:-.009em;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
:root:not([data-ui-accent]),[data-ui-accent=school]{
 --accent-soft:#e1f4ed;--banner:radial-gradient(70% 130% at 95% 100%,#13846e,transparent),linear-gradient(117deg,#103937,#075e50);
}
:root:not([data-ui-accent])[data-ui-navigation=light]{--rail-bg:#fff;--rail-fg:#394d4b;--rail-sub:#536b6c;--rail-line:#dce6e3}
body :is(button,input,textarea,select,summary){font-family:var(--font);accent-color:var(--accent);letter-spacing:inherit}
body :is(h1,h2,h3,h4){font-family:var(--font);font-weight:700;line-height:1.23;text-wrap:balance;letter-spacing:-.032em;overflow-wrap:anywhere}
body h1{font-size:clamp(26px,2.2vw,34px)}body h2{font-size:21px}body h3{font-size:17px;letter-spacing:-.022em}
body :is(button,a,summary,input,select,textarea){transition:color .15s ease,background-color .15s ease,box-shadow .15s ease,border-color .15s ease,transform .15s ease}
body :is(button,summary,a){touch-action:manipulation}
body button:active:not(:disabled){transform:translateY(1px)}
body button:disabled{cursor:not-allowed}
body :is(button,input,textarea,select,summary,a,[tabindex]):focus-visible{outline:3px solid var(--accent);outline-offset:3px}
body input:not([type=radio],[type=checkbox],[type=hidden]),body textarea,body select{background:#fff;border:1px solid #bec6d8;color:var(--text);border-radius:var(--control);min-height:43px;padding:10px 12px;font-size:14px;max-width:100%}
body input:not([type=radio],[type=checkbox]):focus,body textarea:focus,body select:focus{border-color:var(--accent);outline:0;box-shadow:0 0 0 3px var(--focus)}
body :is(input,textarea,select):disabled,body input[readonly]:not([type=checkbox]){background:var(--panel2);color:var(--muted)}
body input::placeholder,body textarea::placeholder{color:#6b748b;opacity:1}
body :is(.primary,.ghost,.mini,.secondary,.danger,.m-btn,.m-mini){border-radius:var(--control);font-weight:700;line-height:1.4}
body button.primary,body button.m-btn:not(.ghost,.danger),body .primary.mini{background:var(--accent);border-color:var(--accent);color:white;box-shadow:inset 0 1px 0 #ffffff2b,0 2px 5px #1c1d4014}
body button.primary:not(:disabled):hover,body button.m-btn:not(.ghost,.danger):hover{background:var(--deep);border-color:var(--deep)}
body :is(.ghost,.mini):not(.danger,.active,.primary,.primary-lite){color:#354059;border-color:#d9dfeb;background:#fff}
body :is(.ghost,.mini):not(.danger,.active,.primary):hover{color:var(--deep);border-color:var(--focus);background:var(--accent-soft)}
body .panel,body .ws-box,body .ws-figure,body .m-app .m-card,body .m-app .m-action,body .m-app .m-metric{box-shadow:var(--shadow);border-radius:var(--radius);border-color:var(--line)}
body :is(.panel,.ws-box){padding:var(--space)}
body .rx-fee,body .m-app .rx-fee{border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:var(--space);color:var(--text);background:white}
body .rx-fee .rx-fee-meta,body .rx-fee small{color:var(--muted)}
body .rx-fee .rx-fee-title{letter-spacing:-.02em;font-size:17px}
body .rx-fee .rx-edit{border-top:1px solid var(--line);margin-top:5px;gap:8px;grid-column:1/-1}
body .rx-fee .rx-fill{color:var(--deep);background:var(--accent-soft);border-radius:var(--control)}
body .rx-fee .rx-row{align-items:stretch}
body .rx-fee .rx-row button.rx-pay,body #portal .rx-fee .rx-row button.rx-pay{background:var(--accent)!important;border-color:var(--accent);border-radius:var(--control)}
body .rx-fee .rx-row button.rx-pay:hover,body #portal .rx-fee .rx-row button.rx-pay:hover{background:var(--deep)!important}
body .rx-fee button.rx-secondary{background:#fff!important;color:var(--accent)!important;border-color:#d6dceb;border-radius:var(--control)}
body .rx-fee .rx-figures{background:var(--panel2)}body .rx-fee .rx-figures b{color:var(--text)}
body .rx-fee[data-rx-card]:has(button.rx-pay):hover{border-color:var(--light)}
body .rx-fee .rx-error{color:var(--red);font-size:14px}
body .personal{color:var(--text);text-align:left}
body .personal h2{margin:0 0 18px;font-size:23px}
.personal-head{display:flex;gap:18px;align-items:center;overflow-wrap:anywhere}
.personal-head strong{font-size:18px;line-height:1.24}
.personal-head p,.personal small{color:var(--muted);font-size:13px;line-height:1.5;margin:5px 0}
.personal #myProfilePreview{width:74px;height:74px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:23px;font-weight:700;color:var(--deep);background:var(--accent-soft);overflow:hidden}
.personal #myProfilePreview img,.personal-icon img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.has-photo [data-school-icon=staff]{display:none}.personal-icon{display:flex;width:26px;height:26px;border-radius:50%;overflow:hidden;flex:none}
.personal dl{margin:21px 0;padding:4px 16px;border-radius:var(--control);background:var(--panel2)}
.personal dl div{display:grid;grid-template-columns:1fr 2fr;gap:12px;padding:10px 0;font-size:14px}
.personal dl div+div{border-top:1px solid var(--line)}
.personal dt{color:var(--muted)}.personal dd{margin:0;text-align:right;overflow-wrap:anywhere}
.personal label{font-weight:700;display:block}
.personal input[type=file]{width:100%;display:block;margin:8px 0}
.personal input::file-selector-button{padding:8px 13px;border:0;border-radius:6px;font:inherit;color:var(--deep);background:var(--accent-soft);font-weight:700;cursor:pointer}
.personal-status{color:var(--deep);font-size:13px;margin:10px 0}
.personal #saveMyProfile{width:100%;min-height:44px}
.personal #saveMyProfile:disabled{opacity:.55}
.personal-dialog,.ws-search-dialog{padding:24px;background:#fff;width:min(475px,94vw);margin:auto;border-radius:var(--radius);border:1px solid var(--line);box-shadow:0 30px 96px #10172a3d;max-height:90dvh;overflow:auto}
.personal-dialog::backdrop,.ws-search-dialog::backdrop{background:#0f173073;backdrop-filter:blur(4px)}
.personal-dialog .ghost{width:100%;margin-top:10px}
}
@media screen and (max-width:700px){
 :root{--space:16px;--gap:12px}
 body :is(input:not([type=radio],[type=checkbox]),textarea,select){font-size:16px;min-height:44px}
 body .personal-dialog{padding:18px}
}
@media screen and (max-width:370px){
 body .rx-fee .rx-edit{grid-template-columns:minmax(0,1fr)}
 body .rx-fee .rx-edit .rx-fill{justify-self:start;min-height:36px}
}
@media(prefers-reduced-motion:reduce){html *,html *:before,html *:after{animation-duration:.01ms!important;transition:none!important;scroll-behavior:auto!important}}
`;
