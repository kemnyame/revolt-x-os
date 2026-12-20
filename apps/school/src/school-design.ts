import {idStyle} from './id-view.js';
import {foundation} from './foundation.js';
import {deskStyle} from './desk-style.js';
import {portalStyle} from './portal-style.js';
import {campusCss} from './workspace-style.js';
import {entryCss,responsiveCss} from './campus-style.js';
import { createHash } from 'node:crypto';
import { schoolMobileHead } from './mobile-app.js';

/** Presentation only. Authentication, requests, permissions and business handlers
 * remain owned by each existing portal. No framework or remote assets required. */
export const schoolDesignCss = String.raw`
:root{color-scheme:light;--bg:#f5f7f9;--side:#fff;--panel:#fff;--panel2:#f8fafb;--line:#e6ecef;--text:#22323f;--muted:#657781;--green:#24634e;--blue:#3569a1;--gold:#9a641e;--red:#b43b4e;--accent-soft:#edf6f0;--radius:12px;--shadow:0 3px 14px #273b4805}
*{box-sizing:border-box}html{scroll-padding-top:100px}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}button,input,select,textarea{font:inherit}button,a,input,select,textarea{-webkit-tap-highlight-color:transparent}button{touch-action:manipulation}button:disabled{cursor:wait;opacity:.55}a{color:var(--green);text-underline-offset:3px}img,svg{max-width:100%}img{height:auto}h1,h2,h3,h4,p{overflow-wrap:anywhere}h1{font-size:clamp(25px,2.1vw,34px);line-height:1.22;letter-spacing:-.035em;margin:0 0 20px;font-weight:700}h2{font-size:21px;letter-spacing:-.025em;line-height:1.35;margin:0 0 12px}h3{font-size:16px;letter-spacing:-.015em;line-height:1.4;margin:0 0 10px}h4{font-size:14px}p{line-height:1.65}.muted{color:var(--muted)}small{line-height:1.5}:focus-visible{outline:3px solid #4387d2;outline-offset:3px}.hide,[hidden]{display:none!important}.rx-icon{width:19px;height:19px;flex:0 0 19px;vertical-align:middle;stroke:currentColor;fill:none;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.rx-skip{position:fixed;top:-100px;left:16px;z-index:200;background:white;padding:12px 20px;border:2px solid var(--green);border-radius:8px}.rx-skip:focus{top:12px}
/* The workspace remains spacious at laptop sizes and bounded on wide monitors. */
body[data-portal="admin"] .shell,body[data-portal="teacher"] .shell{display:block;min-height:100dvh}.side{position:fixed;inset:0 auto 0 0;width:248px;height:100dvh;z-index:65;background:var(--side);border-right:1px solid var(--line);padding:26px 16px 18px;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#cfd9d4 transparent}.main{margin-left:248px;min-width:0;padding:0 32px 60px}.main>#content{width:100%;max-width:none;margin:0}.brand{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:750;letter-spacing:-.035em;color:var(--text);padding:0 8px 16px;line-height:1.2}.brand>span:first-child,.rx-mark{display:inline-grid;place-items:center;width:38px;height:38px;flex:0 0 38px;background:var(--green);border-radius:12px;color:white;font-size:15px;letter-spacing:-.07em;font-weight:800}.brand .rx-brand-copy{display:flex;flex-direction:column;gap:4px}.rx-brand-copy small{font-size:10px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.schoolname{display:block;margin:3px 0 16px;padding:12px;background:var(--bg);border:1px solid var(--line);border-radius:10px;font-size:12px;color:var(--muted);overflow-wrap:anywhere}.nav{display:grid;gap:4px}.nav small{display:block;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7b858f;padding:20px 12px 8px}.nav button{display:flex;align-items:center;gap:11px;width:100%;min-height:43px;text-align:left;padding:10px 12px;border:0;border-radius:9px;background:transparent;color:#576471;font-size:12.5px;font-weight:550;line-height:1.4;transition:background .15s,color .15s}.nav button:before{content:none!important}.nav button .rx-icon{width:18px;height:18px;flex-basis:18px;opacity:.85}.nav button:hover{background:#f1f5f2;color:var(--green)}.nav button.active{background:var(--green);color:white;box-shadow:0 3px 7px #24634e14}.rx-side-foot{margin-top:auto;padding:26px 12px 0;color:var(--muted);font-size:10px;letter-spacing:.02em}.rx-side-foot b{display:block;color:#596a62;font-weight:650;margin-bottom:3px}.main>header.top{min-height:94px;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;border-bottom:1px solid var(--line);margin:0 0 30px;padding:18px 0;background:var(--bg)}.main>header.top>div:first-of-type{min-width:0}.main>header.top b{font-size:13px;font-weight:650}.main>header.top #who{font-size:11px;margin-top:4px;overflow-wrap:anywhere}.main>header.top .right{gap:8px;align-items:center}.main>header.top .ghost{font-size:11px;min-height:36px;padding:7px 10px;background:transparent}.main>header.top .row{flex-direction:row}.main>header.top .row>*{flex:initial}.global-search{width:clamp(180px,21vw,310px)}.global-search input{font-size:12px;margin:0;padding-left:35px;background:white}.global-search>.rx-icon{position:absolute;left:11px;top:12px;width:16px;height:16px;color:var(--muted)}.search-results{top:48px;background:white;border-color:var(--line);box-shadow:0 12px 32px #1c32421c}.search-result{color:var(--text);border-radius:8px}.search-result:hover{background:var(--accent-soft)}.search-type{color:var(--muted)}.rx-menu,.rx-side-close,.rx-menu-shade{display:none}.rx-kicker{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.13em;color:var(--green);margin-bottom:8px}.rx-page-head{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:24px}.rx-page-head h1{margin:0 0 8px}.rx-page-head p{margin:0;color:var(--muted);font-size:13px}.rx-date{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:8px;white-space:nowrap}.rx-welcome{position:relative;padding:28px 30px;background:#eaf1eb;border:1px solid #dce7df;border-radius:18px;display:flex;align-items:center;justify-content:space-between;gap:28px;margin-bottom:24px;overflow:hidden}.rx-welcome h2{font-size:clamp(24px,2vw,30px);max-width:620px;margin:0 0 10px;color:#244638}.rx-welcome p{color:#587062;max-width:630px;margin:0;font-size:13px}.rx-welcome .rx-welcome-emblem{flex:0 0 100px;width:100px;height:100px;border-radius:50%;display:grid;place-items:center;background:#dbe9df;color:var(--green)}.rx-welcome-emblem .rx-icon{width:48px;height:48px}.rx-section-label{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:27px 0 14px}.rx-section-label h2{font-size:17px;margin:0}.rx-section-label span{font-size:12px;color:var(--muted)}
/* Consistent surfaces, metrics and task shortcuts, all populated by real data. */
.panel{background:white;border:1px solid var(--line);border-radius:var(--radius);padding:22px;box-shadow:var(--shadow);min-width:0}.panel+.panel{margin-top:16px}.grid,.two,.three{gap:18px;min-width:0}.grid{grid-template-columns:repeat(4,minmax(0,1fr))}.two{grid-template-columns:repeat(2,minmax(0,1fr))}.three{grid-template-columns:repeat(3,minmax(0,1fr))}.grid>.panel,.two>.panel,.three>.panel{margin-top:0}.stat{padding:22px;position:relative;min-width:0}.stat>span{font-size:12px;font-weight:550}.stat b{font-size:clamp(23px,2.1vw,32px);line-height:1.25;letter-spacing:-.045em;font-weight:700;overflow-wrap:anywhere;margin-top:12px;font-variant-numeric:tabular-nums}.stat small{display:block;color:var(--muted);font-size:11px;margin-top:9px}.stat>.rx-icon{float:right;width:20px;height:20px;color:#547563}.stat b .rx-currency{display:block;font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--muted);margin-bottom:4px}.rx-stat-icon{float:right;color:#627b6b}.rx-metrics .stat:nth-child(4n+1){background:#edf4ee;border-color:#dce7df}.rx-metrics .stat:nth-child(4n+2){background:#f0edf8;border-color:#e7e1f0}.rx-metrics .stat:nth-child(4n+3){background:#fdf1e7;border-color:#f1e5d8}.rx-metrics .stat:nth-child(4n){background:#eaf2f9;border-color:#dce8f2}.rx-lower{margin-top:24px;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(260px,1fr);gap:20px}.rx-shortcuts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:18px}.rx-shortcut{display:flex;align-items:center;gap:12px;padding:16px;border:1px solid var(--line);background:white;border-radius:12px;text-decoration:none;color:var(--text);font-weight:600;font-size:12px;text-align:left;cursor:pointer;min-width:0}.rx-shortcut:hover{background:var(--accent-soft);border-color:#bdd3c4}.rx-shortcut>.rx-icon{color:var(--green)}.rx-shortcut small{display:block;color:var(--muted);font-size:11px;font-weight:400;margin-top:3px}.rx-term{display:grid;grid-template-columns:1fr;gap:16px}.rx-term .panel{margin:0}.rx-term .rx-kicker{margin-bottom:12px}.rx-term h3{font-size:19px}.rx-term p{font-size:12px;color:var(--muted);margin:8px 0 0}.section{gap:16px;flex-wrap:wrap;margin:24px 0 16px}.section h1{margin:0}.section p{margin:8px 0 0;max-width:780px}.actions{gap:8px}.toolbar{gap:10px;margin:16px 0}.toolbar input,.toolbar select{max-width:320px}.row{gap:14px}.row>*{min-width:0}.empty{padding:38px 20px;color:var(--muted);background:#fafbfc;border-radius:12px}.notice{background:#eef4fa;color:#345676;border:1px solid #d7e4f1;border-left:3px solid #7297bc;padding:14px 16px;line-height:1.6}.notice.warn{background:#fff7eb;border-color:#eddcbe;color:#815c2b}.badge{font-size:10px;font-weight:650;line-height:1.45;letter-spacing:.01em;padding:5px 9px;border-radius:6px;background:#e9f4ed;color:#2a6d48;white-space:normal;vertical-align:middle}.badge.warn,.badge.draft,.badge.pending{background:#fff1d9;color:#885d19}.badge.red,.badge.returned,.badge.late{background:#fdebed;color:#ac3a4f}.badge.info{background:#e8f1fc;color:#33649a}.badge.purple{background:#f0eafa;color:#73569c}.badge.cyan{background:#e4f4f5;color:#327784}.badge.gray,.badge.closed,.badge.not_submitted{background:#eff1f4;color:#606c7a}.badge.published,.badge.approved,.badge.graded,.badge.submitted,.badge.taught{background:#e9f4ed;color:#2a6d48}
.primary,.ghost,.mini,.danger,.secondary{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:10px 16px;border-radius:9px;border:1px solid var(--line);font-size:12px;line-height:1.4;font-weight:600;transition:background .15s,border-color .15s;color:var(--text);background:white;vertical-align:middle}.primary{background:var(--green);border-color:var(--green);color:white;box-shadow:0 2px 4px #24634e10}.primary:hover{background:#1c513e;border-color:#1c513e}.ghost:hover,.mini:hover,.secondary:hover{background:var(--accent-soft);border-color:#bfd0c5}.mini{min-height:32px;padding:6px 10px;font-size:11px;margin:2px}.mini.primary{background:var(--green);color:white}.danger{color:#ab364b;background:#fff3f4;border-color:#efcdd4}.danger:hover{background:#fde5e9}.primary-lite{color:var(--green)!important;background:#eaf3ed!important;border-color:#c5dcca!important}.submit-ready{background:#fff4f5!important;color:#a43449!important;border-color:#e5b8c3!important}input,select,textarea{color:var(--text);background:#fff;border:1px solid #ced6df;border-radius:9px;min-height:43px;padding:11px 12px;margin:7px 0 16px;font-size:13px;max-width:100%;width:100%;box-shadow:0 1px 2px #10203003}input::placeholder,textarea::placeholder{color:#8994a1}input:focus,select:focus,textarea:focus{outline:2px solid #73a48c;outline-offset:1px;border-color:#73a48c}textarea{min-height:100px;resize:vertical}input[type=checkbox],input[type=radio]{width:17px;height:17px;min-height:0;flex:0 0 17px;accent-color:var(--green);box-shadow:none;padding:0}input[type=color]{padding:5px}input[type=file]{font-size:12px;padding:8px}input[type=file]::file-selector-button{border:0;border-radius:5px;background:var(--accent-soft);color:var(--green);padding:6px 10px;margin-right:10px}label{font-size:12px;font-weight:600;color:#4e5c6a}label:has(input[type=checkbox]),label:has(input[type=radio]){font-weight:400}.error,.auth-error{color:#ad3347}.error:not(:empty),.auth-error{padding:12px 14px;background:#fff0f2;border:1px solid #efcbd3;border-radius:9px}.success{color:#286346;background:#edf7f0;border:1px solid #c9e0d1;border-radius:10px;padding:14px}.password-rule{font-size:11px;color:var(--muted)}
.table{max-width:100%;overflow:auto;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:#cbd5dd transparent;border:1px solid var(--line);border-radius:11px;margin-top:14px}.table table{width:100%;border-collapse:collapse;font-size:12px;line-height:1.55}.table th,.table td{padding:13px 16px;border-bottom:1px solid var(--line);vertical-align:middle;text-align:left}.table th{font-size:10px;font-weight:650;letter-spacing:.065em;text-transform:uppercase;color:#657282;background:#f7f9fa;white-space:nowrap}.table td{color:var(--text);min-width:92px;overflow-wrap:anywhere}.table td:last-child{min-width:100px}.table tbody tr:last-child td{border-bottom:0}.table tbody tr:hover{background:#fafcfb}.table input,.table select{margin:0;min-width:95px}.table td .actions{flex-wrap:wrap}.table td .muted{font-size:11px}.table tbody td:first-child b{font-weight:650}.rx-table-help{font-size:10px;color:var(--muted);text-align:right;margin:5px 0}.table:focus-visible{outline-offset:2px}
/* Existing module layouts: consistent tone without moving fields or actions. */
.academic-tabs,.staff-tabs,.tabs,.teacher-view-toggle{gap:6px;border-bottom:1px solid var(--line);padding:4px 0 12px;margin:20px 0;display:flex;flex-wrap:wrap}.academic-tabs button,.staff-tabs button,.tabs button,.teacher-view-toggle button{padding:9px 13px;min-height:39px;background:transparent;color:var(--muted);border:1px solid transparent;border-radius:8px;font-weight:600;font-size:12px}.academic-tabs button.active,.staff-tabs button.active,.tabs button.active,.teacher-view-toggle button.active{color:var(--green);background:var(--accent-soft);border-color:#d5e4d9}.academic-tabs button:hover,.staff-tabs button:hover,.tabs button:hover{background:#f1f5f2;color:var(--green)}.class-card,.subject-assignment-row,.subject-picker-item,.curriculum-row,.info-grid div,.mini-stats span,.subject-bank-card,.selected-subject-row,.class-subject-config,.privilege-group,.privilege-item,.submission-card,.assessment-card,.day-column,.timetable-card,.timetable-day,.period,.homework-instructions,.homework-card .due-strip{background:#f8fafb;color:var(--text);border-color:var(--line)}.class-card.selected,.class-card:hover{background:#edf5ef;border-color:#b3d0bd}.teacher-chip,.assignment-chip,.inherited-chip{background:#eaf3ed;color:var(--green);border-color:#ccdfd2}.teacher-chip button{color:var(--green)}.mini-stats b{color:var(--text)}.student-avatar{background:#e2eee5;color:var(--green);border-color:#cadfd0}.student360-head h1{margin-bottom:0}.student360-head{gap:20px}.student360-identity{min-width:0}.timetable-week,.timetable-grid{gap:14px;max-width:100%;padding-bottom:8px}.timetable-day h3,.day-column h4{font-size:13px;color:var(--green)}.timetable-card .time{color:#467557}.timetable-block{background:#f2f4f7;border-color:#ccd4dd}.timetable-block.break,.timetable-block.lunch{background:#fff5e7;border-color:#e6d2b1}.timetable-block.assembly{background:#edf4fc;border-color:#bacfe7}.timetable-block.closing{background:#eef0f3;border-color:#cdd4dc}.homework-card{background:white;border-color:var(--line);padding:22px}.homework-result{background:#edf4fa;color:#305677}.progress-track{background:#e9eef1;border-color:#e1e7ea}.progress-fill{background:var(--green)}.attendance .sel,.attendance-row button.sel{background:#e3f1e9;color:#205a41;border-color:#73a98d}.privilege-grid,.subject-picker,.info-grid{gap:12px}.academic-savebar{background:#f7faf8;color:var(--text);border-color:var(--line)}.subject-bank,.subject-selected-bank{background:#f8fafb}.subject-drop-zone{background:#f3f8f4}.teacher-coverage{color:#547063}.academic-summary .panel{padding:16px}.academic-manager{grid-template-columns:260px minmax(0,1fr);gap:20px}.class-selector-panel,.class-setup-panel{min-width:0}.clean-tabs{border-color:var(--line)}
.report-school-head,.parent-report-head{color:white}.report-school-head .muted,.parent-report-head .muted{color:#e1f2e7}
/* Dialogs, loading and transient feedback. */
.modal{z-index:100;background:#172a3d66;padding:24px;overflow:auto;overscroll-behavior:contain}.modalbox,.modal>.box{width:min(1180px,100%);max-height:calc(100dvh - 48px);padding:28px;border:1px solid #dce3e9;border-radius:18px;background:white;color:var(--text);box-shadow:0 22px 80px #162b3b30;overflow:auto;overscroll-behavior:contain}.modalbox h2,.modal>.box h2{padding-bottom:16px;border-bottom:1px solid var(--line);margin-bottom:20px}.modal #closeModal{margin-top:22px}.rx-dialog-open{overflow:hidden}.toast{z-index:120;right:24px;bottom:24px;max-width:min(450px,calc(100vw - 32px));background:#fff;color:var(--text);border:1px solid #ccddd2;box-shadow:0 10px 35px #193a2826;padding:16px 20px;border-radius:12px;font-size:13px}.loading{padding:24px;min-height:100dvh;background:var(--bg);color:var(--text)}.loading>div{width:min(520px,100%);text-align:center}.loading b{letter-spacing:.08em;font-size:13px;color:var(--green)}.loading .auth-card,.connection-card{background:white;border:1px solid var(--line);padding:32px;border-radius:18px;box-shadow:var(--shadow)}.loading .auth-card{text-align:left}.loading .auth-card h1{font-size:26px}
/* Family and student workspaces use a lighter, full-width navigation pattern. */
.wrap{width:100%;max-width:1280px;margin:0 auto;padding:28px 32px 70px}.wrap>.brand{border-bottom:1px solid var(--line);padding:0 0 24px;margin-bottom:28px;font-size:17px}.wrap>.brand>.muted{margin-left:auto;font-size:12px;font-weight:500;letter-spacing:0}.wrap>#login{margin:50px auto!important;padding:32px!important;box-shadow:0 8px 36px #18352907;border-top:4px solid var(--green)}.wrap>#login h2{font-size:27px}.wrap>#login>p{font-size:13px;margin:12px 0 22px}.wrap>#portal>.top{padding:8px 0 22px;gap:14px;align-items:center;margin:0}.wrap>#portal>.top h2{font-size:28px;margin:0 0 6px}.children-head{margin:22px 0 14px}.children-head h3{font-size:15px}.children-head .muted{font-size:12px}.child{border:1px solid var(--line);cursor:pointer;box-shadow:none;transition:border-color .15s,background .15s}.child:hover{border-color:#9bbda6}.child.active{border:2px solid #618b70;background:#f0f6f1;padding:21px;box-shadow:none}.child h3{font-size:17px}.child .badge{font-size:9px}.child .muted{font-size:12px}#children.grid{grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));margin-bottom:25px}#children.grid>.panel{max-width:100%}.alert-card.unread{background:#f2f8f4;border-left-color:var(--green)}.pay-card,.pay-momo{min-height:40px;border-radius:8px;padding:9px 13px;font-size:12px}.pay-card{background:#e8f1fc;color:#245a94;border:1px solid #c8dbf2}.pay-momo{background:#fff2ce;color:#7e5b05;border:1px solid #ecd898}.parent-report{box-shadow:var(--shadow);border:1px solid var(--line)}
/* Entry screens: a distinct welcome, and a clear task in the foreground. */
body[data-portal="login"]{background:#fafbf9;display:block;padding:0}body[data-portal="login"]>.shell{display:grid;grid-template-columns:1.05fr 1fr;min-height:100dvh;width:100%;max-width:1800px;margin:0 auto;border:0;border-radius:0;box-shadow:none}body[data-portal="login"] .hero{position:relative;background:#e7efe7;color:#264b39;padding:clamp(32px,5vw,80px);display:flex;flex-direction:column;justify-content:space-between;border-right:1px solid #dce6dd;overflow:hidden}body[data-portal="login"] .hero .brand{padding:0;margin:0 0 80px}body[data-portal="login"] .hero h1{font-size:clamp(36px,4.3vw,61px);line-height:1.08;max-width:620px;letter-spacing:-.055em;font-weight:650;margin-bottom:24px}body[data-portal="login"] .hero p{font-size:15px;line-height:1.8;max-width:460px;color:#5b7364}body[data-portal="login"] .role-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:40px 0}body[data-portal="login"] .role{padding:0 0 0 13px;border:0;border-left:2px solid #abc6b1;border-radius:0;background:transparent}body[data-portal="login"] .role b{font-size:12px;color:#375d48}body[data-portal="login"] .role small{display:block;font-size:11px;color:#5c7565;margin-top:4px;max-width:200px}body[data-portal="login"] .hero>small{font-size:11px;color:#5e7566}body[data-portal="login"] .form-side{padding:50px 40px;display:grid;place-items:center;background:#fafbf9}body[data-portal="login"] .card{width:min(410px,100%);padding:0;background:transparent;border:0;box-shadow:none;border-radius:0}body[data-portal="login"] .card h2{font-size:32px;margin:10px 0 14px;letter-spacing:-.04em}body[data-portal="login"] .card p.muted{font-size:13px;line-height:1.7;margin-bottom:30px}body[data-portal="login"] .eyebrow{color:var(--green);font-size:10px;text-transform:uppercase;letter-spacing:.14em;font-weight:700}body[data-portal="login"] label{display:block;margin-top:8px}body[data-portal="login"] input,body[data-portal="login"] select{min-height:48px;padding:13px 14px;font-size:14px}body[data-portal="login"] .card button{width:100%;min-height:48px;border:1px solid var(--green);border-radius:9px;background:var(--green);color:white;font-weight:600;font-size:13px;padding:12px 18px;margin-top:8px}body[data-portal="login"] .card button:hover{background:#1d513f}body[data-portal="login"] .card .secondary{background:#eef4ef;color:var(--green);border-color:#ccded2}body[data-portal="login"] .links{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:24px;margin-top:30px;font-size:12px}body[data-portal="login"] .links a{color:#516a59;text-decoration:none}body[data-portal="login"] .links a:hover{text-decoration:underline}body[data-portal="login"] .status,body[data-portal="login"] .demo-box{background:#edf3ee;color:#446351;border:1px solid #cfded3;box-shadow:none;border-radius:10px;padding:14px;margin-top:16px}body[data-portal="login"] .demo-box p{margin-bottom:12px;font-size:12px}body[data-portal="admissions"] .wrap{max-width:1220px}body[data-portal="admissions"] .hero{padding:28px 0 24px}body[data-portal="admissions"] .hero .brand{padding:0;margin-bottom:34px}body[data-portal="admissions"] .hero h1{font-size:36px}body[data-portal="admissions"] .grid{grid-template-columns:minmax(0,1.65fr) minmax(280px,1fr);align-items:start;gap:28px}body[data-portal="admissions"] .grid>section:first-child{padding:30px}body[data-portal="admissions"] .grid>section:first-child h3{font-size:16px;padding-top:24px;margin-top:22px;border-top:1px solid var(--line)}body[data-portal="admissions"] .grid>section:last-child{position:sticky;top:24px}body[data-portal="admissions"] .grid>section:last-child>.panel:last-child{background:#eaf2ed;border-color:#d3e3d8}body[data-portal="admissions"] .rx-admission-intro{display:flex;align-items:center;justify-content:space-between;gap:20px}body[data-portal="admissions"] #schoolInfo{max-width:720px;font-size:13px}.rx-public-links{display:flex;gap:18px;font-size:12px;flex-wrap:wrap}.rx-public-links a{text-decoration:none}
/* Approved light-theme refresh. Existing portal markup and handlers stay intact. */
.side{width:232px;padding:24px 14px 18px}
.main{margin-left:232px}
.brand{font-size:15px;letter-spacing:-.025em;padding-bottom:22px}
.brand>span:first-child,.rx-mark{width:36px;height:36px;flex-basis:36px;border-radius:11px;font-size:14px}
.rx-brand-copy small{font-size:9px;letter-spacing:.14em}
.schoolname{background:var(--panel2);border-color:var(--line);margin-bottom:20px;line-height:1.6}
.nav button{min-height:42px;padding:10px 12px;font-weight:550}
.nav button.active{box-shadow:0 3px 8px #24634e15}
.nav button .rx-icon{stroke-width:1.7}
.rx-side-foot{padding-top:24px}
.main>header.top{min-height:82px;margin:0 -32px 28px;padding:16px 32px;background:white;gap:14px}
.main>header.top #who{color:var(--muted)}
.main>header.top .ghost{background:white;border-radius:8px}
.global-search input{background:var(--panel2);border-color:var(--line);border-radius:8px;min-height:38px}
.global-search>.rx-icon{top:11px}
.search-results{border-radius:10px;box-shadow:0 12px 32px #22323f14}
.rx-page-head{margin-bottom:22px}
.rx-page-head h1{font-size:clamp(26px,2.1vw,32px);letter-spacing:-.035em;margin-bottom:7px}
.rx-page-head p{font-size:12px}
.rx-date{font-size:11px}
.rx-kicker{font-size:9px;letter-spacing:.14em}
.rx-welcome{padding:26px 28px;gap:24px;border-radius:13px;background:linear-gradient(110deg,#edf6f0,#fff);border-color:#dcece2;margin-bottom:22px}
.rx-welcome h2{font-size:clamp(24px,2vw,29px);font-weight:650;letter-spacing:-.035em;color:var(--text);margin-bottom:9px}
.rx-welcome p{color:var(--muted);font-size:12px;max-width:610px}
.rx-welcome .rx-welcome-emblem{width:76px;height:76px;flex-basis:76px;border-radius:20px;background:#edf6f0;border:1px solid #dcece2;transform:rotate(-6deg)}
.rx-welcome-emblem .rx-icon{width:36px;height:36px;stroke-width:1.4;transform:rotate(6deg)}
.rx-section-label{margin:24px 0 13px}
.rx-section-label h2{font-size:16px;font-weight:650}
.rx-section-label span{font-size:11px}
.panel{padding:20px}
.grid,.two,.three{gap:16px}
.rx-metrics .stat:nth-child(n){background:white;border-color:var(--line);border-radius:11px;padding:19px 20px;box-shadow:var(--shadow)}
.rx-metrics .stat>span.muted{display:inline-block;max-width:calc(100% - 40px);line-height:32px;font-size:11px;font-weight:550}
.rx-metrics .stat>.rx-stat-icon{display:inline-grid;place-items:center;float:right;width:32px;height:32px;border-radius:9px;background:#edf6f0;color:var(--green)}
.rx-stat-icon .rx-icon{width:17px;height:17px;stroke-width:1.7}
.rx-metrics .stat:nth-child(4n+2)>.rx-stat-icon{background:#f4effa;color:#796299}
.rx-metrics .stat:nth-child(4n+3)>.rx-stat-icon{background:#fff5e7;color:#996127}
.rx-metrics .stat:nth-child(4n)>.rx-stat-icon{background:#edf4fb;color:#3a6d9e}
.rx-metrics .stat b{clear:both;font-size:clamp(26px,2.1vw,32px);line-height:1.2;margin-top:13px;letter-spacing:-.035em;color:var(--text)}
.rx-metrics .stat b:has(.rx-currency){font-size:clamp(21px,1.8vw,29px);margin-top:8px}
.stat b .rx-currency{font-size:10px;font-weight:550;letter-spacing:.02em;margin-bottom:5px;line-height:1.3}
.rx-metrics .stat small{font-size:10px;margin-top:9px}
.rx-lower{gap:18px;margin-top:22px;align-items:stretch}
.rx-lower>.panel{padding:22px}
.rx-lower h3{font-size:16px;font-weight:650}
.rx-shortcuts{gap:11px;margin-top:18px}
.rx-shortcut{background:var(--panel2);border-radius:10px;padding:15px 14px;font-size:12px;transition:background .15s,border-color .15s}
.rx-shortcut>span[data-school-icon]{display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;background:white;border:1px solid var(--line);border-radius:9px;color:var(--green)}
.rx-shortcut .rx-icon{width:17px;height:17px}
.rx-shortcut small{font-size:10px;line-height:1.55}
.rx-shortcut:hover{background:var(--accent-soft);border-color:#c4dccc}
.rx-term{gap:0;background:white;border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);padding:0 22px}
.rx-term .panel{border:0;border-radius:0;box-shadow:none;padding:22px 0;background:transparent}
.rx-term .panel+.panel{border-top:1px solid var(--line)}
.rx-term .rx-kicker{color:var(--muted);margin-bottom:8px}
.rx-term h3{font-size:18px;margin-bottom:7px}
.rx-term p{font-size:11px;margin-top:0}
.primary,.ghost,.mini,.danger,.secondary{border-radius:8px}
.badge{border-radius:6px}
.table{border-radius:10px}
.table th{background:var(--panel2);color:var(--muted)}
.table tbody tr:hover{background:#f7faf8}
.modalbox,.modal>.box{border-radius:14px}
body[data-portal="login"] .hero{background:linear-gradient(140deg,#e7f0e9,#f4f8f4)}
body[data-portal="login"] .form-side{background:var(--bg)}
body[data-portal="login"]>.shell>.brand{padding:clamp(32px,5vw,72px);min-height:100dvh;align-items:stretch;gap:40px;letter-spacing:normal;font-size:14px;font-weight:400;background:linear-gradient(140deg,#e7f0e9,#f4f8f4);color:var(--text);border-right:1px solid #dcece2}
body[data-portal="login"]>.shell>.brand .mark{font-size:12px;font-weight:750;letter-spacing:.14em;color:var(--green)}
body[data-portal="login"]>.shell>.brand h1{font-size:clamp(36px,3.6vw,54px);line-height:1.1;letter-spacing:-.045em;font-weight:650;margin:22px 0 20px;max-width:550px}
body[data-portal="login"]>.shell>.brand p{font-size:14px;font-weight:400;color:#587062;line-height:1.8;max-width:460px}
body[data-portal="login"] .brand-card{background:#ffffff70;border:1px solid #d4e4d9;border-radius:12px;padding:20px;color:var(--green)}
body[data-portal="login"] .brand-card p{font-size:12px!important}
body[data-portal="login"] .form-wrap h2{font-size:29px;letter-spacing:-.035em;color:var(--text);margin:10px 0 12px}
body[data-portal="login"] .form-wrap>.muted{font-size:13px;margin-bottom:26px}
body[data-portal="login"] .form-wrap>button{border-radius:8px;background:var(--green);color:white;font-size:13px;font-weight:600;min-height:48px;margin-top:22px}
body[data-portal="login"] .form-wrap>button:hover{background:#1c513e}
body[data-portal="login"] .form-wrap label{font-size:12px;font-weight:600;color:var(--text)}
body[data-portal="login"] .password-visibility{display:flex;align-items:center;gap:8px;margin:4px 0 0}
body[data-portal="login"] .help{font-size:12px;border-radius:10px;border-color:var(--line);background:var(--panel2);color:var(--muted)}
body[data-portal="login"] .switch{font-size:12px}
body[data-portal="login"] .switch a{color:var(--green);font-weight:600}
body[data-portal="admissions"] .grid>section:last-child>.panel:last-child{background:var(--accent-soft);border-color:#dcece2}
@media(min-width:1800px){.main{padding-left:48px;padding-right:48px}.main>header.top{width:auto;max-width:none;margin-left:-48px;margin-right:-48px;padding-left:48px;padding-right:48px}}
@media(max-width:1280px){.side{width:222px;padding-left:12px;padding-right:12px}.main{margin-left:222px;padding-left:24px;padding-right:24px}.main>header.top{gap:12px}.global-search{width:225px}.nav button{font-size:12px}.main>header.top .right{flex:1;justify-content:flex-end}.main>header.top #role{display:none}.rx-lower{grid-template-columns:1.2fr 1fr}.academic-manager{grid-template-columns:220px minmax(0,1fr)}.grid{gap:14px}.panel{padding:18px}.stat b{font-size:26px}}
@media(max-width:1024px){.side{width:min(300px,85vw);transform:translateX(-100%);transition:transform .18s ease;padding:22px 16px;visibility:hidden}.rx-nav-open .side{transform:translateX(0);visibility:visible}.main{margin-left:0;padding:0 24px 50px}.main>header.top{min-height:82px;margin-bottom:24px;flex-direction:row;flex-wrap:wrap}.main>header.top>div:first-of-type{flex:1}.main>header.top .right{flex:initial}.rx-menu,.rx-side-close{display:inline-flex;align-items:center;justify-content:center;min-height:40px;min-width:40px;border:1px solid var(--line);border-radius:9px;background:white;color:var(--green);padding:9px;flex-shrink:0}.rx-side-close{align-self:flex-end;margin-bottom:12px}.rx-menu-shade{position:fixed;inset:0;border:0;background:#122b3866;z-index:60;cursor:pointer}.rx-nav-open .rx-menu-shade{display:block}.rx-nav-open{overflow:hidden}.global-search{width:clamp(170px,26vw,275px)}.rx-lower{grid-template-columns:1fr 1fr}.assessment-scheme{grid-template-columns:repeat(3,minmax(0,1fr))}.subject-assignment-row,.curriculum-row{grid-template-columns:1fr}.academic-controlbar{grid-template-columns:1fr 1fr}.class-head,.teacher-box{grid-template-columns:1fr}.two{grid-template-columns:repeat(2,minmax(0,1fr))}.teacher-timetable-grid{grid-template-columns:1fr}}
@media(max-width:760px){.main{padding:0 18px 40px}.main>header.top{padding:15px 0;gap:10px}.main>header.top .right{width:100%;display:flex}.global-search{width:100%;flex:1 1 100%;min-width:0;order:-1}.main>header.top .right #myProfile{display:inline-flex}.main>header.top #who{max-width:75vw}.main>header.top>.row{margin-left:auto;gap:5px}.main>header.top .row .ghost{font-size:10px;padding:7px}.grid,.three{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.two,.rx-lower{grid-template-columns:1fr;gap:16px}.rx-page-head{align-items:flex-start;gap:12px;margin-bottom:20px}.rx-page-head .rx-date{font-size:10px}.rx-page-head .rx-date .rx-icon{display:none}.rx-page-head p{font-size:12px}.rx-welcome{padding:23px;gap:16px}.rx-welcome .rx-welcome-emblem{width:68px;height:68px;flex-basis:68px}.rx-welcome-emblem .rx-icon{width:34px;height:34px}.rx-welcome p{font-size:12px}.rx-welcome h2{font-size:25px}.rx-metrics .stat{padding:18px}.stat b{font-size:27px}.rx-term{grid-template-columns:repeat(2,minmax(0,1fr))}.rx-shortcuts{gap:10px}.panel{padding:18px;border-radius:13px}.section{align-items:flex-start}.section>.actions{width:100%}.toolbar{width:100%}.toolbar>*{flex:1 1 140px!important;min-width:0;max-width:none!important}.table th,.table td{padding:12px}.row{flex-wrap:wrap}.row>*{flex:1 1 180px}.academic-manager{grid-template-columns:1fr}.academic-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.academic-controlbar,.teacher-box{grid-template-columns:1fr}.academic-toolbar{flex-wrap:wrap}.academic-flow{grid-template-columns:repeat(2,minmax(0,1fr))}.subject-assignment-row,.curriculum-row,.submission-card{grid-template-columns:1fr}.subject-picker{grid-template-columns:1fr}.assessment-scheme{grid-template-columns:repeat(2,minmax(0,1fr))}.dual-subject-builder{grid-template-columns:1fr!important}.class-selector-grid,.coverage-class-grid{grid-template-columns:1fr!important}.student360-identity{min-width:0}.student360-head>.actions{width:100%}.info-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.attendance-row,.attendance{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.attendance-row>div:first-child,.attendance .student{grid-column:1/-1}.attendance-row button,.attendance button{min-height:42px;padding:8px 5px;font-size:10px;margin:0}.academic-tabs,.staff-tabs,.tabs{flex-wrap:nowrap;overflow-x:auto;max-width:100%;padding-bottom:10px;scrollbar-width:thin}.academic-tabs button,.staff-tabs button,.tabs button{flex:0 0 auto;white-space:nowrap}.wrap{padding:22px 18px 50px}.wrap>.brand{font-size:13px;gap:8px;padding-bottom:20px}.wrap>.brand>.muted{font-size:10px;max-width:70px;line-height:1.4}.wrap>#portal>.top{flex-direction:row;align-items:flex-start}.wrap>#portal>.top h2{font-size:23px}.wrap>#login{margin:24px auto!important;padding:24px!important}.timetable-grid{grid-template-columns:1fr;overflow:visible}.parent-report-head{flex-direction:column;align-items:flex-start}.parent-report-student,.parent-report-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.report-comments-parent{grid-template-columns:1fr}.modal{padding:12px}.modalbox,.modal>.box{padding:22px;max-height:calc(100dvh - 24px);border-radius:14px}.modal .row{flex-direction:column}.modal .row>*{flex:initial}.toast{right:16px;bottom:16px}input,select,textarea{font-size:16px}body[data-portal="login"]>.shell{grid-template-columns:1fr}body[data-portal="login"] .hero{padding:28px;border:0}body[data-portal="login"] .hero .brand{margin-bottom:28px}body[data-portal="login"] .hero h1{font-size:36px;max-width:500px;margin-bottom:12px}body[data-portal="login"] .hero p{font-size:13px;margin-bottom:0}body[data-portal="login"] .role-grid,body[data-portal="login"] .hero>small{display:none}body[data-portal="login"] .form-side{padding:36px 24px 50px}body[data-portal="login"] .card{width:min(460px,100%)}body[data-portal="login"] .card h2{font-size:27px}body[data-portal="login"] input{font-size:16px}body[data-portal="admissions"] .grid{grid-template-columns:1fr;gap:20px}body[data-portal="admissions"] .grid>section:last-child{position:static}body[data-portal="admissions"] .grid>section:first-child{padding:24px}body[data-portal="admissions"] .hero{padding:5px 0 16px}body[data-portal="admissions"] .rx-admission-intro{align-items:flex-start;flex-direction:column;gap:4px}body[data-portal="admissions"] .hero h1{font-size:30px}}
@media(max-width:400px){.main{padding-left:12px;padding-right:12px}.main>header.top .right .ghost{padding:7px;font-size:10px}.rx-date{display:none}.rx-metrics .stat{padding:15px}.stat b{font-size:24px}.rx-welcome .rx-welcome-emblem{display:none}.rx-shortcuts,.rx-term,.three{grid-template-columns:1fr}.rx-welcome{padding:22px}.wrap{padding-left:14px;padding-right:14px}.student360-head .student-avatar{width:50px;height:50px}.student360-identity{gap:10px}.subject-picker,.info-grid{grid-template-columns:1fr}}
@media(max-width:1280px){.main>header.top{margin-left:-24px;margin-right:-24px;padding-left:24px;padding-right:24px}.rx-metrics .stat:nth-child(n){padding:18px}.rx-metrics .stat b:has(.rx-currency){font-size:23px}}
@media(max-width:760px){.main>header.top{margin-left:-18px;margin-right:-18px;padding-left:18px;padding-right:18px}.rx-term{grid-template-columns:1fr}.rx-term .panel{padding:19px 0}.rx-welcome .rx-welcome-emblem{width:62px;height:62px;flex-basis:62px;border-radius:17px}.rx-welcome-emblem .rx-icon{width:30px;height:30px}.rx-metrics .stat>span.muted{line-height:1.5;min-height:32px;display:inline-flex;align-items:center}.rx-metrics .stat b{font-size:28px}.rx-metrics .stat b:has(.rx-currency){font-size:24px}.rx-shortcut{min-height:80px}}
@media(max-width:400px){.main>header.top{margin-left:-12px;margin-right:-12px;padding-left:12px;padding-right:12px}.rx-metrics .stat:nth-child(n){padding:14px}.rx-metrics .stat b{font-size:25px}.rx-metrics .stat b:has(.rx-currency){font-size:20px}.rx-metrics .stat>.rx-stat-icon{width:28px;height:28px;border-radius:8px}.rx-metrics .stat>span.muted{max-width:calc(100% - 34px);font-size:10px;min-height:28px}}
@media(max-width:760px){body[data-portal="login"]>.shell>.brand{min-height:0;padding:28px;gap:0;border-right:0;border-bottom:1px solid #dcece2}body[data-portal="login"]>.shell>.brand h1{font-size:34px;margin:16px 0 14px}body[data-portal="login"]>.shell>.brand p{font-size:13px;margin-bottom:0}body[data-portal="login"] .brand-card{display:none}body[data-portal="login"] .form-wrap h2{font-size:26px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
@media print{body{background:white!important;color:#172027!important;font-size:10pt}.side,.main>header,.rx-menu,.rx-menu-shade,.rx-side-close,.rx-skip,.rx-side-foot,.toast,.rx-table-help,.rx-public-links{display:none!important}.main{margin:0!important;padding:0!important}.wrap{max-width:none;padding:0!important}.main>#content{max-width:none}.panel{box-shadow:none;border-color:#d7dfe4;break-inside:avoid}.table{overflow:visible;border-radius:0;border:0}.table table{font-size:9pt}.table td{min-width:0}.table th,.table td{padding:5px}.table th{background:#f1f4f5!important}.report-card,.parent-report{box-shadow:none!important}.rx-welcome,.rx-metrics .stat,.parent-report-head,.report-school-head{-webkit-print-color-adjust:exact;print-color-adjust:exact}.rx-nav-open,.rx-dialog-open{overflow:visible}.modal{position:static;background:none;padding:0}.modalbox,.modal>.box{max-height:none;overflow:visible;box-shadow:none;border:0}.modal #closeModal{display:none}a{color:inherit}}
`+campusCss+entryCss+responsiveCss+foundation+deskStyle+portalStyle+idStyle;

export const schoolDesignScript = String.raw`
(function(){
'use strict';
var paths={
appearance:'M12 3a9 9 0 1 0 0 18c3 0 1-4 3-5 1-1 6 0 6-5s-4-8-9-8 M7 10h.1 M11 7h.1 M16 9h.1 M7 14h.1',
sidebar:'M3 4h18v16H3z M9 4v16',
refresh:'M20 10a8 8 0 1 0-2 8 M20 4v6h-6',
exit:'M10 4H4v16h6 M10 12h11 M16 7l5 5-5 5',
reporting:'M4 3v18h17 M7 16l4-5 3 2 6-8 M16 5h4v4',
debtors:'M3 4h18v16H3z M7 9h10 M7 14h4 M16 13v3',
canteen:'M4 3v5q0 3 3 3t3-3V3 M7 3v18 M19 3v18 M19 3q-5 3-5 11h5',
portals:'M3 4h18v13H3z M8 21h8 M12 17v4',
licence:'M12 3l8 4v5q0 5-8 9-8-4-8-9V7z M8 12l3 3 5-6',
signature:'M4 16l11-12 4 4L8 19l-5 1z M12 20h9',
signatures:'M4 16l11-12 4 4L8 19l-5 1z M12 20h9',

dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
students:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
classes:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',
assignments:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',
admissions:'M8 3h8v4H8z M8 5H5v16h14V5h-3 M12 11v6 M9 14h6',
attendance:'M5 3h14v18H5z M9 12l2 2 4-4',
approvals:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',
assessments:'M4 20h16 M7 16v-5 M12 16V7 M17 16V3',
homework:'M4 3h12l4 4v14H4z M16 3v5h4 M8 12h8 M8 16h6',
lessonnotes:'M4 20l4-1L20 7l-3-3L5 16z M14 7l3 3',
reports:'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h4',
idcards:'M2 4h20v16H2z M6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M5 16q3-5 6 0 M14 10h5 M14 14h4',
studentstatements:'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h4',
finance:'M3 6h18v14H3z M3 6l14-3v3 M16 11h5v5h-5z',
hr:'M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M19 8v6 M16 11h6',
payroll:'M12 3v18 M17 7H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H6 M3 5h4 M17 19h4',
timetable:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2',
teacherschedule:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2',
leave:'M8 4H4v16h4 M12 12h9 M17 8l4 4-4 4',
announcements:'M3 10v4h4l10 5V5L7 10z M7 14l2 7 M21 9v6',
staff:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2',
setup:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
systemcheck:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6',
promotions:'M12 21V3 M5 10l7-7 7 7',
grading:'M4 20h16 M7 16v-5 M12 16V7 M17 16V3',
search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6',
menu:'M4 6h16 M4 12h16 M4 18h16',close:'M6 6l12 12 M6 18L18 6',
school:'M3 9l9-6 9 6v12H3z M9 21v-6h6v6 M7 10h1 M16 10h1 M11 9h2',
check:'M5 12l4 4L19 6',calendar:'M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16',
money:'M12 3v18 M17 7H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H6',
subjects:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4z M12 6v15'
};
function icon(name){var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','rx-icon');svg.setAttribute('aria-hidden','true');var path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',paths[name]||paths.dashboard);svg.appendChild(path);return svg}
function all(root,selector){var nodes=Array.from(root.querySelectorAll(selector));if(root.matches&&root.matches(selector))nodes.unshift(root);return nodes}
var serial=0;
function enhance(root){
 all(root,'[data-school-icon]').forEach(function(el){if(!el.querySelector('.rx-icon'))el.appendChild(icon(el.dataset.schoolIcon))});
 all(root,'#nav button[data-p]').forEach(function(b){if(!b.querySelector('.rx-icon')){b.title=b.textContent.trim();b.prepend(icon(b.dataset.p))}b.setAttribute('aria-current',b.classList.contains('active')?'page':'false')});
 all(root,'label').forEach(function(label){if(label.htmlFor||label.querySelector('input,select,textarea'))return;var field=label.nextElementSibling;if(field&&field.matches('input,select,textarea')){if(!field.id)field.id='rx-field-'+(++serial);label.htmlFor=field.id}});
 all(root,'input,select,textarea').forEach(function(el){if(el.hasAttribute('aria-label')||el.hasAttribute('aria-labelledby')||el.labels&&el.labels.length)return;var text=el.getAttribute('placeholder');if(text)el.setAttribute('aria-label',text)});
 all(root,'.table').forEach(function(el){if(!el.hasAttribute('tabindex')){el.tabIndex=0;el.setAttribute('role','region');var heading=el.parentElement.querySelector('h2,h3');el.setAttribute('aria-label',(heading?heading.textContent.trim():'Records')+' table; scroll horizontally for more columns')}el.querySelectorAll('thead th').forEach(function(th){th.scope='col'})});
 all(root,'[data-student].child').forEach(function(el){el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-pressed',String(el.classList.contains('active')))});
 all(root,'.tabs').forEach(function(tabs){if(!tabs.querySelector('.active')){var first=tabs.querySelector('button');if(first)first.classList.add('active')}tabs.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',String(b.classList.contains('active')))})});
 all(root,'[data-school-date]').forEach(function(el){el.textContent=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(new Date());el.removeAttribute('data-school-date')});
}
enhance(document);
var main=document.querySelector('.main'),side=document.querySelector('.side'),nav=document.getElementById('nav'),menu,shade,closeMenu,menuWasOpen=false,setMenu=function(_open){};
var finder=document.getElementById('wsFind');
if(finder&&nav){
 var savedOpen=new Map();
 function filterModules(){
   var value=finder.value.trim().toLocaleLowerCase(),count=0;
   nav.querySelectorAll('button[data-p]').forEach(function(b){
     var group=b.closest('details'),caption=group?group.querySelector('summary').textContent:'';
     var hit=(b.textContent+' '+caption).toLocaleLowerCase().includes(value);
     b.toggleAttribute('data-ws-hidden',!hit);
     if(hit)count++;
   });
   nav.querySelectorAll('details').forEach(function(group){
     group.toggleAttribute('data-ws-hidden',!group.querySelector('button:not([data-ws-hidden])'));
     if(value){
       if(!savedOpen.has(group))savedOpen.set(group,group.open);
       group.open=true;
     }else if(savedOpen.has(group)){
       group.open=savedOpen.get(group)||!!group.querySelector('button.active');
       savedOpen.delete(group);
     }
   });
   document.getElementById('wsNoMatches').hidden=!!count||!value;
 }
 finder.addEventListener('input',filterModules);
 finder.addEventListener('keydown',function(e){
   if(e.key==='Escape'&&finder.value){e.preventDefault();e.stopPropagation();finder.value='';filterModules()}
   if(e.key==='Enter'&&finder.value.trim()){
     var match=nav.querySelector('button[data-p]:not([data-ws-hidden])');
     if(match){e.preventDefault();match.click()}
   }
 });
 nav.addEventListener('click',function(e){
   if(finder.value&&e.target.closest('button[data-p]')){finder.value='';filterModules()}
 });
}
var skip=document.createElement('a');skip.className='rx-skip';skip.href=main?'#content':'#'+(document.getElementById('signinView')?'signinView':document.getElementById('login')?'login':'schoolName');skip.textContent='Skip to main content';document.body.prepend(skip);
if(main&&side){
 side.id='schoolNavigation';side.setAttribute('aria-label','School workspace navigation');
 var header=main.querySelector('header');menu=document.createElement('button');menu.className='rx-menu';menu.type='button';menu.setAttribute('aria-label','Open navigation');menu.setAttribute('aria-controls',side.id);menu.setAttribute('aria-expanded','false');menu.appendChild(icon('menu'));header.prepend(menu);
 closeMenu=document.createElement('button');closeMenu.className='rx-side-close';closeMenu.type='button';closeMenu.setAttribute('aria-label','Close navigation');closeMenu.appendChild(icon('close'));side.prepend(closeMenu);
 shade=document.createElement('button');shade.className='rx-menu-shade';shade.type='button';shade.tabIndex=-1;shade.setAttribute('aria-label','Close navigation');document.body.appendChild(shade);
 var foot=document.createElement('div');foot.className='rx-side-foot';foot.innerHTML='Powered by Revolt-X OS';side.appendChild(foot);
 setMenu=function(open){menuWasOpen=open;document.body.classList.toggle('rx-nav-open',open);menu.setAttribute('aria-expanded',String(open));main.inert=open;if(open)closeMenu.focus();else menu.focus()};
 menu.addEventListener('click',function(){setMenu(!menuWasOpen)});closeMenu.addEventListener('click',function(){setMenu(false)});shade.addEventListener('click',function(){setMenu(false)});
 side.addEventListener('click',function(e){if(e.target.closest('button[data-p]')&&menuWasOpen)setMenu(false)});
 matchMedia('(max-width:1024px)').addEventListener('change',function(e){if(!e.matches&&menuWasOpen)setMenu(false)});
 var search=document.querySelector('.global-search');if(search){search.prepend(icon('search'));var input=search.querySelector('input');input.setAttribute('aria-label','Search students, staff, classes and subjects')}
 if(nav)new MutationObserver(function(){
   nav.querySelectorAll('button[data-p]').forEach(function(b){
     var selected=b.classList.contains('active'),group=b.closest('details');
     b.setAttribute('aria-current',selected?'page':'false');
     if(selected&&group)group.open=true;
   });
 }).observe(nav,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
}
var modal=document.getElementById('modal'),modalOpen=false,previousFocus=null;
function visibleFocusables(root){return Array.from(root.querySelectorAll('summary,button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')).filter(function(el){return el.getClientRects().length>0&&!el.closest('[inert]')})}
function trap(e,root){var els=visibleFocusables(root),first=els[0],last=els[els.length-1];if(!first)return;if(e.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){e.preventDefault();first.focus()}}
function modalState(){if(!modal)return;var open=!modal.classList.contains('hide');var dialog=modal.querySelector('.modalbox,.box');if(!dialog)return;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');var title=dialog.querySelector('h2,h3');if(title){if(!title.id)title.id='rx-dialog-title';dialog.setAttribute('aria-labelledby',title.id);dialog.removeAttribute('aria-label')}else{dialog.removeAttribute('aria-labelledby');dialog.setAttribute('aria-label','School action')}if(open===modalOpen)return;modalOpen=open;document.body.classList.toggle('rx-dialog-open',open);if(main)main.inert=open;if(side)side.inert=open;if(open){previousFocus=document.activeElement;requestAnimationFrame(function(){var fields=visibleFocusables(dialog);if(fields[0])fields[0].focus()})}else if(previousFocus&&previousFocus.isConnected)previousFocus.focus()}
if(modal){new MutationObserver(modalState).observe(modal,{attributes:true,attributeFilter:['class']});modalState()}
document.addEventListener('keydown',function(e){if(document.querySelector('dialog[open]'))return;if(e.key==='Escape'){if(modalOpen){var close=document.getElementById('closeModal');if(close)close.click()}else if(menuWasOpen)setMenu(false)}if(e.key==='Tab'){if(modalOpen)trap(e,modal);else if(menuWasOpen)trap(e,side)}var child=e.target.closest&&e.target.closest('.child[data-student]');if(child&&(e.key==='Enter'||e.key===' ')){e.preventDefault();child.click()}});
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var tabs=b.closest('.tabs');if(tabs){tabs.querySelectorAll('button').forEach(function(x){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})}if(b.id==='closeModal')modalState()});
var toast=document.getElementById('toast');if(toast){toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.setAttribute('aria-atomic','true')}
var loading=document.getElementById('loading');if(loading){loading.setAttribute('role','status');loading.setAttribute('aria-live','polite')}
// Work only with the links made available by each user's role.
if(side&&main&&nav&&finder){
 var launch=document.createElement('button');
 launch.type='button';launch.className='ws-launch';launch.title='Quick navigation (Ctrl or Command + K)';launch.setAttribute('aria-label','Quick navigation');launch.setAttribute('aria-keyshortcuts','Control+k Meta+k');
 launch.innerHTML='<kbd>'+(navigator.platform.includes('Mac')?'⌘ K':'Ctrl K')+'</kbd>';
 finder.parentNode.appendChild(launch);
 var collapse=document.createElement('button');
 collapse.type='button';collapse.className='ws-collapse';collapse.appendChild(icon('sidebar'));collapse.setAttribute('aria-controls',side.id);
 main.querySelector('header').prepend(collapse);
 function setRail(hidden){
  document.body.classList.toggle('ws-wide',hidden);
  collapse.setAttribute('aria-expanded',String(!hidden));collapse.title=hidden?'Show navigation':'Hide navigation';collapse.setAttribute('aria-label',collapse.title);
 }
 setRail(false);collapse.onclick=function(){setRail(!document.body.classList.contains('ws-wide'))};
 var palette=document.createElement('dialog');
 palette.className='ws-search-dialog';palette.setAttribute('aria-label','Quick navigation');
 palette.innerHTML='<div class="goto"><input type="search" autocomplete="off" autofocus placeholder="Go to a page…" aria-label="Search allowed modules"><button type="button" title="Close" aria-label="Close">Esc</button></div><div class="ws-result-list"></div><small>Use ↑ ↓ to move, Enter to open</small>';
 document.body.appendChild(palette);
 var query=palette.querySelector('input'),list=palette.querySelector('.ws-result-list'),at=0,items=[];
 function selectIndex(index){
   if(!items.length)return;
   at=(index+items.length)%items.length;
   Array.from(list.children).forEach(function(b,i){b.classList.toggle('highlight',i===at);b.setAttribute('aria-selected',String(i===at))});
   query.setAttribute('aria-activedescendant','go-'+at);
   list.children[at].scrollIntoView({block:'nearest'});
 }
 query.setAttribute('role','combobox');query.setAttribute('aria-expanded','true');query.setAttribute('aria-controls','ws-matches');list.id='ws-matches';list.setAttribute('role','listbox');
 function lookup(){
    query.removeAttribute('aria-activedescendant');
    items=Array.from(nav.querySelectorAll('button[data-p]')).filter(function(button){
      return (button.textContent+' '+button.dataset.p).toLowerCase().includes(query.value.trim().toLowerCase());
    });
    list.replaceChildren();
    if(!items.length){list.textContent='No matching pages';return}
    items.forEach(function(item,index){
      var b=document.createElement('button');b.type='button';b.tabIndex=-1;b.id='go-'+index;b.setAttribute('role','option');
      b.append(icon(item.dataset.p),document.createTextNode(item.textContent.trim()));
      b.onclick=function(){palette.close();item.click();var content=document.getElementById('content');if(content){content.tabIndex=-1;content.focus({preventScroll:true})}window.scrollTo(0,0)};
      list.appendChild(b);
    });
    selectIndex(0);
 }
 function openPalette(){if(modalOpen||palette.open)return;palette.showModal();query.value='';query.focus();lookup()}
 launch.onclick=openPalette;
 query.oninput=lookup;
 query.onkeydown=function(e){
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();selectIndex(at+(e.key==='ArrowUp'?-1:1))}
   if(e.key==='Enter'&&items.length){e.preventDefault();list.children[at].click()}
 };
 palette.querySelector('button').onclick=function(){palette.close()};
 document.addEventListener('keydown',function(e){
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!modalOpen&&!document.querySelector('dialog[open]')&&nav.querySelector('button[data-p]')){e.preventDefault();openPalette()}
 });
}
function dailyReadout(input){
 var container=input.closest('[data-trend-days]'),val=JSON.parse(input.dataset.values)[Number(input.value)];
 container.querySelector('output').textContent=val;
 input.setAttribute('aria-valuetext',val);
 container.style.setProperty('--marker',(100*Number(input.value)/Number(input.max))+'%');
}
document.addEventListener('input',function(event){if(event.target.matches('.trend-plot input'))dailyReadout(event.target)});
document.addEventListener('pointermove',function(event){
 var el=event.target;
 if(event.pointerType!=='mouse'||!el.matches('.trend-plot input'))return;
 var box=el.getBoundingClientRect();
 var i=Math.round((event.clientX-box.left)*Number(el.max)/box.width);
 if(Number(el.value)!==i){el.value=String(i);dailyReadout(el)}
});
document.addEventListener('click',function(event){
 var period=event.target.closest('.trend-controls button');
 if(!period)return;
 var area=period.closest('.ws-trend');
 area.querySelectorAll('[data-trend-days]').forEach(function(el){el.hidden=el.dataset.trendDays!==period.dataset.range});
 area.querySelectorAll('[data-range]').forEach(function(el){el.setAttribute('aria-pressed',String(el===period))});
});


var targets=new Set(),frame=0;
new MutationObserver(function(records){records.forEach(function(r){r.addedNodes.forEach(function(n){if(n.nodeType===1&&!n.classList.contains('rx-icon'))targets.add(n)})});if(!targets.size||frame)return;frame=requestAnimationFrame(function(){frame=0;targets.forEach(function(root){if(root.isConnected)enhance(root)});targets.clear();if(modalOpen)modalState();var active=document.querySelector('#nav button.active');if(active&&active.closest('details'))active.closest('details').open=true;var heading=document.querySelector('#content h1');if(heading)document.title=heading.textContent.trim()+' · Revolt-X School'})}).observe(document.body,{childList:true,subtree:true});
})();
`;

export const schoolDesignVersion = createHash('sha256').update(schoolDesignCss + schoolDesignScript).digest('hex').slice(0,12);

export function applySchoolDesign(html:string, portal:'admin'|'teacher'|'parent'|'student'|'login'|'admissions'){
  return html.replace('</head>',
    `<meta name="theme-color" content="#181c38"><link rel="stylesheet" href="/school-design.css?v=${schoolDesignVersion}"><script src="/school-design.js?v=${schoolDesignVersion}" defer></script>${schoolMobileHead}</head>`)
    .replace('initial-scale=1"','initial-scale=1,viewport-fit=cover"')
    .replace('<body>',`<body data-portal="${portal}">`);
}

