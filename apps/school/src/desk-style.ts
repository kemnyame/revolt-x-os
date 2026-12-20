export const deskStyle=String.raw`
@media screen{
body:is([data-portal=admin],[data-portal=teacher]){--gutter:clamp(20px,2.45vw,48px)}
.main>#content{max-width:1600px;margin-inline:auto}
body .side{color:var(--rail-fg);background:var(--rail-bg);border-right:1px solid var(--rail-line);scrollbar-color:var(--rail-line) transparent;padding:22px 14px}
body .side>.brand{color:var(--rail-fg);padding-bottom:20px;font-size:18px}
.side>.brand>span:first-child{height:37px;width:37px;flex-basis:37px;box-shadow:none}
body .side .rx-brand-copy small,.side .ws-group summary,.side #role.badge,.side .rx-side-foot,.side #wsNoMatches{color:var(--rail-sub)}
.side .rx-brand-copy small{letter-spacing:.09em;font-size:10px}
.side .ws-school{border-color:var(--rail-line);padding:15px 9px}
.side .ws-school .schoolname{color:var(--rail-fg);font-size:14px;font-weight:700;margin:0 0 2px}
.side .ws-school #role.badge{font-size:12px}
.side .ws-find{margin:0 0 17px}
.side .ws-find #wsFind{border:1px solid var(--rail-line);background:color-mix(in srgb,var(--rail-line) 45%,transparent);color:var(--rail-fg);padding-right:47px;font-size:13px;min-height:42px}
.side .ws-find #wsFind::placeholder,.side .ws-find span{color:var(--rail-sub)}
.side .ws-find .ws-launch{position:absolute;inset:4px 4px 4px auto;color:var(--rail-sub);font-size:11px;line-height:1;border:none;padding:2px;background:none}
.ws-launch kbd{border:1px solid color-mix(in srgb,var(--rail-fg) 25%,transparent);padding:4px 5px;font:inherit;border-radius:5px}
body .side .nav button{font-size:13.5px;color:var(--rail-fg);padding:10px 12px;border-radius:var(--control);background:transparent}
.side .nav button .rx-icon{color:var(--rail-sub)}
body .side .nav button:hover,.side .ws-group summary:hover{background:var(--rail-line);color:var(--rail-fg)}
body .side .nav button.active{background:var(--accent);color:#fff;font-weight:700;box-shadow:0 4px 12px #090e251a}
body .side .nav button.active .rx-icon{color:white}
.side .ws-group summary{letter-spacing:.1em;font-size:10.5px;border-radius:var(--control);padding:11px 12px}
body .side .rx-side-close{color:var(--rail-fg);background:var(--rail-line);border:0}
body .side :focus-visible{outline-color:var(--light)}
body .main>header.top{background:#fff;border-color:var(--line);min-height:72px;padding-block:13px;margin-bottom:24px}
.main>header.top #pageTitle,.main>header.top #school{color:var(--text);font-size:17px}
.main>header.top #who{letter-spacing:-.004em}
.main>header.top .ghost,.ws-collapse,.main>header.top .rx-menu{border:1px solid var(--line);border-radius:var(--control);color:#49536c;background:white}
.main>header.top .ws-tool{min-width:40px;padding:8px 10px}
.main>header.top .ws-tool:hover,.ws-collapse:hover{color:var(--deep);background:var(--accent-soft)}
.ws-collapse{display:none;width:38px;height:39px;flex:none;place-items:center;cursor:pointer}
.ws-search-dialog{width:min(560px,94vw);margin-top:14vh;max-height:72vh;padding:0;overflow:hidden}
.ws-search-dialog .goto{display:flex;align-items:center;padding:12px;gap:12px;border-bottom:1px solid var(--line)}
.ws-search-dialog .goto input{border:0!important;box-shadow:none!important;background:white;font-size:17px;margin:0}
.ws-search-dialog .goto button{background:var(--panel2);color:var(--muted);border:1px solid var(--line);border-radius:8px;padding:7px 9px}
.ws-result-list{padding:9px;overflow:auto;max-height:48vh}
.ws-result-list button{display:flex;align-items:center;gap:12px;min-height:44px;text-align:left;padding:11px 13px;border:none;border-radius:var(--control);background:#fff;width:100%;font-size:15px;color:var(--text)}
.ws-result-list button.highlight,.ws-result-list button:hover{background:var(--accent-soft);color:var(--deep)}
.ws-search-dialog small{background:var(--panel2);display:block;text-align:right;padding:12px 18px;color:var(--muted);border-top:1px solid var(--line)}
.ws-search-dialog .rx-icon,.ws-collapse .rx-icon{width:19px;height:19px}
body .main>header.top .global-search input#globalSearch{background:var(--panel2);border-color:var(--line)}
body .main .global-search input#globalSearch:focus{background:white;border-color:var(--accent)}
body .table{border-radius:var(--control);border-color:var(--line);scrollbar-color:#c8cfdb transparent}
body .table thead th{background:#f5f6fb;color:#535e77;font-size:12px;font-weight:700;letter-spacing:.003em;border-bottom-color:var(--line);padding:12px 15px}
body .table tbody td{font-size:13.5px;color:#313a53;border-color:#ebedf4;padding:var(--cell) 15px}
body .table tbody tr:hover{background:var(--panel2)}
body .table :is(a,.text-link){color:var(--accent)}
body :is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle,.finance-tabs){gap:6px;row-gap:7px;border-color:var(--line)}
body :is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle,.finance-tabs) button.active{background:var(--accent);color:white;border-color:var(--accent);box-shadow:0 1px 3px #131c4216}
body .mini.primary-lite{background:var(--accent-soft)!important;color:var(--deep)!important;border-color:transparent!important}
body .modal{background:#11173266;backdrop-filter:blur(5px)}
body :is(.modalbox,.modal>.box){border:1px solid var(--line);border-radius:calc(var(--radius) + 3px);box-shadow:0 24px 100px #10162d30}
body :is(.modalbox,.modal>.box):has(.personal){width:min(488px,100%)}
body :is(.modalbox,.modal>.box):has(.prefs){width:min(840px,100%)}
body .modal:has(.personal) #closeModal{margin-top:9px}
body .section{row-gap:14px}
body .section .actions{flex-wrap:wrap}
body :is(.empty,.muted){font-size:13px}
body .empty{border-radius:var(--control);background:var(--panel2);color:var(--muted);padding:26px;text-align:center}
body #content :is(.grid,.two,.three){gap:var(--gap)}
body .toast{background:#151c35;color:white;border:0;border-radius:var(--control);box-shadow:0 12px 32px #121a3226}
body #content .ws-intro{min-height:134px;background:var(--banner);color:#fff;border:0;box-shadow:inset 0 1px #ffffff0f;border-radius:var(--radius)}
body .ws-intro:before{width:62%;inset:0 0 0 auto;background:var(--threads) right center/cover no-repeat;opacity:.85}
body .ws-intro:after{content:'';position:absolute;z-index:-1;right:3%;top:-10%;bottom:-12%;width:27%;background:var(--illustration) center/contain no-repeat}
body .ws-intro-text{padding:23px 30px;width:73%}
body .ws-intro h1,body .ws-date,body .ws-intro p{color:#e6e7ff;font-size:13px}
body .ws-intro h1{letter-spacing:.015em}
body .ws-date{border-color:#ffffff56}
body .ws-intro h2{color:white;font-size:clamp(27px,2.35vw,36px);letter-spacing:-.04em;margin:7px 0;line-height:1.2}
body .ws-actions{display:flex;gap:9px;margin:var(--gap) 0}
body .ws-action{min-height:44px;line-height:1.32;border-radius:var(--control);background:white;font-size:13px;color:#3c4661;border:1px solid #dce0ed;padding:10px 13px;box-shadow:0 1px 2px #13142e05}
body .ws-action:first-child{background:var(--accent);color:white;border-color:var(--accent)}
body .ws-action:hover{color:var(--deep);background:var(--accent-soft);border-color:var(--light)}
body .ws-action:active{transform:translateY(1px)}
body .ws-figures,body .ws-split,body #content>.ws-alerts.panel,body #ws-register{gap:var(--gap);margin-top:var(--gap)}
body .ws-figure{position:relative;flex-direction:row-reverse;justify-content:space-between;gap:9px;padding:var(--space);min-height:100px}
body .ws-figure>div{font-size:14px;color:var(--muted);line-height:1.3}
body .ws-figure strong{color:var(--text);margin-top:7px}
body .ws-symbol{height:41px;flex-basis:41px;border-radius:12px;align-self:flex-start;background:var(--accent-soft);color:var(--accent)}
body .ws-symbol .rx-icon{width:21px;height:21px}
body .ws-figure:nth-child(2) .ws-symbol{color:#177a70;background:#def7ef}
body .ws-figure:nth-child(3) .ws-symbol{color:#3462ac;background:#e6f0ff}
body .ws-figure:nth-child(4) .ws-symbol{color:#a25218;background:#ffefd9}
body .ws-key li,body .ws-hint,body .ws-key li .muted{color:var(--muted)}
body .ws-box-head h2,body .ws-alerts h3,body #ws-register h3{font-size:18px;letter-spacing:-.026em}
body .ws-meter{background:var(--accent-soft);height:10px}
body .ws-meter div{background:linear-gradient(90deg,var(--accent),var(--light))}
body .ws-donut{max-width:162px}body .ws-donut svg circle{transition:opacity .2s ease}
.ws-link{font-size:13px;font-weight:700}
body .ws-split:has(.ws-trend){grid-template-columns:1.17fr 1fr}
body .ws-split:has(.ws-trend)>.ws-collections{order:3}
body .ws-split:has(.ws-trend)>.ws-progress{order:4}
body .ws-split:has(.ws-trend):not(:has(.ws-progress))>.ws-collections{grid-column:1/-1}
body .ws-split:has(.ws-trend)>.ws-trend{order:-1}
.ws-trend [hidden]{display:none}
.trend-controls{display:flex;gap:3px;padding:3px;background:var(--panel2);border-radius:9px;border:1px solid var(--line)}
.trend-controls button{border:0;background:transparent;padding:7px 10px;font-size:12px;color:var(--muted);border-radius:6px}
.trend-controls button[aria-pressed=true]{background:white;color:var(--deep);font-weight:700;box-shadow:0 1px 4px #2d335926}
.trend-value{display:flex;gap:9px;flex-wrap:wrap;align-items:baseline;color:var(--muted);font-size:13px;margin:12px 0}
.trend-value strong{font-size:27px;color:var(--text);letter-spacing:-.04em}
.trend-value .rx-currency{font-size:17px}
.trend-plot{height:78px;position:relative;color:var(--accent);margin:6px 2px}
.trend-plot svg{width:100%;height:100%;overflow:visible}
.trend-plot .trend-rule{position:absolute;top:0;bottom:0;left:var(--marker,100%);border-left:1px dashed var(--light)}
.trend-plot input[type=range]{position:absolute;inset:0;opacity:0;cursor:crosshair;width:100%;height:100%;margin:0;padding:0}
.trend-plot:focus-within{outline:2px solid var(--accent);outline-offset:3px}
.trend-legend{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);gap:8px}
.trend-legend output{color:var(--deep);font-weight:700}
.register-blocks{display:flex;gap:4px;margin:18px 0}
.register-blocks i{flex:1;height:26px;border-radius:4px;background:var(--accent)}
.register-blocks .todo{background:var(--accent-soft)}
.ws-activity li{border-color:var(--line)}
body #content .ws-alerts{padding:var(--space)}
body #content .ws-alerts .section{align-items:center}
body #content .ws-alerts>div:last-child{margin-bottom:0}
body .prefs{display:grid;grid-template-columns:minmax(0,1.36fr) minmax(0,1fr);gap:22px;margin:20px 0}
.prefs fieldset{border:0;margin:0 0 16px;padding:0;min-width:0}
.prefs legend{padding:0;color:var(--text);font-weight:700;margin-bottom:7px;font-size:14px}
.prefs fieldset>div{display:flex;gap:7px;flex-wrap:wrap}
.prefs fieldset label{cursor:pointer;position:relative;display:flex;gap:7px;align-items:center;padding:8px 11px;border:1px solid #d6dceb;border-radius:9px;background:white;margin:0;font-weight:400;color:var(--text);min-height:39px;font-size:13px}
.prefs fieldset label:has(:checked){border-color:var(--accent);background:var(--accent-soft);box-shadow:0 0 0 1px var(--accent);font-weight:700}
.prefs fieldset label:focus-within{outline:3px solid var(--focus);outline-offset:3px}
.prefs label input[type=radio]{position:absolute;opacity:0;min-height:0;width:1px;height:1px;margin:0}
.prefs-swatch{width:17px;height:17px;background:var(--accent);border-radius:50%}
.prefs-aa{font:700 18px/1.1 var(--font)}
.prefs-preview{background:var(--panel2);padding:18px;border:1px solid var(--line);border-radius:16px;color:var(--muted);align-self:start;position:sticky;top:4px}
.prefs-preview>span{font-weight:700;color:var(--text)}
.prefs-paper{display:grid;grid-template-columns:18% 1fr;background:white;border-radius:var(--radius);border:1px solid var(--line);margin:12px 0;overflow:hidden;font:14px/1.4 var(--font);overflow-wrap:anywhere}
.prefs-paper aside{background:var(--rail-bg);border-right:1px solid var(--rail-line);padding:23px 7px}
.prefs-paper i{display:block;background:var(--rail-line);height:8px;border-radius:4px;margin-bottom:10px}
.prefs-paper i:first-child,.prefs-paper b{background:var(--accent)}
.prefs-paper section{padding:var(--space);min-width:0}
.prefs-paper small{color:var(--accent);font-size:13px;font-weight:700}
.prefs-paper strong{display:block;color:var(--text);margin:8px 0 13px;font-size:20px;line-height:1.22;letter-spacing:-.04em}
.prefs-paper b{display:inline-block;border-radius:var(--control);padding:10px 14px;color:white;margin-top:var(--gap);font-size:13px}
.prefs-preview p{font-size:13px;margin:0}
.prefs-card{margin:10px 0 14px;border-radius:9px;overflow:hidden;max-width:360px}
.prefs-card canvas{width:100%;height:auto;display:block}
.prefs-buttons{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
#prefsStatus{color:var(--red)}
}
@media screen and (min-width:1025px){
 .ws-collapse{display:grid}
 body.ws-wide .side{visibility:hidden;transform:translateX(-100%)}
 body.ws-wide .main{margin-left:0}
 [data-ui-spacing=compact] .side .nav button{padding:7px 11px;min-height:34px}
 [data-ui-spacing=compact] .ws-figure{min-height:88px}
}
@media screen and (max-width:1260px){
 body .ws-figure{padding:16px;gap:8px}
 body .ws-symbol{height:34px;flex-basis:34px}
 body .ws-figure>div{font-size:13px}
 body .ws-split:has(.ws-trend){grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media screen and (max-width:850px){
 body .ws-split,body .ws-split:has(.ws-trend){grid-template-columns:1fr}
 body .ws-actions{display:flex;flex-wrap:wrap;gap:7px}
 body .ws-action{font-size:13px;flex:1 1 auto}
 body .ws-intro-text{padding:21px 24px}
 .prefs-preview{position:static}
 body .prefs{grid-template-columns:1fr}
}
@media screen and (max-width:760px){
 body:is([data-portal=admin],[data-portal=teacher]){--gutter:15px}
 body .main>header.top{padding-top:calc(10px + env(safe-area-inset-top));padding-bottom:10px;gap:8px;margin-bottom:16px}
 body .main>header.top #pageTitle,body .main>header.top #school{font-size:15px}
 body .main>header.top .ghost{min-height:44px}
 body .side .nav button{min-height:44px}
 body .ws-intro-text{padding:18px;width:78%}
 body .ws-intro h1,body .ws-date,body .ws-intro p{font-size:12px;max-width:none}
 body .ws-intro h2{font-size:24px;max-width:none}
 body .ws-intro:after{right:0;width:27%}
 body .ws-date{border:0;padding:0}
 body .ws-figure{padding:15px;min-height:94px}
 body .ws-figure>div{font-size:13px}
 body .ws-actions{flex-wrap:nowrap;overflow-x:auto;padding:4px;scroll-snap-type:x proximity;scrollbar-width:thin}
 body .ws-action{flex:0 0 auto;scroll-snap-align:start;min-height:44px}
 .trend-controls button{min-height:38px}
 .ws-search-dialog{margin-top:5vh}
}
@media screen and (max-width:480px){
 body .ws-figure{align-items:flex-end;flex-direction:column-reverse;align-items:flex-start;justify-content:flex-end;gap:10px;padding:14px}
 body .ws-figure .ws-symbol{width:32px;flex-basis:32px;height:32px;order:2}
 body .ws-figure>div{order:1}
 body .ws-figure strong{font-size:24px}
 body .ws-symbol .rx-icon{width:18px;height:18px}
 .ws-trend .ws-box-head h2{font-size:16px}
 body .ws-intro-text{width:100%;padding-right:24%}
 body .ws-intro:after{width:31%;right:-3%;top:8%}
}
`;
