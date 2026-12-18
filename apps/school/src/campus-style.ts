
export const entryCss=String.raw`
@media screen{
/* Staff sign-in */
body[data-portal=login]>.shell.school-signin{display:grid;grid-template-columns:minmax(0,1.02fr) minmax(414px,1fr);max-width:none;min-height:100dvh;background:white}
.school-signin .entry-story{display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;position:relative;overflow:hidden;background:linear-gradient(165deg,#eef8f2 0%,#d9f0e8 62%,#f4efd6);padding:clamp(30px,4.5vw,78px) 0 0;isolation:isolate}
.entry-logo{display:flex;align-items:center;gap:12px;color:var(--pine);font-size:22px;letter-spacing:-.04em;font-weight:720;line-height:1.2}
.entry-story .entry-logo,.entry-message{padding:0 clamp(30px,5vw,92px)}
.entry-message{margin:clamp(48px,10vh,120px) 0 24px}
.entry-story h2.entry-headline{font-weight:730;line-height:1.07;letter-spacing:-.054em;font-size:clamp(38px,4.1vw,72px);color:#123e39;margin:0 0 18px}
.entry-copy{font-size:clamp(16px,1.22vw,20px);color:#365e54;line-height:1.58;max-width:39ch;margin:0;text-wrap:pretty}
.entry-story .ws-campus{aspect-ratio:840/440;flex:none}
body[data-portal=login] .school-signin .form-side{background:white;display:flex;align-items:center;justify-content:center;padding:clamp(30px,4vw,76px)}
.school-signin .form-wrap{max-width:406px;margin:auto}
.entry-mobile-brand{display:none}
.school-signin .school-name,#loginSchoolName{color:#0a6a5b;font-weight:650;font-size:14px;letter-spacing:-.01em;margin:0 0 12px}
.school-signin h1{line-height:1.12;font-size:clamp(30px,2.5vw,40px);color:#153631;font-weight:710;letter-spacing:-.043em;margin:0 0 10px}
.school-signin .entry-intro{color:var(--muted);font-size:14px;line-height:1.55;margin:0 0 22px}
.school-signin .entry-tabs{display:flex;gap:4px;padding:4px;background:#edf3f0;border-radius:13px;margin:0 0 24px}
.school-signin .entry-tabs a{flex:1;padding:10px 5px;line-height:1.5;text-align:center;border-radius:10px;color:#4b6660;font-size:14px;text-decoration:none;font-weight:600}
.school-signin .entry-tabs a:hover{background:#e1ebe5}
.school-signin .entry-tabs a[aria-current=page]{color:var(--green);background:white;box-shadow:0 2px 6px #24453614,0 0 0 1px #214e3611}
.school-signin #schoolCredentials label,.wrap #login label{display:block;font-size:13px;font-weight:600;margin:17px 0 7px}
.school-signin #schoolCredentials .password-visibility{margin:8px 0 0;font-size:13px;font-weight:500}
.school-signin #schoolCredentials input:not([type=checkbox]),.school-signin .school-connect input,.wrap #login input:not([type=hidden]){min-height:50px;font-size:15px;background:#fff;border-radius:11px;margin:0;width:100%;display:block;padding:12px 15px}
.school-signin #signin,.school-signin .school-connect button,.wrap #login .primary{background:var(--green);min-height:50px;border-radius:11px;color:white;font-size:15px;letter-spacing:-.005em;font-weight:650;box-shadow:0 3px 7px #12463917;margin:20px 0 0}
.school-signin #signin:hover,.school-signin .school-connect button:hover,.wrap #login .primary:hover{background:#0c5148}
.school-signin .entry-related{font-size:13px;border-top:1px solid var(--line);margin-top:20px;padding-top:15px}
.entry-related a{font-weight:600;text-decoration:none;color:var(--green)}
.entry-related a:hover{text-decoration:underline}
.entry-help{font-size:13px;color:var(--muted);margin:15px 0}
.school-signin .school-connection summary{padding:8px 0;cursor:pointer}
.school-signin [hidden]{display:none!important}
.school-signin #status:empty{display:none}
body[data-portal=login]>.shell>.brand{background:var(--campus) bottom center/100% auto no-repeat,linear-gradient(#eff9f2,#dcf0e9);padding-bottom:clamp(220px,25vw,470px)}
body[data-portal=login]>.shell>.brand .brand-card{background:#ffffffe8}

/* Family and student portals */
.wrap>.brand{font-size:20px;color:var(--pine);font-weight:730;letter-spacing:-.04em;gap:12px;padding:0 0 18px;margin-bottom:22px;display:flex}
.wrap>.brand>.muted{font-weight:600;font-size:13px;color:#395e57}
.wrap:has(>#login:not(.hide)){max-width:1110px;min-height:100dvh;display:flex;flex-direction:column}
.wrap:has(>#login:not(.hide))>.brand{border:0}
body:is([data-portal=parent],[data-portal=student]) .wrap>#login{width:100%;max-width:950px!important;margin:auto!important;position:relative;isolation:isolate;overflow:hidden;border:1px solid #d7e6df;border-radius:24px;box-shadow:0 18px 65px #0c3d3710;padding:clamp(34px,4.5vw,64px) clamp(30px,4vw,64px) clamp(34px,4.5vw,64px) 52%!important;min-height:480px}
.wrap>#login:before{content:'';inset:0 52% 0 0;position:absolute;z-index:-1;background:var(--campus) center bottom/auto 61% no-repeat,linear-gradient(150deg,#ebf7ef,#d6eee5)}
.wrap>#login:after{content:'Welcome back.';position:absolute;left:5%;top:13%;width:39%;color:var(--pine);font-size:clamp(30px,3vw,44px);line-height:1.08;letter-spacing:-.055em;font-weight:710}
.wrap>#login h2{color:var(--pine);font-size:clamp(24px,2.2vw,32px);margin:0 0 8px;line-height:1.15;letter-spacing:-.04em}
.wrap>#login p.muted{line-height:1.6;font-size:14px;margin:12px 0 20px}
.wrap>#login #loginSchoolName{color:var(--green);margin:0 0 14px}
.wrap>#login #loginError:empty{margin:0}
.wrap #portal>.top.ws-family{display:flex;background:#103f3b;color:white;position:relative;isolation:isolate;overflow:hidden;border-radius:18px;justify-content:space-between;align-items:center;flex-wrap:wrap;padding:24px 28px;gap:16px;margin:0 0 18px}
.ws-family:before{content:'';position:absolute;inset:0;z-index:-1;background:radial-gradient(circle at 76% 152%,#2b6459 0 20%,transparent 20.2%),radial-gradient(circle at 100% -40%,#21564d 0 29%,transparent 29.1%)}
.ws-who{font-size:11px;text-transform:uppercase;letter-spacing:.1em;font-weight:630;color:#b1e3cd;margin:0 0 4px}
.wrap #portal .ws-family h2{color:white;margin:0 0 4px;line-height:1.18;letter-spacing:-.036em}
.wrap .ws-family #schoolName{color:#d6ece6;font-size:14px}
.ws-family-tools{display:flex;flex-wrap:wrap;gap:9px}
.ws-family #logout{background:transparent;color:#fff;border-color:#94c1b4}
.ws-family #logout:hover{background:#ffffff16}
.ws-family #wsAlertLink{color:#163b30;background:#b9efd2;border-color:transparent;min-height:44px}
.ws-family #wsAlertLink:hover{background:#dcf9e8}
#portal .children-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;margin:22px 0 8px}
#portal .children-head h3{font-size:16px;margin:0}
#portal details>summary{cursor:pointer;color:var(--green);font-weight:600;font-size:13px}
#children.grid{margin-bottom:16px;gap:12px}
#children .child{margin:0;padding:16px 20px;position:relative;line-height:1.45;overflow-wrap:anywhere}
#children .child.active{border:1px solid #18816c;background:#e7f7ef;box-shadow:inset 0 0 0 1px #18816c}
#children .child.active:after{content:'✓';position:absolute;right:16px;top:15px;display:grid;place-items:center;width:23px;height:23px;border-radius:50%;background:var(--green);color:#fff;font-weight:700;font-size:13px}
#children .child h3{margin:6px 0 3px!important}
#studentArea>.panel:first-child{padding:0;background:transparent;border:0;box-shadow:none}
#studentArea>.panel:first-child>.top{margin:6px 0 0}
#studentArea>.panel:first-child>.top h2{font-size:17px}
#studentArea .grid{grid-template-columns:1.4fr 1fr 1fr;gap:14px}
#portal .grid .stat{border-radius:15px;margin:0;background:white;padding:18px;text-align:left;overflow-wrap:anywhere;min-width:0}
#portal .grid .stat b{display:block;font-size:clamp(22px,2.1vw,28px);letter-spacing:-.035em;margin:7px 0 0;color:var(--pine)}
#portal .grid .stat>.muted{font-size:13px;font-weight:500}
#portal .grid .stat.ws-open-fees{background:#fff6e4;border-color:#f1dab0;color:#724607;cursor:pointer;position:relative}
#portal .grid .stat.ws-open-fees b{margin-bottom:5px;color:#5c3d0c}
#portal .grid .ws-open-fees span:last-child{font-weight:640;font-size:13px}
#portal .grid .ws-open-fees:hover{border-color:#b28237}
#portal .tabs{background:#fff;padding:6px;border:1px solid var(--line);border-radius:14px;gap:4px}
#portal .tabs button{flex:1 0 auto;padding-inline:12px}
#portal .tabs button.active{background:var(--green);color:white}
#quickPay .top{margin-bottom:10px}
#quickPay .rx-fee,.wrap .rx-fee{border-radius:16px;padding:20px;box-shadow:var(--shadow);margin:14px 0}
#quickPay .rx-fee{display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,38%);column-gap:30px;row-gap:6px;border:1px solid #90caba}
#quickPay .rx-fee>*{grid-column:1}
#quickPay .rx-fee .rx-row{display:grid;grid-column:2;grid-row:1/span 4;gap:6px;align-self:center}
#quickPay .rx-fee>.rx-secondary,#quickPay .rx-fee>.rx-error{grid-column:2}
#quickPay .rx-fee .rx-fee-title{justify-content:flex-start}
#quickPay .rx-fee .rx-fee-meta{color:#415f57}
#portal [data-rx-notice]:hover,#quickPay .rx-fee:hover{border-color:var(--green)}
#portal .rx-fee .rx-row button{min-height:46px}
#portal .rx-fee button.rx-pay{background:var(--green)!important}
#portal .rx-fee button.rx-pay:hover{background:#094e43!important}
[data-portal=admissions] .ws-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:0 16px}
[data-portal=admissions] .ws-fields label{display:block;min-width:0}
[data-portal=admissions] .ws-fields label:last-child:nth-child(odd){grid-column:1/-1}
body[data-portal=admissions] #admissionSchool{max-width:520px;padding:clamp(20px,4vw,32px);margin:22px auto}
body[data-portal=admissions] #admissionSchool h2{margin:0}
body[data-portal=admissions] #admissionSchool p.muted{font-size:14px}
body[data-portal=admissions] .hero{min-height:219px;background:var(--campus) right bottom/auto 61% no-repeat,linear-gradient(115deg,#e1f4ee,#f1f7ea);border:1px solid #dce9dd;border-radius:20px;padding:26px 30px;margin-bottom:22px}
body[data-portal=admissions] .hero h1,body[data-portal=admissions] .hero #schoolInfo{max-width:60%}
body[data-portal=admissions] .rx-admission-intro .brand{padding:0}
body[data-portal=admissions] .rx-admission-intro{margin-bottom:30px}
body[data-portal=admissions] .hero h1{margin-bottom:10px}
body[data-portal=admissions] .hero #schoolInfo:empty{display:none}
body[data-portal=admissions] .hero #schoolInfo{margin-bottom:0;overflow-wrap:anywhere}
[data-portal=admissions] section.panel h3{padding-top:20px;margin:20px 0 8px;border-top:1px solid var(--line)}
}
`;

export const responsiveCss=String.raw`
@media screen and (max-width:1250px){
  body:is([data-portal=admin],[data-portal=teacher]){--rail:223px;--gutter:21px}
  .main>header.top #who{max-width:25vw}
  .main>header.top .ws-tool span:last-child{display:none}
  .main .global-search{width:clamp(165px,21vw,256px)}
  .ws-figure{gap:10px;padding:16px 14px}
  .ws-symbol{height:36px;flex-basis:36px;border-radius:11px}
  .ws-symbol .rx-icon{width:20px;height:20px}
}
@media screen and (max-width:1100px),screen and (pointer:coarse){
  .main>header.top #rxOptimizeControls{min-width:44px;height:44px;padding:10px;font-size:0;gap:0}
  .main>header.top #rxOptimizeControls:before{content:'';width:20px;height:20px;background:radial-gradient(circle at 30% 25%,currentColor 0 2.5px,transparent 3px),radial-gradient(circle at 70% 75%,currentColor 0 2.5px,transparent 3px),linear-gradient(to bottom,transparent 20%,currentColor 20% 30%,transparent 30% 70%,currentColor 70% 80%,transparent 80%)}
  html[data-mobile-controls] .main>header.top .row>.ws-tool{min-width:44px;width:auto}
}
@media screen and (max-width:1024px){
  .main{margin-left:0}
  .side{width:min(300px,88vw);padding:22px 14px}
  .side .rx-side-close{position:absolute;right:12px;top:19px;background:#25514c;border-color:#4a726c;color:#fff}
  .side .brand{padding-right:42px}
  .side .nav button,.ws-group summary{min-height:44px}
  .main>header.top #licenceButton #licenceStatus{display:none}
  .main>header.top #who{max-width:21vw}
  .main>header.top .global-search{width:21vw}
  .global-search .search-results{left:50%;transform:translateX(-50%)}
  .ws-figures,.ws-split{gap:12px}
  .ws-intro:before{background-size:100% auto}
  .ws-attendance{gap:5%}
  .ws-key{font-size:12px}
  body[data-portal=admissions] .hero{background-size:35% auto,cover}
  body[data-portal=admissions] .hero #schoolInfo{max-width:55%}
}
@media screen and (max-width:800px){
  .ws-figures{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ws-split{grid-template-columns:1fr}
  .ws-figure{flex-direction:row}
  .ws-key{font-size:14px}
  .ws-intro-text{width:74%}
  .ws-intro:before{width:35%}
  .ws-action{flex:1 1 28%;padding:10px;font-size:12px}
  .ws-actions{gap:7px}
  .ws-figure>div{font-size:12px}
  .ws-intro h2{font-size:25px}
}
@media screen and (max-width:760px){
  body:is([data-portal=admin],[data-portal=teacher]){--gutter:16px}
  body .main>header.top{padding:calc(10px + env(safe-area-inset-top)) var(--gutter) 10px;min-height:68px;display:flex;flex-wrap:wrap;gap:9px;margin-bottom:16px}
  .main>header.top #who{max-width:49vw}
  .main>header.top b{font-size:14px}
  .main>header.top .right{width:100%;flex:1 0 100%;justify-content:flex-end}
  .main>header.top .global-search{flex:1 1 112px;min-width:76px;width:auto}
  .main>header.top .global-search .search-results{left:0;transform:none;width:calc(100vw - 2 * var(--gutter));min-width:0}
  .main>header.top :is(.row,.right){gap:5px}
  .main>header.top .ghost.ws-tool,.main>header.top #licenceButton{min-width:40px;min-height:44px;padding:7px}
  .main .global-search input#globalSearch{font-size:16px;height:44px}
  .global-search>.rx-icon{top:14px}
  .main>header.top .rx-menu{min-height:44px;min-width:44px}
  .ws-intro{min-height:118px;border-radius:16px}
  .ws-intro-text{padding:18px;max-width:100%}
  .ws-line{gap:4px 8px}
  .ws-date{font-size:11px}
  .ws-line h1{font-size:11px}
  .ws-intro h2{font-size:23px;margin:6px 0}
  .ws-intro p{font-size:12px}
  .ws-figure strong{font-size:24px}
  .ws-split,.ws-actions,.ws-figures,#content>.panel.ws-alerts{margin-top:13px}
  .ws-actions{margin-bottom:13px}
  .ws-box{padding:18px}
  .ws-received{margin-top:20px}
  .ws-attendance{gap:8%}
  .ws-key{font-size:13px}
  .ws-donut{max-width:145px}
  input:not([type=checkbox]):not([type=radio]),select,textarea,.ws-find #wsFind{font-size:16px}
  .table table{font-size:13px}
  .table th,.table tbody td{padding:12px}
  .table .mini{min-height:40px}
  .modalbox,.modal>.box{padding:20px 16px calc(22px + env(safe-area-inset-bottom))}
  :is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle){overscroll-behavior-x:contain;scrollbar-width:thin;flex-wrap:nowrap;overflow:auto}
  :is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle) button{flex:none;min-height:44px}
  body[data-portal=login]>.shell.school-signin{display:block;background:white}
  .school-signin .entry-story{display:none}
  .school-signin .entry-logo.entry-mobile-brand{display:flex;position:relative;isolation:isolate;min-height:104px;border-radius:16px;background:#e1f3e8;font-size:18px;margin-bottom:28px;padding:18px;gap:8px;overflow:hidden}
  .entry-mobile-brand:after{content:'';position:absolute;inset:0 0 0 auto;width:46%;background:var(--campus) right bottom/100% auto no-repeat;mask-image:linear-gradient(to right,transparent,black 30%);z-index:-1}
  .entry-mobile-brand .ws-book{width:32px;height:32px;flex-basis:32px}
  body[data-portal=login] .school-signin .form-side{padding:calc(22px + env(safe-area-inset-top)) 21px 44px;align-items:start}
  .school-signin .form-wrap{max-width:450px}
  .school-signin #schoolCredentials input:not([type=checkbox]),.school-signin .school-connect input,.wrap #login input:not([type=hidden]){font-size:16px}
  body[data-portal=login]>.shell>.brand{padding:28px 24px!important;background:#e7f6ed}
  .wrap{padding:calc(18px + env(safe-area-inset-top)) 16px 40px}
  .wrap>.brand{font-size:17px;gap:8px;margin-bottom:14px;padding-bottom:15px}
  .wrap>.brand>.muted{font-size:12px;text-align:right}
  .wrap>.brand>span:first-child{flex-basis:34px;width:34px;height:34px}
  body:is([data-portal=parent],[data-portal=student]) .wrap>#login{max-width:470px!important;min-height:0;margin:12px auto 0!important;padding:clamp(114px,35vw,162px) 22px 26px!important;border-radius:18px}
  .wrap>#login:before{inset:0 0 auto;height:clamp(90px,30vw,140px);background-size:100% auto,cover;background-position:center 50%,center}
  .wrap>#login:after{content:none}
  .wrap #portal>.top.ws-family{padding:20px;gap:14px}
  .wrap #portal .ws-family h2{font-size:23px}
  .ws-family-tools{width:100%}
  .ws-family-tools button{flex:1 1 auto}
  #quickPay .rx-fee,.wrap .rx-fee{display:grid;grid-template-columns:minmax(0,1fr);padding:16px;gap:9px}
  #quickPay .rx-fee .rx-row,#quickPay .rx-fee>.rx-secondary,#quickPay .rx-fee>.rx-error{grid-column:auto;grid-row:auto}
  #children.grid{grid-template-columns:1fr;gap:8px}
  #children.grid>.child{padding:14px 18px}
  #studentArea .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  #portal .grid .stat{padding:15px}
  #studentArea .grid .ws-open-fees{grid-column:1/-1}
  #studentArea .tabs{overflow-x:auto;flex-wrap:nowrap}
  #studentArea .tabs button{flex:0 0 auto}
  #portal .grid .ws-open-fees b{font-size:26px}
  body[data-portal=admissions] .hero{min-height:0;background:#e5f6ed;padding:20px;margin-bottom:16px}
  body[data-portal=admissions] .hero h1,body[data-portal=admissions] .hero #schoolInfo{max-width:100%}
  body[data-portal=admissions] .rx-admission-intro{align-items:flex-start;flex-wrap:wrap;gap:12px}
  body[data-portal=admissions] .grid>section:last-child{position:static}
}
@media screen and (max-width:540px){
  body:is([data-portal=admin],[data-portal=teacher]){--gutter:13px}
  .main>header.top #licenceButton{display:none}
  body[data-portal=admin] .main>header.top .right{flex-wrap:wrap}
  .main>header.top #who{max-width:51vw}
  body[data-portal=teacher] .main>header.top #who{max-width:32vw}
  .ws-figures{gap:10px}
  .ws-figure{padding:13px;gap:8px}
  .ws-symbol{flex-basis:31px;height:31px;border-radius:9px}
  .ws-symbol .rx-icon{width:17px;height:17px}
  .ws-actions{flex-wrap:nowrap;overflow:auto;scrollbar-width:thin;padding:3px 2px 6px}
  .ws-action{flex:none;gap:6px}
  .ws-intro:before{width:42%;background-size:135% auto;background-position:50% bottom}
  .ws-intro-text{width:78%;padding-right:0}
  .ws-intro h2{font-size:22px;max-width:85%}
  .ws-intro p{max-width:82%}
  .ws-attendance{gap:6%}
  .ws-date{border-left:none;padding-left:0}
  .ws-box-head h2{font-size:16px}
  [data-portal=admissions] .ws-fields{grid-template-columns:1fr}
}
@media screen and (max-width:390px){
  .entry-mobile-brand:after{width:38%}
  .ws-symbol{display:none}
  .ws-box{padding:15px}
  .ws-key li{gap:6px;font-size:12px}
}
@media print{
 .ws-find,.ws-actions,.ws-family-tools,.ws-link{display:none!important}
 .ws-donut{display:none}
 .ws-key{list-style:none;padding:0}
 .ws-key strong,.ws-figure strong{margin-left:1em}
 .ws-box,.ws-figures{break-inside:avoid}
}
`;
