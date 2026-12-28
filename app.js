{
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NAV = [['home', 'האילן'], ['people', 'דמויות'], ['stories', 'סיפורים ותמונות'], ['tour', 'המסע'], ['finds', 'ממצאים'], ['way', 'הדרך'], ['search', 'חיפוש וחקר']];
const ST = { ok: ['מבוסס על מקור', ''], doc: ['מהמסמך בלבד', 'un'], mix: ['אומת חלקית', 'un'] };
let fam = [], items = [], db = null, assets = null, sample = null, web = false, canAdd = false, canEdit = false, ready = false;
let house = 'fam', stop = 0, q = '', form = null, person = null, answer = null, busy = false, filter = 'all', dbErr = '';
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
function tree(L) {
  const seen = new Set(), has = p => L.some(o => o.id === p.father || o.id === p.mother);
  const unit = p => {
    if (seen.has(p.id)) return `<li>${card(p)}<small class="soft">ההמשך באילן הסמוך</small></li>`;
    seen.add(p.id); const sp = spouses(p, L), again = sp.filter(s => has(s) && seen.has(s.id)).length && sp.length;
    sp.forEach(s => { if (!has(s)) seen.add(s.id); });
    const ch = again ? [] : [...new Set([p, ...sp].flatMap(x => kids(x, L)))].sort(ord);
    return `<li><div class="couple">${cardT(p)}${sp.map(s => cardT(s)).join('')}</div>${ch.length ? `<ul>${ch.map(unit).join('')}</ul>` : ''}</li>`;
  };
  const depth = (p, n = 0) => n > 30 ? n : Math.max(n, ...kids(p, L).map(c => depth(c, n + 1)));
  const roots = L.filter(p => !has(p) && !spouses(p, L).some(has)).sort((a, b) => depth(b) - depth(a) || ord(a, b));
  let h = roots.map(r => seen.has(r.id) ? '' : `<ul>${unit(r)}</ul>`).join('');
  // הורים של בני זוג שנכנסו למשפחה בנישואין
  h += L.filter(p => !has(p) && !seen.has(p.id)).map(r => seen.has(r.id) ? '' : `<ul>${unit(r)}</ul>`).join('');
  return `<div class="tree" tabindex="0" aria-label="אילן יוחסין"><div>${h}</div></div>`;
}
const graves = id => of(id, 'photo').filter(x => x.kind === 'grave');
const gaps = p => p.bridge ? ['כמה דורות חסרים כאן, ומה שמותיהם'] : [...(p.open || []), ...[!p.name && 'שם מלא', !p.birth && 'תאריך לידה', p.name && !p.living && !p.death && 'תאריך פטירה', p.name && !p.living && !p.grave && 'מקום הקבר', p.name && !p.living && !graves(p.id).length && 'תמונת הקבר', !p.place && 'מקום', !p.father && 'שם האב', !p.mother && 'שם האם', !photo(p) && 'תמונה', !p.bio && !of(p.id, 'story').length && 'סיפור או קורות חיים'].filter(Boolean)];
const searchBox = () => `<form class="search" id="sf" style="padding:0"><input id="q" type="search" value="${E(q)}" placeholder="שם, מקום או מילה מסיפור" aria-label="חיפוש דמות"><button class="pri">חיפוש</button></form>`;
const addBtn = (k, t, id = '') => canAdd && (k !== 'person' || canEdit) ? `<button type="button" data-add="${k}" data-for="${E(id)}">${t}</button>` : '';
const status = () => dbErr ? `<p class="note">${E(dbErr)}</p>` : ready && !db && !fam.length ? '<p class="note">כדי לראות את עץ המשפחה ולהוסיף אליו צריך להתחבר לחשבון קלוד, עם הרשאה מבעל האתר.</p>' : '';
const stories = () => [...items.filter(i => i.type === 'story' && get(i.person)).map(i => ({ p: get(i.person), t: i.title, x: i.text, src: i.by ? (i.by[0] === '״' ? 'מקור: ' : 'סיפר/ה: ') + i.by : '', id: i.id, imgs: i.imgs, url: i.url, way: HOW[i.id] })), ...HIST.flatMap(p => (p.stories || []).map(s => ({ p, t: s[0], x: s[1], src: 'מקור: ' + s[2] })))];
// צילום הדף המקורי, ומתחתיו קישור לספר עצמו
const how = w => w ? `<p class="how"><b>איך הגענו לזה:</b> ${E(w)}</p>` : '';
const scans = s => (Array.isArray(s.imgs) ? s.imgs : []).filter(x => /^q-[\w-]+$/.test(x?.f)).map(x => `<figure class="scan"><div tabindex="0" ${x.w ? 'class="w"' : ''} role="group" aria-label="${E(x.c)}"><img loading="lazy" src="img/${x.f}.png" alt="צילום של המקור: ${E(x.c)}"></div><figcaption>${E(x.c)}</figcaption></figure>`).join('') + (safe(s.url) ? `<p><a href="${E(s.url)}" target="_blank" rel="noopener">למקור עצמו</a></p>` : '');
const storyHTML = (s, link = 1) => `<article class="item"><h3>${E(s.t)}</h3><p style="white-space:pre-wrap">${E(s.x)}</p>${scans(s)}${how(s.way)}<small>${E(s.src)}</small> ${link ? `<button type="button" class="del" data-p="${E(s.p.id)}">${E(title(s.p))}</button>` : ''} ${delBtn(s.id)}</article>`;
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
const findCard = x => {
  const i = x.i, u = [...(safe(i.url) ? [[i.type === 'doc' ? i.book : i.type === 'link' ? 'פתיחת המקור' : book(i.url, 'למקור'), i.url]] : []), ...(i.links || []).map(l => [l.t, l.u])];
  return `<article class="item find"><h3>${E(i.title)}</h3><div class="meta"><span class="tag">${E(x.kind)}</span>${i.level ? `<span class="tag ${i.level === 'כתוב במקור' ? '' : 'un'}">${E(i.level)}</span>` : ''}${i.date ? `<small>${E(i.date)}</small>` : ''}</div>${i.text ? `<p class="ans">${E(i.text)}</p>` : ''}${scans({ imgs: i.imgs })}${how(HOW[i.id])}${i.full ? `<details class="full"><summary>הנוסח המלא</summary><p class="ans">${E(i.full)}</p></details>` : ''}${u.length ? '<p class="srcs">מקור: ' : ''}${u.map(([t, h]) => safe(h) ? `<a href="${E(h)}" target="_blank" rel="noopener">${E(t)}</a>` : '').join(' · ')}${u.length ? '</p>' : ''}<div class="meta">${x.who.map(p => `<button type="button" class="del" data-p="${E(p)}">${E(title(get(p)))}</button>`).join('')}${delBtn(i.id)}</div></article>`;
};
const results = R => `<p class="soft" role="status">${R.length === 1 ? 'ממצא אחד' : R.length + ' ממצאים'}${Object.values(F0).some(Boolean) ? ' <button type="button" class="del" data-clear>ניקוי הסינון</button>' : ''}</p>` + (R.map(findCard).join('') || (ready ? '<p class="soft">אין ממצאים לחיפוש הזה.</p>' : ''));
const refind = () => { $('#fr').innerHTML = results(findings().filter(found)); };
const V = {
  home() {
    const L = house === 'fam' ? fam : HIST.filter(p => p.house === house), h = HOUSES.find(x => x.id === house);
    return `<section class="hero"><img class="old main" src="img/walk.jpg" alt="צילום ישן: שני יהודים בסמטה בירושלים"><img class="old two" src="img/street.jpg" alt=""><img class="old three" src="img/arch3.jpg" alt=""><div class="heroText"><h1>שושלת משפחת כהן</h1><p>האילן, התמונות והסיפורים של הבית שלנו.</p></div></section>
    <section class="band"><div class="row between"><h2>${house === 'fam' ? 'האילן שלנו' : E(h.name)}</h2>${searchBox()}</div>
    <div class="row">${house === 'fam' ? addBtn('person', 'הוספת אדם') : ''}</div>
    ${house === 'fam' ? status() + (fam.length ? tree(fam.filter(inMain)) + '<p class="soft">לחיצה על דמות פותחת את הסיפורים, התאריכים והקשרים שלה. מי שעוד אין תמונה שלו מופיע עם אות ועם צילום ישן של ירושלים.</p>' + (fam.some(p => p.loose) ? `<h3 style="margin:26px 0 14px">קשורים למשפחה, והמקום המדויק באילן להשלמה</h3><div class="grid">${fam.filter(p => p.loose).map(p => card(p)).join('')}</div>` : '') : ready && !db && !fam.length ? '' : `<p class="note">${ready ? 'האילן עוד ריק. התחילו מהוספת אדם.' : 'טוען את האילן…'}</p>`) : `<p class="soft" style="margin-top:14px">${E(h.sub)}. משפחה היסטורית מהמסמך. טרם נמצא קשר מתועד אל המשפחה שלנו.</p>${tree(L)}`}</section>
    <section class="band cloth"><img class="old" src="img/kotel.jpg" alt=""><div class="st"><div><h2>מרומשישוק לירושלים</h2><p style="margin-top:14px">חמש תחנות במסע המשפחה, כמו שאבא סיפר.</p><a class="btn pri" href="#tour">יוצאים למסע</a></div><div><h2>מה עוד לא יודעים</h2><p style="margin-top:14px">${[...fam, ...HIST].reduce((n, p) => n + gaps(p).length, 0)} פרטים חסרים כרגע. בדף של כל דמות כתוב מה עוד לא ידוע עליה.</p><a class="btn" href="#finds">מה כבר מצאנו</a></div></div></section>`;
  },
  mendel() {
    const L = fam.filter(inMendel);
    return `<section class="band"><div class="row between"><h2>משפחת מנדל</h2><a class="btn" href="#home">חזרה לאילן כהן</a></div><p>האילן של סבתא שרה (בבי), אשתו של סבא יוסף בנימין. כאן נוסיף את ההורים, האחים והדורות שלפניה.</p>${status()}
    <div class="row">${canEdit ? `<button type="button" class="pri" data-add="person" data-tree="mendel" data-of="gm">הוספת אבא או אמא של סבתא</button><button type="button" data-add="person" data-tree="mendel">הוספת אדם אחר</button>` : ''}</div>${L.length ? tree(L) : ''}</section>`;
  },
  people() {
    const L = filter === 'fam' ? fam : filter === 'hist' ? HIST : all();
    return `<section class="band"><div class="row between"><h2>דמויות</h2>${searchBox()}</div><div class="row tabs" style="margin-bottom:22px">${addBtn('person', 'הוספת אדם')}</div>${status()}<div class="grid">${L.map(p => card(p)).join('')}</div></section>`;
  },
  stories() {
    const ph = items.filter(i => i.type === 'photo'), by = all().map(p => [p, stories().filter(s => s.p === p)]).filter(r => r[1].length);
    return `<section class="band"><div class="row between"><h2>סיפורים לפי דמות</h2><div class="row">${addBtn('story', 'הוספת סיפור')}${addBtn('photo', 'הוספת תמונה')}</div></div>${status()}
    ${by.map(([p, S]) => `<details class="who" data-who="${E(p.id)}" ${openS.has(p.id) ? 'open' : ''}><summary><span class="pic">${pic(p)}</span><span><b>${E(title(p))}</b><small>${S.length === 1 ? 'סיפור אחד' : S.length + ' סיפורים'}</small></span></summary><div class="cols">${S.map(s => storyHTML(s, 0)).join('')}</div><button type="button" data-p="${E(p.id)}">לדף המלא</button></details>`).join('') || '<p class="soft">עוד אין סיפורים.</p>'}</section><section class="band dark"><h2 style="margin-bottom:18px">אלבום</h2>${ph.length ? photos(ph) : '<p class="soft">עוד אין תמונות. מי שקיבל הרשאה יכול להעלות כאן צילומים, תעודות ומצבות.</p>'}</section>`;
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
      return `<details class="full"><summary>${f && /^q-[\w-]+$/.test(f) ? `<img loading="lazy" src="img/${f}.png" alt="">` : ''}<span>${E(x.i.title)}${x.i.level ? ` <small>${E(x.i.level)}</small>` : ''}</span></summary>${findCard(x)}</details>`; };
    return `<section class="band"><h2>הדרך</h2><p style="margin:12px 0 8px;max-width:62ch">כאן רואים איך הגענו לכל דבר: מאיפה התחלנו, מה פתחנו, מה מצאנו, ואיפה נתקענו. לחיצה על ממצא פותחת את הצילום, את הקישור ואת ההסבר.</p>${status()}${L.length ? `<p class="soft">${L.length} ממצאים, ${pics} צילומים של מקורות.</p>` : ''}
    <ol class="way">${WAY.map(w => `<li><h3>${E(w.t)}</h3><p>${E(w.x)}</p>${w.f.map(row).join('')}</li>`).join('')}</ol></section>
    <section class="band cloth"><h2>מה בדקנו וירד</h2><ul class="pl">${DEAD.map(([t, x, f]) => `<li><b>${E(t)}.</b> ${E(x)}${f.map(row).join('')}</li>`).join('')}</ul></section>
    <section class="band"><h2>מה עוד פתוח</h2><ul class="pl">${LEFT.map(([t, x]) => `<li><b>${E(t)}.</b> ${E(x)}</li>`).join('')}</ul><h3 style="margin:30px 0 10px">מה לא הצלחנו לפתוח</h3><ul class="pl">${SHUT.map(([t, x]) => `<li><b>${E(t)}:</b> ${E(x)}</li>`).join('')}</ul></section>`;
  },
  finds() {
    const L = findings(), ps = all().filter(p => L.some(x => x.who.includes(p.id))), bs = [...new Set(L.flatMap(x => x.books))].sort((a, b) => a.localeCompare(b, 'he')), ks = KINDS.filter(k => L.some(x => x.kind === k)), R = L.filter(found);
    const sel = (id, t, first, O) => `<label>${t}<select id="${id}" data-f="${id.slice(2)}"><option value="">${first}</option>${O.map(([v, n]) => `<option value="${E(v)}" ${F0[id.slice(2)] === v ? 'selected' : ''}>${E(n)}</option>`).join('')}</select></label>`;
    return `<section class="band"><div class="row between"><h2>ממצאים</h2>${addBtn('link', 'הוספת קישור')}</div><p style="margin:12px 0 20px;max-width:62ch">שטרות, מצבות, מכתבים, עדויות ומחקרים על המשפחה. ליד כל ממצא כתוב כמה הוא בטוח, איך הגענו אליו, ואיפה המקור.</p>${status()}
    <div class="filt"><label>חיפוש<input id="f-q" data-f="q" type="search" value="${E(F0.q)}" placeholder="שם, מקום או מילה"></label>${sel('f-p', 'דמות', 'כל הדמויות', ps.map(p => [p.id, title(p)]))}${sel('f-b', 'ספר או אתר', 'כל המקורות', bs.map(b => [b, b]))}${sel('f-k', 'סוג', 'כל הסוגים', ks.map(k => [k, k]))}</div>
    <div id="fr">${results(R)}</div></section><section class="band dark"><h2 style="margin-bottom:12px">הצילומים הישנים באתר</h2><p>צילומים אמיתיים מאוסף ספריית הקונגרס. הם מראים את המקום והתקופה, ולא את בני המשפחה.</p><ul class="pl cols">${SHOTS.map(x => `<li><a href="${x[2]}" target="_blank" rel="noopener">${E(x[1])}</a></li>`).join('')}</ul></section>`;
  },
};
const view = () => { const h = location.hash.slice(1).replace('sources', 'finds'); return V[h] ? h : 'home'; };
let last = '';
function render() {
  const v = view(), a = ['q', 'f-q'].includes(document.activeElement?.id) ? document.activeElement : null, aid = a?.id, typed = a?.value, pos = a?.selectionStart, sc = $('.tree')?.scrollLeft;
  $('#nav').innerHTML = NAV.map(([k, n]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  $('#main').innerHTML = V[v]();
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
  ${p.bridge ? '' : `<dl class="facts">${row(w ? 'נולדה' : 'נולד', E(p.birth))}${p.living ? '' : row(w ? 'נפטרה' : 'נפטר', E(p.death)) + row('מקום הקבר', p.grave ? E(p.grave) + ` <a target="_blank" rel="noopener" href="${E(safe(p.graveMap) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.grave))}">במפה</a>` : '')}</dl>`}
  <div style="margin-top:14px">${[].concat(p.bio || []).map(b => `<p style="white-space:pre-wrap">${E(b)}</p>`).join('')}</div>
  ${rel.length ? `<section><h3>קשרים</h3><div class="rels">${rel.map(([o, k]) => `<button type="button" data-p="${E(o.id)}"><span class="pic">${pic(o)}</span><span><small>${k}</small><b>${E(title(o))}</b></span></button>`).join('')}</div></section>` : ''}${id === 'gm' ? '<p style="margin-top:14px"><a class="btn pri" href="#mendel">לאילן של משפחת מנדל</a></p>' : ''}
  ${gr.length ? `<section><h3>תמונת הקבר</h3>${photos(gr)}</section>` : ''}
  ${(n => n ? `<p style="margin-top:16px"><button type="button" class="pri" data-docs="${E(id)}">${n === 1 ? 'ממצא אחד: מסמכים ומקורות' : n + ' ממצאים: מסמכים ומקורות'}</button></p>` : '')(findings().filter(x => x.who.includes(id)).length)}
  ${st.length ? `<section><h3>סיפורים</h3>${st.map(s => storyHTML(s, 0)).join('')}</section>` : ''}${ph.length ? `<section><h3>תמונות</h3>${photos(ph)}</section>` : ''}
  ${links.length ? `<section><h3>ספרים ואתרים</h3><ul class="pl">${links.map(linkLi).join('')}</ul></section>` : ''}
  ${gaps(p).length ? `<section><h3>עוד לא ידוע</h3><ul class="pl">${gaps(p).map(g => `<li>${E(g)}</li>`).join('')}</ul></section>` : ''}
  <section class="row">${addBtn('story', 'הוספת סיפור', id)}${addBtn('photo', 'הוספת תמונה', id)}${canAdd && !p.living && !p.bridge ? `<button type="button" data-add="photo" data-for="${E(id)}" data-grave>תמונת הקבר</button>` : ''}${addBtn('link', 'הוספת קישור', id)}${p.name && !p.living ? `<button type="button" data-look="${E(p.name)}">חיפוש מידע</button>` : ''}${!hist && canEdit ? `<button type="button" data-add="person" data-edit="${E(id)}">עריכה</button><button type="button" data-add="person" data-child="${E(id)}">הוספת ילד או ילדה</button>${p.bridge || (get(p.father) && get(p.mother)) ? '' : `<button type="button" data-add="person" data-of="${E(id)}">הוספת אבא או אמא</button>`}` : ''}</section></div></div>`;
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
  if (d.p) return openPerson(d.p);
  if (d.house) { house = d.house; return render(); }
  if (d.filter) { filter = d.filter; return render(); }
  if (d.stop) { stop = Math.max(0, Math.min(TOUR.length - 1, +d.stop)); return render(); }
  if (d.look) { q = d.look; answer = null; $('#dlg').close(); if (view() === 'search') render(); else location.hash = 'search'; return scrollTo(0, 0); }
  if ('ai' in d) return research();
  if ('clear' in d) { F0.q = F0.p = F0.b = F0.k = ''; return render(); }
  if (d.docs) { Object.assign(F0, { q: '', b: '', k: '', p: d.docs }); $('#dlg').close(); if (view() === 'finds') render(); else location.hash = 'finds'; return scrollTo(0, 0); }
  if (d.add === 'finding') { b.disabled = true; try { await db.doc('items/i' + uid()).set({ type: 'finding', person: '', title: answer.q, text: answer.text, links: answer.sources.map(s => ({ t: s.title || s.url, u: s.url })), at: Date.now() }); toast('נשמר בממצאים'); } catch { b.disabled = false; toast('לא נשמר. נסו שוב.'); } return; }
  if (d.add) return openForm(d.add, { id: d.for, edit: d.edit, child: d.child, of: d.of, tree: d.tree, grave: 'grave' in d });
  if (d.del || d.delp) { if (!sure(b)) return; try { await db.doc((d.del ? 'items/' + d.del : 'people/' + d.delp)).delete(); toast('נמחק'); $('#dlg').close(); } catch { toast('לא נמחק. נסו שוב.'); } }
});
document.addEventListener('submit', e => { if (e.target.id === 'sf') { e.preventDefault(); q = $('#q').value; answer = null; if (view() === 'search') render(); else location.hash = 'search'; } if (e.target.id === 'ff') save(e); });
$('#dlg').addEventListener('close', () => { form = person = null; });
$('#dlg').addEventListener('cancel', e => { if (form && [...$('#ff').querySelectorAll('textarea,input')].some(i => i.value !== i.defaultValue && i.type !== 'checkbox') && !form.warn) { e.preventDefault(); form.warn = 1; $('#ferr').textContent = 'יש שינויים שלא נשמרו. לחיצה נוספת על Esc תסגור.'; } });
['input', 'change'].forEach(t => document.addEventListener(t, e => { const f = e.target.dataset?.f; if (f && $('#fr')) { F0[f] = e.target.value; refind(); } }));
document.addEventListener('toggle', e => { const w = e.target.dataset?.who; if (w) openS[e.target.open ? 'add' : 'delete'](w); }, true);
addEventListener('hashchange', () => { if ($('#dlg').open && !form) $('#dlg').close(); render(); scrollTo(0, 0); });
let W0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== W0) { W0 = innerWidth; clearTimeout(render.t); render.t = setTimeout(render, 150); } });
if (typeof SNAP !== 'undefined') { fam = [...SNAP.people].sort(ord); items = [...SNAP.items].sort((a, b) => (b.at || 0) - (a.at || 0)); }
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
