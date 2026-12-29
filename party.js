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
tabs.innerHTML = '<button data-tab="cards">My Cards</button> <button data-tab="round">This Round</button>';
tabs.style.cssText = 'max-width:460px;margin:0 auto 16px;text-align:center';
app.before(tabs, panel); panel.hidden = tabs.hidden = true;
const tab = n => { panel.hidden = n !== 'round'; app.hidden = n === 'round'; };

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

const btn = (label, attr, off) => `<button class="wide" ${attr} ${off?'disabled':''}>${label}</button>`;
const picker = () => [[0,12],[12,19],[19,27]].map(([a,b],i) =>
  `<select class="wide" data-pick="${i}">${names.slice(a,b).map((x,k)=>`<option value="${a+k}" ${choice[i]===a+k?'selected':''}>${x}</option>`).join('')}</select>`).join('');
const who = c => people[c][0];

function draw(){
  const p = s.phase; let h = '';
  if (s.wrong !== null) h += `<h2>${who(s.wrong)} was wrong</h2><p>2 shots and the dunce hat.</p>`;
  if (p === 'lobby') h += `<h1>${s.joined} of 12 have arrived</h1><p>Introduce yourself and shout your alibi.</p>`;
  if (p === 'move' || p === 'round') h += `<h1>Round ${s.round} of 12 <span id="clock"></span></h1>`;
  if (s.accuser !== null) {
    h += `<h2>${who(s.accuser)} is heading to the Hallway</h2><p>The clock is paused.</p>`;
    if (s.accuser === s.chr) h += picker() + btn('Make my accusation','data-guess');
  } else if (p === 'move') {
    h += '<p>Get to a room, then tap it.</p>' + rooms.map((r,i) =>
      btn(`${s.room===i?'✓ ':''}${r}: ${s.counts[i]} of 3`, `data-room="${i}"`, s.counts[i]>=3 && s.room!==i)).join('');
  } else if (p === 'round') {
    h += `<h2>Speakeasy Room: ${rooms[s.speak]}</h2><p>Contraband spotted, all guests there drink 1 sip now!</p>`;
    if (s.room !== null) h += `<p>You are in the ${rooms[s.room]}. Suggest the ${names[19+2*s.room]} or the ${names[20+2*s.room]}.</p>`;
    if (s.round === 1) h += '<p>Warm-up: Suggestions only.</p>';
    if (s.event !== null) h += `<h2>${events[s.event][0]}</h2><p>${events[s.event][1]}</p>`;
    if (s.round % 2 === 0) h += '<h2>Gossip</h2>' + (s.picked ? '<p>You have gossiped this round.</p>' :
      s.mates.length ? '<p>Ask aloud, then tap.</p>' + s.mates.map(c => btn(who(c), `data-gossip="${c}"`)).join('') : '<p>Nobody is in your room.</p>');
  } else if (p === 'finale') {
    h += '<h1>Final guess</h1>' + (s.final ? '<p>Locked in. Wait for the envelope.</p>' : picker() + btn('Lock in my guess','data-guess'));
  } else if (p === 'over') {
    const env = s.envelope;
    h += `<h1>The envelope</h1><p>${env.map(i=>names[i]).join(', ')}</p>`;
    if (s.winner !== null) h += `<h2>${who(s.winner)} solved it!</h2><p>Everyone else takes 1 shot. The winner hands out 3 bonus shots.</p>`;
    else h += `<h2>${s.final && String(s.final) === String(env) ? 'You solved it!' : 'Wrong: take 1 shot'}</h2>`;
    h += `<h2>${who(env[0])} is the murderer</h2><p>1 extra shot (water or non-alcoholic is fine).</p>`;
  }
  if (s.dunce && p !== 'over') h += '<p>Dunce: no Suggestions or early accusations. Keep flashing cards and gossiping.</p>';
  else if ((p === 'move' || p === 'round') && s.accuser === null) h += '<h2>Accuse</h2>' + btn('Heading to Hallway','data-hall');

  h += '<details style="margin-top:32px"><summary>Host controls</summary>';
  if (!code) h += '<input id="hcode" type="password" placeholder="Host code">' + btn('Unlock','data-unlock');
  else if (s.accuser !== null) h += btn('Cancel stuck accusation','data-host="unstick"');
  else if (p !== 'over') h += btn({lobby:'Start round 1', move:'Round Begins', round:s.round<12?'Next move phase':'Go to final guesses', finale:'Open the envelope'}[p], 'data-host="next"');
  panel.innerHTML = h + '</details><p id="pmsg" style="color:#ffb4a8"></p>';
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
  const confirmFirst = 'hall' in d || 'guess' in d || d.host;
  if (confirmFirst && !d.sure) { d.sure = 1; b.textContent = 'Tap again to confirm'; return; }
  try {
    if ('unlock' in d) { saveCode(document.getElementById('hcode').value); draw(); }
    if (d.room) await rpc('claim_room', {t:token, r:+d.room});
    if (d.host) await rpc('host', {code, act:d.host, seen_phase:s.phase, seen_round:s.round});
    if ('hall' in d) await rpc('head_to_hallway', {t:token});
    if ('guess' in d) await rpc('guess', {t:token, c:choice});
    if (d.gossip) {
      const got = await rpc('gossip', {t:token, partner:+d.gossip});
      show.innerHTML = `<div>${pic(+d.gossip)}<h1 style="color:var(--wine)">${who(+d.gossip)} whispers:</h1></div>
        ${got.map(i=>`<div>${pic(i)}<h1 style="color:var(--ink)">${names[i]}</h1></div>`).join('') || '<p>Nothing new to tell.</p>'}<button data-close>Done</button>`;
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
