import {campusArt} from './campus.js';

// All browser portals share these colours, controls and artwork.
// Reports inherit their original paper layout when printed.
export const campusCss=campusArt+String.raw`
:root{--pine:#103b38;--green:#086b5c;--blue:#325b9e;--red:#ad393e;--gold:#936013;--text:#162f32;--muted:#536b6c;--line:#dce6e3;--bg:#f4f7f6;--panel2:#f6f9f8;--accent-soft:#e1f4ed;--radius:16px;--shadow:0 2px 4px #122f3204,0 5px 16px #122f3203}
body{font-family:Inter,"Segoe UI",system-ui,-apple-system,sans-serif;font-variant-numeric:tabular-nums}
.ws-book,.brand>span:first-child{display:inline-block;width:40px;height:40px;flex:0 0 40px;background:var(--book) center/contain no-repeat;font-size:0;letter-spacing:0}
.ws-campus{background:var(--campus) no-repeat center bottom/100% auto}
@media screen{
body{background:var(--bg);color:var(--text)}
h1,h2,h3,h4{letter-spacing:-.027em}
input:not([type=checkbox]):not([type=radio]),select,textarea{border-radius:10px;font-size:14px;border-color:#bdcecb}
input:focus,select:focus,textarea:focus{border-color:var(--green);box-shadow:0 0 0 3px #13887422}
:focus-visible{outline:3px solid #3088c9;outline-offset:3px}
.primary,.ghost,.danger,.secondary{font-size:13px;line-height:1.35;border-radius:10px;min-height:42px}
.primary,.mini.primary{background:var(--green);border-color:var(--green)}
.primary:hover,.mini.primary:hover{background:#085347}
.mini{font-size:12px;min-height:35px}
.panel{box-shadow:var(--shadow);border-radius:var(--radius)}
:is(.grid,.two,.three,.ws-split,.rx-lower)>.panel+.panel{margin-top:0}
.table{border-radius:12px;background:#fff}
.table table{font-size:13px}
.table thead th{background:#edf4f1;color:#44625f;font-size:11px;text-transform:none;letter-spacing:.012em;position:sticky;top:0;z-index:1;border-bottom:1px solid #d8e4df}
.table tbody td{padding:13px 15px;border-bottom-color:#ebf0ee}
.table tbody tr:hover{background:#f1f9f5}
.table tbody tr:last-child td{border-bottom:0}
.modal{backdrop-filter:blur(3px);background:#0e282978}
.modalbox,.modal>.box{border-radius:20px;box-shadow:0 24px 64px #122d3040}
:is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle){gap:5px;border-color:var(--line);padding:0 0 10px}
:is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle) button{font-size:13px;min-height:42px;padding:9px 14px}
:is(.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle) button.active{color:white;background:#0c6558;border-color:#0c6558}
.loading{background:var(--bg);color:var(--pine)}
.loading>div:first-child:before{content:'';display:block;margin:0 auto 16px;width:52px;height:52px;background:var(--book) center/contain no-repeat}

/* Navigation */
body:is([data-portal=teacher],[data-portal=admin]){--rail:247px;--gutter:clamp(20px,2.3vw,40px)}
.side{width:var(--rail);background:#103937;color:#f7fffc;border:0;padding:24px 14px;gap:0;scrollbar-color:#52736c transparent}
.side>.brand{color:white;letter-spacing:-.035em;font-weight:700;padding:2px 8px 22px;gap:11px;font-size:17px}
.side>.brand>span:first-child{box-shadow:0 0 0 1px #74ba9e52;border-radius:12px}
.side .rx-brand-copy small{font-weight:600;color:#a9d6ca;font-size:9px;letter-spacing:.14em}
.ws-school{border-top:1px solid #33605b;padding:15px 8px 16px}
.side .schoolname{font-size:13px;color:#f5fdfc;font-weight:600;line-height:1.45;background:none;border:0;padding:0;margin:0 0 5px}
.side #role.badge{font-size:11px;background:none;color:#add7ca;border:0;padding:0;text-transform:capitalize;white-space:normal}
.ws-find{position:relative;margin:0 2px 16px}
.ws-find>span{display:grid;place-items:center;position:absolute;left:11px;top:0;bottom:0;color:#a4ccbf;pointer-events:none}
.ws-find .rx-icon{width:16px;height:16px}
.ws-find #wsFind{color:white;display:block;background:#ffffff0b;padding:9px 8px 9px 35px;font-size:13px;border:1px solid #47716b;width:100%;min-height:40px;margin:0;color-scheme:dark}
.ws-find #wsFind::placeholder{color:#c1dcd4}
#wsNoMatches{padding:8px;color:#d0e6dd;font-size:13px}
.side .nav{gap:3px;display:block}
.side .nav button{color:#e2f1ec;min-height:41px;font-size:13px;letter-spacing:0;text-transform:none;font-weight:500;line-height:1.36;padding:9px 11px;margin-bottom:2px}
.side .nav button:hover{color:#fff;background:#21534e}
.side .nav button.active{color:#103a31;background:#b5ebcf;font-weight:700;box-shadow:none}
.side .nav button .rx-icon{opacity:1;width:18px;flex:none}
.side .nav [data-ws-hidden]{display:none}
.ws-group{margin:7px 0 0;padding:0;border:none;background:none}
.ws-group summary{color:#9bc8bb;cursor:pointer;display:flex;list-style:none;align-items:center;justify-content:space-between;padding:12px 12px 10px;font-size:10px;text-transform:uppercase;font-weight:700;letter-spacing:.12em;line-height:1.5}
.ws-group summary::-webkit-details-marker{display:none}
.ws-group summary:after{content:'';width:6px;height:6px;transform:rotate(-45deg);border-bottom:1.5px solid;border-right:1.5px solid}
.ws-group[open] summary:after{transform:rotate(45deg)}
.ws-group summary:hover{color:white}
.side :focus-visible{outline-color:#ffdc89}
.side .rx-side-foot{padding:18px 8px 0;color:#a6c8c2;letter-spacing:.01em}
.main{margin-left:var(--rail);padding:0 var(--gutter) 56px}
.main>header.top{gap:12px;background:#fff;min-height:80px;border-bottom:1px solid var(--line);margin:0 calc(0px - var(--gutter)) 26px;padding:15px var(--gutter);flex-wrap:nowrap}
.main>header.top>div:first-of-type{min-width:0;flex:1 1 auto}
.main>header.top b{font-size:16px;letter-spacing:-.025em;color:#173d39;line-height:1.2;overflow-wrap:anywhere}
.main>header.top #who{font-size:12px;color:var(--muted);text-overflow:ellipsis;overflow:hidden;white-space:nowrap;margin-top:2px;max-width:36vw}
.main>header.top :is(.row,.right){flex:0 0 auto;gap:7px;align-items:center;flex-wrap:nowrap}
.main>header.top .ghost{padding:8px 11px;font-size:12px;min-height:40px;background:white;white-space:nowrap}
.main>header.top .ghost:hover{background:#e8f6f0}
.main>header.top .ws-tool{flex:none;min-width:40px}
.ws-tool .rx-icon{width:17px;height:17px}
.ws-tool#refresh span:last-child{display:none}
.main .global-search{width:clamp(208px,20vw,342px);min-width:0;flex:1 1 auto}
.main .global-search input#globalSearch{background:var(--panel2);height:40px;min-height:40px;border-color:var(--line);padding-left:36px;font-size:13px}
.global-search>.rx-icon{top:12px}
.global-search .search-results{min-width:min(355px,85vw);z-index:48}
#licenceButton .badge{font-size:10px;padding:2px 6px}
#content>.panel.ws-alerts,.ws-figures,.ws-split,#ws-register{margin-top:18px}
#ws-register{scroll-margin-top:1rem}
#content .ws-alerts p{font-size:13px;margin:4px 0}

/* Dashboard */
.ws-intro{position:relative;isolation:isolate;border-radius:20px;background:linear-gradient(112deg,#dbf3e9,#f2f8ed);border:1px solid #cfe7dc;overflow:hidden;min-height:147px;display:flex;align-items:center}
.ws-intro:before{content:'';position:absolute;inset:0 0 0 auto;width:42%;z-index:-1;background:var(--campus) no-repeat right bottom/auto 102%;mask-image:linear-gradient(to right,transparent,#000 32%);-webkit-mask-image:linear-gradient(to right,transparent,#000 32%)}
.ws-intro-text{padding:24px clamp(18px,2vw,32px);width:67%}
.ws-intro h1,.ws-date{font-size:12px;color:#306457;font-weight:600;margin:0;letter-spacing:.01em}
.ws-line{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
.ws-date{font-weight:500;border-left:1px solid #a0bfb4;padding-left:12px}
.ws-intro h2{font-size:clamp(26px,2.5vw,38px);line-height:1.2;letter-spacing:-.046em;color:#103b37;margin:8px 0;font-weight:700}
.ws-intro p{color:#315f53;font-size:13px;margin:0}
.ws-actions{display:flex;align-items:stretch;flex-wrap:wrap;gap:9px;margin:18px 0}
.ws-action{display:flex;align-items:center;justify-content:center;flex:1 1 auto;gap:9px;padding:11px 13px;border-radius:11px;background:#fff;color:#19403c;border:1px solid #d5e3dd;min-height:46px;line-height:1.3;font-size:13px;font-weight:600}
.ws-action .rx-icon{width:18px;height:18px}
.ws-action:first-child{background:var(--green);border-color:var(--green);color:white}
.ws-action:hover{border-color:#277c6d;background:#ebf8f1;color:var(--pine)}
.ws-figures,.ws-split{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.ws-figure,.ws-box{display:flex;align-items:center;gap:15px;background:white;border:1px solid var(--line);box-shadow:var(--shadow);border-radius:16px;padding:clamp(16px,1.5vw,23px);min-width:0}
.ws-figure>div{min-width:0;font-size:13px;color:var(--muted);line-height:1.36;font-weight:500;overflow-wrap:anywhere}
.ws-figure strong{display:block;color:var(--text);font-size:clamp(24px,2.1vw,32px);letter-spacing:-.04em;line-height:1.1;margin-top:6px}
.ws-symbol{flex:0 0 44px;height:44px;background:#def4ed;color:#086b5c;border-radius:14px;display:grid;place-items:center}
.ws-symbol .rx-icon{width:23px;height:23px}
.ws-figure:nth-child(2) .ws-symbol{background:#e6eeff;color:#305eae}
.ws-figure:nth-child(3) .ws-symbol{background:#fff1d4;color:#996121}
.ws-figure:nth-child(4) .ws-symbol{background:#f2eafa;color:#805799}
.ws-split{grid-template-columns:repeat(2,minmax(0,1fr))}
.ws-box{display:block;padding:clamp(18px,1.8vw,27px)}
.ws-box-head,.ws-billed{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ws-box-head h2,.ws-alerts h3,#ws-register h3{font-size:17px;line-height:1.35;font-weight:680;margin:0}
.ws-box-head>span,.ws-link{font-size:12px;font-weight:550;color:var(--muted)}
.ws-link{color:var(--green);text-decoration:none}
.ws-link:hover{text-decoration:underline}
.ws-attendance{display:grid;grid-template-columns:minmax(110px,42%) 1fr;align-items:center;gap:7%;margin-top:18px}
.ws-donut{position:relative;width:100%;max-width:155px;justify-self:center}
.ws-donut svg{width:100%;transform:rotate(-90deg);display:block}
.ws-donut>div{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;line-height:1.3;color:var(--muted);font-size:12px}
.ws-donut strong{color:var(--text);font-size:clamp(20px,2vw,30px);letter-spacing:-.045em}
.ws-key{list-style:none;padding:0;margin:0;display:grid;gap:10px;font-size:13px}
.ws-key li{display:flex;align-items:center;gap:9px;color:#44605f}
.ws-key strong{color:var(--text);margin-left:auto}
.ws-dot{border-radius:50%;width:9px;height:9px;flex:none}
.ws-activity{margin-top:16px;gap:0}
.ws-activity li{padding:9px 0;border-top:1px solid var(--line)}
.ws-activity strong.ws-pending{border-radius:7px;background:#fff0ca;color:#855407;padding:1px 8px}
.ws-received{margin:26px 0 19px;font-size:13px;color:var(--muted)}
.ws-received strong{display:block;letter-spacing:-.045em;color:var(--pine);font-size:clamp(25px,2.35vw,36px);margin-top:6px;line-height:1.28;overflow-wrap:anywhere}
.ws-collections .rx-currency{font-weight:600;font-size:.62em;letter-spacing:.03em}
.ws-meter{height:12px;background:#e9f0ed;border-radius:99px;overflow:hidden;margin:0 0 15px}
.ws-meter div{background:#158574;height:100%;border-radius:inherit}
.ws-billed{font-size:13px;color:var(--muted)}
.ws-billed b{color:var(--text);font-size:16px;overflow-wrap:anywhere}
.ws-hint{font-size:12px;color:#4e6d66;margin:10px 0 0;line-height:1.35}
}
`;
