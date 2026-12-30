const rooms = ['Drawing Room / Parlour','Dining Room / Pantry','Library / Study','Conservatory / Terrace'];
const events = [
 ['High Society Alibi','Poshest Victorian accent until the bell. Drop it mid-sentence: 1 sip.'],
 ['Single-Syllable Parlour','One-syllable words only (point at long names on your phone). Slip: 1 sip.'],
 ['Taboo Inquiry','Banned: “Pass”, “Card”, “Suspect”, “Weapon”, “Room”. Slip: 1 sip.'],
 ['No First-Person Pronouns','No “I”, “me” or “my” (“My dear…” is allowed in a formal address). Slip: 1 sip.'],
 ['Question-Only Parlour','Every sentence must be a question. Plain statement: 1 sip.'],
 ['Toast to the Deceased','Every witness who says “Pass” to your Suggestion costs you 1 small sip.'],
 ["Inspector's Audit",'If your 2 starting cards are the same category, take 1 sip (don’t say which).'],
 ['Hands Behind Backs','One hand behind your back until the bell. Drop the pose: 1 sip.'],
 ["Scapegoat's Burden",'1 sip each time your character is named in a Suggestion this round (max 2).'],
 ['Pinkies Up, Standards High','Pinky raised whenever holding glass or phone. Drop it: 1 sip.']];

const panel = document.createElement('main'), tabs = document.createElement('nav');
panel.className = 'w-full max-w-[460px] mx-auto flex flex-col gap-5';
tabs.className = 'sticky top-0 z-20 bg-surface w-full max-w-[460px] mx-auto pb-3 mb-3 border-b border-outline-variant';
tabs.innerHTML = `<div role="tablist" class="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant">
  <button data-tab="cards" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded font-label text-sm font-semibold transition">
    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">style</span><span>My Cards</span>
  </button>
  <button data-tab="round" class="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded font-label text-sm font-semibold transition">
    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">hourglass_top</span><span>This Round</span>
  </button>
</div>`;
app.before(tabs, panel); panel.hidden = tabs.hidden = true;
const tab = n => {
  const isRound = n === 'round';
  panel.hidden = !isRound; app.hidden = isRound;
  tabs.querySelectorAll('[data-tab]').forEach(b => {
    const active = b.dataset.tab === n;
    b.className = `inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded font-label text-sm font-semibold transition ${active ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'}`;
  });
};
tab('cards');

let s, sig = '', deadline = 0, code = '', choice = [0,12,19];
try { code = localStorage.getItem('code') || ''; } catch {}
const saveCode = v => { code = v; try { localStorage.setItem('code', v); } catch {} };

async function poll(){
  if (!token) { tabs.hidden = true; tab('cards'); sig = ''; return; }
  let n; try { n = await rpc('state', {t:token}); } catch { return; }
  if (!n) return;
  tabs.hidden = false;
  if (n.phase === 'move' || n.phase === 'round') deadline = Date.now() + n.left*1000;
  const key = JSON.stringify({...n, left:0});
  if (key === sig) return;
  if (s && (n.accuser !== s.accuser || n.phase !== s.phase || n.wrong !== s.wrong)) { show.hidden = true; tab('round'); }
  s = n; sig = key; draw();
}

const btn = (label, attr, off, tone='primary') => {
  const cls = tone === 'danger'
    ? 'bg-secondary text-on-secondary border border-outline'
    : tone === 'secondary'
      ? 'bg-surface-container text-primary border border-outline-variant hover:border-primary'
      : 'bg-primary text-on-primary';
  return `<button class="w-full min-h-[46px] px-4 py-2.5 rounded-lg font-label text-sm font-semibold transition hover:opacity-90 disabled:opacity-40 ${cls}" ${attr} ${off?'disabled':''}>${label}</button>`;
};
const picker = () => `<div class="flex flex-col gap-2">` + [[0,12],[12,19],[19,27]].map(([a,b],i) =>
  `<select class="w-full min-h-[46px] px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface font-body text-sm" data-pick="${i}">${names.slice(a,b).map((x,k)=>`<option value="${a+k}" ${choice[i]===a+k?'selected':''}>${x}</option>`).join('')}</select>`).join('') + `</div>`;
const who = c => people[c][0];

function draw(){
  const p = s.phase; let h = '';
  if (s.wrong !== null) {
    h += `<article class="p-4 rounded-xl bg-secondary-container border border-secondary flex flex-col gap-1">
      <h2 class="font-headline text-xl text-on-secondary-container">${who(s.wrong)} was wrong</h2>
      <p class="text-sm text-on-secondary-container">2 shots and the dunce hat.</p>
    </article>`;
  }
  if (p === 'lobby') {
    h += `<section class="p-5 rounded-xl bg-surface-container border border-outline-variant text-center flex flex-col gap-2">
      <span class="font-label text-xs uppercase tracking-wider text-primary">Waiting in the Parlour</span>
      <h1 class="font-display text-3xl text-primary">${s.joined} of 12 have arrived</h1>
      <p class="text-sm text-on-surface-variant">Introduce yourself and shout your alibi.</p>
    </section>`;
  }
  if (p === 'move' || p === 'round') {
    h += `<section class="flex items-center justify-between gap-3 p-4 rounded-xl bg-surface-container border border-outline-variant">
      <div class="flex flex-col gap-0.5">
        <span class="font-label text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">${p==='move'?'Move Phase':'Investigation Phase'}</span>
        <h1 class="font-display text-2xl text-primary">Round ${s.round} of 12</h1>
      </div>
      <div class="px-3 py-1.5 rounded-lg bg-surface-container-low border border-primary flex items-center gap-1.5">
        <span class="material-symbols-outlined text-primary text-[18px]" aria-hidden="true">timer</span>
        <span id="clock" class="font-mono text-lg font-semibold text-primary tabular-nums"></span>
      </div>
    </section>`;
  }
  if (s.accuser !== null) {
    h += `<section class="p-4 rounded-xl bg-secondary-container border border-secondary flex flex-col gap-3">
      <h2 class="font-headline text-2xl text-on-secondary-container">${who(s.accuser)} is heading to the Hallway</h2>
      <p class="text-sm text-on-secondary-container">The clock is paused.</p>
      ${s.accuser === s.chr ? picker() + btn('Make my accusation','data-guess',false,'primary') : ''}
    </section>`;
  } else if (p === 'move') {
    h += `<section class="flex flex-col gap-2.5">
      <h2 class="font-headline text-xl text-primary border-b border-primary pb-1">Choose a Room</h2>
      <p class="text-xs text-on-surface-variant">Get to a room, then tap it.</p>
      <div class="grid grid-cols-2 gap-2.5">` + rooms.map((r,i) => {
        const active = s.room === i, full = s.counts[i] >= 3 && !active;
        return `<button class="p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2 min-h-[92px] transition ${active ? 'bg-surface-container-high border-primary' : 'bg-surface-container border-outline-variant hover:border-primary'} disabled:opacity-40" data-room="${i}" ${full?'disabled':''}>
          <div>
            <div class="font-title text-sm font-semibold ${active?'text-primary':'text-on-surface'}">${r}</div>
            <div class="font-mono text-xs text-on-surface-variant tabular-nums mt-0.5">${s.counts[i]} / 3 guests</div>
          </div>
          <div class="flex items-center justify-between text-xs font-label font-semibold ${active?'text-primary':'text-on-surface-variant'}">
            <span>${active?'Your Room':full?'Full':'Open'}</span>
            ${active?'<span class="material-symbols-outlined text-[18px]" style="font-variation-settings:\'FILL\' 1;" aria-hidden="true">check_circle</span>':''}
          </div>
        </button>`;
      }).join('') + `</div></section>`;
  } else if (p === 'round') {
    h += `<article class="p-4 rounded-xl bg-secondary-container border border-secondary flex flex-col gap-1.5">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-on-secondary-container text-[20px]" aria-hidden="true">local_bar</span>
        <h2 class="font-title text-base font-semibold text-on-secondary-container">Speakeasy: ${rooms[s.speak]}</h2>
      </div>
      <p class="text-sm text-on-secondary-container">Contraband spotted, all guests there drink 1 sip now!</p>
    </article>`;
    if (s.room !== null) {
      h += `<div class="p-3.5 rounded-xl bg-surface-container border border-outline-variant text-sm text-on-surface">
        You are in the <strong class="text-primary font-semibold">${rooms[s.room]}</strong>. Suggest the <strong class="text-primary font-semibold">${names[19+2*s.room]}</strong> or the <strong class="text-primary font-semibold">${names[20+2*s.room]}</strong>.
      </div>`;
    }
    if (s.round === 1) h += '<p class="text-xs text-on-surface-variant px-1">Warm-up: Suggestions only.</p>';
    if (s.event !== null) {
      h += `<article class="p-4 rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-headline text-xl text-primary">${events[s.event][0]}</h2>
          <span class="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">Parlour Rule</span>
        </div>
        <p class="text-sm text-on-surface">${events[s.event][1]}</p>
      </article>`;
    }
    if (s.round % 2 === 0) {
      h += `<section class="flex flex-col gap-2">
        <div class="flex items-baseline justify-between border-b border-primary pb-1">
          <h2 class="font-headline text-2xl text-primary">Gossip</h2>
          <span class="font-label text-xs text-on-surface-variant">Ask aloud, then tap</span>
        </div>` +
        (s.picked ? '<p class="text-sm text-on-surface-variant">You have gossiped this round.</p>' :
          s.mates.length ? s.mates.map(c => btn(who(c), `data-gossip="${c}"`, false, 'secondary')).join('') : '<p class="text-sm text-on-surface-variant">Nobody is in your room.</p>') +
      `</section>`;
    }
  } else if (p === 'finale') {
    h += `<section class="p-4 rounded-xl bg-surface-container border border-primary flex flex-col gap-3">
      <h1 class="font-display text-2xl text-primary">Final guess</h1>
      ${s.final ? '<p class="text-sm text-on-surface-variant">Locked in. Wait for the envelope.</p>' : picker() + btn('Lock in my guess','data-guess')}
    </section>`;
  } else if (p === 'over') {
    const env = s.envelope;
    h += `<section class="p-5 rounded-xl bg-paper text-on-paper border-2 border-secondary flex flex-col gap-3 text-center">
      <span class="font-label text-xs uppercase tracking-widest text-secondary">Case Closed</span>
      <h1 class="font-display text-3xl text-on-paper">The envelope</h1>
      <p class="font-headline text-lg text-secondary">${env.map(i=>names[i]).join(' · ')}</p>
      ${s.winner !== null
        ? `<h2 class="font-headline text-xl text-on-paper">${who(s.winner)} solved it!</h2><p class="text-sm">Everyone else takes 1 shot. The winner hands out 3 bonus shots.</p>`
        : `<h2 class="font-headline text-xl text-on-paper">${s.final && String(s.final) === String(env) ? 'You solved it!' : 'Wrong: take 1 shot'}</h2>`}
      <div class="pt-2 border-t border-secondary/30">
        <h2 class="font-headline text-xl text-secondary">${who(env[0])} is the murderer</h2>
        <p class="text-xs mt-1">1 extra shot (water or non-alcoholic is fine).</p>
      </div>
    </section>`;
  }
  if (s.dunce && p !== 'over') {
    h += '<p class="p-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant">Dunce: no Suggestions or early accusations. Keep flashing cards and gossiping.</p>';
  } else if ((p === 'move' || p === 'round') && s.accuser === null) {
    h += `<section class="pt-3 border-t border-outline-variant flex flex-col gap-2">${btn('Heading to Hallway','data-hall',false,'danger')}</section>`;
  }

  const open = panel.querySelector('details')?.open ? 'open' : '';
  h += '<details '+open+' class="mt-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant"><summary class="font-label text-xs uppercase tracking-wider text-on-surface-variant cursor-pointer select-none">Host controls</summary><div class="flex flex-col gap-2 pt-3">';
  if (!code) h += '<input id="hcode" type="password" placeholder="Host code" class="w-full min-h-[44px] px-3 py-2 rounded-lg bg-surface border border-outline-variant text-on-surface text-sm">' + btn('Unlock','data-unlock',false,'secondary');
  else if (s.accuser !== null) h += btn('Cancel stuck accusation','data-host="unstick"',false,'secondary');
  else if (p !== 'over') h += btn({lobby:'Start round 1', move:'Round Begins', round:s.round<12?'Next move phase':'Go to final guesses', finale:'Open the envelope'}[p], 'data-host="next"', false, 'secondary');
  if (code) h += btn('Start a new game','data-restart',false,'danger');
  panel.innerHTML = h + '</div></details><p id="pmsg" class="text-error text-sm empty:hidden"></p>';
  tick();
}

function tick(){
  const c = document.getElementById('clock'); if (!c || !s) return;
  const t = s.accuser !== null ? s.left : Math.max(0, Math.ceil((deadline - Date.now())/1000));
  c.textContent = `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;
}

panel.addEventListener('change', e => { if (e.target.dataset.pick) choice[e.target.dataset.pick] = +e.target.value; });
document.addEventListener('click', async e => {
  if (e.target.closest('[data-new]')) return saveCode(document.getElementById('code').value);
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.tab) return tab(d.tab);
  if (!panel.contains(b)) return;
  const confirmFirst = 'hall' in d || 'guess' in d || 'restart' in d || d.host;
  if (confirmFirst && !d.sure) { d.sure = 1; b.textContent = 'restart' in d ? 'Tap again to wipe this game' : 'Tap again to confirm'; return; }
  try {
    if ('unlock' in d) { saveCode(document.getElementById('hcode').value); draw(); }
    if ('restart' in d) {
      await rpc('new_game', {code});
      keep(null); s = null; sig = ''; last = '';
      await load();
    }
    if (d.room) await rpc('claim_room', {t:token, r:+d.room});
    if (d.host) await rpc('host', {code, act:d.host, seen_phase:s.phase, seen_round:s.round});
    if ('hall' in d) await rpc('head_to_hallway', {t:token});
    if ('guess' in d) await rpc('guess', {t:token, c:choice});
    if (d.gossip) {
      const got = await rpc('gossip', {t:token, partner:+d.gossip});
      show.innerHTML = cardFrame(`
        <div class="flex flex-col items-center gap-2">
          <div class="mini-pic">${pic(+d.gossip)}</div>
          <h1 class="font-headline text-xl text-secondary">${who(+d.gossip)} whispers:</h1>
        </div>
        <div class="flex flex-col items-center gap-4 my-4">
          ${got.map(i=>`<div class="whisper flex flex-col items-center gap-2">${pic(i)}<h1 class="font-display text-2xl text-on-paper">${names[i]}</h1></div>`).join('') || '<p class="text-base text-on-paper">Nothing new to tell.</p>'}
        </div>
        <button class="w-full min-h-[48px] px-6 py-3 rounded-lg border-2 border-secondary bg-paper text-secondary font-label font-semibold text-sm hover:bg-secondary hover:text-on-secondary transition" data-close>Done</button>`);
      show.hidden = false; load();
    }
    await poll();
  } catch (err) {
    if (err.message.includes('host code')) { saveCode(''); draw(); }
    const m = document.getElementById('pmsg'); if (m) m.textContent = err.message;
  }
});

if (db) {
  poll(); setInterval(() => { if (!document.hidden) poll(); }, 2500);
  setInterval(tick, 500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
}
