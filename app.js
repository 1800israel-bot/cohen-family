{
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NAV = [['home', 'האילן'], ['people', 'דמויות'], ['stories', 'סיפורים ותמונות'], ['listen', 'להאזנה'], ['tour', 'המסע'], ['finds', 'ממצאים'], ['links', 'קישורים'], ['search', 'חיפוש וחקר']];
const ST = { ok: ['מבוסס על מקור', ''], doc: ['מהמסמך בלבד', 'un'], mix: ['אומת חלקית', 'un'] };
let fam = [], items = [], db = null, assets = null, sample = null, web = false, canAdd = false, canEdit = false, ready = false;
let house = 'fam', stop = 0, q = '', form = null, person = null, answer = null, busy = false, filter = 'all', dbErr = '', allF = false;
const all = () => [...fam, ...HIST], get = id => all().find(p => p.id === id);
const title = p => (p.name || p.role || 'ללא שם') + (p.name && p.living === false && p.death ? ' ז״ל' : ''), years = p => !p.birth && p.death ? (p.g === 'f' ? 'נפטרה ' : 'נפטר ') + p.death : [p.birth, p.death].filter(Boolean).join(' – ');
const of = (id, t) => items.filter(i => i.person === id && i.type === t);
const safe = u => /^https?:\/\//.test(u || '') ? u : '';
const photo = p => { const f = of(p.id, 'photo').find(x => x.kind !== 'grave'); return f && /^[\w-]+$/.test(f.asset) ? '/_blob/' + f.asset : /^p-[\w-]+$/.test(p.img || '') ? `img/${p.img}.jpg` : ''; };
// בלי תמונה: מקום מירושלים של פעם ואות ראשונה, אף פעם לא פנים של אדם אחר
const SPOTS = ['arch1', 'street', 'arch2', 'wall', 'arch3'];
const spot = p => SPOTS[[...p.id].reduce((n, c) => n + c.charCodeAt(0), 0) % SPOTS.length];
const letter = p => p.name ? p.name.replace(/^(הגאון |רבי |ר׳ |הרב )+/, '')[0] : '?';
const pic = p => photo(p) ? `<img src="${photo(p)}" alt="${E(title(p))}">` : `<img class="old" src="img/${spot(p)}.jpg" alt=""><i class="ini" aria-hidden="true">${E(letter(p))}</i>`;
const bless = p => p.living === true ? p.bless || (p.g === 'f' ? 'תבדל״א' : 'יבדל״א') : '';
const fact = p => bless(p) || years(p) || (p.name ? 'התאריכים עוד לא ידועים' : p.bridge ? 'עוד לא סופר' : 'ממתין לשם');
const card = (p, lit) => `<button type="button" class="p ${p.name ? '' : 'gap'} ${lit ? 'lit' : ''}" data-p="${E(p.id)}"><span class="pic">${pic(p)}</span><b>${E(title(p))}</b><small>${E(fact(p))}</small></button>`;
// משפחת מנדל נפתחת רק מהקישור שמתחת לסבתא
const cardT = p => p.id === 'gm' && view() !== 'mendel' ? `<span class="under">${card(p)}<a href="#mendel">משפחת מנדל</a></span>` : card(p);
const spouses = (p, L) => L.filter(o => o !== p && ((p.spouses || []).includes(o.id) || (o.spouses || []).includes(p.id) || L.some(c => (c.father === p.id && c.mother === o.id) || (c.mother === p.id && c.father === o.id))));
const inMain = p => !p.loose && p.tree !== 'mendel', inMendel = p => p.id === 'gm' || p.tree === 'mendel';
const relations = (p, L) => {
  const f = o => o.g === 'f', sib = L.filter(o => o !== p && ((p.father && o.father === p.father) || (p.mother && o.mother === p.mother)));
  return [[get(p.father), 'אבא'], [get(p.mother), 'אמא'], ...spouses(p, L).map(o => [o, f(o) ? 'אישה' : 'בעל']), ...sib.sort(ord).map(o => [o, f(o) ? 'אחות' : 'אח']), ...kids(p, L).sort(ord).map(o => [o, o.bridge ? 'הדורות הבאים' : f(o) ? 'בת' : 'בן'])].filter(r => r[0]);
};
const kids = (p, L) => L.filter(c => c.father === p.id || c.mother === p.id);
const ord = (a, b) => (a.order || 0) - (b.order || 0) || (parseInt(a.birth) || 9999) - (parseInt(b.birth) || 9999);
// האילן: דור בכל שורה. כל מסגרת היא בית אחד: למעלה מי שנולד למשפחה, ומתחתיו בן או בת הזוג. הקו יורד מהבית ונכנס תמיד לילד עצמו
const sh = p => p.name ? p.name.replace(/ \(.*\)/, '').replace(/^הגאון /, '').replace(/ (הכהן|כהן|כ״ץ|אוזלאנער)$/, '') : '';
// תאריכים עבריים: ליד כל שנה או תאריך לועזי נכתב גם העברי. שנה לבדה חופפת לשתי שנים עבריות, ולכן נכתבות שתיהן
const HY = /ת[א-ת]{0,3}["״׳'][א-ת]?/g;
const num = n => { n %= 1000; let o = ''; for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק']]) while (n >= v) { o += c; n -= v; } if (n === 15 || n === 16) { o += n === 15 ? 'טו' : 'טז'; n = 0; } if (n >= 10) { o += 'יכלמנסעפצ'[(n / 10 | 0) - 1]; n %= 10; } if (n) o += 'אבגדהוזחט'[n - 1]; return o.length > 1 ? o.slice(0, -1) + '״' + o.slice(-1) : o + '׳'; };
const val = t => [...t].reduce((a, c) => a + (({ א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10, כ: 20, ל: 30, מ: 40, נ: 50, ס: 60, ע: 70, פ: 80, צ: 90, ק: 100, ר: 200, ש: 300, ת: 400 })[c] || 0), 0);
const CEN = { 1839: 599, 1849: 609, 1855: 615, 1866: 626, 1875: 635 };
const HM = { Tishri: 'תשרי', Heshvan: 'חשוון', Kislev: 'כסלו', Tevet: 'טבת', Shevat: 'שבט', Adar: 'אדר', 'Adar I': 'אדר א׳', 'Adar II': 'אדר ב׳', Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיוון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול' };
const hd = (y, m, d) => { const o = {}; new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(Date.UTC(y, m - 1, d, 12))).forEach(x => o[x.type] = x.value); return { d: +o.day, m: HM[o.month] || o.month, y: +o.year }; };
const near = (t, y) => (t.match(HY) || []).filter(h => { const v = val(h); return v === +y - 1240 || v === +y - 1239; })[0];
const pair = y => CEN[y] ? num(CEN[y]) : `${num(y - 1240)}–${num(y - 1239)}`;
const GM = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const heb = (t, y, i) => { const b = t.slice(Math.max(0, i - 16), i), f = b.match(/(\d{1,2})\.(\d{1,2})\.$/), g = b.match(/([א-ת]+) $/), m = g ? GM.findIndex(x => g[1].endsWith(x)) + 1 : 0; if (f) { const h = hd(y, +f[2], +f[1]); return `${num(h.d)} ב${h.m} ${num(h.y)}`; } if (m) { const a = hd(y, m, 1).y, z = hd(y, m, 28).y; return a === z ? num(a) : pair(y); } return pair(y); };
const hebrew = (t, seen = new Set()) => { let o = '', p = 0; for (const r of t.matchAll(/(?<![\d,/#])(1[5-9]\d\d|20[0-2]\d)(?![\d/])/g)) { const y = +r[1], i = r.index; if (/(עמ[׳']|עמוד|מס[׳']|מספר|סימן|תיק|קבר|כרטיס|HebrewBooks|#|№)\s*[\d–-]*$/.test(t.slice(Math.max(0, i - 20), i))) continue; const e = i + 4, full = /\d\.$/.test(t.slice(0, i)); if (near(t.slice(Math.max(0, i - 45), e + 22), y)) { seen.add(y); continue; } if (seen.has(y) && !full) continue; seen.add(y); const h = heb(t, y, i), in_ = t.lastIndexOf('(', i) > t.lastIndexOf(')', i); o += t.slice(p, e) + (in_ ? `, ${h}` : ` (${h})`); p = e; } return o + t.slice(p); };
const dates = root => { if (root.nodeType === 3) root = root.parentElement; if (!root?.querySelectorAll || root.closest?.('.tree,.sides,textarea,select,svg,script,style')) return; const w = document.createTreeWalker(root, 4), S = new Map(), L = []; while (w.nextNode()) L.push(w.currentNode); for (const n of L) { if (!/1[5-9]\d\d|20[0-2]\d/.test(n.nodeValue) || n.parentElement.closest('.tree,.sides,textarea,select,svg,script,style')) continue; const b = n.parentElement.closest('p,li,h1,h2,h3,figcaption,summary,a,button,dd,small,article,div') || n.parentElement; if (!S.has(b)) S.set(b, new Set()); const v = hebrew(n.nodeValue, S.get(b)); if (v !== n.nodeValue) n.nodeValue = v; } };
new MutationObserver(M => { const R = new Set(); M.forEach(m => m.addedNodes.length && R.add(m.target)); R.forEach(r => r.isConnected && ![...R].some(x => x !== r && x.contains(r)) && dates(r)); }).observe(document.body, { childList: true, subtree: true });
const yr = p => {
  const f = s => [...new Set(String(s || '').match(/1[5-9]\d\d|20\d\d/g) || [])], b = f(p.birth), d = f(p.death), ca = /בערך|מסתבר|לפי|השערת/.test(p.birth || '') ? 'בערך ' : '', pre = /לפני/.test(p.death || '') ? 'לפני ' : '';
  const line = (B, D) => B && D ? `${B} – ${D}` : B ? `${p.g === 'f' ? 'נולדה' : 'נולד'} ${B}` : D ? `${p.g === 'f' ? 'נפטרה' : 'נפטר'} ${D}` : '';
  const h = (s, y) => near(String(s), y) || pair(y), one = b.length === 1;
  const G = line(one ? ca + b[0] : '', pre + d.join(' או ')).replace(/לפני $/, ''), H = line(one ? ca + h(p.birth, b[0]) : '', d.length ? pre + [...new Set(d.map(y => h(p.death, y)))].join(' או ') : '');
  return H ? `${H}\n${G.replace(/^(נולדה?|נפטרה?) /, '')}` : '';
};
const childOf = p => { const a = get(p.father), m = get(p.mother), n = [a, m].filter(x => x && x.name).map(sh); return n.length ? `${p.g === 'f' ? 'בת' : 'בן'} ${n.join(' ו')}` : ''; };
const leaf = (p, x) => `<button type="button" class="n ${p.name ? '' : 'gap'}" data-p="${E(p.id)}">${photo(p) ? `<img src="${photo(p)}" alt="">` : ''}<b>${E(p.name ? title(p) : 'השם לא ידוע')}</b>${x || SUB[p.id] ? `<span>${E(x || SUB[p.id])}</span>` : ''}${bless(p) || yr(p) ? `<small class="yr">${E((bless(p) || yr(p)) + (/מסתבר/.test(p.death || '') ? ', מסתבר' : ''))}</small>` : ''}</button>`;
function line(L, target) {
  const up = p => [get(p.father), get(p.mother)].filter(x => x && L.includes(x)), len = (p, n = 0) => n > 30 ? n : Math.max(n, ...up(p).map(x => len(x, n + 1)));
  const path = [target]; while (up(path[0]).length && path.length < 40) path.unshift(up(path[0]).sort((a, b) => len(b) - len(a))[0]);
  return path;
}
function rows(L, path, seen) {
  return `<div class="fam"><svg aria-hidden="true"></svg>${path.map((m, i) => {
    const par = path[i - 1], K = par ? [...new Set([m, ...[par, ...spouses(par, L)].flatMap(x => kids(x, L))])].sort(ord) : [m], more = par && MORE[par.id];
    const box = p => { seen.add(p.id); const sp = spouses(p, L); sp.forEach(x => seen.add(x.id));
      return `<div class="box ${p === m ? 'main' : ''}" data-b="${E(p.id)}" ${par ? `data-u="${E(par.id)}"` : ''} ${SOFT.includes(p.id) ? 'data-soft' : ''}>${leaf(p, childOf(p))}${WED[p.id] ? `<i>${E(WED[p.id][0])}</i><div class="n"><b>${E(WED[p.id][1])}</b></div>` : ''}${sp.map(x => `<i>${x.g === 'f' ? 'אשתו' : 'בעלה'}</i>${leaf(x, childOf(x))}`).join('')}${(p.id === 'gf' || sp.some(x => x.id === 'gm')) && view() !== 'mendel' ? '<a href="#mendel">משפחת מנדל</a>' : ''}</div>`; };
    return `<div class="gen">${K.map(box).join('')}${more ? `<div class="box more" data-u="${E(par.id)}"><small>${E(more)}</small></div>` : ''}</div>`;
  }).join('')}</div>`;
}
function tree(L) {
  const seen = new Set(), has = p => L.some(o => o.id === p.father || o.id === p.mother), len = p => line(L, p).length;
  const last = [...L].sort((a, b) => (kids(a, L).length > 0) - (kids(b, L).length > 0) || (a.father && L.includes(get(a.father)) && get(a.father).g !== 'f' ? 0 : 1) - (b.father && L.includes(get(b.father)) ? 0 : 1) || ord(a, b)).reduce((m, p) => fatherLine(p, L) > fatherLine(m, L) ? p : m, L[0]);
  const path = line(L, last).filter(Boolean), main = rows(L, fatherPath(last, L) || path, seen);
  const wives = (fatherPath(last, L) || path).slice().reverse().flatMap(p => spouses(p, L).map(w => [w, p])).filter(([w]) => has(w));
  const side = wives.map(([w, h]) => `<section><h3>${E(SIDE[w.id] || (w.name ? `המשפחה של ${sh(w)}` : 'משפחת האישה'))}</h3><p class="soft">${E(`המשפחה של ${w.name ? sh(w) + ', ' : ''}${w.g === 'f' ? 'אשתו' : 'בעלה'} של ${title(h)}`)}</p>${rows(L, line(L, w), seen)}</section>`).join('');
  const rest = L.filter(p => !seen.has(p.id));
  return `<div class="tree" aria-label="אילן יוחסין">${main}</div>${side ? `<h3 class="sideT">ענפים וקרובים</h3><p class="soft">המשפחות של הנשים, ומי שקשור לבית.</p><div class="sides">${side}</div>` : ''}${rest.length ? `<div class="grid" style="margin-top:26px">${rest.map(p => card(p)).join('')}</div>` : ''}`;
}
// השושלת הראשית הולכת מאב לבן
const fatherPath = (p, L) => { const a = [p]; while (get(a[0].father) && L.includes(get(a[0].father)) && a.length < 40) a.unshift(get(a[0].father)); return a; };
const fatherLine = (p, L) => fatherPath(p, L).length;
// השושלת הראשית לפי סדר הדורות, עם בני הזוג. כל השאר הם ענפים וקרובים, ומוצגים קטן יותר
const spine = () => { const L = fam.filter(inMain), last = L.reduce((m, p) => fatherLine(p, L) > fatherLine(m, L) || (fatherLine(p, L) === fatherLine(m, L) && ord(p, m) < 0) ? p : m, L[0]); return last ? fatherPath(last, L).flatMap(p => [p, ...spouses(p, L)]) : []; };
const split = L => { const S = spine().filter(p => L.includes(p)); return [S, L.filter(p => !S.includes(p))]; };
function wires() {
  document.querySelectorAll('.fam').forEach(f => {
    const o = f.getBoundingClientRect(), at = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left, t: r.top - o.top, b: r.bottom - o.top }; };
    let h = ''; [...f.querySelectorAll('.box[data-u]')].sort((a, b) => b.matches('.more') - a.matches('.more')).forEach(c => { const u = [...f.querySelectorAll('.box')].find(x => x.dataset.b === c.dataset.u); if (!u) return; const a = at(u), b = at(c), y = b.t - 17, x = v => Math.round(v) + .5; h += `<path d="M${x(a.x)} ${a.b}V${x(y)}H${x(b.x)}V${b.t}" class="${c.matches('.more') ? 'dim' : 'soft' in c.dataset ? 'soft' : ''}"/>`; });
    const s = f.querySelector('svg'); s.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`); s.style.height = o.height + 'px'; s.innerHTML = h;
  });
}
const graves = id => of(id, 'photo').filter(x => x.kind === 'grave');
const gaps = p => p.bridge ? ['כמה דורות חסרים כאן, ומה שמותיהם'] : [...(p.open || []), ...[!p.name && 'שם מלא', !p.birth && 'תאריך לידה', p.name && !p.living && !p.death && 'תאריך פטירה', p.name && !p.living && !p.grave && 'מקום הקבר', p.name && !p.living && !graves(p.id).length && 'תמונת הקבר', !p.place && 'מקום', !p.father && 'שם האב', !p.mother && 'שם האם', !photo(p) && 'תמונה', !p.bio && !of(p.id, 'story').length && 'סיפור או קורות חיים'].filter(Boolean)];
const searchBox = () => `<form class="search" id="sf" style="padding:0"><input id="q" type="search" value="${E(q)}" placeholder="שם, מקום או מילה מסיפור" aria-label="חיפוש דמות"><button class="pri">חיפוש</button></form>`;
const addBtn = (k, t, id = '') => canAdd && (k !== 'person' || canEdit) ? `<button type="button" data-add="${k}" data-for="${E(id)}">${t}</button>` : '';
const status = () => dbErr ? `<p class="note">${E(dbErr)}</p>` : ready && !db && !fam.length ? '<p class="note">כדי לראות את עץ המשפחה ולהוסיף אליו צריך להתחבר לחשבון קלוד, עם הרשאה מבעל האתר.</p>' : '';
const stories = () => [...items.filter(i => i.type === 'story' && get(i.person)).map(i => ({ p: get(i.person), t: i.title, x: i.text, src: i.by ? (i.by[0] === '״' ? 'מקור: ' : 'סיפר/ה: ') + i.by : '', id: i.id, imgs: i.imgs, url: i.url, links: i.links, way: HOW[i.id] })), ...HIST.flatMap(p => (p.stories || []).map(s => ({ p, t: s[0], x: s[1], src: 'מקור: ' + s[2] })))];
// צילום הדף המקורי, ומתחתיו קישור לספר עצמו
const how = w => w ? `<p class="how"><b>איך הגענו לזה:</b> ${E(w)}</p>` : '';
const scans = s => (Array.isArray(s.imgs) ? s.imgs : []).filter(x => /^q-[\w-]+$/.test(x?.f)).map(x => `<figure class="scan"><div tabindex="0" ${x.w ? 'class="w"' : ''} role="group" aria-label="${E(x.c)}"><img loading="lazy" src="img/${x.f}.png" alt="צילום של המקור: ${E(x.c)}"></div><figcaption>${E(x.c)}</figcaption></figure>`).join('') + (safe(s.url) ? `<p><a href="${E(s.url)}" target="_blank" rel="noopener">למקור עצמו</a></p>` : '');
const storyHTML = (s, link = 1) => `<article class="item"><h3>${E(s.t)}</h3><p style="white-space:pre-wrap">${E(s.x)}</p>${scans(s)}${srcLinks(s)}<small>${E(s.src)}</small> ${link ? `<button type="button" class="del" data-p="${E(s.p.id)}">${E(title(s.p))}</button>` : ''} ${s.id ? `<button type="button" class="del" data-sug="${E(s.id)}">הצעת תיקון</button>` : ''} ${delBtn(s.id)}</article>`;
const srcLinks = s => { const L = (s.links || []).filter(l => safe(l.u) && l.u !== s.url); return L.length ? `<p class="srcs">קישורים: ${L.map(l => `<a href="${E(l.u)}" target="_blank" rel="noopener">${E(l.t)}</a>`).join(' · ')}</p>` : ''; };
const delBtn = id => id && canEdit ? `<button type="button" class="del" data-del="${E(id)}">מחיקה</button>` : '';
const photos = L => `<div class="gal">${L.filter(f => /^[\w-]+$/.test(f.asset)).map(f => `<figure><img loading="lazy" src="/_blob/${f.asset}" alt="${E(f.caption || 'תמונה')}"><figcaption>${E(f.caption)} ${delBtn(f.id)}</figcaption></figure>`).join('')}</div>`;
const linkLi = l => safe(l[1]) ? `<li><a href="${E(l[1])}" target="_blank" rel="noopener">${E(l[0])}</a> <span class="tag un">${E(l[2])}</span></li>` : '';
const hits = s => { const w = s.trim().replace(/["״'׳]/g, '').split(/\s+/).filter(Boolean); return all().map(p => [p, [title(p), p.role, p.place, ...[].concat(p.bio || []), ...stories().filter(x => x.p === p).flatMap(x => [x.t, x.x])].join(' ').replace(/["״'׳]/g, '')]).filter(([, t]) => w.every(x => t.includes(x))).sort((a, b) => w.every(x => title(b[0]).includes(x)) - w.every(x => title(a[0]).includes(x))).map(x => x[0]); };
const outside = s => [['הספרייה הלאומית', 'nli.org.il'], ['ויקיפדיה', 'he.wikipedia.org'], ['המכלול', 'hamichlol.org.il'], ['HebrewBooks', 'hebrewbooks.org'], ['Geni', 'geni.com'], ['MyHeritage', 'myheritage.co.il'], ['JewishGen', 'jewishgen.org'], ['BillionGraves, מצבות', 'billiongraves.com']].map(([n, d]) => `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent('site:' + d + ' ' + s)}">${n}</a>`).join('');
const openS = new Set();
// ממצאים: מסמכים, בירורים, סיפורים שיש להם מקור, וקישורים. מסמך שמספר את אותו סיפור מחליף אותו כאן
const KINDS = ['שטרות ומכתבים', 'מצבות', 'פנקסים ומפקדים', 'עדויות מספרים', 'בירורים', 'ספרים ואתרים'], KIND = { s7: KINDS[1], s19: KINDS[1], s20: KINDS[2] };
const F0 = { q: '', p: '', b: '', k: '' }, flat = s => String(s ?? '').replace(/["״'׳״]/g, ''), book = (u, t) => BOOKS[u] || t;
const findings = () => {
  const docs = items.filter(i => i.type === 'doc'), used = new Set(docs.map(d => d.of)), B = L => [...new Set(L.filter(Boolean))], W = L => [...new Set(L)].filter(get), ls = i => (i.links || []).map(l => book(l.u, l.t));
  return [
    ...docs.map(i => ({ i, kind: i.kind, who: W([i.person, ...(i.people || [])]), books: B([book(i.url, i.book), ...ls(i)]), n: 0 })),
    ...items.filter(i => i.type === 'finding').map(i => ({ i, kind: 'בירורים', who: W([i.person, ...(i.people || [])]), books: B(ls(i)), n: 1 })),
    ...items.filter(i => i.type === 'story' && safe(i.url) && !used.has(i.id)).map(i => ({ i, kind: KIND[i.id] || KINDS[3], who: W([i.person]), books: B([book(i.url, i.by)]), n: 2 })),
    ...items.filter(i => i.type === 'link' && safe(i.url)).map(i => ({ i, kind: KINDS[5], who: W([i.person]), books: B([book(i.url, i.title)]), n: 3 })),
  ].sort((a, b) => a.n - b.n || (a.n === 1 ? (a.i.order || 99) - (b.i.order || 99) : (b.i.at || 0) - (a.i.at || 0)));
};
const found = x => (!F0.p || x.who.includes(F0.p)) && (!F0.b || x.books.includes(F0.b)) && (!F0.k || x.kind === F0.k) && flat(F0.q).split(/\s+/).filter(Boolean).every(w => flat([x.i.title, x.i.text, x.i.full, x.i.by, x.i.date, ...x.books, ...x.who.map(p => title(get(p)))].join(' ')).includes(w));
const JUDGE = /מסתבר|כנראה|ייתכן/, JNOTE = 'במקום שכתוב כאן ״מסתבר״, ״כנראה״ או ״ייתכן״, זה שיקול דעת ולא ממצא שכתוב במקור.';
const findCard = (x, way) => {
  const i = x.i, u = [...(safe(i.url) ? [[i.type === 'doc' ? i.book : i.type === 'link' ? 'פתיחת המקור' : book(i.url, 'למקור'), i.url]] : []), ...(i.links || []).map(l => [l.t, l.u])];
  return `<article class="item find"><h3>${E(i.title)}</h3><div class="meta"><span class="tag">${E(x.kind)}</span>${i.level ? `<span class="tag ${i.level === 'כתוב במקור' ? '' : 'un'}">${E(i.level)}</span>` : ''}${i.date ? `<small>${E(i.date)}</small>` : ''}</div>${i.text ? `<p class="ans">${E(i.text)}</p>` : ''}${JUDGE.test(i.title + ' ' + (i.text || '')) ? `<p class="soft">${JNOTE}</p>` : ''}${scans({ imgs: i.imgs })}${way ? how(HOW[i.id]) : ''}${i.full ? `<details class="full"><summary>הנוסח המלא</summary><p class="ans">${E(i.full)}</p></details>` : ''}${u.length ? '<p class="srcs">מקור: ' : ''}${u.map(([t, h]) => safe(h) ? `<a href="${E(h)}" target="_blank" rel="noopener">${E(t)}</a>` : '').join(' · ')}${u.length ? '</p>' : ''}<div class="meta">${x.who.map(p => `<button type="button" class="del" data-p="${E(p)}">${E(title(get(p)))}</button>`).join('')}<button type="button" class="del" data-sug="${E(i.id)}">הצעת תיקון</button>${delBtn(i.id)}</div></article>`;
};
const results = R => `<p class="soft" role="status">${R.length === 1 ? 'ממצא אחד' : R.length + ' ממצאים'}${Object.values(F0).some(Boolean) ? ' <button type="button" class="del" data-clear>ניקוי הסינון</button>' : ''}</p>` + (R.map(x => `<details class="full"><summary><span>${E(x.i.title)}${x.i.level && x.i.level !== 'כתוב במקור' ? ` <small>${E(x.i.level)}</small>` : ''}</span></summary>${findCard(x)}</details>`).join('') || (ready ? '<p class="soft">אין ממצאים לחיפוש הזה.</p>' : ''));
const refind = () => { $('#fr').innerHTML = results(findings().filter(found)); };
const era = () => `<section class="band dark"><h2>אנשי ירושלים של פעם</h2><p class="soft" style="margin:10px 0 24px;max-width:62ch">אנשים שחיו בארץ באותם ימים. אלה לא בני המשפחה. רוב הצילומים הם מהפרסומים של פנחס גרייבסקי, שהוציא גם את החוברת על רבי אברהם יעקב.</p><div class="era">${ERA.map(([f, n, t, w]) => `<figure class="${w ? 'w' : ''}"><img class="old" loading="lazy" src="img/${f}.jpg" alt="${E(n)}"><figcaption><b>${E(n)}</b><small>${E(t)}</small></figcaption></figure>`).join('')}</div></section>`;
// כל הקישורים שבאתר, פעם אחת כל כתובת, לפי האתר שבו הם נמצאים
const SITES = [[/cohen-family\//, 'הספרים והקבצים של המשפחה'], [/hebrewbooks\.org/, 'HebrewBooks: ספרים סרוקים'], [/benyehuda\.org/, 'פרויקט בן יהודה'], [/archive\.org/, 'Internet Archive'], [/books\.google/, 'Google Books'], [/geni\.com/, 'Geni: אילנות יוחסין'], [/cityofdavid|google\.com\/maps|billiongraves|gravez|litvaksig|jewishgen|jgarchive|montefiore/i, 'קברים, מפקדים ומאגרי יוחסין'], [/chabadlibrary\.org/, 'ספריית חב״ד'], [/tidhar/, 'אנציקלופדיה תדהר'], [/wikipedia|wikisource|wikimedia/, 'ויקיפדיה וויקיטקסט'], [/loc\.gov/, 'ספריית הקונגרס']];
const allLinks = () => {
  const M = new Map(), add = (t, u, w) => { if (!safe(u)) return; const k = u.replace(/\/$/, ''), o = M.get(k) || { t, u, w: new Set() }; if (w && get(w)) o.w.add(w); M.set(k, o); };
  add('הספרים ״כהן שלו היה״ ו״שבט יהודה״', 'https://1800israel-bot.github.io/cohen-family/books/', 'gra1');
  all().forEach(p => (p.links || []).forEach(l => Array.isArray(l) ? add(l[0], l[1], p.id) : add(l.t, l.u, p.id)));
  items.forEach(i => { (i.links || []).forEach(l => add(l.t, l.u, i.person)); add(i.type === 'link' ? i.title : BOOKS[i.url] || (i.type === 'doc' && i.book) || i.title, i.url, i.person); });
  const G = new Map([...SITES.map(s => [s[1], []]), ['אתרים נוספים', []]]);
  M.forEach(o => G.get((SITES.find(s => s[0].test(o.u)) || [0, 'אתרים נוספים'])[1]).push(o));
  return [...G].filter(g => g[1].length);
};
const V = {
  links() {
    const G = allLinks(), n = G.reduce((a, g) => a + g[1].length, 0);
    return `<section class="band"><h2>קישורים</h2><p style="margin:12px 0 18px;max-width:62ch">כל הספרים והאתרים שהמחקר נשען עליהם, במקום אחד. לחיצה על שם פותחת את הדף שלו. ${n} קישורים.</p>${G.map(([t, L], i) => `<details class="full" ${i ? '' : 'open'}><summary>${E(t)} <small>${L.length}</small></summary><ul class="pl">${L.map(o => `<li><a href="${E(o.u)}" target="_blank" rel="noopener">${E(o.t)}</a> ${[...o.w].map(p => `<button type="button" class="del" data-p="${E(p)}">${E(title(get(p)))}</button>`).join('')}</li>`).join('')}</ul></details>`).join('')}</section>`;
  },
  home() {
    const L = house === 'fam' ? fam : HIST.filter(p => p.house === house), h = HOUSES.find(x => x.id === house);
    return `<section class="hero"><img class="old main" src="img/walk.jpg" alt="צילום ישן: שני יהודים בסמטה בירושלים"><img class="old two" src="img/street.jpg" alt=""><img class="old three" src="img/arch3.jpg" alt=""><div class="heroText"><h1>שושלת משפחת כהן</h1><p>האילן, התמונות והסיפורים של הבית שלנו.</p></div></section>
    <section class="band"><div class="row between"><h2>${house === 'fam' ? 'האילן שלנו' : E(h.name)}</h2>${searchBox()}</div>
    <div class="row">${house === 'fam' ? addBtn('person', 'הוספת אדם') : ''}</div>
    ${house === 'fam' ? status() + (fam.length ? '<p class="key">כל מסגרת היא זוג אחד. הקו יורד מההורים אל הילד שלהם. <span class="dash"></span> קו מקווקו: לפי המסורת במשפחה, בלי מסמך. לחיצה על שם פותחת את כל מה שידוע.</p>' + tree(fam.filter(inMain)) + '' + (fam.some(p => p.loose) ? `<p class="soft" style="margin:22px 0 10px">קשורים למשפחה, והמקום המדויק באילן להשלמה:</p><div class="row loose">${fam.filter(p => p.loose).map(p => `<div class="box">${leaf(p, childOf(p))}</div>`).join('')}</div>` : '') : ready && !db && !fam.length ? '' : `<p class="note">${ready ? 'האילן עוד ריק. התחילו מהוספת אדם.' : 'טוען את האילן…'}</p>`) : `<p class="soft" style="margin-top:14px">${E(h.sub)}. משפחה היסטורית מהמסמך. טרם נמצא קשר מתועד אל המשפחה שלנו.</p>${tree(L)}`}</section>
    ${era()}
    <section class="band cloth"><img class="old" src="img/kotel.jpg" alt=""><div class="st"><div><h2>מרומשישוק לירושלים</h2><p style="margin-top:14px">חמש תחנות במסע המשפחה, כמו שסיפר מוטקה, הרב מרדכי כהן, בנו של סבא יוסי.</p><a class="btn pri" href="#tour">יוצאים למסע</a></div><div><h2>הממצאים</h2><p style="margin-top:14px">מצבות, מפקדים, שטרות וספרים שבהם המשפחה כתובה.</p><a class="btn" href="#finds">לממצאים</a></div></div></section>`;
  },
  mendel() {
    const L = fam.filter(inMendel);
    return `<section class="band"><div class="row between"><h2>משפחת מנדל</h2><a class="btn" href="#home">חזרה לאילן כהן</a></div><p>האילן של סבתא שרה (בבי), אשתו של סבא יוסף בנימין. כאן נוסיף את ההורים, האחים והדורות שלפניה.</p>${status()}
    <div class="row">${canEdit ? `<button type="button" class="pri" data-add="person" data-tree="mendel" data-of="gm">הוספת אבא או אמא של סבתא</button><button type="button" data-add="person" data-tree="mendel">הוספת אדם אחר</button>` : ''}</div>${L.length ? tree(L) : ''}</section>`;
  },
  people() {
    const L = filter === 'fam' ? fam : filter === 'hist' ? HIST : all();
    return `<section class="band"><div class="row between"><h2>דמויות</h2>${searchBox()}</div><div class="row tabs" style="margin-bottom:22px">${addBtn('person', 'הוספת אדם')}</div>${status()}${(([a, b]) => `<h3 class="gT">השושלת הראשית, מאב לבן</h3><div class="grid">${a.map(p => card(p)).join('')}</div>${b.length ? `<h3 class="gT small">אחים, ענפים וקרובים</h3><div class="grid mini">${b.map(p => card(p)).join('')}</div>` : ''}`)(split(L))}</section>`;
  },
  stories() {
    const ph = items.filter(i => i.type === 'photo'), by = split(all()).flatMap((g, n) => g.map(p => [p, n])).map(([p, n]) => [p, stories().filter(s => s.p === p), n]).filter(r => r[1].length);
    return `<section class="band"><div class="row between"><h2>סיפורים לפי דמות</h2><div class="row">${addBtn('story', 'הוספת סיפור')}${addBtn('photo', 'הוספת תמונה')}</div></div>${status()}
    ${by.map(([p, S, n], i) => `${n && !by[i - 1]?.[2] ? '<h3 class="gT small">אחים, ענפים וקרובים</h3>' : ''}<details class="who ${n ? 'mini' : ''}" data-who="${E(p.id)}" ${openS.has(p.id) ? 'open' : ''}><summary><span class="pic">${pic(p)}</span><span><b>${E(title(p))}</b><small>${S.length === 1 ? 'סיפור אחד' : S.length + ' סיפורים'}</small></span></summary><div class="cols">${S.map(s => storyHTML(s, 0)).join('')}</div><button type="button" data-p="${E(p.id)}">לדף המלא</button></details>`).join('') || '<p class="soft">עוד אין סיפורים.</p>'}</section><section class="band dark"><h2 style="margin-bottom:18px">אלבום</h2>${ph.length ? photos(ph) : '<p class="soft">עוד אין תמונות. מי שקיבל הרשאה יכול להעלות כאן צילומים, תעודות ומצבות.</p>'}</section>`;
  },
  tour() {
    const t = TOUR[stop];
    return `<figure class="hero low"><img class="old main" src="img/${t[5]}.jpg" alt="${E(t[6])}"><figcaption>${E(t[6])}</figcaption></figure><section class="band"><div class="stops">${TOUR.map((x, i) => `<button type="button" data-stop="${i}" ${i === stop ? 'aria-current="step"' : ''}>${x[0]}</button>`).join('')}</div><div class="st"><div><div class="year">${t[1]}</div><h2 style="margin:4px 0 14px">${t[0]}</h2><p>${t[2]}</p><div class="row"><button type="button" class="pri" data-stop="${stop + 1}" ${stop === TOUR.length - 1 ? 'disabled' : ''}>לתחנה הבאה</button><button type="button" data-stop="${stop - 1}" ${stop ? '' : 'disabled'}>הקודמת</button><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t[4])}">פתיחה במפה</a></div></div><div>${t[3].some(get) ? `<h3 style="margin-bottom:12px">מי היה כאן</h3><div class="grid">${t[3].map(get).filter(Boolean).map(p => card(p)).join('')}</div>` : ''}</div></div></section>`;
  },
  search() {
    const s = q.trim(), h = s ? hits(s) : [], priv = fam.some(p => p.name && s && (p.name.includes(s) || s.includes(p.name)));
    return `<section class="band"><h2 style="margin-bottom:18px">חיפוש וחקר דמות</h2>${searchBox()}
    ${s ? `<h3 style="margin:28px 0 14px">באתר: ${h.length || 'אין תוצאות'}</h3><div class="grid">${h.map(p => card(p)).join('')}</div>` : '<p class="soft" style="margin-top:14px">אפשר לחפש שם, מקום או מילה מתוך סיפור.</p>'}</section>
    ${s ? `<section class="band dark"><h3 style="margin-bottom:12px">במאגרים אחרים</h3><div class="row">${outside(s)}</div>
    ${sample && web ? `<h3 style="margin:30px 0 8px">חקירה ברשת עם קלוד</h3>${priv ? '<p class="note">השם הזה שייך למשפחה. חיפוש שולח אותו למנועי חיפוש. עדיף לא לחפש כך אנשים חיים.</p>' : ''}<button type="button" class="pri" data-ai ${busy ? 'disabled' : ''}>${busy ? 'מחפש במקורות…' : 'לחקור את ' + E(s)}</button>` : ready ? '<p class="soft" style="margin-top:18px">חקירה אוטומטית ברשת זמינה למי שמחובר עם חשבון קלוד שתומך בחיפוש.</p>' : ''}
    ${answer && answer.q === s ? `<div class="note" style="margin-top:18px"><p class="ans">${E(answer.text)}</p>${answer.sources.length ? `<ul class="pl">${answer.sources.map(l => linkLi([l.title || l.url, l.url, 'מקור'])).join('')}</ul>` : ''}<p class="soft">תשובה אוטומטית. לבדוק במקור לפני שמכניסים לאילן.</p>${answer.ok ? addBtn('finding', 'שמירה כממצא לבדיקה') : ''}</div>` : ''}</section>` : ''}`;
  },
  way() {
    const L = findings(), by = new Map(L.map(x => [x.i.id, x])), ST = new Map(items.filter(i => i.type === 'story').map(i => [i.id, i])), pics = new Set(items.flatMap(i => (i.imgs || []).map(x => x.f))).size;
    const row = id => { const x = by.get(id) || (ST.has(id) ? { i: ST.get(id), kind: 'סיפור', who: [ST.get(id).person].filter(get), books: [] } : null); if (!x) return ''; const f = (x.i.imgs || [])[0]?.f;
      return `<details class="full"><summary>${f && /^q-[\w-]+$/.test(f) ? `<img loading="lazy" src="img/${f}.png" alt="">` : ''}<span>${E(x.i.title)}${x.i.level ? ` <small>${E(x.i.level)}</small>` : ''}</span></summary>${findCard(x, 1)}</details>`; };
    return `<section class="band"><h2>הדרך</h2><p style="margin:12px 0 8px;max-width:62ch">כאן רואים איך הגענו לכל דבר: מאיפה התחלנו, מה פתחנו, מה מצאנו, ואיפה נתקענו. לחיצה על ממצא פותחת את הצילום, את הקישור ואת ההסבר.</p>${status()}${L.length ? `<p class="soft">${L.length} ממצאים, ${pics} צילומים של מקורות.</p>` : ''}
    <ol class="way">${WAY.map(w => `<li><h3>${E(w.t)}</h3><p>${E(w.x)}</p>${w.f.map(row).join('')}</li>`).join('')}</ol></section>
    <section class="band cloth"><h2>מה בדקנו וירד</h2><ul class="pl">${DEAD.map(([t, x, f]) => `<li><b>${E(t)}.</b> ${E(x)}${f.map(row).join('')}</li>`).join('')}</ul></section>
    <section class="band"><h2>מה עוד פתוח</h2><ul class="pl">${LEFT.map(([t, x]) => `<li><b>${E(t)}.</b> ${E(x)}</li>`).join('')}</ul><h3 style="margin:30px 0 10px">מה לא הצלחנו לפתוח</h3><ul class="pl">${SHUT.map(([t, x]) => `<li><b>${E(t)}:</b> ${E(x)}</li>`).join('')}</ul></section>`;
  },
  finds() {
    const L = findings(), by = new Map(L.map(x => [x.i.id, x])), head = `<section class="band"><h2>ממצאים</h2>`;
    if (!allF && !Object.values(F0).some(Boolean)) return `${head}<p style="margin:12px 0 0;max-width:62ch">הדברים החשובים שמצאנו על המשפחה, עם המקור לכל אחד.</p>${status()}
    ${KEY.map(([t, R]) => `<h3 class="kt">${E(t)}</h3><div class="ks ${/הנשים/.test(t) ? 'mini' : ''}">${R.map(([id, n, x]) => { const f = by.get(id); if (!f) return ''; return `<article class="k"><h4>${E(n)}</h4><p>${E(x)}</p>${f.i.level && f.i.level !== 'כתוב במקור' ? `<small>${E(f.i.level)}</small>` : ''}<details class="full"><summary>הצילום והמקור</summary>${findCard(f)}</details></article>`; }).join('')}</div>`).join('')}
    <h3 class="kt">מה עוד פתוח</h3><ul class="pl">${OPEN.map(x => `<li>${E(x)}</li>`).join('')}</ul>
    <div class="row" style="margin-top:30px"><button type="button" class="pri" data-all="1">כל ${L.length} הממצאים, עם חיפוש</button><a class="btn" href="#way">איך הגענו לזה</a></div></section>`;
    const ps = all().filter(p => L.some(x => x.who.includes(p.id))), bs = [...new Set(L.flatMap(x => x.books))].sort((a, b) => a.localeCompare(b, 'he')), ks = KINDS.filter(k => L.some(x => x.kind === k)), R = L.filter(found);
    const sel = (id, t, first, O) => `<label>${t}<select id="${id}" data-f="${id.slice(2)}"><option value="">${first}</option>${O.map(([v, n]) => `<option value="${E(v)}" ${F0[id.slice(2)] === v ? 'selected' : ''}>${E(n)}</option>`).join('')}</select></label>`;
    return `${head}<div class="row" style="margin:14px 0 20px"><button type="button" data-all="">חזרה לממצאים החשובים</button>${addBtn('link', 'הוספת קישור')}</div>${status()}
    <div class="filt"><label>חיפוש<input id="f-q" data-f="q" type="search" value="${E(F0.q)}" placeholder="שם, מקום או מילה"></label>${sel('f-p', 'דמות', 'כל הדמויות', ps.map(p => [p.id, title(p)]))}${sel('f-b', 'ספר או אתר', 'כל המקורות', bs.map(b => [b, b]))}${sel('f-k', 'סוג', 'כל הסוגים', ks.map(k => [k, k]))}</div>
    <div id="fr">${results(R)}</div></section>`;
  },
  listen() {
    return `<section class="band"><h2>להאזנה</h2><p style="margin:12px 0 0;max-width:62ch">מוטקה, הרב מרדכי כהן, בנו של סבא יוסי, מספר בקולו על המשפחה, פרק אחרי פרק. לחיצה על שורה ברשימה קופצת לאותו מקום בהקלטה.</p>
    ${EPIS.map((e, i) => `<article class="ep"><h3>${E(e.t)}</h3><p class="soft">${E(e.by)}, ${E(e.d)}</p><p>${E(e.x)}</p><audio controls preload="none" src="audio/${e.f}.mp3" aria-label="${E(e.t)}"></audio><ol>${e.m.map(([s, n]) => `<li><button type="button" data-ep="${i}" data-sec="${s}"><span>${mmss(s)}</span>${E(n)}</button></li>`).join('')}</ol>${e.n ? `<p class="note">${E(e.n)}</p>` : ''}</article>`).join('')}</section>`;
  },
  sources() {
    return `<section class="band"><h2 style="margin-bottom:12px">הצילומים הישנים באתר</h2><p>צילומים אמיתיים מאוסף ספריית הקונגרס. הם מראים את המקום והתקופה, ולא את בני המשפחה.</p><ul class="pl cols">${SHOTS.map(x => `<li><a href="${x[2]}" target="_blank" rel="noopener">${E(x[1])}</a></li>`).join('')}</ul></section>`;
  },
};
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const view = () => { const h = location.hash.slice(1); return V[h] ? h : 'home'; };
let last = '';
function render() {
  const v = view(), a = ['q', 'f-q'].includes(document.activeElement?.id) ? document.activeElement : null, aid = a?.id, typed = a?.value, pos = a?.selectionStart, sc = $('.tree')?.scrollLeft;
  $('#nav').innerHTML = NAV.map(([k, n]) => `<a href="#${k}" ${k === v || (v === 'way' && k === 'finds') ? 'aria-current="page"' : ''}>${n}</a>`).join('') + `<a href="https://1800israel-bot.github.io/cohen-family/books/">הספרים</a>`;
  if (v === 'listen' && $('.ep')) return; // לא לעצור הקלטה שמתנגנת כשהנתונים מתעדכנים
  $('#main').innerHTML = V[v](); wires();
  const n = aid && document.getElementById(aid); if (n) { n.value = typed; n.focus(); n.setSelectionRange(pos, pos); }
  const T = $('.tree'); if (T) { const k = v + house + fam.length; if (k === last && sc != null) T.scrollLeft = sc; else { const c = T.querySelector('[data-p]')?.getBoundingClientRect(), t = T.getBoundingClientRect(); if (c) T.scrollLeft += c.left + c.width / 2 - t.left - t.width / 2; } last = k; }
}
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); };
const X = '<button type="button" class="x" data-close aria-label="סגירה">✕</button>';
function openPerson(id) {
  const p = get(id); if (!p) return; person = id; form = null;
  const hist = id.startsWith('h-'), L = hist ? HIST : fam, rel = relations(p, L), gr = graves(id), row = (k, v) => `<div><dt>${k}</dt><dd class="${v ? '' : 'none'}">${v || 'עוד לא ידוע'}</dd></div>`, w = p.g === 'f';
  const links = [...(p.links || []).map(l => Array.isArray(l) ? l : [l.t, l.u, 'אתר']), ...of(id, 'link').map(i => [i.title, i.url, i.kind])], st = stories().filter(s => s.p === p), ph = of(id, 'photo').filter(x => x.kind !== 'grave');
  $('#dlg').innerHTML = `${X}<div class="pd"><div><div class="big pic">${pic(p)}</div>${photo(p) ? '' : `<p class="soft" style="margin-top:8px;text-align:center">עוד אין תמונה. ברקע: ירושלים של פעם</p>`}</div><div><h2 id="dlgT">${E(title(p))}</h2><p class="soft" style="margin-top:8px">${E([p.name && p.role, p.place].filter(Boolean).join(' · '))}</p>${bless(p) ? `<p class="bless">${bless(p)}</p>` : ''}${hist ? `<span class="tag ${ST[p.s][1]}">${ST[p.s][0]}</span>` : ''}
  ${p.bridge ? '' : `<dl class="facts">${row(w ? 'נולדה' : 'נולד', E(p.birth))}${p.living ? '' : row(w ? 'נפטרה' : 'נפטר', E(p.death)) + row('מקום הקבר', p.grave ? E(p.grave) + ` <a target="_blank" rel="noopener" href="${E(GPS[id] ? 'https://www.google.com/maps/search/?api=1&query=' + GPS[id] : safe(/grave-card/.test(p.graveMap) ? '' : p.graveMap) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.grave))}">${GPS[id] ? 'ניווט לקבר' : 'במפה'}</a>${/grave-card/.test(p.graveMap) ? ` · <a target="_blank" rel="noopener" href="${E(safe(p.graveMap))}">כרטיס הקבר</a>` : ''}` : '')}</dl>`}
  <div style="margin-top:14px">${[].concat(p.bio || []).map(b => `<p style="white-space:pre-wrap">${E(b)}</p>`).join('')}</div>
  ${rel.length ? `<section><h3>קשרים</h3><div class="rels">${rel.map(([o, k]) => `<button type="button" data-p="${E(o.id)}"><span class="pic">${pic(o)}</span><span><small>${k}</small><b>${E(title(o))}</b></span></button>`).join('')}</div></section>` : ''}${id === 'gm' ? '<p style="margin-top:14px"><a class="btn pri" href="#mendel">לאילן של משפחת מנדל</a></p>' : ''}
  ${gr.length ? `<section><h3>תמונת הקבר</h3>${photos(gr)}</section>` : ''}
  ${STONE[id] ? `<section><h3>המצבה</h3>${scans({ imgs: [{ f: STONE[id][0], c: STONE[id][1] }] })}</section>` : ''}
  ${(n => n ? `<p style="margin-top:16px"><button type="button" class="pri" data-docs="${E(id)}">${n === 1 ? 'ממצא אחד: מסמכים ומקורות' : n + ' ממצאים: מסמכים ומקורות'}</button></p>` : '')(findings().filter(x => x.who.includes(id)).length)}
  ${st.length ? `<section><h3>סיפורים</h3>${st.map(s => storyHTML(s, 0)).join('')}</section>` : ''}${ph.length ? `<section><h3>תמונות</h3>${photos(ph)}</section>` : ''}
  ${links.length ? `<section><h3>ספרים ואתרים</h3><ul class="pl">${links.map(linkLi).join('')}</ul></section>` : ''}
  ${gaps(p).length ? `<details class="full"><summary>מה עוד לא ידוע</summary><ul class="pl" style="padding-bottom:12px">${gaps(p).map(g => `<li>${E(g)}</li>`).join('')}</ul></details>` : ''}
  <section class="row"><button type="button" data-sug="${E(id)}">הצעת תיקון או תוספת</button>${addBtn('story', 'הוספת סיפור', id)}${addBtn('photo', 'הוספת תמונה', id)}${canAdd && !p.living && !p.bridge ? `<button type="button" data-add="photo" data-for="${E(id)}" data-grave>תמונת הקבר</button>` : ''}${addBtn('link', 'הוספת קישור', id)}${p.name && !p.living ? `<button type="button" data-look="${E(p.name)}">חיפוש מידע</button>` : ''}${!hist && canEdit ? `<button type="button" data-add="person" data-edit="${E(id)}">עריכה</button><button type="button" data-add="person" data-child="${E(id)}">הוספת ילד או ילדה</button>${p.bridge || (get(p.father) && get(p.mother)) ? '' : `<button type="button" data-add="person" data-of="${E(id)}">הוספת אבא או אמא</button>`}` : ''}</section></div></div>`;
  if (!$('#dlg').open) $('#dlg').showModal(); $('#dlg').scrollTop = 0;
}
const opt = (L, v, none) => (none ? `<option value="">${none}</option>` : '') + L.map(p => `<option value="${E(p.id)}" ${p.id === v ? 'selected' : ''}>${E(title(p))}</option>`).join('');
const F = (n, l, v = '', x = '') => `<label>${l}<input id="f-${n}" name="${n}" value="${E(v)}" ${x}></label>`;
function openForm(k, o = {}, vals) {
  form = { k, o }; person = null; const by = (() => { try { return localStorage.by || ''; } catch { return ''; } })();
  const who = `<label>על מי<select id="f-person" name="person" required>${opt(all(), o.id, 'בחירה')}</select></label>`;
  let h = '', T = { person: 'הוספת אדם', story: 'סיפור חדש', photo: 'תמונה חדשה', link: 'ספר או אתר' }[k];
  if (k === 'person') {
    const p = get(o.edit) || {}, c = get(o.child); if (p.bridge) T = 'מילוי דור חסר'; else if (o.edit) T = 'עריכת ' + title(p); else if (get(o.of)) T = 'הורה של ' + title(get(o.of)); const g0 = p.g || (get(get(o.of)?.father) ? 'f' : 'm'); const L = fam.filter(x => x.id !== o.edit);
    const fa = p.father ?? (c && c.g !== 'f' ? c.id : c ? spouses(c, fam)[0]?.id : ''), mo = p.mother ?? (c && c.g === 'f' ? c.id : c ? spouses(c, fam)[0]?.id : '');
    h = `<div class="two">${F('name', 'שם מלא', p.name)}${F('role', 'קרבה, למשל סבא', p.role)}</div><div class="two"><label>מין<select id="f-g" name="g"><option value="m" ${g0 !== 'f' ? 'selected' : ''}>גבר</option><option value="f" ${g0 === 'f' ? 'selected' : ''}>אישה</option></select></label></div>
    <div class="two"><label>אבא<select id="f-father" name="father">${opt(L.filter(x => x.g !== 'f'), fa, 'לא ידוע')}</select></label><label>אמא<select id="f-mother" name="mother">${opt(L.filter(x => x.g !== 'm'), mo, 'לא ידוע')}</select></label><label>בן או בת זוג<select id="f-spouse" name="spouse">${opt(L, (p.spouses || [])[0] || (get(o.of) && (get(o.of).father || get(o.of).mother)), 'אין')}</select></label></div>
    <div class="two">${F('birth', 'לידה', p.birth)}${F('death', 'פטירה', p.death)}${F('place', 'מקום', p.place)}</div><div class="two">${F('grave', 'מקום הקבר, חלקה ושורה', p.grave)}${F('graveMap', 'קישור למיקום הקבר במפה', p.graveMap, 'type="url" placeholder="https://" dir="ltr"')}</div><label class="chk"><input type="checkbox" id="f-living" name="living" ${p.living ? 'checked' : ''}>בחיים</label><label>קורות חיים<textarea id="f-bio" name="bio">${E([].concat(p.bio || []).join('\n'))}</textarea></label>`;
  }
  if (k === 'story') h = who + F('title', 'כותרת', '', 'required') + '<label>הסיפור<textarea id="f-text" name="text" required style="min-height:220px"></textarea></label>' + F('by', 'מי מספר', by);
  if (k === 'photo') h = who + '<label>קובץ תמונה<input type="file" id="f-file" name="file" accept="image/*" required></label><label>סוג<select id="f-kind" name="kind"><option value="">תמונה של האדם או המשפחה</option><option value="grave" ' + (o.grave ? 'selected' : '') + '>תמונת הקבר</option></select></label>' + F('caption', 'מה רואים, מתי ואיפה') + F('by', 'מי הוסיף', by);
  if (k === 'link') h = who + F('title', 'שם הספר או האתר', '', 'required') + F('url', 'כתובת', '', 'type="url" required placeholder="https://" dir="ltr"') + '<label>סוג<select id="f-kind" name="kind"><option>ספר</option><option>אתר</option><option>מסמך</option></select></label>';
  $('#dlg').innerHTML = `${X}<form id="ff"><h2 id="dlgT">${E(T)}</h2>${h}<div class="row"><button class="pri">שמירה</button>${o.edit ? `<button type="button" data-delp="${E(o.edit)}">הסרה מהאילן</button>` : ''}</div><p id="ferr" role="alert"></p></form>`;
  if (vals) for (const [n, v] of Object.entries(vals)) { const e = $('#f-' + n); if (e && e.type !== 'file') e.type === 'checkbox' ? e.checked = v : e.value = v; }
  if (!$('#dlg').open) $('#dlg').showModal();
}
// הצעות תיקון: האתר הציבורי בלי שרת, לכן ההצעה נשלחת כהודעת וואטסאפ למספר הזה
const SUG_TO = '972544834472';
const KINDS_S = ['תיקון טעות', 'תוספת מידע', 'עדכון', 'תמונה או מסמך', 'בקשה למחיקה'];
function openSug(about = '', ref = '') {
  form = { sug: 1 }; person = null; let by = ''; try { by = localStorage.by || ''; } catch {}
  $('#dlg').innerHTML = `${X}<form id="sugf" data-ref="${E(ref)}"><h2 id="dlgT">הצעת תיקון או תוספת</h2><p class="soft">ראיתם טעות? יש לכם מידע, סיפור או תמונה? כתבו כאן. ההצעה תיפתח כהודעת וואטסאפ מוכנה${SUG_TO ? '' : ', ואתם שולחים אותה למי שהעביר לכם את האתר'}. האתר מתעדכן אחרי בדיקה.</p>
  <div class="two"><label>סוג ההצעה<select id="f-kind" name="kind">${KINDS_S.map(k => `<option>${k}</option>`).join('')}</select></label>${F('about', 'על מי או על מה', about, 'required')}</div>
  <label>מה לשנות או להוסיף<textarea id="f-text" name="text" required style="min-height:150px"></textarea></label>${F('src', 'מאיפה ידוע (לא חובה)')}${F('by', 'השם שלכם', by, 'required autocomplete="name"')}
  <p class="soft">תמונה או מסמך: צרפו בוואטסאפ, אחרי ההודעה.</p><div class="row"><button class="pri">שליחה בוואטסאפ</button><button type="button" data-sugcopy>העתקת ההודעה</button></div><p id="ferr" role="alert"></p></form>`;
  if (!$('#dlg').open) $('#dlg').showModal(); $('#dlg').scrollTop = 0; (about ? $('#f-text') : $('#f-about')).focus();
}
const sugText = f => { const d = Object.fromEntries(new FormData(f)); try { localStorage.by = d.by; } catch {} return [`*הצעה לאתר שושלת כהן: ${d.kind}*`, `על: ${d.about.trim()}`, d.text.trim(), d.src.trim() && `מקור: ${d.src.trim()}`, `מאת: ${d.by.trim()}`, f.dataset.ref && `(${f.dataset.ref})`].filter(Boolean).join('\n\n'); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
async function shrink(f) {
  const i = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw Error('הדפדפן לא קורא את סוג התמונה הזה. נסו JPG או PNG.'); });
  const k = Math.min(1, 1800 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return new Promise((r, j) => c.toBlob(b => b ? r(b) : j(Error('לא הצלחתי לעבד את התמונה')), 'image/jpeg', .86));
}
const loops = (id, par) => { const s = [par], seen = new Set(); while (s.length) { const x = s.pop(); if (!x || seen.has(x)) continue; if (x === id) return true; seen.add(x); const p = get(x); if (p) s.push(p.father, p.mother); } return false; };
async function save(e) {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), b = f.querySelector('.pri'), { k, o } = form; b.disabled = true; b.textContent = 'שומר…'; $('#ferr').textContent = '';
  try {
    if (d.by) try { localStorage.by = d.by; } catch {}
    let show = d.person;
    if (k === 'person') {
      if (!d.name && !d.role) throw Error('צריך שם, או לפחות קרבה.');
      if (o.edit && (loops(o.edit, d.father) || loops(o.edit, d.mother))) throw Error('ההורה שנבחר הוא צאצא של האדם הזה.');
      const id = o.edit || 'p' + uid(), old = (o.edit && fam.find(p => p.id === id)) || {}, sp = (old.spouses || []).slice(1).filter(x => x !== d.spouse);
      const doc = { name: d.name.trim(), role: d.role.trim(), g: d.g, father: d.father, mother: d.mother, spouses: d.spouse ? [d.spouse, ...sp] : sp, birth: d.birth.trim(), death: d.death.trim(), place: d.place.trim(), grave: d.grave.trim(), graveMap: safe(d.graveMap.trim()), tree: old.tree || o.tree || (o.of === 'gm' ? 'mendel' : get(o.of || o.child)?.tree || ''), living: d.living ? true : old.living === true ? false : old.living ?? false, bio: d.bio.trim(), order: old.order || 0, open: old.open || [], ...(old.loose ? { loose: true } : {}), ...(old.bless ? { bless: old.bless } : {}), ...(old.links ? { links: old.links } : {}), ...(old.img ? { img: old.img } : {}) };
      await db.doc('people/' + id).set(doc);
      const drop = (old.spouses || [])[0]; if (drop && drop !== d.spouse) { const m = fam.find(p => p.id === drop); if (m?.spouses?.includes(id)) await db.doc('people/' + drop).update({ spouses: m.spouses.filter(x => x !== id) }); }
      const c = !o.edit && fam.find(p => p.id === o.of), slot = d.g === 'f' ? 'mother' : 'father'; if (c && !get(c[slot])) await db.doc('people/' + c.id).update({ [slot]: id });
      show = '';
    } else {
      const doc = { type: k, person: d.person, at: Date.now() };
      if (k === 'story') Object.assign(doc, { title: d.title, text: d.text, by: d.by });
      if (k === 'link') { if (!safe(d.url)) throw Error('הכתובת צריכה להתחיל ב־https'); Object.assign(doc, { title: d.title, url: d.url, kind: d.kind }); }
      if (k === 'photo') { if (!assets) throw Error('לחשבון הזה אין הרשאה להעלות תמונות. בקשו מבעל האתר הרשאת עורך.'); const a = await assets.upload(await shrink(d.file)); Object.assign(doc, { asset: a.id, kind: d.kind || '', caption: d.caption, by: d.by }); }
      await db.doc('items/i' + uid()).set(doc);
    }
    form = null; toast('נשמר'); show ? setTimeout(() => openPerson(show), 250) : $('#dlg').close();
  } catch (x) { b.disabled = false; b.textContent = 'שמירה'; $('#ferr').textContent = 'לא נשמר: ' + (x.message || 'נסו שוב'); }
}
async function research() {
  const s = q.trim(); busy = true; answer = null; render(); const c = new AbortController(), t = setTimeout(() => c.abort(), 180000);
  try {
    const p = HIST.find(x => x.name && x.name.includes(s)), r = await sample(`אתה חוקר גנאלוגיה יהודית. חפש ברשת מידע על: "${s}".${p ? ` ידוע: ${[].concat(p.bio).join(' ')} חסר: ${(p.open || []).join('; ')}.` : ''}
ענה בעברית, בטקסט פשוט בלי סימוני Markdown, עד 200 מילה: מי זה, תאריכים, הורים, בן או בת זוג, ילדים, מקום קבורה, ספרים. ליד כל פרט ציין באיזה מקור מצאת. אם יש כמה אנשים באותו שם, הפרד ביניהם. אל תנחש: מה שלא נמצא, כתוב "לא נמצא". סיים בשני צעדי חיפוש מומלצים.`, { webSearch: true, signal: c.signal });
    answer = { q: s, text: r.text, sources: (r.sources || []).filter(x => safe(x.url)).slice(0, 12), ok: 1 };
  } catch (x) { if (x.code === 'not_granted') web = false; answer = { q: s, sources: [], text: x.code === 'rate_limited' ? 'יותר מדי חיפושים כרגע. נסו שוב בעוד כמה דקות.' : 'החיפוש לא הצליח. אפשר להשתמש בקישורים למאגרים שלמעלה.' }; }
  clearTimeout(t); busy = false; render();
}
const sure = b => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = 'בטוח? לחיצה נוספת'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'מחיקה'; } }, 4000); return false; };
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (e.target === $('#dlg') && !form) return $('#dlg').close(); if (!b) return; const d = b.dataset;
  if ('close' in d) return $('#dlg').close();
  if ('sug' in d) { const p = get(d.sug), i = !p && items.find(x => x.id === d.sug); return openSug(p ? title(p) : i ? i.title : '', d.sug); }
  if ('sugcopy' in d) { const f = $('#sugf'); if (!f.reportValidity()) return; try { await navigator.clipboard.writeText(sugText(f)); toast('ההודעה הועתקה'); } catch { $('#ferr').innerHTML = `<span style="white-space:pre-wrap;user-select:all">${E(sugText(f))}</span>`; } return; }
  if (d.p) return openPerson(d.p);
  if (d.sec) { const A = document.querySelectorAll('.ep audio'), x = A[+d.ep], go = () => { x.currentTime = +d.sec; }; x.readyState ? go() : x.addEventListener('loadedmetadata', go, { once: true }); return void x.play().catch(() => {}); }
  if (d.house) { house = d.house; return render(); }
  if (d.filter) { filter = d.filter; return render(); }
  if (d.stop) { stop = Math.max(0, Math.min(TOUR.length - 1, +d.stop)); return render(); }
  if (d.look) { q = d.look; answer = null; $('#dlg').close(); if (view() === 'search') render(); else location.hash = 'search'; return scrollTo(0, 0); }
  if ('ai' in d) return research();
  if ('all' in d) { allF = !!d.all; F0.q = F0.p = F0.b = F0.k = ''; render(); return scrollTo(0, 0); }
  if ('clear' in d) { F0.q = F0.p = F0.b = F0.k = ''; allF = true; return render(); }
  if (d.docs) { allF = true; Object.assign(F0, { q: '', b: '', k: '', p: d.docs }); $('#dlg').close(); if (view() === 'finds') render(); else location.hash = 'finds'; return scrollTo(0, 0); }
  if (d.add === 'finding') { b.disabled = true; try { await db.doc('items/i' + uid()).set({ type: 'finding', person: '', title: answer.q, text: answer.text, links: answer.sources.map(s => ({ t: s.title || s.url, u: s.url })), at: Date.now() }); toast('נשמר בממצאים'); } catch { b.disabled = false; toast('לא נשמר. נסו שוב.'); } return; }
  if (d.add) return openForm(d.add, { id: d.for, edit: d.edit, child: d.child, of: d.of, tree: d.tree, grave: 'grave' in d });
  if (d.del || d.delp) { if (!sure(b)) return; try { await db.doc((d.del ? 'items/' + d.del : 'people/' + d.delp)).delete(); toast('נמחק'); $('#dlg').close(); } catch { toast('לא נמחק. נסו שוב.'); } }
});
document.addEventListener('submit', e => { if (e.target.id === 'sf') { e.preventDefault(); q = $('#q').value; answer = null; if (view() === 'search') render(); else location.hash = 'search'; } if (e.target.id === 'ff') save(e); if (e.target.id === 'sugf') { e.preventDefault(); const m = sugText(e.target); if (!window.open('https://wa.me/' + SUG_TO + '?text=' + encodeURIComponent(m), '_blank')) $('#ferr').textContent = 'וואטסאפ לא נפתח. אפשר ללחוץ על ״העתקת ההודעה״ ולשלוח לבד.'; } });
$('#dlg').addEventListener('close', () => { form = person = null; });
$('#dlg').addEventListener('cancel', e => { if (form && [...$('#ff').querySelectorAll('textarea,input')].some(i => i.value !== i.defaultValue && i.type !== 'checkbox') && !form.warn) { e.preventDefault(); form.warn = 1; $('#ferr').textContent = 'יש שינויים שלא נשמרו. לחיצה נוספת על Esc תסגור.'; } });
['input', 'change'].forEach(t => document.addEventListener(t, e => { const f = e.target.dataset?.f; if (f && $('#fr')) { F0[f] = e.target.value; allF = true; refind(); } }));
document.addEventListener('toggle', e => { const w = e.target.dataset?.who; if (w) openS[e.target.open ? 'add' : 'delete'](w); }, true);
document.addEventListener('play', e => document.querySelectorAll('audio').forEach(a => a !== e.target && a.pause()), true);
addEventListener('hashchange', () => { if ($('#dlg').open && !form) $('#dlg').close(); render(); scrollTo(0, 0); });
let W0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== W0) { W0 = innerWidth; clearTimeout(render.t); render.t = setTimeout(render, 150); } });
if (typeof SNAP !== 'undefined') { fam = [...SNAP.people].sort(ord); items = [...SNAP.items].sort((a, b) => (b.at || 0) - (a.at || 0)); }
document.fonts?.ready.then(wires);
const vals = () => form && $('#ff') ? Object.fromEntries([...$('#ff').elements].filter(x => x.name && x.type !== 'file').map(x => [x.name, x.type === 'checkbox' ? x.checked : x.value])) : null;
const start = d => { if (d && d.house) ({ q, answer } = d); if (d?.form) start.f = d; render(); if (d?.person) openPerson(d.person); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ house, stop, q, filter, answer, person, form: form && { k: form.k, o: form.o }, vals: vals() }));
hot?.ready ? hot.ready(start) : start(hot?.data);
const changed = () => { render(); if (person && !form && $('#dlg').open) { const y = $('#dlg').scrollTop; openPerson(person); $('#dlg').scrollTop = y; } if (start.f && canAdd && fam.length) { const f = start.f; start.f = null; openForm(f.form.k, f.form.o, f.vals); } };
(async () => {
  const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
  use('sample').then(async s => { sample = s; web = !!(s && (await s.limits().catch(() => ({}))).webSearch); if (view() === 'search') render(); });
  use('assets').then(a => { assets = a; });
  const [d, user] = await Promise.all([use('db'), use('user')]); db = d; ready = true;
  if (user) { canEdit = !!(await user.canEdit().catch(() => false)); const w = await user.can('data.write').catch(() => null); canAdd = !!db && (canEdit || w !== false); }
  if (!db) return changed();
  const keep = t => { dbErr = fam.length ? '' : t; changed(); };
  const sub = (n, set) => { const t = setTimeout(() => { keep('הטעינה מתעכבת. אפשר לרענן את הדף.'); }, 10000); db.collection(n).onSnapshot(s => { clearTimeout(t); dbErr = ''; set(s.docs.map(x => ({ ...x.data(), id: x.id }))); changed(); }, () => { clearTimeout(t); keep('לא הצלחתי לטעון את נתוני המשפחה. רעננו את הדף, או בדקו שיש לכם הרשאה.'); }); };
  sub('people', v => fam = v.sort(ord)); sub('items', v => items = v.sort((a, b) => (b.at || 0) - (a.at || 0)));
})();
}
