import { drawMidpointScene } from './midpoint-scene.js?v=room-layout';
const campaign = document.querySelector('#campaign');
const picker = campaign.querySelector('select');
const prompt = campaign.querySelector('[data-prompt]');
const scene = campaign.querySelector('canvas');
const context = scene.getContext('2d');
const form = campaign.querySelector('form');
const fields = [...form.querySelectorAll('input')];
const signButtons = [...form.querySelectorAll('[data-toggle-sign]')];
signButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    const field = fields[index];
    if (field.disabled || correct) return;
    const value = field.value.trimStart();
    field.value = /^[-−]/.test(value) ? value.slice(1) : '-' + value.replace(/^\+/, '');
    shareInput(index);
  });
});
const fractionButtons = [...form.querySelectorAll('[data-fraction-slash]')];
fractionButtons.forEach((button, index) => {
  const field = fields[index];
  button.addEventListener('pointerdown', event => {
    if (document.activeElement === field) event.preventDefault();
  });
  button.addEventListener('click', () => {
    if (field.disabled || correct) return;
    if (!field.value.includes('/')) field.value = field.value.trimEnd() + '/';
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
    shareInput(index);
  });
});
const feedback = campaign.querySelector('[role=status]');
const proof = campaign.querySelector('[data-proof]');
const tally = campaign.querySelector('[data-tally]');
const key = 'mv-story-v1';
const sharedGame = window.parent !== window && new URL(location.href).searchParams.get('group') === '1';
const sharedHistory = [];
const pendingInputs = new Map();
let lastSharedEvent = 0;
let inputEdit = 0;
let inputTimer;
let replaying = false;
const checkpoint = () => current === 0 ? flight : step;

function sendGameAction(action, detail = {}) {
  window.parent.postMessage({type:'mv-room-game-action',
    payload:{mission:current, position:checkpoint(), action, ...detail}}, location.origin);
}

function flushInputs() {
  clearTimeout(inputTimer);
  for (const [field, draft] of pendingInputs) {
    if (draft.sent) continue;
    draft.sent = true;
    sendGameAction('input', {field, value:draft.value, edit:draft.edit});
  }
}

function shareInput(index) {
  if (!sharedGame || !activeGame || correct) return;
  pendingInputs.set(index,{value:fields[index].value.slice(0,40),edit:++inputEdit,sent:false});
  clearTimeout(inputTimer);
  inputTimer = setTimeout(flushInputs,180);
}

function receiveGameAction(item) {
  if (item.mission !== current || item.position !== checkpoint()) return;
  if (item.action === 'input' && !correct) {
    const draft = pendingInputs.get(item.field);
    if (!draft || (item.own && item.edit === draft.edit)) {
      fields[item.field].value = item.value;
      pendingInputs.delete(item.field);
    }
  }
  if (item.action === 'submit' && !correct) {
    item.values.forEach((value,index) => { fields[index].value = value; });
    submitAnswer();
  }
  if (item.action === 'next') advanceCheckpoint();
  if (item.action === 'hint' && !correct) showHint();
}

if (sharedGame) {
  fields.forEach((field,index) => {
    field.maxLength = 40;
    field.addEventListener('input',() => shareInput(index));
  });
  window.addEventListener('message',event => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    if (event.data?.type === 'mv-room-game-error') {
      pendingInputs.clear();
      return;
    }
    if (event.data?.type !== 'mv-room-game-events') return;
    for (const item of event.data.items) {
      if (item.id <= lastSharedEvent) continue;
      lastSharedEvent = item.id;
      sharedHistory.push(item);
      if (activeGame) receiveGameAction(item);
    }
  });
}

const missions = [
  { title: 'Code Your Hero · Midpoint Portal', command: 'moveTo', labels: ['x', 'y'], points: [[1,2],[9,6]], answer: [5,4], effect: 'Your hero reached the portal.', why: 'Average the corresponding coordinates of both towers.' },
  { title: 'Trials of Olympus · Balance Platform', command: 'balanceAt', labels: ['x', 'y'], points: [[2,2],[8,2],[5,8]], answer: [5,4], effect: 'The platform is balanced.', why: 'The centroid averages the three vertex coordinates and divides each median in a 2:1 ratio.' },
  { title: 'Hero Academy · Shield Generator', command: 'shieldAt', labels: ['x', 'y'], points: [[2,2],[8,2],[2,8]], answer: [5,5], effect: 'The shield covers all three towers.', why: 'A right triangle’s circumcenter is the midpoint of its hypotenuse.' },
  { title: 'Geometry Rush · Bridge Engineering', command: 'buildBridge', labels: ['Length'], answer: [11], effect: 'The bridge is ready for the runner.', why: 'The third side must be strictly less than 5 + 7, so its largest integer length is 11.' },
  { title: 'Beauty Empire · Symmetry Studio', command: 'setBisector', labels: ['Degrees'], answer: [38], effect: 'Both halves of the design match.', why: 'An angle bisector splits the 76° design into two equal 38° angles.' },
  { title: 'Trials of Olympus · Hinge Gate', command: 'openGate', labels: ['Degrees'], answer: [105], effect: 'The wider hinge opened the gate.', why: 'When the two paired sides match, the triangle with the larger included angle has the longer opposite side.' },
  { title: 'Hero Academy · Altitude Beacon', command: 'placeBeacon', labels: ['x', 'y'], points: [[2,2],[8,2],[2,7]], answer: [2,2], effect: 'The altitude beacon is transmitting.', why: 'Two legs of a right triangle are themselves altitudes, so they intersect at the right-angle vertex.' },
  { title: 'Beauty Empire · Circular Gem', command: 'setGem', labels: ['x', 'y'], points: [[1,1],[7,1],[1,9]], answer: [3,3], effect: 'The gem touches all three edges.', why: 'The 6–8–10 triangle has area 24 and semiperimeter 12. Its inradius is 2, so the center lies two units from both legs.' },
];

const instructions = [
  'Towers A(1, 2) and B(9, 6) power a portal. Send the hero to their midpoint.',
  'Place the counterweight at the centroid of A(2, 2), B(8, 2), and C(5, 8).',
  'Locate the circumcenter of right triangle A(2, 2), B(8, 2), C(2, 8) to shield all three towers.',
  'Braces are 5 and 7 units. Build the longest whole-number third side that forms a triangle.',
  'Split a 76° nail-art guide into matching halves. Set the angle of each half.',
  'Two gates use the same brace lengths. Choose the included angle that produces the longer opening: 45° or 105°.',
  'Find the orthocenter of A(2, 2), B(8, 2), and C(2, 7) to place the beacon.',
  'Find the incenter of A(1, 1), B(7, 1), and C(1, 9) to fit a circular gem inside the setting.',
];

let completed = {};
try {
  const stored = sharedGame ? {} : JSON.parse(localStorage.getItem(key) || '{}');
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) completed = stored;
} catch {}
let current = 0;
let step = 0;
let activeGame = false;
const campaignRecords = completed.missionQuestions ??= {};
let frame = 0;
const flights = [
  [[1,2],[9,6]], [[-9,4],[3,-6]], [[-7,-3],[2,4]],
  [[-7.5,3.25],[1,-5]], [[-6.25,-1.5],[5.5,4.25]],
  [[-9.5,2.75],[-3.25,-4.5]],
];
const route = [
  ['Launch corridor', 'Calibrate the flight computer before leaving the hangar.'],
  ['Power relay', 'Bring the relay online to power the route through the lower sector.'],
  ['Signal recovery', 'Reconnect the damaged beacons to restore navigation.'],
  ['Debris field', 'Plot a precise jump through the debris field.'],
  ['Portal approach', 'Align the last pair of beacons before the final jump.'],
  ['Exit portal', 'Lock in the escape coordinates and bring your pilot home.'],
];
const flightUI = campaign.querySelector('[data-midpoint]');
const hintButton = flightUI.querySelector('[data-hint]');
const nextButton = flightUI.querySelector('[data-next]');
const stats = campaign.querySelector('[data-flight-stats]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const records = completed.midpointFlights && typeof completed.midpointFlights === 'object'
  ? completed.midpointFlights : {};
let flight = flights.findIndex((_,i) => !records[i]?.cleared);
if (flight < 0) flight = flights.length - 1;
const gameProgress = campaign.querySelector('#game-progress');
const gameTitle = campaign.querySelector('#game-title');
const scalarStages = {
  3: [
    ['The braces are 9 and 14 units. Find the shortest whole-number third side that can support the span.', 6, 'The length must exceed 14 − 9, so the minimum integer is 6.'],
    ['Two braces measure 7.5 and 10.2 units. Find the longest whole-number third side that will fit.', 17, 'The length must be strictly below 7.5 + 10.2 = 17.7.'],
  ],
  4: [
    ['The new pattern opens to 65°. Set the angle from one edge to its bisector.', 32.5, 'Each half measures 65 ÷ 2 = 32.5°.'],
    ['A decorative seam is 12.5° off the true bisector, toward one edge of a 103° guide. Find the smaller angle between the seam and an edge.', 39, 'The bisector lies at 51.5° from either edge. Subtract the 12.5° offset.'],
  ],
  5: [
    ['The gates have matching brace lengths. Choose the angle that creates the narrower opening: 72°, 96°, or 134°.', 72, 'For matching paired sides, a smaller included angle gives a shorter opposite side.'],
    ['Three gates have matching brace lengths. Their openings are ranked longest, middle, and shortest. Which angle belongs to the middle gate: 57.5°, 84.25°, or 109.5°?', 84.25, 'The ordering of the included angles is the same as the ordering of the opposite sides.'],
  ],
};
const coordinateConcept = {
  1: ['centroid', 'Place the counterweight at the centroid. Average all three x-values and all three y-values.'],
  2: ['circumcenter', 'Center the shield so it reaches all three towers. Use the midpoint of the hypotenuse.'],
  6: ['orthocenter', 'Find the intersection of the three altitudes. The right-angle vertex lies on two of them.'],
  7: ['incenter', 'Find the point equally distant from all three edges. In a right triangle, r = (leg₁ + leg₂ − hypotenuse) / 2.'],
};
function challenge() {
  const mission = missions[current];
  const result = { ...mission, question: instructions[current] };
  if (current === 0 || step === 0) return result;
  if (!mission.points) {
    const [question, value, why] = scalarStages[current][step - 1];
    return { ...result, question, answer: [value], why };
  }
  const transform = point => step === 1
    ? [point[0] - 4, point[1] - 3]
    : [1.25 - point[1] * .75, point[0] * .75 - 2.5];
  const points = mission.points.map(transform);
  const [concept, why] = coordinateConcept[current];
  const labels = points.map((p, i) => `${'ABC'[i]}(${p.join(', ')})`).join(', ');
  return { ...result, points, answer: transform(mission.answer), why,
    question: `${step === 1 ? 'Reach the second station' : 'Secure the final station'}. Find the ${concept} of triangle ${labels}.` };
}
const questionCount = index => index === 0 ? flights.length : 3;
const missionRecords = index => index === 0 ? records : (campaignRecords[index] ??= {});
const checkedCount = (index, flag) => Array.from({ length: questionCount(index) },
  (_, i) => Number(Boolean(missionRecords(index)[i]?.[flag]))).reduce((sum, n) => sum + n, 0);
const missionCleared = index => checkedCount(index, 'cleared') === questionCount(index);
const routeCleared = () => flights.every((_, i) => records[i]?.cleared);
const runButton = form.querySelector('button[type="submit"]');
let destination = null;
let midpointProgress = 0;
let correct = false;

function currentFlight() {
  const points = flights[flight];
  const answer = points[0].map((coordinate, i) => (coordinate + points[1][i])/2);
  return {points, answer};
}

function record() {
  return missionRecords(current)[current === 0 ? flight : step] ??= {attempts:0, hits:0, hints:0, cleared:false, mastered:false};
}

function saveFlight() {
  completed.midpointFlights = records;
  if (!sharedGame) try { localStorage.setItem(key, JSON.stringify(completed)); } catch {}
  updateGameProgress();
}

function updateGameProgress() {
  const entries = Object.values(missionRecords(current));
  const attempts = entries.reduce((total, item) => total + item.attempts, 0);
  const hits = entries.reduce((total, item) => total + item.hits, 0);
  const hints = entries.reduce((total, item) => total + item.hints, 0);
  const mastered = entries.filter(item => item.mastered).length;
  const total = questionCount(current);
  const position = current === 0 ? flight : step;
  gameProgress.max = total;
  gameProgress.value = checkedCount(current, 'cleared');
  tally.textContent = `Question ${position + 1} of ${total}`;
  stats.textContent = `${attempts} attempts · ${attempts ? Math.round(100*hits/attempts)+'% accuracy' : 'No attempts yet'} · ${hints} hints · ${mastered}/${total} mastered`;
}

const midpointRule = 'M = ((x₁ + x₂) / 2, (y₁ + y₂) / 2)';
const missionHints = [
  ['Average the two x-coordinates, then average the two y-coordinates.', midpointRule],
  ['Average the corresponding coordinates of all three vertices.', 'G = ((x₁ + x₂ + x₃) / 3, (y₁ + y₂ + y₃) / 3)'],
  ['Find the endpoints of the hypotenuse. Their midpoint is the circumcenter.', midpointRule],
  ['Find the strict bounds first, then choose the whole-number length the question asks for.', '|a − b| < c < a + b'],
  ['Start by finding half of the total angle.', 'Half-angle = total angle ÷ 2'],
  ['The braces match, so compare the included angles to compare the openings.', 'Larger included angle → longer opposite side'],
  ['Find the right-angle vertex. Both legs are altitudes and meet there.', 'Orthocenter = right-angle vertex'],
  ['Find the inradius. From the right-angle vertex, move that distance along both coordinate axes toward the interior.', 'r = (leg₁ + leg₂ − hypotenuse) / 2'],
];
function showHint() {
  record().hints++;
  saveFlight();
  let [hint, formula] = missionHints[current];
  if (current === 4 && step === 2) {
    hint = 'Find half of the total angle, then subtract the seam’s offset to get the smaller angle.';
    formula = 'Smaller angle = (total angle ÷ 2) − offset';
  }
  const rule = document.createElement('strong');
  rule.className = 'campaign-hint-rule';
  rule.textContent = formula;
  feedback.replaceChildren(document.createTextNode(hint + ' '),rule);
}
hintButton.addEventListener('click', () => sharedGame ? sendGameAction('hint') : showHint());
function advanceCheckpoint() {
  const position = checkpoint();
  if (nextButton.disabled || !missionRecords(current)[position]?.cleared || position + 1 >= questionCount(current)) return;
  if (current === 0) flight++;
  else step++;
  clearTimeout(inputTimer);
  pendingInputs.clear();
  show();
  if (!sharedGame) fields[0].focus();
}
nextButton.addEventListener('click', () => sharedGame ? sendGameAction('next') : advanceCheckpoint());

function line(from, to, color = '#775aa4', width = 3) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(...from);
  context.lineTo(...to);
  context.stroke();
}

function marker(point, radius, color, outline = false) {
  context.beginPath();
  context.arc(...point, radius, 0, Math.PI * 2);
  if (outline) {
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.stroke();
  } else {
    context.fillStyle = color;
    context.fill();
  }
}

const coordinates = ([x,y]) => [190 + x * 22, 214 - y * 22];
function draw(mission, amount = 0) {
  if (current === 0) { midpointProgress = amount; drawMidpointScene(context, scene.width, scene.height, {...currentFlight(), sector: flight, coordinateGrid: sharedGame, destination, progress: amount, correct, time: reducedMotion.matches ? 0 : performance.now()/1000}); return; }
  context.save();
  const scale = scene.height / 300;
  context.fillStyle = ['#17122c','#102332','#291633'][step];
  context.fillRect(0, 0, scene.width, scene.height);
  context.translate((scene.width - 460 * scale) / 2, 0);
  context.scale(scale, scale);
  try {
  context.fillStyle = ['#17122c','#102332','#291633'][step];
  context.fillRect(0, 0, 460, 300);
  for (let n = 0; n <= 10; n++) {
    line(coordinates([n,0]), coordinates([n,10]), '#33274c', 1);
    line(coordinates([0,n]), coordinates([10,n]), '#33274c', 1);
  }
  if (mission.points) {
    const points = mission.points.map(coordinates);
    points.forEach((point, i) => {
      if (i > 0 || points.length === 3) line(points[(i + points.length - 1) % points.length], point);
      marker(point, 5, '#d8c0ff');
      context.fillStyle = '#fff';
      context.font = '14px system-ui';
      context.fillText(`ABC`[i], point[0] + 8, point[1] - 6);
    });
    if (amount > 0) {
      const target = coordinates(mission.answer);
      const start = coordinates([0,0]);
      marker([start[0] + (target[0]-start[0])*amount, start[1] + (target[1]-start[1])*amount], 7, '#67ead3');
      if (current === 2 || current === 7) {
        const [ax, ay] = points[0];
        const radius = current === 2 ? Math.hypot(ax - target[0], ay - target[1]) : Math.min(...points.map(([x,y], i) => {
          const [bx,by] = points[(i + 1) % points.length];
          return Math.abs((bx - x) * (target[1] - y) - (by - y) * (target[0] - x)) / Math.hypot(bx - x, by - y);
        }));
        marker(target, radius * amount, '#67ead3', true);
      } else {
        marker(target, 18 * amount, '#67ead3', true);
      }
    }
    return;
  }
  if (current === 3) {
    line([42,220],[150,220],'#d8c0ff',10);
    line([320,220],[430,220],'#d8c0ff',10);
    if (amount > 0) {
      line([150,220],[150 + 170*amount,220],'#67ead3',8);
      marker([55 + amount*340,204],8,'#ffe299');
    }
    return;
  }
  const pivot = [230,235];
  line(pivot,[330,148],'#d8c0ff',5);
  line(pivot,[130,148],'#d8c0ff',5);
  if (amount > 0) {
    if (current === 4) {
      line(pivot,[230,235-115*amount],'#67ead3',5);
      marker([230,235-115*amount],8,'#f9a9e1');
    } else {
      line(pivot,[230 + 135*amount,102],'#67ead3',6);
      line(pivot,[230 - 135*amount,102],'#67ead3',6);
    }
  }
  } finally { context.restore(); }
}

function show() {
  cancelAnimationFrame(frame);
  current = Number(picker.value);
  midpointProgress = 0;
  destination = null;
  correct = false;
  nextButton.disabled = true;
  const mission = challenge();
  gameTitle.textContent = mission.title.split(' · ')[1];
  const [a,b] = currentFlight().points;
  const [stage, objective] = route[flight];
  const finished = missionCleared(current);
  prompt.textContent = current === 0 && sharedGame
    ? `Find the midpoint of A(${a.join(', ')}) and B(${b.join(', ')}).`
    : current === 0
    ? `${stage}: ${objective} Fly from beacon A(${a.join(', ')}) to the portal halfway to B(${b.join(', ')}). Enter exact x and y coordinates. Fractions and decimals are accepted.`
    : mission.question;
  updateGameProgress();
  scene.setAttribute('aria-label', prompt.textContent);
  fields.forEach((field, index) => {
    const text = mission.labels[index];
    field.closest('.signed-coordinate').hidden = !text;
    const signButton = signButtons[index];
    signButton.setAttribute('aria-label', 'Change sign for ' + (text || 'answer'));
    signButton.disabled = finished;
    const fractionButton = fractionButtons[index];
    fractionButton.setAttribute('aria-label', 'Insert fraction slash for ' + (text || 'answer'));
    fractionButton.disabled = finished;
    field.required = Boolean(text);
    field.value = '';
    field.previousElementSibling.textContent = text || '';
  });
  runButton.textContent = sharedGame ? 'Submit answer' : 'Submit';
  runButton.title = `Run ${mission.command}`;
  runButton.disabled = finished;
  fields.forEach(field => { field.disabled = finished; });
  hintButton.disabled = finished;
  proof.hidden = true;
  feedback.textContent = finished ? 'Mission complete. All checkpoints cleared.' : '';
  draw(mission);
  if (window.parent !== window && !replaying)
    window.parent.postMessage({type:sharedGame ? 'mv-room-game-position' : 'mv-room-view',
      view:'play-' + current + '~' + checkpoint()},location.origin);
}

missions.forEach((mission, i) => picker.add(new Option(mission.title, i)));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!activeGame || correct || missionCleared(current)) return;
  if (sharedGame) {
    flushInputs();
    sendGameAction('submit',{values:fields.slice(0,challenge().answer.length).map(field => field.value)});
  } else submitAnswer();
});
function submitAnswer() {
  if (!activeGame || correct || missionCleared(current)) return;
  cancelAnimationFrame(frame);
  const mission = challenge();
  const values = fields.slice(0, mission.answer.length).map(field => {
    const text = field.value.trim().replaceAll('−', '-');
    if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*[+-]?(?:\d+(?:\.\d+)?|\.\d+))?$/.test(text)) return NaN;
    const [numerator, denominator = 1] = text.split('/').map(Number);
    return numerator / denominator;
  });
  if (current === 0) {
    if (!values.every(Number.isFinite)) {
      feedback.textContent = 'Enter a valid number for both coordinates. The flight computer accepts fractions and decimals.';
      return;
    }
    const answer = currentFlight().answer;
    const errors = values.map((value,i) => Math.abs(value-answer[i]) > 1e-9);
    correct = errors.every(error => !error);
    destination = values.map((value,i) => Math.max(i ? -5 : -12, Math.min(i ? 5 : 12, value)));
    const attempt = record();
    attempt.attempts++;
    const result = correct
      ? flight === flights.length - 1
        ? 'Mission complete. The exit portal is open and your pilot made it home.'
        : `Checkpoint cleared. Up next: ${route[flight+1][0]}.`
      : `Portal locked. Recalculate the ${errors[0] && errors[1] ? 'x and y coordinates' : errors[0] ? 'x-coordinate' : 'y-coordinate'}.`;
    if (correct) {
      attempt.hits++;
      attempt.cleared = true;
      attempt.mastered ||= attempt.attempts === 1 && attempt.hints === 0;
      if (routeCleared()) completed[0] = true;
      runButton.disabled = true;
      hintButton.disabled = true;
          proof.querySelector('p').textContent = `Subtracting A from the midpoint gives half of B − A on each axis, so the midpoint is equally far from both beacons along the same line.`;
    }
    saveFlight();
    const start = performance.now();
    const finish = () => {
      feedback.textContent = result;
      nextButton.disabled = !correct || routeCleared();
      if (!sharedGame && !nextButton.disabled) nextButton.focus();
      hintButton.disabled = correct;
      proof.hidden = !correct;
    };
    function fly(time) {
      const amount = reducedMotion.matches ? 1 : Math.min(1, (time-start)/810);
      draw(mission, amount);
      if (amount < 1) frame = requestAnimationFrame(fly);
      else finish();
    }
    if (sharedGame) {
      draw(mission,1);
      finish();
    } else {
      feedback.textContent = 'Flight in progress…';
      frame = requestAnimationFrame(fly);
    }
    return;
  }
  if (!values.every(Number.isFinite)) {
    feedback.textContent = 'Enter a number for each answer. Fractions and decimals are accepted.';
    return;
  }
  const attempt = record();
  attempt.attempts++;
  correct = values.every((value,i) => Math.abs(value - mission.answer[i]) < 1e-9);
  if (!correct) {
    saveFlight();
    draw(mission);
    feedback.textContent = current === 3 ? 'The span is still unstable. Check both strict triangle inequality bounds.' :
      current === 4 ? 'The guide is still misaligned. Recheck how the angle is divided.' :
      current === 5 ? 'The gate stayed locked. Compare the order of the included angles.' :
      'The target stayed offline. Check the construction and both coordinates.';
    return;
  }
  attempt.hits++;
  attempt.cleared = true;
  attempt.mastered ||= attempt.attempts === 1 && attempt.hints === 0;
  if (missionCleared(current)) completed[current] = true;
  saveFlight();
  runButton.disabled = true;
  hintButton.disabled = true;
  const start = performance.now();
  function animate(time) {
    const amount = reducedMotion.matches ? 1 : Math.min(1, (time-start)/650);
    draw(mission, amount);
    if (amount < 1) {
      frame = requestAnimationFrame(animate);
      return;
    }
    feedback.textContent = missionCleared(current) ? 'Mission complete. All checkpoints cleared.' : mission.effect;
    proof.querySelector('p').textContent = mission.why;
    proof.hidden = false;
    nextButton.disabled = missionCleared(current);
    if (!sharedGame && !nextButton.disabled) nextButton.focus();
  }
  if (sharedGame) animate(start+650);
  else {
    feedback.textContent = 'Activating checkpoint…';
    frame = requestAnimationFrame(animate);
  }
}

setInterval(() => {
  if (activeGame && current === 0 && !document.hidden && !reducedMotion.matches) {
    draw(missions[0], midpointProgress);
  }
}, 100);

const worldList = [
  {title:'Code Your Hero', logo:'⟐', missions:[0], sky:'#27144e', light:'#55daff'},
  {title:'Trials of Olympus', logo:'Ω', missions:[1,5], sky:'#55395d', light:'#ffc070'},
  {title:'Hero Academy', logo:'⚡', missions:[2,6], sky:'#122f55', light:'#63f0ed'},
  {title:'Geometry Rush', logo:'⟫', missions:[3], sky:'#384629', light:'#ffbf71'},
  {title:'Beauty Empire', logo:'✦', missions:[4,7], sky:'#552041', light:'#ff9dcf'},
];
function paintCover(canvas, world, page) {
  const ctx = canvas.getContext('2d');
  if (!page) {
    const points = [[-5, 0], [5, 0]];
    drawMidpointScene(ctx, canvas.width, canvas.height, { points, answer:[0,0],
      destination:[0,0], progress:.56, correct:true, time:1.1, sector:3, cover:true });
    return;
  }
  const sky = ctx.createLinearGradient(0,0,0,540);
  sky.addColorStop(0,'#100c23');
  sky.addColorStop(1,world.sky);
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,960,540);
  const halo = ctx.createRadialGradient(520,210,20,520,210,310);
  halo.addColorStop(0,world.light);
  halo.addColorStop(1,'transparent');
  ctx.globalAlpha = .42;
  ctx.fillStyle = halo;
  ctx.fillRect(0,0,960,540);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 35; i++) {
    ctx.fillStyle = i % 3 ? '#eacfff86' : world.light;
    ctx.fillRect((i * 137) % 960, 28 + (i * 77) % 455, i % 3 ? 2 : 4, 2);
  }
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = [world.sky,'#251a37','#130e24'][row];
    ctx.beginPath();
    ctx.moveTo(0,540);
    for (let i = 0; i <= 12; i++) ctx.lineTo(i*80, 325 + row*55 - ((i*109 + row*43) % 110));
    ctx.lineTo(960,540);
    ctx.fill();
  }
  ctx.fillStyle = world.light;
  ctx.strokeStyle = world.light;
  ctx.lineWidth = 8;
  ctx.shadowColor = world.light;
  ctx.shadowBlur = 25;
  if (page === 1) {
    ctx.beginPath(); ctx.moveTo(250,240); ctx.lineTo(480,108); ctx.lineTo(710,240); ctx.closePath(); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const x = 295 + i * 93;
      ctx.fillRect(x,254,18,135);
      ctx.fillRect(x-11,252,40,9);
    }
    ctx.fillRect(250,395,460,9);
  } else if (page === 2) {
    ctx.beginPath(); ctx.moveTo(480,123); ctx.lineTo(625,178); ctx.lineTo(603,312);
    ctx.quadraticCurveTo(580,375,480,421); ctx.quadraticCurveTo(380,375,357,312);
    ctx.lineTo(335,178); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(504,180); ctx.lineTo(428,282); ctx.lineTo(481,276);
    ctx.lineTo(451,352); ctx.lineTo(545,241); ctx.lineTo(489,247); ctx.closePath(); ctx.fill();
  } else if (page === 3) {
    ctx.beginPath(); ctx.moveTo(132,354); ctx.quadraticCurveTo(480,34,828,354); ctx.stroke();
    ctx.fillRect(120,350,720,12);
    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      ctx.fillRect(132 + 696*u,354 - 640*u*(1-u),5,640*u*(1-u));
    }
  } else {
    ctx.beginPath(); ctx.moveTo(316,236); ctx.lineTo(380,154); ctx.lineTo(580,154);
    ctx.lineTo(644,236); ctx.lineTo(480,414); ctx.closePath();
    ctx.moveTo(316,236); ctx.lineTo(644,236);
    ctx.moveTo(422,154); ctx.lineTo(398,236); ctx.lineTo(480,414);
    ctx.lineTo(562,236); ctx.lineTo(538,154); ctx.stroke();
  }
  ctx.shadowBlur = 0;
}

const main = document.querySelector('main');
const nav = document.querySelector('#app-nav');
document.querySelector('body > header').append(nav);
const byId = id => document.getElementById(id);
const element = (tag, text, className) => {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
};
const home = element('section','');
home.id = 'student-home';
const homeIntro = element('div','');
homeIntro.append(element('h2','MathVerse'),element('p','Geometry and probability'));
const nextLesson = element('div','','dashboard-next');
const reviewStatus = element('div','','dashboard-review');
const totals = document.querySelector('header .stats');
totals.classList.add('home-stats');
home.append(homeIntro,nextLesson,totals,reviewStatus);
function refreshDashboard() {
  let recent, remaining = 0;
  try {
    recent = JSON.parse(localStorage.getItem('mv-last-lesson') || 'null');
    remaining = new Set(JSON.parse(localStorage.getItem('geo5-v1') || '{}').missed || []).size;
  } catch {}
  const valid = recent && /^\d+-\d+$/.test(recent.id) && typeof recent.title === 'string';
  const link = element('a',valid ? 'Continue lesson' : 'Start first lesson');
  link.href = '#learn';
  link.onclick = () => window.dispatchEvent(new CustomEvent('mathverse-resume-lesson',{detail:valid ? recent.id : '1-1'}));
  nextLesson.replaceChildren(element('h3',valid ? 'Pick up where you left off' : 'Start your first lesson'),
    element('p',valid ? recent.id + ' · ' + recent.title : '1-1 · Measuring Segments and Angles'),link);
  reviewStatus.replaceChildren(element('strong','Missed questions'), element('p',remaining ?
    remaining + (remaining === 1 ? ' question' : ' questions') + ' to retry in Practice.' :
    'Questions to retry will appear here after practice.'));
}

const getSection = selector => document.querySelector(selector).closest('section');
const lobby = element('section','');
lobby.id = 'lobby';
const worldHeader = element('h2','Games');
worldHeader.tabIndex = -1;
const cover = element('div','','world-cover');
const artwork = element('canvas','');
artwork.width = 960;
artwork.height = 540;
artwork.setAttribute('aria-hidden','true');
const worldInfo = element('div','','world-info');
cover.append(artwork, worldInfo);
const pager = element('div','','lobby-pager');
const prev = element('button','← Previous');
const count = element('span','');
count.setAttribute('aria-live','polite');
const next = element('button','Next →');
pager.append(prev,count,next);
const worldSelect = element('select','');
worldSelect.id = 'world-select';
worldSelect.setAttribute('aria-label','Game world');
worldList.forEach((world,i) => worldSelect.add(new Option(world.title,i)));
worldSelect.onchange = () => { page = Number(worldSelect.value); paintLobby(); };
lobby.append(worldHeader,worldSelect,cover,pager);
main.append(home,lobby);
const submenu = element('nav','');
submenu.id = 'screen-menu';
submenu.setAttribute('aria-label','Section navigation');
main.prepend(submenu);

const appProgress = element('section','');
appProgress.append(element('h2','Campaign progress'));
const progressList = element('ul','');
appProgress.append(progressList);
main.append(appProgress);
const sections = {
  home: [['Overview','home',home], ['Curriculum','roadmap',getSection('main > section:nth-of-type(3) h2')], ['Join group','/rooms.html',null]],
  games: [['Campaign','games',lobby],['Arcade','arcade',byId('games')],['Coding Lab','gamelab',byId('gamelab')]],
  learn: [['Guided lessons','learn',getSection('#lessons')],['Triangle lab','triangle-lab',getSection('#hinge')]],
  practice: [['Practice','practice',byId('mission')],['Worksheets','worksheet',byId('worksheet')]],
  progress: [['Practice report','progress',byId('progress')],['Campaign','campaign-progress',appProgress],['Cloud profile','cloud',byId('cloud')]],
};
sections.games.splice(1,0,['Platformer','platformer',getSection('a[href="/play"]')]);
const groupLinks = Object.entries(sections).flatMap(([group, entries]) => entries.map(entry => ({group, entry})));
const panels = [...new Set([...main.querySelectorAll(':scope > section'), home, lobby, appProgress, campaign])];
const quiz = byId('quiz');
const quizReturn = element('button','← Practice setup','secondary quiz-back');
quizReturn.onclick = () => { location.hash = 'practice'; };
quiz.prepend(quizReturn);
let page = 0;
function paintLobby() {
  const world = worldList[page];
  worldSelect.value = String(page);
  paintCover(artwork,world,page);
  const logo = element('span',world.logo,'world-logo');
  logo.setAttribute('aria-hidden','true');
  worldInfo.replaceChildren(logo,element('h3',world.title),element('p','Available missions'));
  world.missions.forEach(index => {
    const title = missions[index].title.split(' · ')[1];
    const cleared = checkedCount(index,'cleared');
    const mastered = checkedCount(index,'mastered');
    const total = questionCount(index);
    const action = cleared === total ? 'Review' : Object.values(missionRecords(index)).some(item => item.attempts || item.hints) ? 'Resume' : 'Play';
    const launch = element('button',`${action} · ${title}`);
    launch.append(element('small',`${cleared}/${total} cleared · ${mastered}/${total} mastered`));
    launch.onclick = () => { location.hash = `play-${index}`; };
    worldInfo.append(launch);
  });
  count.textContent = `Game ${page + 1} of ${worldList.length}`;
  prev.disabled = page === 0;
  next.disabled = page === worldList.length - 1;
}
prev.onclick = () => { if (page > 0) { page--; paintLobby(); } };
next.onclick = () => { if (page < worldList.length - 1) { page++; paintLobby(); } };

function firstUncleared(index) {
  const unanswered = Array.from({length:questionCount(index)},(_,i) => i)
    .find(i => !missionRecords(index)[i]?.cleared);
  return unanswered ?? questionCount(index)-1;
}
function showScreen() {
  const target = location.hash.slice(1) || 'home';
  const game = /^play-([0-7])(?:~([0-5]))?$/.exec(target);
  activeGame = Boolean(game);
  document.body.classList.toggle('playing',activeGame);
  document.body.classList.toggle('group-campaign',sharedGame && activeGame);
  panels.forEach(panel => { panel.hidden = true; });
  if (game) {
    const index = Number(game[1]);
    page = worldList.findIndex(world => world.missions.includes(index));
    picker.value = String(index);
    if (sharedGame) {
      clearTimeout(inputTimer);
      pendingInputs.clear();
      if (index === 0) {
        Object.keys(records).forEach(key => delete records[key]);
        flight = 0;
      } else {
        delete campaignRecords[index];
        step = 0;
      }
      delete completed[index];
      campaign.hidden = false;
      window.parent.postMessage({type:'mv-room-view', view:'play-' + index + '~0'},location.origin);
      replaying = true;
      show();
      for (const item of sharedHistory) receiveGameAction(item);
      replaying = false;
      window.parent.postMessage({type:'mv-room-game-position', view:'play-' + index + '~' + checkpoint()},location.origin);
      gameTitle.focus({preventScroll:true});
      return;
    }
    const position = game[2] !== undefined && window.parent !== window ? Math.min(Number(game[2]),questionCount(index)-1) : firstUncleared(index);
    if (index === 0) flight = position;
    else step = position;
    campaign.hidden = false;
    show();
    gameTitle.focus({preventScroll:true});
    return;
  }
  cancelAnimationFrame(frame);
  const alias = {campaign:'games',mission:'practice','practice-report':'progress'};
  const matched = groupLinks.find(({entry}) => entry[1] === (alias[target] ?? target)) ?? groupLinks[0];
  const group = target === 'quiz' ? 'practice' : matched.group;
  const panel = target === 'quiz' && byId('question').textContent ? quiz : matched.entry[2];
  panel.hidden = false;
  nav.querySelectorAll('a').forEach(link => {
    if (link.hash === `#${group}`) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  submenu.replaceChildren(...sections[group].map(([label, id, section]) => {
    const link = element('a',label);
    link.href = id.startsWith('/') ? id : '#' + id;
    if (section === panel || (target === 'quiz' && id === 'practice' && panel === quiz)) link.setAttribute('aria-current','page');
    return link;
  }));
  if (panel === home) refreshDashboard();
  if (panel === lobby) paintLobby();
  if (panel === quiz) { panel.scrollTop = 0; byId('question').focus({preventScroll:true}); }
  if (panel === appProgress) progressList.replaceChildren(...missions.map((m,i) =>
    element('li',`${m.title.split(' · ')[1]} · ${checkedCount(i,'cleared')}/${questionCount(i)} cleared · ${checkedCount(i,'mastered')} mastered`)));
}
const exit = byId('game-exit');
const fullscreen = byId('game-fullscreen');
exit.onclick = () => {
  if (document.fullscreenElement === campaign) document.exitFullscreen().catch(() => {});
  location.hash = 'games';
};
if (document.fullscreenEnabled && campaign.requestFullscreen) {
  fullscreen.hidden = false;
  fullscreen.onclick = async () => {
    try {
      if (document.fullscreenElement === campaign) await document.exitFullscreen();
      else await campaign.requestFullscreen();
    } catch {
      feedback.textContent = 'Browser full screen is unavailable. You can keep playing here.';
    }
  };
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement === campaign ? 'Leave full screen' : 'Full screen';
  });
}
window.addEventListener('hashchange',showScreen);
showScreen();
