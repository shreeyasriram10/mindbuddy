// MindBuddy — Main JavaScript
// Features: Dark mode, mood tracking (localStorage), affirmations, tips,
// breathing exercise, contact form validation, analytics, modal, and UI interactions.

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const loading = document.getElementById('loading');
  const darkToggle = document.getElementById('darkToggle');
  const mobileToggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');
  const moodGrid = document.getElementById('moodGrid');
  const moodMsg = document.getElementById('moodMessage');
  const moodHistory = document.getElementById('moodHistory');
  const genAffirm = document.getElementById('genAffirm');
  const affirmationText = document.getElementById('affirmationText');
  const genTip = document.getElementById('genTip');
  const tipText = document.getElementById('tipText');
  const startBreath = document.getElementById('startBreath');
  const stopBreath = document.getElementById('stopBreath');
  const breathCircle = document.getElementById('breathCircle');
  const breathInstr = document.getElementById('breathInstr');
  const getHelp = document.getElementById('getHelp');
  const modal = document.getElementById('modal');
  const closeModal = document.getElementById('closeModal');
  const contactForm = document.getElementById('contactForm');
  const formMsg = document.getElementById('formMsg');
  const backToTop = document.getElementById('backToTop');

  // Loading
  setTimeout(()=>{loading.classList.add('hidden');},700);

  // Mobile nav
  mobileToggle.addEventListener('click', ()=>{
    navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
  });

  // Smooth scroll + active link
  document.querySelectorAll('.nav-link').forEach(a=>{
    a.addEventListener('click', (e)=>{
      e.preventDefault();
      const id = a.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      if(el) el.scrollIntoView({behavior:'smooth',block:'start'});
      document.querySelectorAll('.nav-link').forEach(n=>n.classList.remove('active'));
      a.classList.add('active');
    });
  });

  // Dark mode
  const savedTheme = localStorage.getItem('mb_theme');
  if(savedTheme === 'dark') document.body.classList.add('dark');
  darkToggle.addEventListener('click', ()=>{
    document.body.classList.toggle('dark');
    localStorage.setItem('mb_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  });

  // Mood logic
  const moodMsgs = {
    happy: 'Keep shining. Your positivity makes a difference.',
    good: 'Nice progress — celebrate the little wins.',
    neutral: 'A steady day is progress too. Be gentle with yourself.',
    sad: "It's okay to slow down. Better days are ahead.",
    stressed: 'Take one small break. Breathe. This will pass.'
  };

  function renderHistory(){
    const data = JSON.parse(localStorage.getItem('mb_moods')||'[]');
    moodHistory.innerHTML = '';
    data.slice().reverse().slice(0,8).forEach(item=>{
      const li = document.createElement('li');
      li.textContent = `${new Date(item.t).toLocaleDateString()} — ${item.m}`;
      moodHistory.appendChild(li);
    });
    // analytics
    updateAnalytics();
  }

  moodGrid.querySelectorAll('.mood-card').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      moodGrid.querySelectorAll('.mood-card').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      const m = btn.dataset.mood;
      moodMsg.textContent = moodMsgs[m] || 'Thanks for checking in.';
      saveMood(m);
      // micro interaction
      btn.animate([{transform:'scale(1)'},{transform:'scale(1.06)'},{transform:'scale(1)'}],{duration:320,easing:'ease-out'});
    });
  });

  function saveMood(mood){
    const arr = JSON.parse(localStorage.getItem('mb_moods')||'[]');
    arr.push({m:mood,t:Date.now()});
    localStorage.setItem('mb_moods', JSON.stringify(arr));
    renderHistory();
    // update score
    animateScore();
  }

  // Goals
  const goalsEl = document.getElementById('goals');
  const goalBar = document.getElementById('goalBar');
  const goalPct = document.getElementById('goalPct');
  function loadGoals(){
    const stored = JSON.parse(localStorage.getItem('mb_goals')||'{}');
    goalsEl.querySelectorAll('input').forEach(inp=>{
      const g = inp.dataset.goal;
      inp.checked = !!stored[g];
      inp.addEventListener('change', ()=>{
        stored[g]=inp.checked;localStorage.setItem('mb_goals', JSON.stringify(stored));updateGoalProgress();});
    });
    updateGoalProgress();
  }
  function updateGoalProgress(){
    const inputs = goalsEl.querySelectorAll('input');
    const total = inputs.length;let done=0;inputs.forEach(i=>{if(i.checked) done++});
    const pct = Math.round((done/total)*100);
    goalBar.style.width = pct+'%';
    goalPct.textContent = pct+'% complete';
  }

  // Affirmations
  const affirmations = [
    'You are stronger than you think.',
    'Progress matters more than perfection.',
    'Every day is a fresh start.',
    'Your feelings are valid.',
    'You are worthy of care and kindness.'
  ];
  genAffirm.addEventListener('click', ()=>{
    const a = affirmations[Math.floor(Math.random()*affirmations.length)];
    affirmationText.classList.remove('fade');
    void affirmationText.offsetWidth;
    affirmationText.textContent = a;
    affirmationText.animate([{opacity:0},{opacity:1}],{duration:420});
  });

  // Tips
  const tips = ['Take a 5-minute break.','Drink more water.','Go for a short walk.','Practice gratitude today.','Stretch for two minutes.'];
  genTip.addEventListener('click', ()=>{ tipText.textContent = tips[Math.floor(Math.random()*tips.length)]; });

  // Breathing
  let breathInterval=null;let phase=0;const phases=['INHALE','HOLD','EXHALE'];
  function breatheStep(){
    const p = phase%3; const label = phases[p];
    breathInstr.textContent = label;
    if(p===0){ breathCircle.style.transform='scale(1.15)'; }
    if(p===1){ breathCircle.style.transform='scale(1.05)'; }
    if(p===2){ breathCircle.style.transform='scale(0.8)'; }
    phase++;
  }
  startBreath.addEventListener('click', ()=>{
    if(breathInterval) return;
    breatheStep();
    breathInterval = setInterval(breatheStep,4000);
  });
  stopBreath.addEventListener('click', ()=>{ clearInterval(breathInterval);breathInterval=null;breathInstr.textContent='Stopped';breathCircle.style.transform='scale(1)'; });

  // Modal
  getHelp.addEventListener('click', ()=>{ modal.setAttribute('aria-hidden','false'); });
  closeModal.addEventListener('click', ()=>{ modal.setAttribute('aria-hidden','true'); });

  // Contact form
  contactForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();
    if(!name||!email||!message){ formMsg.textContent='Please complete all fields.'; formMsg.style.color='crimson'; return; }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ formMsg.textContent='Please enter a valid email.'; formMsg.style.color='crimson'; return; }
    formMsg.style.color='green'; formMsg.textContent='Thanks! Your message was sent.';
    contactForm.reset();
  });

  // Analytics
  function updateAnalytics(){
    const data = JSON.parse(localStorage.getItem('mb_moods')||'[]');
    const map = {happy:0,good:0,neutral:0,sad:0,stressed:0};
    data.forEach(d=>{map[d.m] = (map[d.m]||0)+1});
    const total = data.length||1;
    const most = Object.keys(map).sort((a,b)=>map[b]-map[a])[0];
    document.getElementById('mostMood').textContent = most ? most.toUpperCase() : '—';
    const distList = document.getElementById('distList'); distList.innerHTML='';
    Object.keys(map).forEach(k=>{
      const div = document.createElement('div'); div.className='dist-item';
      const label = document.createElement('div'); label.style.minWidth='80px'; label.textContent=k;
      const barWrap = document.createElement('div'); barWrap.className='dist-bar';
      const fill = document.createElement('div'); fill.className='dist-fill';
      const pct = Math.round((map[k]/total)*100);
      fill.style.width = pct+'%';
      barWrap.appendChild(fill);
      const pctLabel = document.createElement('div'); pctLabel.style.marginLeft='8px'; pctLabel.textContent=pct+'%';
      div.appendChild(label);div.appendChild(barWrap);div.appendChild(pctLabel);
      distList.appendChild(div);
    });
    // weekly chart (simple)
    const wc = document.getElementById('weeklyChart'); wc.innerHTML='';
    const week = 7; for(let i=week-1;i>=0;i--){
      const day = document.createElement('div'); const d = new Date(); d.setDate(d.getDate()-i);
      const dayCount = data.filter(x=>new Date(x.t).toDateString()===d.toDateString()).length;
      day.className='week-bar'; day.style.display='inline-block'; day.style.width='12%'; day.style.marginRight='6px'; day.style.verticalAlign='bottom';
      day.style.height = Math.min(120, 20 + dayCount*18) + 'px'; day.style.background='linear-gradient(180deg,var(--secondary),var(--primary))'; day.style.borderRadius='8px';
      wc.appendChild(day);
    }
  }

  // Animated score
  function animateScore(){
    const scoreVal = document.getElementById('scoreValue');
    // compute simple score from goals + mood positivity
    const goals = JSON.parse(localStorage.getItem('mb_goals')||'{}');
    const goalCount = Object.keys(goals).length || 1; const done = Object.values(goals).filter(Boolean).length;
    const moods = JSON.parse(localStorage.getItem('mb_moods')||'[]');
    const moodScore = moods.slice(-5).reduce((s,m)=> s + ({happy:1,good:0.8,neutral:0.6,sad:0.3,stressed:0.2}[m.m]||0.5),0);
    const ms = Math.round(((done/goalCount)*40 + Math.min(5,moodScore)/5*60));
    let cur = 0; const target = Math.min(100,ms||50);
    const inter = setInterval(()=>{ cur += 2; scoreVal.textContent = cur + '%'; if(cur>=target) clearInterval(inter); },18);
  }

  // Back to top
  window.addEventListener('scroll', ()=>{
    if(window.scrollY>300) backToTop.style.display='block'; else backToTop.style.display='none';
    // reveal on scroll
    document.querySelectorAll('.reveal').forEach(el=>{ const r = el.getBoundingClientRect(); if(r.top < window.innerHeight - 80) el.classList.add('visible'); });
  });
  backToTop.addEventListener('click', ()=>window.scrollTo({top:0,behavior:'smooth'}));

  // Init
  loadGoals(); renderHistory(); updateAnalytics(); animateScore();

});
