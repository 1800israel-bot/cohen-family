{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],main=$('#main'),dlg=$('#dlg');
const LS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};
const ALL=BOOKS.flatMap(b=>b.secs.map((s,i)=>({b,s,i}))),BY=Object.fromEntries(ALL.map(x=>[x.s.id,x]));
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Text is stored as plain text plus <b> <u> <br> and note marks. Anything else is escaped.
const RE=/<\/?(?:b|u)>|<br>|<sup data-n="([\w-]+)">[^<]*<\/sup>|&(?:amp|lt|gt|quot);|[<>&"]/g;
const safe=(t,mark)=>String(t).replace(RE,(m,k)=>k?mark(k):m.length===1?esc(m):m);
const strip=t=>String(t).replace(/<sup data-n="[\w-]+">[^<]*<\/sup>/g,'').replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const marks=t=>[...String(t).matchAll(/<sup data-n="([\w-]+)">/g)].map(m=>m[1]),tag=k=>`<sup data-n="${k}"></sup>`;

/* the text: OV holds the editor's version of a section, over the original in books.js */
const OV={},TODO={};let db=null,editor=false,ready=false,editing=false,down=null;
const base=x=>{const t=x.s.t+(x.s.tn||[]).map(tag).join(''),n={};[t,...x.s.p].flatMap(marks).forEach(k=>n[k]=NOTES[k].slice(1));return{t,p:x.s.p,n}};
const data=x=>OV[x.s.id]||base(x),keys=d=>[d.t,...d.p].flatMap(marks);
let NUM={};const renum=()=>{NUM={};for(const b of BOOKS){let n=0;b.secs.forEach((s,i)=>keys(data({b,s,i})).forEach(k=>{NUM[k]=++n}))}};renum();
const sup=k=>`<sup><button type="button" data-n="${k}" aria-label="הערה ${NUM[k]}">${NUM[k]??'?'}</button></sup>`,read1=t=>safe(t,sup),quiet=t=>safe(t,()=>'');
const name=x=>(x.s.k?`<b>${x.s.k}</b>`:'')+`<span>${esc(strip(data(x).t))}</span>`,isImg=y=>y.startsWith('<img src="map.jpg"');
const IMG='<img src="map.jpg" alt="מפה ישנה של ליטא; רומשישאק מוקפת בעיגול אדום, סמוך לקובנה">';
const open=id=>(TODO[id]?.list||[]).filter(t=>!t.done).length,openAll=()=>Object.keys(TODO).reduce((a,k)=>a+open(k),0);
let fs=+LS.get('fs')||20,query='',here='';
const size=()=>document.documentElement.style.setProperty('--fs',fs+'px');size();
const busy=t=>{const e=$('#st');if(e)e.textContent=t};

function nav(id){$('#nav').innerHTML=BOOKS.map(b=>`<a href="#${b.secs[0].id}" ${b.id===id?'aria-current="page"':''}>${b.t.replace('שבט יהודה · ','')}</a>`).join('')+`<a href="#search" ${id==='search'?'aria-current="page"':''}>חיפוש</a>`+(editor?`<a href="#todo" ${id==='todo'?'aria-current="page"':''}>לטיפול (${openAll()})</a>`:'')}
function home(){nav('');const last=BY[LS.get('last')];
main.innerHTML=`<section class="hero"><h1>תורתו של הכהן של הגר״א</h1><p>שלושה ספרים על רבי יהודה לייב הכהן מרומשישאק ומתורתו, בעריכת הרב מרדכי דוד כהן.</p><div class="shelf">${BOOKS.map(b=>`<a class="vol" href="#${b.secs[0].id}"><h2>${b.t.replace(' · ','<br>')}</h2><p>${b.s}</p><small>${b.secs.length} פרקים וסימנים</small></a>`).join('')}</div></section>
${editor?`<section class="band desk"><h2>שולחן העריכה</h2><p>פותחים סימן, לוחצים ״עריכה״ וכותבים ישר בתוך הטקסט. הכול נשמר לבד, ותמיד אפשר לחזור לגרסה קודמת.</p><div class="bar">${last?`<a class="btn pri" href="#${last.s.id}">להמשיך: ${esc(last.s.g+(last.s.k?' '+last.s.k:''))}</a>`:''}<a class="btn" href="#todo">לטיפול (${openAll()})</a>${down?BOOKS.map((b,i)=>`<button data-word="${i}">הורדה לוורד: ${b.t.replace('שבט יהודה · ','')}</button>`).join(''):''}</div><p id="st" role="status"></p></section>`:''}
<section class="band">${last&&!editor?`<p><a class="btn pri" href="#${last.s.id}">להמשיך מהמקום שבו עצרתי</a></p>`:''}<h2>לפי פרשה</h2><div class="bar">${[...new Map(ALL.filter(x=>/^פרשת/.test(x.s.g)).reverse().map(x=>[x.s.g,x.s.id])).entries()].reverse().map(([g,id])=>`<a class="btn" href="#${id}">${g.replace('פרשת ','')}</a>`).join('')}</div></section>`}
function toc(b,cur){let g=null;return b.secs.map((s,i)=>{const h=s.g!==g?`<h3>${s.g}</h3>`:'';g=s.g;const n=editor?open(s.id):0;return h+`<a href="#${s.id}" ${s===cur?'aria-current="true"':''}>${name({b,s,i})}${n?`<i title="לטיפול">${n}</i>`:''}</a>`}).join('')}
const todoRow=(id,t)=>`<li><label><input type="checkbox" data-done="${id}|${esc(t.id)}" ${t.done?'checked':''}><span>${t.w?`<b>${esc(t.w)}:</b> `:''}${esc(t.t)}</span></label><button data-tdel="${id}|${esc(t.id)}" aria-label="מחיקת הפתק">מחיקה</button></li>`;
const todoBox=id=>{const l=TODO[id]?.list||[];return`<details class="todo" id="tb" ${l.some(t=>!t.done)&&editing?'open':''}><summary>פתקים לטיפול בסימן (${open(id)})</summary><ul>${l.map(t=>todoRow(id,t)).join('')}</ul><form id="tf"><label for="tt">פתק חדש<input id="tt" autocomplete="off"></label><button>הוספה</button></form></details>`};
const noteLi=(k,n)=>`<li value="${NUM[k]??0}" data-k="${k}"${editing?' contenteditable="true"':''}>${(n[k]?.length?n[k]:['']).map(x=>`<p>${quiet(x)||(editing?'<br>':'')}</p>`).join('')}</li>`;
function read(x){const{b,s,i}=x,d=data(x);nav(b.id);LS.set('last',s.id);const ks=keys(d),p=b.secs[i-1],n=b.secs[i+1];
const tools=!editor?'':editing?`<div class="tools"><button data-c="undo" aria-label="ביטול">↶ ביטול</button><button data-c="redo" aria-label="חזרה">↷ חזרה</button><button data-c="bold"><b>ב</b></button><button data-c="underline"><u>ק</u></button><button data-c="note">+ הערה</button><button data-hist>גרסאות</button><button class="pri" data-edit="0">סיום</button><span id="st" role="status">הכול שמור</span></div>`:'';
main.innerHTML=`<div class="read"><aside><details ${innerWidth>820?'open':''}><summary>תוכן העניינים</summary><div>${toc(b,s)}</div></details></aside><article class="${editing?'on':''}"><div class="bar"><span>${b.t} · ${i+1} מתוך ${b.secs.length}</span>${editor&&!editing?'<button class="pri" data-edit="1">עריכה</button>':''}<button data-fs="-2" aria-label="הקטנת הכתב">א−</button><button data-fs="2" aria-label="הגדלת הכתב">א+</button></div>${tools}<div id="draft"></div>${editor?todoBox(s.id):''}<p class="par">${s.g}${s.k?' · סימן '+s.k:''}</p>
${editing?`<h1 id="et" contenteditable="true" aria-label="כותרת">${safe(d.t,chip)}</h1><div id="ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="הטקסט">${d.p.map(y=>isImg(y)?`<figure contenteditable="false">${IMG}</figure>`:`<p>${safe(y,chip)||'<br>'}</p>`).join('')}</div><section class="notes"><h2>הערות</h2><ol id="en">${ks.map(k=>noteLi(k,d.n)).join('')}</ol></section>`
:`<h1>${read1(d.t)}</h1>${d.p.map(y=>isImg(y)?IMG:`<p>${read1(y)}</p>`).join('')}${ks.length?`<details class="notes"><summary>כל ההערות בסימן (${ks.length})</summary><ol>${ks.map(k=>noteLi(k,d.n)).join('')}</ol></details>`:''}`}<div class="pn">${p?`<a class="btn" href="#${p.id}">הקודם</a>`:'<i></i>'}${n?`<a class="btn pri" href="#${n.id}">הבא</a>`:''}</div></article></div>`;
const c=$('aside [aria-current]');if(c&&innerWidth>820)$('aside').scrollTop=c.offsetTop-160;if(editing)startEdit(x)}

/* editing */
const chip=k=>`<span class="fn" contenteditable="false" data-k="${k}" data-l="${NUM[k]??'•'}">\u200b</span>`;
function ser(el){let o='';for(const c of el.childNodes){if(c.nodeType===3)o+=esc(c.data.replace(/\u200b/g,'').replace(/\u00a0/g,' ')).replace(/&quot;/g,'"');else if(c.nodeType===1){if(c.dataset.k&&c.classList.contains('fn'))o+=tag(c.dataset.k);else if(c.tagName==='BR')o+='<br>';else{const s=ser(c),w=c.style.fontWeight,b=/^(B|STRONG)$/.test(c.tagName)||+w>=600||w==='bold',u=c.tagName==='U'||/underline/.test(c.style.textDecoration+c.style.textDecorationLine);o+=s&&(b||u)?(b?'<b>':'')+(u?'<u>':'')+s+(u?'</u>':'')+(b?'</b>':''):s}}}return o}
const clean=s=>s.replace(/(<br>\s*)+$/,'').replace(/<\/b><b>|<\/u><u>/g,'').replace(/\s+/g,' ').trim();
function paras(root){const out=[];let run=[];const flush=()=>{if(run.length){const d=document.createElement('p');run.forEach(n=>d.append(n.cloneNode(true)));out.push(clean(ser(d)));run=[]}};for(const c of root.childNodes){if(c.nodeType===1&&/^(P|DIV|FIGURE|LI|H\d)$/.test(c.tagName)){flush();out.push(c.tagName==='FIGURE'?IMG:clean(ser(c)))}else run.push(c)}flush();return out.filter(Boolean)}
let E=null;
function startEdit(x){const d=data(x);E={x,last:JSON.stringify(d),pool:{...d.n},timer:0,chain:Promise.resolve(),hist:false};try{document.execCommand('defaultParagraphSeparator',false,'p');document.execCommand('styleWithCSS',false,false)}catch{}
const dr=LS.get('draft-'+x.s.id);const nowJ=JSON.stringify(grab());if(dr&&dr!==E.last&&dr!==nowJ)$('#draft').innerHTML='<p class="warn">יש כאן טיוטה שלא הספיקה להישמר. <button data-draft="1">שחזור הטיוטה</button> <button data-draft="0">ביטול הטיוטה</button></p>';E.last=nowJ}
function grab(){const t=clean(ser($('#et'))).replace(/<br>/g,' '),p=paras($('#ed'));$$('#en>li').forEach(li=>E.pool[li.dataset.k]=paras(li));const n={};[t,...p].flatMap(marks).forEach(k=>n[k]=E.pool[k]||[]);return{t,p,n}}
function syncNotes(){const ks=$$('#et .fn,#ed .fn').map(c=>c.dataset.k),shown=$$('#en>li').map(l=>l.dataset.k);if(ks.join()===shown.join())return;$$('#en>li').forEach(li=>E.pool[li.dataset.k]=paras(li));const first=ks.concat(shown).map(k=>NUM[k]).filter(Boolean),a=first.length?Math.min(...first):1;ks.forEach((k,i)=>NUM[k]=a+i);$$('#et .fn,#ed .fn').forEach(c=>c.dataset.l=NUM[c.dataset.k]);$('#en').innerHTML=ks.map(k=>noteLi(k,E.pool)).join('')}
function touched(){if(!E)return;syncNotes();busy('כותב…');clearTimeout(E.timer);E.timer=setTimeout(save,1200)}
function save(){const e=E;if(!e||!$('#ed'))return Promise.resolve();clearTimeout(e.timer);const d=grab(),j=JSON.stringify(d);if(j===e.last){busy('הכול שמור');return e.chain}
if(!d.p.length&&!d.t){busy('הסימן ריק ולא נשמר');return e.chain}
const id=e.x.s.id,prev=e.last;e.last=j;LS.set('draft-'+id,j);busy('שומר…');
return e.chain=e.chain.then(async()=>{try{if(!e.hist){e.hist=true;await db.doc(`hist/${id}~${Date.now()}`).set({sec:id,at:Date.now(),d:prev})}
await db.doc('secs/'+id).set({...d,at:Date.now()});OV[id]=d;if(LS.get('draft-'+id)===j)LS.del('draft-'+id);if(E===e)busy('הכול שמור')}catch(err){if(e.last===j)e.last=prev;if(E===e)busy(err?.code==='quota_exceeded'?'לא נשמר: האחסון מלא. הטיוטה שמורה במכשיר הזה.':'לא נשמר. הטיוטה שמורה במכשיר הזה, ננסה שוב בעוד רגע.');if(E===e){clearTimeout(e.timer);e.timer=setTimeout(save,8000)}}})}
async function leave(){if(!E)return;const e=E;save();E=null;await e.chain;renum()}
function addNote(){const s=getSelection(),box=s.rangeCount&&s.anchorNode&&(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement)?.closest('#ed,#et');if(!box){busy('עמדו עם הסמן במקום שבו ההערה צריכה לבוא, ואז לחצו שוב.');return}s.collapseToEnd();const k='n'+Date.now().toString(36);E.pool[k]=[];document.execCommand('insertHTML',false,chip(k));syncNotes();touched();goNote(k)}
function goNote(k){const li=$(`#en>li[data-k="${k}"]`);if(!li)return;li.focus();li.scrollIntoView({block:'center'});const s=getSelection();s.selectAllChildren(li);s.collapseToEnd()}
async function putTodo(id,list){const old=TODO[id];TODO[id]={list};try{await db.doc('todo/'+id).set({list})}catch{TODO[id]=old;alertBox('השינוי בפתק לא נשמר. נסו שוב.')}refreshTodo(id)}
function refreshTodo(id){if(here==='todo')todoPage();else if(here===id&&$('#tb')){const o=$('#tb').open,v=$('#tt').value;$('#tb').outerHTML=todoBox(id);$('#tb').open=o;$('#tt').value=v;$('#nav a[href="#todo"]').textContent=`לטיפול (${openAll()})`}}
const alertBox=t=>{dlg.innerHTML=`<p>${esc(t)}</p><button class="pri" data-x>סגירה</button>`;dlg.showModal()};
let showDone=false;
function todoPage(){nav('todo');main.innerHTML=`<section class="band"><h2>לטיפול: ${openAll()} פתקים פתוחים</h2><p>אלה ההערות שנכתבו באדום בקובצי הוורד. רק עורכים רואים אותן. סימון בתיבה סוגר את הפתק.</p><p><button data-sd>${showDone?'להסתיר מה שטופל':'להציג גם מה שטופל'}</button></p>${BOOKS.map(b=>{const r=b.secs.map((s,i)=>{const l=(TODO[s.id]?.list||[]).filter(t=>showDone||!t.done);return l.length?`<h3 class="th"><a href="#${s.id}">${esc(s.g+(s.k?' · '+s.k:'')+' · '+strip(data({b,s,i}).t).slice(0,70))}</a></h3><ul class="todo">${l.map(t=>todoRow(s.id,t)).join('')}</ul>`:''}).join('');return r?`<h2 class="tb">${b.t}</h2>${r}`:''}).join('')}</section>`}
async function history(){const x=E.x,id=x.s.id;await save();dlg.innerHTML='<p>טוען…</p>';dlg.showModal();try{const q=await db.collection('hist').where('sec','==',id).get(),l=q.docs.map(z=>z.data()).sort((a,b)=>b.at-a.at).slice(0,30);E.vers=[...l.map(v=>v.d),JSON.stringify(base(x))];dlg.innerHTML=`<h2>גרסאות קודמות של הסימן</h2><p>שחזור לא מוחק כלום: גם הגרסה הנוכחית תישמר ברשימה.</p>${l.map((v,i)=>`<p class="ver"><span>לפני העריכה של ${new Date(v.at).toLocaleString('he-IL',{dateStyle:'medium',timeStyle:'short'})}</span><button data-ver="${i}">שחזור</button></p>`).join('')}<p class="ver"><span>המקור, כפי שהיה בקובץ הוורד</span><button data-ver="${l.length}">שחזור</button></p><button class="pri" data-x>סגירה</button>`}catch{dlg.innerHTML='<p>הגרסאות לא נטענו. נסו שוב בעוד רגע.</p><button data-x>סגירה</button>'}}
async function put(j){const e=E,x=e.x;e.hist=false;let d;try{d=JSON.parse(j)}catch{return}e.pool={...d.n};OV[x.s.id]=d;const prev=e.last;read(x);E.last=prev;await save()}

/* Word file, built here: document + real footnotes */
const crcT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
function zip(files){const te=new TextEncoder(),parts=[],cd=[];let off=0;for(const[nm,tx]of files){const n=te.encode(nm),d=te.encode(tx);let c=~0;for(const b of d)c=crcT[(c^b)&255]^(c>>>8);c=~c>>>0;const h=(sig,extra)=>{const v=new DataView(new ArrayBuffer(sig===0x04034b50?30:46));let o=0;const u4=x=>{v.setUint32(o,x,true);o+=4},u2=x=>{v.setUint16(o,x,true);o+=2};u4(sig);if(extra)u2(20);u2(20);u2(0x800);u2(0);u2(0);u2(0x21);u4(c);u4(d.length);u4(d.length);u2(n.length);u2(0);if(extra){u2(0);u2(0);u2(0);u4(0);u4(off)}else{}return new Uint8Array(v.buffer)};const l=h(0x04034b50);cd.push(h(0x02014b50,true),n);parts.push(l,n,d);off+=l.length+n.length+d.length}
const size=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);return new Blob([...parts,...cd,new Uint8Array(e.buffer)])}
function docx(b){const X=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''),W='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';let fn='',nid=0;
const un=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const runs=(t,n,sz)=>{let B=0,U=0,o='';for(const m of t.split(/(<\/?[bu]>|<br>|<sup data-n="[\w-]+">[^<]*<\/sup>)/)){if(!m)continue;const k=marks(m)[0];if(m==='<b>')B=1;else if(m==='</b>')B=0;else if(m==='<u>')U=1;else if(m==='</u>')U=0;else if(m==='<br>')o+='<w:r><w:br/></w:r>';else if(k){if(!n)continue;nid++;fn+=`<w:footnote w:id="${nid}">${(n[k]?.length?n[k]:['']).map((z,i)=>`<w:p><w:pPr><w:bidi/></w:pPr>${i?'':'<w:r><w:rPr><w:vertAlign w:val="superscript"/><w:rtl/></w:rPr><w:footnoteRef/></w:r><w:r><w:t xml:space="preserve"> </w:t></w:r>'}${runs(z,null,20)}</w:p>`).join('')}</w:footnote>`;o+=`<w:r><w:rPr><w:vertAlign w:val="superscript"/><w:rtl/></w:rPr><w:footnoteReference w:id="${nid}"/></w:r>`}
else o+=`<w:r><w:rPr>${B?'<w:b/><w:bCs/>':''}${U?'<w:u w:val="single"/>':''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:rtl/></w:rPr><w:t xml:space="preserve">${X(un(m))}</w:t></w:r>`}return o};
const P=(r,h)=>`<w:p><w:pPr>${h?'<w:keepNext/>':''}<w:bidi/><w:spacing ${h?'w:before="280" ':''}w:after="120"/>${h===1?'<w:jc w:val="center"/>':''}</w:pPr>${r}</w:p>`;let g='',body=P(runs(`<b>${b.t}</b>`,null,40),1);
b.secs.forEach((s,i)=>{const d=data({b,s,i});if(s.g!==g)body+=P(runs(`<b>${s.g}</b>`,null,32),1);g=s.g;if(d.t)body+=P(runs(`<b>${s.k?s.k+'. ':''}</b>`,null,26)+runs('<b>'+d.t.replace(/<\/?b>/g,'')+'</b>',d.n,26),2);d.p.forEach(y=>{body+=isImg(y)?P(runs('[מפה: ראו באתר]',null,24)):P(runs(y,d.n,24))})});
const ns='http://schemas.openxmlformats.org/',ct='application/vnd.openxmlformats-officedocument.wordprocessingml.';
return zip([['[Content_Types].xml',`${H}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${ct}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${ct}styles+xml"/><Override PartName="/word/footnotes.xml" ContentType="${ct}footnotes+xml"/></Types>`],
['_rels/.rels',`${H}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="r1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
['word/_rels/document.xml.rels',`${H}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="r1" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="r2" Type="${ns}officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/></Relationships>`],
['word/styles.xml',`${H}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="David" w:hAnsi="David" w:cs="David"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:bidi="he-IL"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`],
['word/footnotes.xml',`${H}<w:footnotes ${W}><w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>${fn}</w:footnotes>`],
['word/document.xml',`${H}<w:document ${W}><w:body>${body}<w:sectPr><w:footnotePr><w:numRestart w:val="continuous"/></w:footnotePr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="600" w:footer="600" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`]])}
window.makeDocx=docx;

/* search ignores quote marks, so רש"י and רש״י and רשי all match */
const Q=/["'״׳“”]/g,norm=t=>t.replace(Q,'').replace(/\s+/g,' ');let idx=null;
function results(){const q=norm(query).trim(),o=$('#res');if(q.length<2){o.innerHTML='<p>כתבו לפחות שתי אותיות.</p>';return}
idx??=ALL.flatMap(x=>{const d=data(x);return[{x,t:norm((x.s.k||'')+' '+strip(d.t)+' '+d.p.filter(y=>!isImg(y)).map(strip).join(' '))},...keys(d).map(k=>({x,k,t:norm((d.n[k]||[]).map(strip).join(' '))}))]});
const r=idx.filter(y=>y.t.includes(q));o.innerHTML=`<p role="status">${r.length===1?'נמצאה תוצאה אחת':r.length?`נמצאו ${r.length} תוצאות`:'לא נמצאו תוצאות. נסו מילה אחת או כתיב אחר.'}${r.length>80?', מוצגות 80 הראשונות':''}</p>`+r.slice(0,80).map(y=>{const a=y.t.indexOf(q);return`<a class="res" href="#${y.x.s.id}"><b>${y.x.b.t} · ${y.x.s.g}${y.x.s.k?' · '+y.x.s.k:''}${y.k?` · הערה ${NUM[y.k]}`:''}</b><br>…${esc(y.t.slice(Math.max(0,a-70),a))}<mark>${esc(q)}</mark>${esc(y.t.slice(a+q.length,a+q.length+110))}…</a>`}).join('')}
function search(){nav('search');main.innerHTML=`<section class="band"><h2>חיפוש בכל הספרים</h2><label for="q">מילה, פסוק, חכם או ספר<input id="q" type="search" autocomplete="off"></label><div id="res"></div></section>`;$('#q').value=query;if(query)results();$('#q').oninput=e=>{query=e.target.value;results()}}
function draw(){here=location.hash.slice(1);const x=BY[here];x?read(x):here==='search'?search():here==='todo'&&editor?todoPage():home()}
function route(){if(dlg.open)dlg.close();if(E){leave();idx=null}draw();scrollTo({top:0,behavior:'instant'})}

document.addEventListener('pointerdown',e=>{if(e.target.closest('[data-c]'))e.preventDefault()});
document.addEventListener('click',async e=>{const g=s=>e.target.closest(s);let n;
if(n=g('.fn')){goNote(n.dataset.k);return}
if(n=g('[data-n]')){const x=BY[here],k=n.dataset.n;dlg.innerHTML=`<h2>הערה ${NUM[k]}</h2>${(data(x).n[k]||[]).map(y=>`<p>${quiet(y)}</p>`).join('')}<button class="pri" data-x autofocus>סגירה</button>`;dlg.showModal();dlg.scrollTop=0}
else if(n=g('[data-fs]')){fs=Math.min(30,Math.max(16,fs+ +n.dataset.fs));LS.set('fs',fs);size()}
else if(n=g('[data-edit]')){editing=n.dataset.edit==='1';LS.set('edit',editing?'1':'');if(!editing){await leave();idx=null}const y=scrollY;draw();scrollTo({top:y,behavior:'instant'})}
else if(n=g('[data-c]')){const c=n.dataset.c;if(c==='note')addNote();else{document.execCommand(c);touched()}}
else if(g('[data-hist]'))history();
else if(n=g('[data-ver]')){const v=E.vers[n.dataset.ver];dlg.close();put(v)}
else if(n=g('[data-draft]')){const id=E.x.s.id,j=LS.get('draft-'+id);if(n.dataset.draft==='1')put(j);else{LS.del('draft-'+id);$('#draft').innerHTML=''}}
else if(n=g('[data-tdel]')){const[id,t]=n.dataset.tdel.split('|');if(n.dataset.sure)putTodo(id,TODO[id].list.filter(z=>z.id!==t));else{n.dataset.sure=1;n.textContent='למחוק?'}}
else if(g('[data-sd]')){showDone=!showDone;todoPage()}
else if(n=g('[data-word]')){const b=BOOKS[n.dataset.word];busy('מכין את הקובץ…');try{await down.save({filename:b.t.replace(' · ',' ')+'.docx',data:docx(b)});busy('הקובץ ירד.')}catch(err){busy(err?.code==='declined'?'':'ההורדה לא הצליחה כאן. נסו מהמחשב.')}}
else if(e.target===dlg||g('[data-x]'))dlg.close()});
document.addEventListener('change',e=>{const v=e.target.dataset.done;if(!v)return;const[id,t]=v.split('|');putTodo(id,TODO[id].list.map(z=>z.id===t?{...z,done:e.target.checked}:z))});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id!=='tf')return;const t=$('#tt').value.trim(),id=here;if(!t)return;$('#tt').value='';putTodo(id,[...(TODO[id]?.list||[]),{id:'t'+Date.now().toString(36),w:'',t,done:false}]);$('#tb').open=true});
document.addEventListener('input',e=>{if(e.target.closest('#ed,#et,#en'))touched()});
document.addEventListener('paste',e=>{if(!e.target.closest?.('#ed,#et,#en'))return;e.preventDefault();const t=e.clipboardData.getData('text/plain');document.execCommand('insertText',false,e.target.closest('#et')?t.replace(/\s+/g,' '):t)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('#et'))e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&E)save()});
addEventListener('hashchange',route);draw();

(async()=>{const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):null;db=await use('db');if(!db)return;const user=await use('user');const may=!!(await user?.canEdit());
let first=true;db.collection('secs').onSnapshot(s=>{const was=here&&JSON.stringify(OV[here]);if(E&&s.metadata.hasPendingWrites)return;
const seen=new Set();for(const z of s.docs){const v=z.data();if(!BY[z.id]||!Array.isArray(v.p))continue;seen.add(z.id);if(E?.x.s.id===z.id)continue;OV[z.id]={t:v.t,p:v.p,n:v.n||{}}}
if(!s.metadata.fromCache)for(const k in OV)if(!seen.has(k)&&E?.x.s.id!==k)delete OV[k];
if(!E)renum();idx=null;const go=first&&!s.metadata.fromCache;if(go){first=false;ready=true;if(may){editor=true;editing=LS.get('edit')==='1'}}
if(!E&&here!=='search'&&(go||was!==(here&&JSON.stringify(OV[here]))))draw()},()=>{});
if(may){down=await use('downloads');db.collection('todo').onSnapshot(s=>{s.docs.forEach(z=>TODO[z.id]=z.data());if(!editor)return;const f=document.activeElement?.id==='tt';if(!BY[here]&&here!=='search'&&!(here==='todo'&&f))draw();else if(here==='search')$('#nav a[href="#todo"]').textContent=`לטיפול (${openAll()})`;else if(BY[here]&&!f)refreshTodo(here)},()=>{})}})();
}
