// =========================
//  Web Кітап: Auth + Profile + Tests + Trainer + AI Chatbot
// =========================

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const APP_NS = 'wk3';
const key = (name) => `${APP_NS}_${name}`;

function readJSON(k, fallback){
  try{ return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; }
  catch(_){ return fallback; }
}

function writeJSON(k, val){
  try{ localStorage.setItem(k, JSON.stringify(val)); }catch(_){ }
}

function currentUser(){ return readJSON(key('current_user'), null); }

function setCurrentUser(u){
  writeJSON(key('current_user'), u);
  initUserUI();
  renderProfile();
}

function usersList(){ return readJSON(key('users'), []); }
function saveUsersList(arr){ writeJSON(key('users'), arr); }

function requireAuthGate(){
  const cur = currentUser();
  const path = (location.pathname || '').toLowerCase();
  const onRegister = path.endsWith('/register.html') || path.endsWith('register.html');

  if(!cur || !cur.name){
    if(!onRegister){
      try{ location.replace('register.html'); }catch(e){ location.href = 'register.html'; }
      return false;
    }
  }else{
    if(onRegister){
      try{ location.replace('index.html'); }catch(e){ location.href = 'index.html'; }
      return false;
    }
  }
  return true;
}

function ensureOverlay(){
  let o = document.querySelector('.page-overlay');
  if(!o){
    o = document.createElement('div');
    o.className = 'page-overlay';
    o.innerHTML = '<div class="page-spinner" aria-label="Жүктелуде"></div>';
    document.body.appendChild(o);
  }
  return o;
}

function applyReveals(){
  const main = document.querySelector('main');
  if(!main) return;
  const targets = main.querySelectorAll('h2, h3, h4, p, li, figure, .figure, table, .callout, details, .infogrid, .info, .mini-demo');
  let i = 0;
  targets.forEach(el=>{
    if(el.closest('nav')) return;
    el.classList.add('reveal');
    const delay = Math.min(i * 55, 650);
    el.style.setProperty('--d', delay + 'ms');
    i++;
  });
}

function initSlideshows(){
  const shows = document.querySelectorAll('.slideshow');
  if(!shows.length) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  shows.forEach(show=>{
    const slidesEl = show.querySelector('.slides');
    const slideEls = Array.from(show.querySelectorAll('.slide'));
    const dotsEl = show.querySelector('.dots');
    if(!slidesEl || slideEls.length === 0 || !dotsEl) return;

    dotsEl.innerHTML = '';
    const dots = slideEls.map((_, i)=>{
      const b = document.createElement('button');
      b.className = 'dot';
      b.type = 'button';
      b.setAttribute('aria-label', `Слайд ${i+1}`);
      b.addEventListener('click', ()=> go(i, true));
      dotsEl.appendChild(b);
      return b;
    });

    let idx = 0;
    const interval = Number(show.dataset.interval || 4500);
    let t = null;

    function render(){
      slidesEl.style.transform = `translateX(${-idx * 100}%)`;
      dots.forEach((d,i)=> d.classList.toggle('active', i === idx));
    }

    function go(i, user){
      idx = (i + slideEls.length) % slideEls.length;
      render();
      if(user) restart();
    }

    function next(){ go(idx + 1); }

    function restart(){
      if(reduce) return;
      if(t) clearInterval(t);
      t = setInterval(next, interval);
    }

    render();
    restart();
    show.addEventListener('mouseenter', ()=>{ if(t) clearInterval(t); });
    show.addEventListener('mouseleave', ()=> restart());
    show.addEventListener('focusin', ()=>{ if(t) clearInterval(t); });
    show.addEventListener('focusout', ()=> restart());
  });
}

function initPageTransitions(){
  const overlay = ensureOverlay();
  overlay.classList.remove('show');
  document.body.classList.add('page-enter');
  applyReveals();
  setTimeout(()=> document.body.classList.remove('page-enter'), 450);

  document.addEventListener('click', (e)=>{
    const a = e.target.closest && e.target.closest('a');
    if(!a) return;
    const href = a.getAttribute('href') || '';
    if(!href || href.startsWith('#')) return;
    if(a.target === '_blank' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if(!/\.html(\#.*)?$/i.test(href)) return;

    e.preventDefault();
    document.body.classList.add('page-exit');
    overlay.classList.add('show');
    setTimeout(()=>{ window.location.href = href; }, 230);
  }, true);

  window.addEventListener('pageshow', ()=>{
    applyReveals();
    document.body.classList.remove('page-exit');
    const ov = document.querySelector('.page-overlay');
    if(ov) ov.classList.remove('show');
  });
}

function formatDate(iso){
  const d = new Date(iso);
  return d.toLocaleString('kk-KZ', {year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit'});
}

function showNotice(el, text){
  if(!el) return;
  el.textContent = text;
  el.classList.remove('is-error','is-success', 'show');
  const t = String(text || '').toLowerCase();
  if(t.includes('өтінеміз') || t.includes('толық') || t.includes('қате') || t.includes('бос')){
    el.classList.add('is-error');
  }else{
    el.classList.add('is-success');
  }
  
  // Күштеп қайта жаңарту (анимация жұмыс істеуі үшін)
  void el.offsetWidth;
  el.classList.add('show');
  setTimeout(()=> el.classList.remove('show'), 3200);
}

function escapeHtml(str){
  return String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#039;");
}

function initUserUI(){
  const current = currentUser();
  const oldBadge = document.querySelector('.userBadge');
  if(oldBadge) oldBadge.remove();
  document.querySelectorAll('a.navlink[href="register.html"]').forEach(a=>{
    a.style.display = (current && current.name) ? 'none' : '';
  });
}

function initRegister(){
  const form = $('#registerForm');
  if(!form) return;
  const notice = $('#registerNotice');
  const nameEl = $('#regName'), loginEl = $('#regLogin'), passEl = $('#regPass'), pass2El = $('#regPass2'), agreeEl = $('#regAgree');

  function show(msg, ok=false){
    if(!notice) return;
    notice.textContent = msg;
    notice.style.display = 'block';
    notice.classList.remove('is-error','is-success');
    notice.classList.add(ok ? 'is-success' : 'is-error');
  }

  function hash(s){
    let h = 2166136261;
    for(let i=0;i<s.length;i++){
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = (nameEl?.value || '').trim(), login = (loginEl?.value || '').trim(), pass = (passEl?.value || ''), pass2 = (pass2El?.value || '');

    if(name.length < 3){ show('Аты-жөніңізді толық жазыңыз.'); return; }
    if(login.length < 3){ show('Логинді толтырыңыз (кемінде 3 таңба).'); return; }
    if(pass.length < 6){ show('Құпиясөз кемінде 6 таңба болуы керек.'); return; }
    if(pass !== pass2){ show('Құпиясөздер сәйкес келмеді.'); return; }
    if(!agreeEl?.checked){ show('Растауды белгілеңіз.'); return; }

    const users = usersList();
    if(users.some(u => u.login === login)){ show('Бұл логин бұрын тіркелген. Басқасын таңдаңыз.'); return; }

    users.push({
      id: 'u_' + Date.now(),
      name, login, passHash: hash(pass), createdAt: new Date().toISOString(),
      birthDate: '', school: '', grade: '' 
    });
    saveUsersList(users);
    setCurrentUser({name, login});
    show('Тіркелу сәтті аяқталды ✅', true);
    setTimeout(()=>{ try{ location.replace('index.html'); }catch(e){ location.href = 'index.html'; } }, 200);
  });
}

function initFeedback(){
  const form = $('#feedbackForm');
  if(!form) return;
  const list = $('#feedbackList'), notice = $('#feedbackNotice');
  const KEY = 'web_kitap_feedback_v1', DRAFT_KEY = 'wk_feedback_draft_v1';
  const cur = currentUser(), fioEl = $('#fio'), commentEl = $('#comment');

  if(cur && cur.name && fioEl){ fioEl.value = cur.name; fioEl.readOnly = true; }

  try{
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if(draft && commentEl && typeof draft.comment === 'string' && commentEl.value.trim() === '') commentEl.value = draft.comment;
  }catch(_){}

  if(commentEl) commentEl.addEventListener('input', ()=>{ try{ localStorage.setItem(DRAFT_KEY, JSON.stringify({comment: commentEl.value})); }catch(_){} });

  function render(){
    const data = JSON.parse(localStorage.getItem(KEY) || '[]').slice().reverse();
    list.innerHTML = '';
    if(data.length === 0){ list.innerHTML = `<div class="small">Әзірге пікір жоқ. Алғашқы болып қалдырыңыз 🙂</div>`; return; }
    data.forEach(item=>{
      const el = document.createElement('div');
      el.className = 'entry';
      el.innerHTML = `<div class="meta"><b>${escapeHtml(item.name)}</b> • ${formatDate(item.date)}</div><div class="text">${escapeHtml(item.comment)}</div>`;
      list.appendChild(el);
    });
  }

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = (fioEl?.value || '').trim(), comment = (commentEl?.value || '').trim();
    if(name.length < 3 || comment.length < 3){
      showNotice(notice, 'ФИО және пікір өрістерін толық толтырыңыз.');
      return;
    }
    const data = JSON.parse(localStorage.getItem(KEY) || '[]');
    data.push({name, comment, date: new Date().toISOString()});
    localStorage.setItem(KEY, JSON.stringify(data));
    if(commentEl) commentEl.value = '';
    try{ localStorage.removeItem(DRAFT_KEY); }catch(_){}
    render();
    showNotice(notice, 'Тапсырма қабылданды ✅');
  });
  render();
}

/* ============================
   ПРОГРЕСС ЖҮЙЕСІ (6 САБАҚ, 60 ҰПАЙ)
============================ */
function progressKey(login){ return `${APP_NS}_progress_${login}`; }

function readProgress(login){
  const base = { lessons: {l1:0, l2:0, l3:0, l4:0, l5:0, l6:0} };
  if(!login) return base;
  
  const data = readJSON(progressKey(login), null);
  if(data && data.lessons) {
     let migratedLessons = {};
     for(let k in base.lessons) {
        if (data.lessons[k] === true) migratedLessons[k] = 10;
        else if (typeof data.lessons[k] === 'number') migratedLessons[k] = data.lessons[k];
        else migratedLessons[k] = 0;
     }
     return { ...base, ...data, lessons: migratedLessons };
  }
  return base;
}

function writeProgress(login, data){ if(login) writeJSON(progressKey(login), data); }

function progressPercent(p){
  const lessons = p?.lessons || {};
  const maxScore = 60; 
  let earnedScore = 0;
  for(let k in lessons) earnedScore += (lessons[k] || 0);
  return Math.round((earnedScore / maxScore) * 100);
}

/* ============================
   ТЕСТТЕР ЖӘНЕ ОЛАРДЫ САҚТАУ
============================ */
function initQuizzes(){
  const quizForms = $$('.quiz');
  if(quizForms.length === 0) return;

  const ANSWERS = {
    l1: { 1:'b', 2:'c', 3:'a', 4:'d', 5:'b', 6:'c', 7:'a', 8:'d', 9:'b', 10:'c' },
    l2: { 1:'a', 2:'b', 3:'d', 4:'c', 5:'a', 6:'b', 7:'d', 8:'c', 9:'a', 10:'b' },
    l3: { 1:'c', 2:'a', 3:'b', 4:'d', 5:'c', 6:'a', 7:'b', 8:'d', 9:'c', 10:'a' },
    l4: { 1:'b', 2:'d', 3:'a', 4:'c', 5:'b', 6:'d', 7:'a', 8:'c', 9:'b', 10:'d' },
    l5: { 1:'b', 2:'b', 3:'b', 4:'b', 5:'b', 6:'b', 7:'b', 8:'a', 9:'b', 10:'a' },
    l6: { 1:'b', 2:'b', 3:'b', 4:'b', 5:'b', 6:'b', 7:'b', 8:'b', 9:'b', 10:'b' }
  };

  const u = currentUser();
  const stateKey = u && u.login ? `${APP_NS}_quizState_${u.login}` : null;

  function getSavedState() { return readJSON(stateKey, {}); }
  function saveState(quizKey, userAnswers, score, total) {
    if(!stateKey) return;
    const st = getSavedState();
    st[quizKey] = { userAnswers, score, total };
    writeJSON(stateKey, st);
  }

  function restoreUI() {
    const st = getSavedState();
    Object.keys(st).forEach(quizKey => {
      const form = $(`form[data-quiz="${quizKey}"]`);
      if(!form) return;
      const data = st[quizKey];
      const ans = ANSWERS[quizKey];

      for(const [qNum, val] of Object.entries(data.userAnswers)) {
        const radio = $(`input[name="${quizKey}q${qNum}"][value="${val}"]`, form);
        if(radio) radio.checked = true;

        const qEl = $(`.q[data-q="${qNum}"]`, form);
        if(qEl) {
          qEl.classList.remove('correct','incorrect');
          if(val === ans[qNum]) qEl.classList.add('correct');
          else qEl.classList.add('incorrect');
        }
      }

      const resultBox = $('.quizResultBox', form);
      const counts = $('.resultCounts', form);
      if(resultBox && counts) {
        resultBox.classList.add('ready');
        counts.innerHTML = `
          <div class="rStat total" style="margin-bottom:10px"><b>${data.score} / ${data.total}</b> дұрыс</div>
          <p class="small">${data.score === data.total ? 'Керемет! Тақырып меңгерілді ✅' : 'Қателерді қарап, қайта тапсырып көріңіз.'}</p>
        `;
      }
    });
  }

  restoreUI(); 

  quizForms.forEach(form=>{
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const key = form.dataset.quiz;
      const ans = ANSWERS[key];
      if(!ans) return;

      let score = 0;
      const total = Object.keys(ans).length;
      const userAnswers = {};

      $$('.q', form).forEach(q => q.classList.remove('correct', 'incorrect'));

      for(const [qNum, correct] of Object.entries(ans)){
        const qEl = $(`.q[data-q="${qNum}"]`, form);
        if(!qEl) continue;

        const picked = $(`input[name="${key}q${qNum}"]:checked`, form);
        const pickedVal = picked ? picked.value : null;

        if(!pickedVal){
          qEl.classList.add('incorrect');
          continue;
        }

        userAnswers[qNum] = pickedVal;

        if(pickedVal === correct){
          score++;
          qEl.classList.add('correct');
        }else{
          qEl.classList.add('incorrect');
        }
      }

      const resultBox = $('.quizResultBox', form);
      const counts = $('.resultCounts', form);
      if(resultBox && counts){
        resultBox.classList.add('ready');
        counts.innerHTML = `
          <div class="rStat total" style="margin-bottom:10px"><b>${score} / ${total}</b> дұрыс</div>
          <p class="small">${score === total ? 'Керемет! Тақырып меңгерілді ✅' : 'Қателерді қарап, қайта тапсырып көріңіз.'}</p>
        `;
      }

      saveState(key, userAnswers, score, total);

      // Прогрессті ЖАҢАРТУ (Тек ең жоғары ұпайды сақтау)
      if(u && u.login){
        const p = readProgress(u.login);
        if(p && p.lessons){
          if(score > (p.lessons[key] || 0)){
            p.lessons[key] = score;
            writeProgress(u.login, p);
          }
        }
      }
    });
  });

  const restartBtn = $('#restartAllTests');
  if(restartBtn){
    restartBtn.addEventListener('click', () => {
      if(!confirm('Барлық тест жауаптары мен профильдегі прогресс өшіріледі. Жалғастырамыз ба?')) return;
      
      if(stateKey) localStorage.removeItem(stateKey);
      if(u && u.login) writeProgress(u.login, { lessons: {l1:0,l2:0,l3:0,l4:0,l5:0,l6:0} });

      quizForms.forEach(form => {
        form.reset();
        $$('.q', form).forEach(q => q.classList.remove('correct', 'incorrect'));
        const resultBox = $('.quizResultBox', form);
        if(resultBox) resultBox.classList.remove('ready');
        const counts = $('.resultCounts', form);
        if(counts) counts.innerHTML = '';
      });

      alert('Тесттер басынан басталды! Прогресс нөлденді.');
    });
  }
}

function initTestsSidebarMenu(){
  const wrap = $('.testsSplit');
  if(!wrap) return;
  const btns = $$('.testTopicBtn', wrap), panels = $$('.testPanel', wrap);
  if(btns.length === 0 || panels.length === 0) return;

  function openPanel(id, pushHash = true){
    panels.forEach(panel=>{
      const active = panel.id === id;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
    btns.forEach(btn=>{
      const active = btn.dataset.target === id;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if(pushHash){ try{ history.replaceState(null, '', `#${id}`); }catch(_){} }
  }

  btns.forEach(btn=>{ btn.addEventListener('click', ()=> openPanel(btn.dataset.target, true)); });
  const hashId = (location.hash || '').replace('#','');
  const targetId = panels.some(p=>p.id === hashId) ? hashId : panels[0].id;
  openPanel(targetId, false);
  
  window.addEventListener('hashchange', ()=>{
    const nextId = (location.hash || '').replace('#','');
    if(panels.some(p=>p.id === nextId)) openPanel(nextId, false);
  });
}

/* ============================
   ТРЕНАЖЕР ТОЛЫҚ ФУНКЦИОНАЛЫ
============================ */
function initTrainer(){
  const htmlEd = $('#htmlEditor') || $('#codeEditor');
  const cssEd = $('#cssEditor');
  const jsEd  = $('#jsEditor');
  
  if(!htmlEd) return; // Тренажер бетінде болмаса тоқтатады

  const runBtn = $('#runCode');
  const clearBtn = $('#clearCode');
  const sampleBtn = $('#loadSample');
  const frame = $('#previewFrame');
  const notice = $('#trainerNotice');

  // HTML/CSS/JS батырмалары (Tabs) үшін логика
  const tabBtns = document.querySelectorAll('.tabBtn');
  const panels = document.querySelectorAll('.tabPanel');
  
  function activateTab(name){
    tabBtns.forEach(b=>{
      const active = b.dataset.tab === name;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    panels.forEach(p=>{
      p.classList.toggle('active', p.dataset.panel === name);
    });
  }
  
  if(tabBtns.length && panels.length){
    tabBtns.forEach(b=> b.addEventListener('click', ()=> activateTab(b.dataset.tab)));
    activateTab('html');
  }

  // Үлгі кодтар
  const SAMPLE_HTML = `<!doctype html>
<html lang="kk">
<head>
  <meta charset="utf-8" />
  <title>Менің алғашқы веб-бетім</title>
</head>
<body>
  <h1>Сәлем, Web!</h1>
  <p id="p">Бұл — тренажердегі алғашқы бет. Төмендегі батырманы басып көріңіз.</p>
  <button id="btn">Басып көр</button>
  <ul>
    <li>HTML — құрылым</li>
    <li>CSS — дизайн</li>
    <li>JS — интерактив</li>
  </ul>
</body>
</html>`;

  const SAMPLE_CSS = `body {
  font-family: system-ui;
  padding: 16px;
}
h1 { color: #1e88e5; }
button {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(229,231,235,.95);
  background: rgba(14,165,164,.10);
  cursor: pointer;
}`;

  const SAMPLE_JS = `const btn = document.querySelector('#btn');
const p = document.querySelector('#p');

if(btn && p){
  let n = 0;
  btn.addEventListener('click', ()=>{
    n++;
    p.textContent = 'Батырма ' + n + ' рет басылды ✅';
  });
}`;

  function buildSrcdoc(html, css, jsCode){
    const hasDoc = /<!doctype|<html[\s>]/i.test(html);
    const safeScriptClose = '</scr' + 'ipt>';

    if(hasDoc){
      let out = html;
      if(css && css.trim().length) out = /<\/head>/i.test(out) ? out.replace(/<\/head>/i, `<style>${css}</style></head>`) : `<style>${css}</style>\n` + out;
      if(jsCode && jsCode.trim().length) out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, `<script>${jsCode}${safeScriptClose}</body>`) : out + `\n<script>${jsCode}${safeScriptClose}`;
      return out;
    }
    return `<!doctype html><html lang="kk"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><style>${css || ''}</style></head><body>${html}<script>${jsCode || ''}${safeScriptClose}</body></html>`;
  }

  function run(){
    const html = (htmlEd.value || '').trim();
    const css  = (cssEd ? cssEd.value : '').trim();
    const jsCode = (jsEd ? jsEd.value : '').trim();

    if(html.length < 3 && css.length < 3 && jsCode.length < 3){
      showNotice(notice, 'Код өрістері бос сияқты. Алдымен HTML/CSS/JS жазыңыз немесе “Үлгі код” батырмасын басыңыз.');
      return;
    }

    frame.srcdoc = buildSrcdoc(html, css, jsCode);
    showNotice(notice, 'Нәтиже жаңартылды ✅');
  }

  runBtn && runBtn.addEventListener('click', run);

  clearBtn && clearBtn.addEventListener('click', ()=>{
    htmlEd.value = '';
    if(cssEd) cssEd.value = '';
    if(jsEd) jsEd.value = '';
    frame.srcdoc = '<div style="font-family:system-ui;padding:16px;color:#6b7280">Алдымен HTML/CSS/JS код жазыңыз, сосын “Іске қосу” басыңыз.</div>';
    showNotice(notice, 'Өрістер тазартылды.');
  });

  sampleBtn && sampleBtn.addEventListener('click', ()=>{
    htmlEd.value = SAMPLE_HTML;
    if(cssEd) cssEd.value = SAMPLE_CSS;
    if(jsEd) jsEd.value = SAMPLE_JS;
    showNotice(notice, 'Үлгі код жүктелді. Енді “Іске қосу” басыңыз.');
  });

  // Ctrl+Enter / Cmd+Enter арқылы іске қосу
  const editors = [htmlEd, cssEd, jsEd].filter(Boolean);
  editors.forEach(ed=>{
    ed.addEventListener('keydown', (e)=>{
      if((e.ctrlKey || e.metaKey) && e.key === 'Enter'){
        run();
      }
    });
  });

  // Алғашқы ашылғандағы жазу
  frame.srcdoc = '<div style="font-family:system-ui;padding:16px;color:#6b7280">Алдымен HTML/CSS/JS код жазыңыз, сосын “Іске қосу” басыңыз.</div>';
}

/* ============================
   Теория бетінің интерактивтері
============================ */
function initTheoryDemos(){
  const btn = document.querySelector('#jsDemoBtn');
  const out = document.querySelector('#jsDemoOut');
  if(btn && out){
    let n = 0;
    btn.addEventListener('click', ()=>{
      n++;
      out.textContent = `Батырма ${n} рет басылды. Бұл — DOM арқылы мәтінді өзгерту мысалы.`;
    });
  }

  const pad = document.querySelector('#padRange');
  const mar = document.querySelector('#marRange');
  const box = document.querySelector('#boxDemo');
  const padVal = document.querySelector('#padVal');
  const marVal = document.querySelector('#marVal');

  function applyBox(){
    if(!(pad && mar && box)) return;
    const p = Number(pad.value);
    const m = Number(mar.value);
    box.style.padding = p + 'px';
    box.style.margin = m + 'px';
    if(padVal) padVal.textContent = p + 'px';
    if(marVal) marVal.textContent = m + 'px';
  }
  if(pad && mar && box){
    pad.addEventListener('input', applyBox);
    mar.addEventListener('input', applyBox);
    applyBox();
  }
}

function initTheorySidebarMenu(){
  const wrap = document.getElementById('theorySplit');
  if(!wrap) return;

  const buttons = Array.from(wrap.querySelectorAll('.topicNavBtn'));
  const lessons = Array.from(wrap.querySelectorAll('.lesson'));
  if(!buttons.length || !lessons.length) return;

  const detailsMap = new Map();
  lessons.forEach(lesson=>{
    const det = lesson.querySelector('details.lessonDetails');
    if(det) detailsMap.set(lesson.id, det);
  });

  function setActive(id){
    buttons.forEach(btn => btn.classList.toggle('active', btn.dataset.target === id));
  }

  function openLesson(id, toggleAllowed=false){
    const det = detailsMap.get(id);
    if(!det) return;

    const wasOpen = det.hasAttribute('open');

    detailsMap.forEach((d, key)=>{
      if(key !== id) d.removeAttribute('open');
    });

    if(toggleAllowed && wasOpen){
      det.removeAttribute('open');
      setActive('');
    }else{
      det.setAttribute('open', '');
      setActive(id);
    }
  }

  buttons.forEach(btn=>{
    btn.addEventListener('click', ()=> openLesson(btn.dataset.target, true));
  });

  detailsMap.forEach((det, id)=>{
    det.addEventListener('toggle', ()=>{
      if(det.open) setActive(id);
    });
  });
}

function logout(){
  try{ localStorage.removeItem(key('current_user')); }catch(_){ }
  try{ localStorage.removeItem(key('users')); }catch(_){ }
  try{
    Object.keys(localStorage).forEach(k=>{
      if(k.startsWith(APP_NS + '_progress_')) localStorage.removeItem(k);
    });
  }catch(_){ }
  try{ location.replace('register.html'); }catch(e){ location.href = 'register.html'; }
}

function renderProfile(){
  const container = document.querySelector('.profileContainer');
  if(!container) return;

  const u = currentUser();
  if(u && u.name){
    const letter = String(u.name || '').trim().charAt(0).toUpperCase() || '•';
    container.innerHTML = `
      <div class="profileBlock" role="region" aria-label="Пайдаланушы">
        <div class="profileAvatar" aria-hidden="true">${letter}</div>
        <div class="profileMeta">
          <div class="profileName" title="${escapeHtml(u.name)}">${escapeHtml(u.name)}</div>
          <a class="profileLink" href="profile.html">Профиль</a>
        </div>
        <button class="logoutBtn" type="button" id="logoutBtn">Шығу</button>
      </div>
    `;
    container.querySelector('#logoutBtn')?.addEventListener('click', logout);
  }else{
    container.innerHTML = '';
  }
}

/* ============================
   ПРОФИЛЬ БЕТІ ЖӘНЕ АВТОМАТТЫ САҚТАУ
============================ */
function initProfilePage(){
  const form = document.getElementById('profileForm');
  if(!form) return;
  const u = currentUser();
  if(!u || !u.login) return;

  function loadProfileData() {
    const users = usersList();
    const record = users.find(x => x.login === u.login) || {};
    
    const setVal = (id, v) => { const el = document.getElementById(id); if(el) el.value = v ?? ''; };
    setVal('profName', record.name || u.name || '');
    setVal('profLogin', record.login || u.login || '');
    setVal('birthDate', record.birthDate || ''); 
    setVal('school', record.school || '');
    setVal('grade', record.grade || '');
  }

  loadProfileData();

  function renderProgress(){
    const p = readProgress(u.login);
    const pct = progressPercent(p);
    const fill = document.getElementById('progressFill');
    const pctEl = document.getElementById('progressPercent');
    const list = document.getElementById('progressList');

    if(fill) fill.style.width = pct + '%';
    if(pctEl) pctEl.textContent = pct + '%';

    if(list){
      const labels = {
        l1:'1. HTML әзірлеу әдістері', 
        l2:'2. Мәтінді форматтау', 
        l3:'3. Кестелер құру', 
        l4:'4. CSS негіздері', 
        l5:'5. Мультимедиа', 
        l6:'6. Скрипттер (JavaScript)'
      };
      list.innerHTML = Object.keys(labels).map(k=>{
        const score = p.lessons[k] || 0;
        const isDone = score === 10;
        return `<div class="pRow ${isDone?'done':''}"><span>${labels[k]}</span><b>${score}/10 ${isDone?'✅':''}</b></div>`;
      }).join('');
    }
  }
  renderProgress();

  function saveProfileData(showNotification = false) {
    const usersArr = usersList();
    const record = usersArr.find(x => x.login === u.login) || {};
    
    const updated = {
      ...record,
      name: (document.getElementById('profName')?.value || '').trim(),
      login: u.login,
      birthDate: (document.getElementById('birthDate')?.value || '').trim(),
      school: (document.getElementById('school')?.value || '').trim(),
      grade: (document.getElementById('grade')?.value || '').trim(),
    };

    const idx = usersArr.findIndex(x => x.login === u.login);
    if(idx >= 0) usersArr[idx] = updated; 
    else usersArr.push(updated);
    
    saveUsersList(usersArr);
    setCurrentUser({name: updated.name, login: updated.login});

    if (showNotification) {
      const notice = document.getElementById('profileNotice');
      if (notice) {
        notice.textContent = 'Деректер сақталды ✅';
        notice.className = 'notice is-success show';
        setTimeout(() => notice.classList.remove('show'), 3000);
      }
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    saveProfileData(true);
  });

  const inputs = form.querySelectorAll('input');
  inputs.forEach(input => {
    input.addEventListener('change', () => saveProfileData(false));
  });
}

function initPasswordToggles(){
  const btns = Array.from(document.querySelectorAll(".passToggle, .passToggleBtn, .passtoggle"));
  if(!btns.length) return;
  btns.forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const targetId = btn.getAttribute("data-target") || btn.getAttribute("aria-controls");
      const input = targetId ? document.getElementById(targetId) : btn.previousElementSibling;
      if(!input) return;
      const isPass = input.getAttribute("type") === "password";
      input.setAttribute("type", isPass ? "text" : "password");
      btn.textContent = isPass ? "Жасыру" : "Көрсету";
      btn.setAttribute("aria-pressed", isPass ? "true" : "false");
    });
  });
}

document.addEventListener('DOMContentLoaded', ()=>{
  if(!requireAuthGate()) return;
  initUserUI();
  initPageTransitions();
  initSlideshows();
  initRegister();
  initFeedback();
  initQuizzes();
  initTestsSidebarMenu();
  initTrainer();
  initTheoryDemos();
  initTheorySidebarMenu();
  renderProfile();
  initProfilePage();
  initPasswordToggles();
});

// ============================
// AI Chatbot Widget (OpenAI)
// ============================
function initAIChatbot() {
  const OPENAI_API_KEY = '';
  const SYSTEM_PROMPT = `Сен "Web жобалау" онлайн оқулығының көмекшісісің. Сенің мақсатың - оқушыларға HTML, CSS және JavaScript бойынша сұрақтарға қазақ тілінде түсінікті, қысқа әрі мектеп бағдарламасына сай жауап беру. Егер сұрақ веб-жобалауға қатыссыз болса, сыпайы түрде тек оқулық тақырыптары бойынша көмектесе алатыныңды айт.`;
  
  const widgetContainer = document.createElement('div');
  widgetContainer.id = 'ai-widget-container';
  widgetContainer.innerHTML = `
    <div id="ai-chat-window" class="hidden">
      <div class="ai-chat-header">
        <div class="ai-chat-title"><span></span> ЖИ Көмекші</div>
        <button class="ai-close-btn" id="ai-close-btn">×</button>
      </div>
      <div class="ai-chat-messages" id="ai-messages">
        <div class="ai-msg bot">Сәлем! Мен осы оқулықтың жасанды интеллект көмекшісімін. HTML, CSS немесе JS туралы қандай сұрағыңыз бар?</div>
      </div>
      <div class="ai-chat-input-area">
        <input type="text" id="ai-input" placeholder="Сұрағыңызды жазыңыз..." autocomplete="off">
        <button id="ai-send-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
        </button>
      </div>
    </div>
    <button id="ai-chat-toggle" aria-label="ЖИ чатын ашу">
      <span class="ai-icon-alt">AI</span>
    </button>
  `;
  document.body.appendChild(widgetContainer);

  const toggleBtn = document.getElementById('ai-chat-toggle');
  const chatWindow = document.getElementById('ai-chat-window');
  const closeBtn = document.getElementById('ai-close-btn');
  const inputField = document.getElementById('ai-input');
  const sendBtn = document.getElementById('ai-send-btn');
  const messagesArea = document.getElementById('ai-messages');

  let isChatOpen = false;

  function toggleChat() {
    isChatOpen = !isChatOpen;
    if (isChatOpen) {
      chatWindow.classList.remove('hidden');
      inputField.focus();
    } else {
      chatWindow.classList.add('hidden');
    }
  }

  toggleBtn.addEventListener('click', toggleChat);
  closeBtn.addEventListener('click', toggleChat);

  function addMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `ai-msg ${sender}`;
    msgDiv.textContent = text;
    messagesArea.appendChild(msgDiv);
    messagesArea.scrollTop = messagesArea.scrollHeight;
  }

  async function sendMessage() {
    const text = inputField.value.trim();
    if (!text) return;
    addMessage(text, 'user');
    inputField.value = '';

    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'ai-typing';
    typingIndicator.textContent = 'Жауап іздеуде...';
    messagesArea.appendChild(typingIndicator);
    messagesArea.scrollTop = messagesArea.scrollHeight;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: text }
          ]
        })
      });

      const data = await response.json();
      typingIndicator.remove();

      if (response.ok && data.choices && data.choices.length > 0) {
        addMessage(data.choices[0].message.content, 'bot');
      } else {
        addMessage('Кешіріңіз, қате шықты: ' + (data.error?.message || 'Белгісіз қате'), 'bot');
      }
    } catch (error) {
      typingIndicator.remove();
      addMessage('Қате шықты. Интернет байланысын немесе API кілтін тексеріңіз.', 'bot');
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  inputField.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
}
setTimeout(initAIChatbot, 100);