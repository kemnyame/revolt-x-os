import {campusArt} from './campus.js';

export const phoneTheme=campusArt+String.raw`
@media screen {
:root{--green:#086b5c;--bg:#f4f7f6;--ink:#173834;--muted:#506c64;--soft:#e0f4ec;--line:#d9e6e1}
body{font-family:Inter,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}
.m-app{background:var(--bg)}
.m-header{background:#fffffff5;border-bottom:1px solid var(--line);padding-block:calc(12px + env(safe-area-inset-top)) 12px}
.m-brand{font-size:17px}
.m-brand small{font-size:12px;line-height:1.45;max-width:none}
.m-brand-icon{background:var(--book) center/contain no-repeat;flex:none}
.m-view{padding-top:18px}
.m-heading{margin:0 0 17px}
.m-heading h1{font-size:26px;font-weight:710}
.m-heading p{font-size:14px}
.m-role-choice:before,.m-login-intro:before{content:'';display:block;height:clamp(98px,29vw,142px);border-radius:18px;background:var(--campus) center 57%/cover no-repeat,#dff3e9;margin:0 0 20px}
.m-login-intro{padding-top:0}
.m-login-intro h1{font-size:26px}
.m-app .m-card,.m-app .m-action,.m-metric,.m-app .rx-fee{border-radius:16px;box-shadow:0 2px 8px #0f3f3710}
.m-app .m-card h2{font-size:20px}
.m-app .m-card.m-hero{color:var(--ink);background:var(--campus) right bottom/44% auto no-repeat,#ddf4e9;padding:20px 40% 20px 20px;border:1px solid #c8e5d7}
.m-app .m-hero h2{font-size:21px;margin:5px 0 0;overflow-wrap:anywhere}
.m-hero .m-eyebrow,.m-hero p{color:#226555}
.m-hero-mark{display:none}
.m-app .m-action{padding:17px;gap:12px;min-height:0}
.m-app .m-action small,.m-app .m-metric small,.m-app .m-subtext{font-size:12px;line-height:1.4}
.m-metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.m-app .m-metric{padding:16px;min-width:0}
.m-app .m-metric b{font-size:24px;overflow-wrap:anywhere}
.m-app .m-metric b.money{font-size:19px}
.m-app .m-action.wide{background:#0b6557;color:white;border-color:#0b6557}
.m-app .m-action.wide small,.m-app .m-action.wide .m-chevron{color:#daf7ed}
.m-app .m-section-title{font-size:16px;margin:22px 0 10px}
.m-app .m-mini,.m-app .m-list-button{min-height:44px}
.m-app .m-dock{gap:3px;border-top:1px solid var(--line);box-shadow:0 -6px 28px #133e3610}
.m-app .m-dock button{border-radius:13px;font-size:11px;color:#4f6561}
.m-app .m-dock button[aria-current=page]{background:var(--soft);color:#056152}
body[data-mobile-role=parent] .m-app .m-card.m-child-card{background:#103f3b;color:white;box-shadow:none;border:0}
.m-child-card .m-row .grow{min-width:0;overflow-wrap:anywhere}
.m-child-card .m-subtext{color:#d4eae3}
.m-child-card .m-avatar{background:#b9efd2;color:#14423c}
.m-child-card .m-mini{background:white;color:#114c40}
.m-app button:focus-visible,.m-app a:focus-visible{outline:3px solid #327ebc;outline-offset:3px}
}
@media screen and (max-width:370px){
.m-app .m-action,.m-app .m-card,.m-app .m-metric{padding:14px}
.m-app .m-card.m-hero{background-size:38% auto;padding-right:34%}
.m-app .m-dock button{font-size:10px}
.m-app .m-metric b.money{font-size:17px}
}
`;
