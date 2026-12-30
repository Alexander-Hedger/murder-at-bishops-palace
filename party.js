const rooms = ['The Billiards Room / The Library','The Parlour / The Conservatory','The Dining Room / The Gallery','The Study / The Drawing Room'];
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
panel.className = 'shell';
tabs.className = 'tabs-bar';
tabs.innerHTML = `<div role="tablist" class="tablist">
  <button type="button" data-tab="cards" class="tab-btn active">
    <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">style</span><span>My Cards</span>
  </button>
  <button type="button" data-tab="round" class="tab-btn">
    <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">hourglass_top</span><span>This Round</span>
  </button>
</div>`;
app.before(tabs, panel); panel.hidden = tabs.hidden = true;
const tab = n => {
  const isRound = n === 'round';
  panel.hidden = !isRound; app.hidden = isRound;
  tabs.querySelectorAll('[data-tab]').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === n);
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
  const cls = tone === 'danger' ? 'btn-danger' : tone === 'secondary' ? 'btn-secondary' : 'btn-primary';
  return `<button type="button" class="btn ${cls}" ${attr} ${off?'disabled':''}>${label}</button>`;
};
const picker = () => `<div style="display:flex;flex-direction:column;gap:8px">` + [[0,12],[12,19],[19,27]].map(([a,b],i) =>
  `<select class="field" data-pick="${i}">${names.slice(a,b).map((x,k)=>`<option value="${a+k}" ${choice[i]===a+k?'selected':''}>${x}</option>`).join('')}</select>`).join('') + `</div>`;
const who = c => people[c][0];

function draw(){
  const p = s.phase; let h = '';
  if (s.wrong !== null) {
    h += `<article class="card card-wine">
      <h2 class="display-title" style="font-size:20px;color:var(--wine-text)">${who(s.wrong)} was wrong</h2>
      <p style="font-size:14px">2 shots and the dunce hat.</p>
    </article>`;
  }
  if (p === 'lobby') {
    h += `<section class="card" style="text-align:center;padding:20px">
      <span class="eyebrow">Waiting in the Parlour</span>
      <h1 class="display-title" style="font-size:28px">${s.joined} of 12 have arrived</h1>
      <p style="font-size:14px;color:var(--muted)">Introduce yourself and shout your alibi.</p>
    </section>`;
  }
  if (p === 'move' || p === 'round') {
    h += `<section class="round-banner">
      <div style="display:flex;flex-direction:column;gap:2px">
        <span class="eyebrow eyebrow-muted">${p==='move'?'Move Phase':'Investigation Phase'}</span>
        <h1 class="display-title">Round ${s.round} of 12</h1>
      </div>
      <div class="clock-pill">
        <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">timer</span>
        <span id="clock"></span>
      </div>
    </section>`;
  }
  if (s.accuser !== null) {
    h += `<section class="card card-wine">
      <h2 class="display-title" style="font-size:22px;color:var(--wine-text)">${who(s.accuser)} is heading to the Hallway</h2>
      <p style="font-size:14px">The clock is paused.</p>
      ${s.accuser === s.chr ? picker() + btn('Make my accusation','data-guess',false,'primary') : ''}
    </section>`;
  } else if (p === 'move') {
    h += `<section style="display:flex;flex-direction:column;gap:10px">
      <div class="sec-head"><h2>Choose a Room</h2></div>
      <p style="font-size:12px;color:var(--muted)">Get to a room, then tap it.</p>
      <div class="grid-2">` + rooms.map((r,i) => {
        const active = s.room === i, full = s.counts[i] >= 3 && !active;
        return `<button type="button" class="room-card ${active?'active':''}" data-room="${i}" ${full?'disabled':''}>
          <div>
            <div class="room-name">${r}</div>
            <div class="mono-pill" style="margin-top:4px">${s.counts[i]} / 3 guests</div>
          </div>
          <div class="room-foot">
            <span>${active?'Your Room':full?'Full':'Open'}</span>
            ${active?'<span class="material-symbols-outlined" style="font-size:18px;font-variation-settings:\'FILL\' 1;" aria-hidden="true">check_circle</span>':''}
          </div>
        </button>`;
      }).join('') + `</div></section>`;
  } else if (p === 'round') {
    h += `<article class="card card-wine">
      <div style="display:flex;align-items:center;gap:8px">
        <span class="material-symbols-outlined" style="font-size:20px" aria-hidden="true">local_bar</span>
        <h2 style="font-size:16px;font-weight:600">Speakeasy: ${rooms[s.speak]}</h2>
      </div>
      <p style="font-size:14px">Contraband spotted, all guests there drink 1 sip now!</p>
    </article>`;
    if (s.room !== null) {
      h += `<div class="card" style="padding:14px 16px;font-size:14px">
        <p>You are in <strong style="color:var(--brass)">${rooms[s.room]}</strong>. Suggest <strong style="color:var(--brass)">${names[19+2*s.room]}</strong> or <strong style="color:var(--brass)">${names[20+2*s.room]}</strong>.</p>
      </div>`;
    }
    if (s.round === 1) h += '<p style="font-size:12px;color:var(--muted);padding:0 2px">Warm-up: Suggestions only.</p>';
    if (s.event !== null) {
      h += `<article class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h2 class="display-title" style="font-size:20px">${events[s.event][0]}</h2>
          <span class="eyebrow eyebrow-muted">Parlour Rule</span>
        </div>
        <p style="font-size:14px">${events[s.event][1]}</p>
      </article>`;
    }
    if (s.round % 2 === 0) {
      h += `<section style="display:flex;flex-direction:column;gap:8px">
        <div class="sec-head">
          <h2>Gossip</h2>
          <span style="font-size:12px;color:var(--muted)">Ask aloud, then tap</span>
        </div>` +
        (s.picked ? '<p style="font-size:14px;color:var(--muted)">You have gossiped this round.</p>' :
          s.mates.length ? s.mates.map(c => btn(who(c), `data-gossip="${c}"`, false, 'secondary')).join('') : '<p style="font-size:14px;color:var(--muted)">Nobody is in your room.</p>') +
      `</section>`;
    }
  } else if (p === 'finale') {
    h += `<section class="card card-brass">
      <h1 class="display-title" style="font-size:24px">Final guess</h1>
      ${s.final ? '<p style="font-size:14px;color:var(--muted)">Locked in. Wait for the envelope.</p>' : picker() + btn('Lock in my guess','data-guess')}
    </section>`;
  } else if (p === 'over') {
    const env = s.envelope;
    h += `<section class="card" style="background:var(--paper);color:var(--ink);border:2px solid var(--wine);text-align:center;padding:20px">
      <span class="eyebrow" style="color:var(--wine)">Case Closed</span>
      <h1 class="paper-title">The envelope</h1>
      <p class="paper-sub" style="font-size:18px">${env.map(i=>names[i]).join(' · ')}</p>
      ${s.winner !== null
        ? `<h2 class="paper-title" style="font-size:20px">${who(s.winner)} solved it!</h2><p style="font-size:14px">Everyone else takes 1 shot. The winner hands out 3 bonus shots.</p>`
        : `<h2 class="paper-title" style="font-size:20px">${s.final && String(s.final) === String(env) ? 'You solved it!' : 'Wrong: take 1 shot'}</h2>`}
      <div style="padding-top:10px;border-top:1px solid rgba(122,32,48,0.3)">
        <h2 class="paper-sub" style="font-size:20px">${who(env[0])} is the murderer</h2>
        <p style="font-size:12px;margin-top:4px">1 extra shot (water or non-alcoholic is fine).</p>
      </div>
    </section>`;
  }
  if (s.dunce && p !== 'over') {
    h += '<p class="card card-low" style="padding:12px;font-size:12px;color:var(--muted)">Dunce: no Suggestions or early accusations. Keep flashing cards and gossiping.</p>';
  } else if ((p === 'move' || p === 'round') && s.accuser === null) {
    h += `<section style="padding-top:12px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:8px">${btn('Heading to Hallway','data-hall',false,'danger')}</section>`;
  }

  const open = panel.querySelector('#host')?.open ? 'open' : '';
  const old = panel.querySelector('#rules');
  h += rulesCard(old ? old.open : p === 'lobby');
  h += '<details id="host" '+open+' class="card card-low" style="margin-top:8px"><summary>Host controls</summary><div style="display:flex;flex-direction:column;gap:8px;padding-top:12px">';
  if (!code) h += '<input id="hcode" type="password" placeholder="Host code" class="field">' + btn('Unlock','data-unlock',false,'secondary');
  else if (s.accuser !== null) h += btn('Cancel stuck accusation','data-host="unstick"',false,'secondary');
  else if (p !== 'over') h += btn({lobby:'Start round 1', move:'Round Begins', round:s.round<12?'Next move phase':'Go to final guesses', finale:'Open the envelope'}[p], 'data-host="next"', false, 'secondary');
  if (code) h += btn('Start a new game','data-restart',false,'danger');
  panel.innerHTML = h + '</div></details><p id="pmsg" class="err"></p>';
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
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div class="mini-pic">${pic(+d.gossip)}</div>
          <h1 class="paper-sub">${who(+d.gossip)} whispers:</h1>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:16px">
          ${got.map(i=>`<div class="whisper" style="display:flex;flex-direction:column;align-items:center;gap:8px">${pic(i)}<h1 class="paper-title" style="font-size:24px">${names[i]}</h1></div>`).join('') || '<p style="font-size:16px">Nothing new to tell.</p>'}
        </div>
        <button class="btn-paper-outline" data-close>Done</button>`);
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
