import {idArtScript} from './id-art.js';

export const cardViewer=idArtScript+String.raw`
function idCardButton(id,label){
 return '<button type="button" class="id-show" data-view-id="'+esc(id)+'"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8.3" cy="10.3" r="2.2"/><path d="M4.8 16q3.5-5.6 7 0M14 10h5m-5 4h4"/></svg>'+esc(label||'Student ID card')+'</button>';
}
function idAlertLink(notice){
 return notice.card_student_id?'<div class="id-notice" data-id-notice="'+esc(notice.id)+'">'+idCardButton(notice.card_student_id,'Open ID card')+'</div>':'';
}
function idPrint(canvas){
 // Print in an isolated document so statements, navigation and modals cannot leak onto the page.
 var frame=document.createElement('iframe');frame.title='Print student ID';
 frame.style.cssText='position:fixed;left:-2500px;top:0;width:210mm;height:297mm;border:0';
 document.body.appendChild(frame);
 try{
   var doc=frame.contentDocument,style=doc.createElement('style');
   style.textContent='@page{size:A4 portrait;margin:0}body{margin:0}canvas{position:absolute;top:15mm;left:15mm;width:85.6mm;height:54mm;outline:0.1mm solid #888}';
   doc.head.appendChild(style);
   var copy=doc.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
   doc.body.appendChild(copy);copy.getContext('2d').drawImage(canvas,0,0);
   frame.contentWindow.onafterprint=function(){setTimeout(function(){frame.remove()},1000)};
   frame.contentWindow.focus();frame.contentWindow.print();
   setTimeout(function(){frame.remove()},180000);
 }catch(e){frame.remove();throw Error('Please download the PDF and print it at actual size.')}
}
async function idPreview(root,school,s){
 var canvas=await idArtwork(school,s);
 var description=[school.school_name,idFullName(s),s.admission_no,s.classroom_name,s.academic_year].join(' · ');
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',description);
 var name='Student-ID-'+s.admission_no;
 root.innerHTML='<div class="id-canvas"></div><div class="id-actions"><button type="button" class="id-main" data-id-pdf>Download PDF</button><button type="button" data-id-png>Save image</button><button type="button" data-id-print>Print</button></div>'+
 '<p class="id-help">'+(!s.photo?'Initials appear until the school adds a photo. ':'')+'Print at actual size (100%) on A4 for an 85.6 × 54 mm card.</p><div role="status" class="id-error"></div>';
 root.querySelector('.id-canvas').appendChild(canvas);
 root.onclick=async function(ev){
   var b=ev.target.closest('button');if(!b)return;
   var err=root.querySelector('.id-error');err.textContent='';b.disabled=true;
   try{
     if(b.hasAttribute('data-id-pdf'))idDownload(idSheet([idJpeg(canvas)]),name+'.pdf');
     if(b.hasAttribute('data-id-png'))idDownload(await new Promise(function(ok){canvas.toBlob(ok,'image/png')}),name+'.png');
     if(b.hasAttribute('data-id-print'))idPrint(canvas);
   }catch(e){err.textContent=e.message}finally{b.disabled=false}
 };
}
function bindFamilyCards(fetchCard,mark){
 document.addEventListener('click',async function(event){
   var btn=event.target&&event.target.closest&&event.target.closest('[data-view-id]');
   if(!btn||!btn.dataset||!btn.dataset.viewId||btn.disabled)return;
   var id=btn.dataset.viewId,notice=btn.closest('[data-id-notice]');
   var dialog=document.createElement('dialog');dialog.className='id-dialog';dialog.setAttribute('aria-labelledby','cardTitle');
   dialog.innerHTML='<div class="id-title"><h2 id="cardTitle">Student ID card</h2><button type="button" aria-label="Close student ID card">Close</button></div><div class="id-view" aria-live="polite">Preparing card…</div>';
   document.body.appendChild(dialog);var root=dialog.querySelector('.id-view');
   dialog.querySelector('button').onclick=function(){dialog.close()};
   dialog.onclose=function(){dialog.remove();if(btn.isConnected)btn.focus()};
   dialog.showModal();
   try{
     var payload=await fetchCard('/api/parent/students/'+encodeURIComponent(id)+'/id-card');
     if(!dialog.open)return;
     await idPreview(root,payload.school,payload.rows[0]);
     if(dialog.open&&notice&&notice.dataset.idNotice)mark(notice.dataset.idNotice).catch(function(){});
   }catch(err){root.textContent=err.message||'The card is unavailable. Please check with the school.'}
 });
}
`;

export const idStyle=String.raw`
@media screen {
 body .id-face{display:inline-grid;place-items:center;vertical-align:middle;width:38px;height:38px;flex:0 0 38px;overflow:hidden;border-radius:50%;background:var(--accent-soft);color:var(--deep);font-size:13px;font-weight:700;line-height:1;box-shadow:0 0 0 1px #132f3510}
 body .id-face img{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;max-width:none;margin:0}
 body .id-person{display:inline-flex;align-items:center;gap:10px;vertical-align:middle;min-width:0}
 .id-person b{overflow-wrap:anywhere}
 .student360-identity>.id-face,.id-profile .id-face,.m-app .m-learner>.id-face{width:54px;height:54px;flex-basis:54px;font-size:18px}
 .wrap .ws-family .id-face,.m-child-card .id-face{box-shadow:0 0 0 2px #fff}
 .m-app .m-learner>.id-face{margin:0 auto 14px}
 .wrap .child .id-face{width:34px;height:34px;flex-basis:34px}
 .id-title,.id-tools,.id-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
 .id-title{justify-content:space-between;margin-bottom:20px}
 .id-title h2,.id-view p{margin:0}
 body .id-show,.id-actions button,.id-title button,body .id-tools button,.id-add{display:inline-flex;align-items:center;justify-content:center;gap:8px;font:700 14px/1.35 var(--font);min-height:42px;background:white;color:var(--deep);border:1px solid var(--line);border-radius:var(--control);padding:10px 15px;margin:0;cursor:pointer}
 body .id-show{color:var(--deep);background:var(--accent-soft);border-color:transparent}
 .id-show svg{flex-shrink:0}
 .m-app .m-child-card .id-show{background:white;margin-top:14px;width:100%}
 body .id-notice{margin:12px 0}
 body .id-actions .id-main,body .id-tools .id-main{background:var(--accent);color:white;border-color:var(--accent)}
 body :is(.id-title,.id-actions,.id-tools) button:hover:not(:disabled),body .id-show:hover,.id-add:hover{box-shadow:0 0 0 2px var(--light)}
 body :is(.id-actions,.id-tools) button:disabled{opacity:.55;cursor:default}
 body .id-dialog{border-radius:var(--radius);max-width:min(540px,calc(100% - 28px));width:100%;max-height:90dvh;padding:clamp(16px,3vw,28px);border:1px solid var(--line);background:#fff;color:var(--text);box-shadow:0 24px 96px #0d233a26;overscroll-behavior:contain}
 .id-dialog::backdrop{background:#111a2f7a}
 .id-canvas{overflow:hidden;border-radius:calc(var(--control) + 3px);box-shadow:0 6px 18px #14223715;margin:0 auto 22px;max-width:500px}
 .id-canvas canvas{display:block;width:100%;height:auto}
 .id-actions button{flex:1 1 auto}
 body .id-help,body .id-error{font-size:13px;color:var(--muted);line-height:1.55;margin:13px 0 0}
 .id-error:not(:empty){color:var(--red)}
 .id-error:empty,.id-studio button[hidden]{display:none!important}
 .id-picker{padding:14px;border:1px solid var(--line);border-radius:var(--control);background:var(--panel2);margin:14px 0;display:flex;align-items:center;gap:13px;flex-wrap:wrap}
 .id-picker .id-face{height:58px;width:58px;flex-basis:58px}
 .id-picker label{flex:1;min-width:170px;margin:0}
 .id-picker label input[type=file]{display:block;width:100%;min-width:0;margin:5px 0;padding:6px;background:white}
 .id-picker small{display:block;font-size:12px;line-height:1.5;font-weight:400;color:var(--muted)}
 .id-studio{display:grid;grid-template-columns:minmax(0,1fr) minmax(330px,1.08fr);gap:var(--gap);align-items:start}
 .id-studio>.panel+.panel{margin:0}
 .id-filters{display:grid;gap:10px}
 .id-filters label{margin:0}
 .id-filters :is(input,select){width:100%;margin:5px 0 0}
 .id-list{max-height:52vh;overflow:auto;overscroll-behavior:contain;margin-top:12px}
 .id-list button{border:1px solid transparent;border-radius:var(--control);background:transparent;display:flex;align-items:center;gap:10px;padding:11px 8px;width:100%;text-align:left;font-size:14px;font-weight:500;color:var(--text)}
 .id-list button:hover{background:var(--panel2)}
 .id-list button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--light)}
 .id-list button[aria-pressed=true] .id-face{background:white}
 .id-list button b{display:block;overflow-wrap:anywhere}
 .id-list small{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
 .id-list button em{display:block;margin-left:auto;white-space:nowrap;font:400 12px var(--font);color:var(--muted)}
 .id-list button em:empty{display:none}
 .id-tools{margin:14px 0}
 .id-tools small{display:block;color:var(--muted)}
 .id-stage{min-height:200px}
 .id-stage h2{margin:0 0 16px}
 .id-studio .id-picker{margin:20px 0 0}
 @media (max-width:980px){.id-studio{grid-template-columns:minmax(0,1fr)}.id-list{max-height:240px}}
 @media (max-width:520px){.id-actions button.id-main{flex-basis:100%}.id-list button em{display:none}.id-studio .id-picker{padding:11px}.id-picker .id-face{width:44px;height:44px;flex-basis:44px}}
}
`;
