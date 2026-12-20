export const portalStyle=String.raw`
@media screen{
/* Staff, families and applicants share a common entry treatment. */
body[data-portal=login],body[data-portal=parent]:has(#login:not(.hide)),body[data-portal=student]:has(#login:not(.hide)){background:radial-gradient(ellipse at 15% 11%,var(--accent-soft),transparent 54%),var(--bg)}
:root:is(:not([data-ui-accent]),[data-ui-accent=school]) body:is([data-portal=login],[data-portal=parent]:has(#login:not(.hide)),[data-portal=student]:has(#login:not(.hide))){background:radial-gradient(ellipse at 15% 11%,#e3f4ed,transparent 56%),#f4f7f6}
:root:is(:not([data-ui-accent]),[data-ui-accent=school]) .school-signin .entry-tabs{background:#eef4f1}
:root:is(:not([data-ui-accent]),[data-ui-accent=school]) :is(.entry-story .entry-copy,.wrap .ws-family #schoolName,.wrap .ws-family .ws-who,body .ws-date,body .ws-intro p){color:#d6ece6}
body[data-portal=login]>.shell.school-signin{border-radius:calc(var(--radius) + 8px);max-width:1152px;min-height:0;width:calc(100% - 88px);border:1px solid var(--line);box-shadow:0 24px 80px #20215712,0 4px 10px #20215706;overflow:hidden;margin:auto;grid-template-columns:1fr minmax(440px,1fr)}
body[data-portal=login]:has(.school-signin){min-height:100dvh;display:grid;align-items:center;padding:36px 0}
body[data-portal=login] .school-signin .form-side{padding:clamp(35px,4.1vw,66px);min-width:0}
.school-signin .form-wrap{max-width:408px;width:100%}
.school-signin .entry-story{background:var(--story);padding:clamp(34px,3.8vw,55px) 0 0;isolation:isolate;justify-content:space-between;border:none}
.entry-story:before,.wrap #portal>.top.ws-family:before{content:'';position:absolute;inset:0;z-index:-1;background:var(--threads) 50% 70%/152% auto no-repeat;opacity:.47}
.entry-story .entry-logo,.entry-story .entry-message{padding:0 clamp(28px,4.2vw,62px)}
.entry-story .entry-logo{color:white;font-size:22px}
.entry-message{margin:clamp(42px,6.2vh,86px) 0 14px}
.entry-story .entry-headline{color:white!important;font-size:clamp(33px,3.6vw,56px)!important;letter-spacing:-.05em;margin:0 0 14px}
.entry-story .entry-copy{font-size:17px;color:#eff3fb;line-height:1.55;max-width:34ch}
.entry-story .ws-campus{background:var(--illustration) center center/contain no-repeat;aspect-ratio:720/476;width:94%;margin:0 auto 4%}
.school-signin .school-name,.wrap>#login #loginSchoolName{font-weight:700;color:var(--accent);font-size:14px;overflow-wrap:anywhere}
.school-signin h1,.wrap>#login h2{font-size:clamp(27px,2.4vw,36px);color:var(--text);font-weight:700;letter-spacing:-.045em}
.school-signin .entry-intro,.wrap>#login .muted{color:var(--muted);font-size:15px}
.school-signin .entry-tabs{background:#f2f3f9;padding:5px;border-radius:12px;margin-bottom:22px}
.school-signin .entry-tabs a{color:#58627b;font-size:14px;padding:9px 5px}
.school-signin .entry-tabs a[aria-current=page]{color:var(--text);font-weight:700;box-shadow:0 1px 4px #1419301c,0 1px 2px #1419300a}
.school-signin .entry-tabs a:hover{background:var(--accent-soft)}
.school-signin #schoolCredentials label,.wrap #login label{color:var(--text);font-size:14px;letter-spacing:-.01em}
.school-signin #schoolCredentials label.password-visibility{display:flex;align-items:center;gap:9px;width:fit-content;min-height:36px;cursor:pointer}
.school-signin #schoolCredentials label.password-visibility input{margin:0;cursor:pointer}
.school-signin #schoolCredentials input:not([type=checkbox]),.school-signin .school-connect input,.wrap #login input:not([type=hidden]){border-radius:var(--control);border-color:#c6cde0;min-height:48px;box-shadow:0 1px 3px #1e23400b}
.school-signin #schoolCredentials input:focus:not([type=checkbox]),.school-signin .school-connect input:focus,.wrap #login input:focus:not([type=hidden]){border-color:var(--accent);box-shadow:0 0 0 3px var(--focus)}
.school-signin #signin,.school-signin .school-connect button,.wrap #login .primary,body[data-portal=admissions] .school-connect button{border-radius:var(--control);background:var(--accent);border-color:var(--accent);font-size:15px;letter-spacing:-.012em;box-shadow:inset 0 1px #ffffff29,0 3px 7px #221c631a}
.school-signin #signin:hover,.school-signin .school-connect button:hover,.wrap #login .primary:hover{background:var(--deep)}
.school-signin .school-connection summary,.entry-related a{color:var(--accent);font-size:14px}
.school-signin .entry-related,.entry-help{line-height:1.55;margin-top:14px}
.school-signin .entry-related{padding-top:13px}
body[data-portal=login]>.shell>.brand{background:var(--illustration) 50% 94%/90% auto no-repeat,var(--story);color:#fff}
body[data-portal=login]>.shell>.brand .brand-card{color:var(--text);background:white;border-radius:var(--radius)}
body .wrap>.brand,body .hero .brand{color:var(--text);font-size:20px;letter-spacing:-.04em}
body .wrap>.brand>.muted{color:var(--muted)}
body .wrap:has(>#login:not(.hide)){max-width:1110px;padding-bottom:62px}
body:is([data-portal=parent],[data-portal=student]) .wrap>#login{max-width:1000px!important;min-height:560px;border-radius:calc(var(--radius) + 8px);border:1px solid var(--line);box-shadow:0 24px 80px #20215712,0 4px 10px #20215706}
.wrap>#login:before{background:var(--illustration) center 85%/98% auto no-repeat,var(--threads) 60% 56%/162% auto no-repeat,var(--story)}
.wrap>#login:after{color:#fff;font-size:clamp(32px,3.1vw,45px);letter-spacing:-.05em;font-weight:700;line-height:1.12;top:15%}
.wrap #portal>.top.ws-family,body[data-portal=admissions] .hero{background:var(--banner);border:0;color:white;padding:clamp(24px,2.7vw,38px);border-radius:var(--radius)}
.wrap #portal>.top.ws-family:before{background-position:center;background-size:cover;opacity:.6}
.wrap #portal>.top.ws-family h2{font-size:clamp(24px,2.5vw,36px)}
.wrap .ws-family #schoolName,.wrap .ws-family .ws-who{color:#e1e3fd}
.wrap .ws-family #wsAlertLink{background:#fff;color:var(--deep);border:0}
.wrap .ws-family :is(#logout,#familyProfile){border-color:#ffffff69;color:white;background:#ffffff0f;display:inline-flex;min-height:44px}
.wrap .ws-family :is(#logout,#familyProfile):hover{background:#ffffff25}
.wrap #portal .children-head{margin-top:24px;margin-bottom:12px}
.wrap #children .child.active{background:var(--accent-soft);border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.wrap #children .child.active:after{background:var(--accent);color:white}
.wrap #children .child:hover{border-color:var(--accent)}
.wrap .child .badge.info{background:#ffffffcf;border:1px solid var(--line);color:var(--deep)}
.wrap #portal .grid .stat{border-radius:var(--radius);padding:var(--space)}
.wrap #portal .grid .stat.ws-open-fees{background:var(--accent);color:white;border:0}
.wrap #portal .grid .stat.ws-open-fees :is(b,span){color:white}
.wrap #portal .grid .stat.ws-open-fees:hover{background:var(--deep)}
.wrap #quickPay .rx-fee{background:#fff;border:1px solid var(--line);box-shadow:var(--shadow);border-radius:var(--radius);padding:var(--space);gap:6px 24px;grid-template-columns:1fr minmax(320px,46%);align-content:center}
.wrap #quickPay .rx-fee :is(.rx-fee-meta,.rx-fee-note,.rx-fee-title,small){grid-column:1;color:var(--muted)}
.wrap #quickPay .rx-fee .rx-fee-title{color:var(--text)}
.wrap #quickPay .rx-fee .rx-row{grid-column:2;grid-row:3/span 3;display:flex;align-items:stretch}
.wrap #quickPay .rx-fee .rx-edit{grid-column:2;grid-row:1/span 2;margin:0;padding-top:0;border:0}
.wrap #quickPay .rx-fee .rx-edit small{grid-column:1/-1}
.wrap #quickPay .rx-fee>.rx-secondary{grid-column:1;justify-self:start}
.wrap .rx-fee:not(#quickPay .rx-fee) .rx-edit{max-width:570px}
.wrap .rx-fee:not(#quickPay .rx-fee) .rx-row{max-width:570px}
.wrap #quickPay .rx-fee .rx-error{grid-row:6;grid-column:2}
.wrap .alert-card.unread{border-left:3px solid var(--accent);background:var(--panel2)}
body[data-portal=admissions] .hero{background:var(--illustration) 95% 100%/auto min(148px,calc(100% - 88px)) no-repeat,var(--banner);min-height:226px}
body[data-portal=admissions] .hero :is(.brand,h1,.rx-brand-copy small,#schoolInfo){color:white}
body[data-portal=admissions] .hero .brand{margin:0}
body[data-portal=admissions] .hero .rx-public-links{gap:9px}
body[data-portal=admissions] .hero .rx-public-links a{display:inline-flex;align-items:center;min-height:42px;padding:8px 13px;font-size:13px;font-weight:700;background:#ffffff13;border:1px solid #ffffff54;border-radius:var(--control);color:white}
body[data-portal=admissions] .hero .rx-public-links a:hover{background:#ffffff33}
body[data-portal=admissions] #admissionForms{gap:var(--gap)}
body[data-portal=admissions] .ws-fields label{font-size:14px;color:var(--text)}
}
@media screen and (max-width:980px){
 body[data-portal=login]>.shell.school-signin{width:calc(100% - 38px);grid-template-columns:1fr minmax(378px,1.09fr)}
 .wrap>#login:before{background-position:center 80%,center,center}
 .wrap #quickPay .rx-fee .rx-row button{flex:1 0 100%}
}
@media screen and (max-width:760px){
 body[data-portal=login]:has(.school-signin){display:block;padding:0;background:white}
 body[data-portal=login]>.shell.school-signin{width:100%;border:0;box-shadow:none;border-radius:0;display:block}
 body[data-portal=login] .school-signin .form-side{padding:calc(18px + env(safe-area-inset-top)) 21px 40px}
 .school-signin .entry-logo.entry-mobile-brand{color:white;background:var(--banner);margin-bottom:24px;min-height:108px;padding:14px;gap:8px}
 .school-signin .entry-logo.entry-mobile-brand:after{background:var(--illustration) center right/contain no-repeat;width:40%;right:2%;mask-image:none}
 body .wrap:has(>#login:not(.hide)){padding-bottom:32px}
 body:is([data-portal=parent],[data-portal=student]) .wrap>#login{min-height:0;max-width:460px!important}
 .wrap>#login:before{background:var(--illustration) center/auto 96% no-repeat,var(--threads) center/cover no-repeat,var(--story)}
 .wrap #quickPay .rx-fee{display:flex;flex-direction:column;gap:8px;align-items:stretch}
 .wrap #quickPay .rx-fee .rx-edit{margin:5px 0 0;padding-bottom:5px}
 .wrap #quickPay .rx-fee .rx-row{align-self:stretch}
 .wrap .ws-family-tools{gap:6px}
 .wrap .ws-family-tools button{font-size:13px;padding:9px 11px}
 body[data-portal=admissions] .hero{background:var(--threads) center/cover no-repeat,var(--banner);min-height:0;padding:22px}
 body[data-portal=admissions] .hero h1,body[data-portal=admissions] .hero #schoolInfo{max-width:100%}
 body[data-portal=admissions] .rx-admission-intro{margin-bottom:16px}
}
`;

export const nativeStyle=String.raw`
@media screen{
 body .m-app .m-header{background:#fffffffa;border-bottom:1px solid var(--line)}
 .m-app .m-brand-icon{background-image:var(--book)}
 .m-app .m-brand,.m-app .m-heading,.m-app .m-section-title,.m-app .m-card{color:var(--text)}
 .m-app .m-brand small,.m-app .m-card p,.m-app .m-subtext{color:var(--muted)}
 .m-app .m-role-choice:before,.m-app .m-login-intro:before{background:var(--illustration) center/auto 96% no-repeat,var(--threads) center/cover no-repeat,var(--banner);border-radius:var(--radius)}
 .m-app .m-role-choice .m-card:is(.teacher,.parent){display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 15px;color:var(--text);border:1px solid var(--line);background:#fff;box-shadow:var(--shadow)}
 .m-app .m-role-choice .m-card:is(.teacher,.parent):is(:hover,:focus-visible){border-color:var(--light);box-shadow:0 4px 14px #26276110}
 .m-app .m-role-choice .m-card:is(.teacher,.parent) :is(h2,p,.m-mini){grid-column:2;margin:0}
 .m-app .m-role-choice .m-card:is(.teacher,.parent) h2{color:var(--text);font-size:19px}
 .m-app .m-role-choice .m-card:is(.teacher,.parent) .m-avatar{grid-row:1/4}
 .m-app .m-role-choice .m-card:is(.teacher,.parent) .m-mini{justify-self:start;display:inline-flex;align-items:center;min-height:34px;margin-top:5px;font-size:13px}
 .m-app .m-role-choice .m-card .m-avatar,.m-app .m-avatar,.m-app .m-action-icon{background:var(--accent-soft);color:var(--deep)}
 .m-app .m-role-choice .m-card .m-mini{color:var(--deep);background:var(--accent-soft)}
 .m-app .m-card.m-hero,body[data-mobile-role=parent] .m-app .m-card.m-child-card{color:white;background:var(--threads) right/cover no-repeat,var(--banner);border:0;padding:22px}
 .m-app .m-card.m-hero{background:var(--illustration) 97% center/36% auto no-repeat,var(--banner);padding-right:37%}
 .m-app .m-card:is(.m-hero,.m-child-card) :is(h2,h3,p,.m-eyebrow,.m-subtext){color:white}
 .m-app .m-card.m-child-card :is(.m-avatar,.m-mini){background:white;color:var(--deep)}
 .m-app .m-action.wide{background:var(--accent);border-color:var(--accent);color:#fff}
 .m-app .m-action.wide :is(small,.m-chevron){color:white}
 .m-app .m-dock button[aria-current=page]{color:var(--deep);background:var(--accent-soft)}
 .m-app .m-dock button{color:#555f77}
 .m-app :is(.m-form label,.m-action,.m-list-button){font-family:var(--font)}
 .m-app .m-form :is(input,textarea,select){font-size:16px;border-radius:var(--control)}
 .m-app .m-action:focus-visible,.m-app button:focus-visible{outline-color:var(--accent)}
 .m-app .m-card,.m-app .m-metric,.m-app .m-action{padding:var(--space)}
 .m-app .rx-phone-auth-note{background:var(--accent-soft);border-color:var(--line);color:var(--text)}
 .m-app .m-btn.ghost{background:white;color:var(--deep)}
}
`;
