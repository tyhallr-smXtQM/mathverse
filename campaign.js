import { drawMidpointScene } from './midpoint-scene.js';
const campaign = document.querySelector('#campaign');
const picker = campaign.querySelector('select');
const prompt = campaign.querySelector('[data-prompt]');
const scene = campaign.querySelector('canvas');
const context = scene.getContext('2d');
const form = campaign.querySelector('form');
const fields = [...form.querySelectorAll('input')];
const feedback = campaign.querySelector('[role=status]');
const proof = campaign.querySelector('[data-proof]');
const tally = campaign.querySelector('[data-tally]');
const key = 'mv-story-v1';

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
  const stored = JSON.parse(localStorage.getItem(key) || '{}');
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) completed = stored;
} catch {}
let current = 0;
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
const stats = flightUI.querySelector('[data-flight-stats]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const records = completed.midpointFlights && typeof completed.midpointFlights === 'object'
  ? completed.midpointFlights : {};
let flight = flights.findIndex((_,i) => !records[i]?.cleared);
if (flight < 0) flight = flights.length - 1;
const routeCleared = () => flights.every((_, i) => records[i]?.cleared);
const isCleared = index => index === 0 ? routeCleared() : Boolean(completed[index]);
const runButton = form.querySelector('button');
let destination = null;
let midpointProgress = 0;
let correct = false;

function currentFlight() {
  const points = flights[flight];
  const answer = points[0].map((coordinate, i) => (coordinate + points[1][i])/2);
  return {points, answer};
}

function record() {
  return records[flight] ??= {attempts:0, hits:0, hints:0, cleared:false, mastered:false};
}

function saveFlight() {
  completed.midpointFlights = records;
  try { localStorage.setItem(key, JSON.stringify(completed)); } catch {}
  const entries = Object.values(records);
  const attempts = entries.reduce((total, item) => total + item.attempts, 0);
  const hits = entries.reduce((total, item) => total + item.hits, 0);
  const hints = entries.reduce((total, item) => total + item.hints, 0);
  const mastered = entries.filter(item => item.mastered).length;
  const cleared = flights.filter((_, i) => records[i]?.cleared).length;
  stats.textContent = `${cleared}/${flights.length} checkpoints cleared · Checkpoint ${flight+1}/${flights.length} · ${attempts} attempts · ${attempts ? Math.round(100*hits/attempts)+'% accuracy' : 'no attempts yet'} · ${hints} hints · ${mastered}/${flights.length} mastered`;
}

hintButton.addEventListener('click', () => {
  record().hints++;
  saveFlight();
  feedback.textContent = 'Average the two x-coordinates, then average the two y-coordinates. Keep negative signs and exact fractions.';
});
nextButton.addEventListener('click', () => {
  if (!records[flight]?.cleared || flight >= flights.length - 1) return;
  flight++;
  show();
  fields[0].focus();
});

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

const coordinates = ([x,y]) => [98 + x * 27, 282 - y * 27];
function draw(mission, amount = 0) {
  if (current === 0) { midpointProgress = amount; drawMidpointScene(context, scene.width, scene.height, {...currentFlight(), destination, progress: amount, correct, time: reducedMotion.matches ? 0 : performance.now()/1000}); return; }
  context.fillStyle = '#17122c';
  context.fillRect(0, 0, scene.width, scene.height);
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
        const radius = current === 2 ? Math.hypot(81,81) : 54;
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
}

function show() {
  cancelAnimationFrame(frame);
  current = Number(picker.value);
  midpointProgress = 0;
  destination = null;
  correct = false;
  flightUI.hidden = current !== 0;
  nextButton.hidden = true;
  hintButton.disabled = false;
  const mission = missions[current];
  const [a,b] = currentFlight().points;
  const [stage, objective] = route[flight];
  const finished = current === 0 && routeCleared();
  prompt.textContent = current === 0
    ? `${stage}: ${objective} Fly from beacon A(${a.join(', ')}) to the portal halfway to B(${b.join(', ')}). Enter exact x and y coordinates. Fractions and decimals are accepted.`
    : instructions[current];
  if (current === 0) saveFlight();
  scene.setAttribute('aria-label', prompt.textContent);
  fields.forEach((field, index) => {
    const text = mission.labels[index];
    field.closest('label').hidden = !text;
    field.required = Boolean(text);
    field.value = '';
    field.previousElementSibling.textContent = text || '';
  });
  runButton.textContent = `Run ${mission.command}`;
  runButton.disabled = finished;
  fields.forEach(field => { field.disabled = finished; });
  hintButton.disabled = finished;
  proof.hidden = true;
  feedback.textContent = finished ? 'Mission complete. Your pilot made it through all six checkpoints.' : '';
  tally.textContent = `${missions.filter((_, i) => isCleared(i)).length} / ${missions.length} missions cleared`;
  draw(mission);
}

missions.forEach((mission, i) => picker.add(new Option(mission.title, i)));
picker.addEventListener('change', show);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (current === 0 && (correct || routeCleared())) return;
  cancelAnimationFrame(frame);
  const mission = missions[current];
  const values = fields.slice(0, mission.answer.length).map(field => {
    const text = field.value.trim();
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
      tally.textContent = `${missions.filter((_, i) => isCleared(i)).length} / ${missions.length} missions cleared`;
      proof.querySelector('p').textContent = `Subtracting A from the midpoint gives half of B − A on each axis, so the midpoint is equally far from both beacons along the same line.`;
    }
    saveFlight();
    const start = performance.now();
    const finish = () => {
      feedback.textContent = result;
      nextButton.hidden = !correct || flight === flights.length - 1;
      if (!nextButton.hidden) {
        nextButton.textContent = `Continue to ${route[flight+1][0]}`;
        nextButton.focus();
      }
      hintButton.disabled = correct;
      proof.hidden = !correct;
    };
    function fly(time) {
      const amount = reducedMotion.matches ? 1 : Math.min(1, (time-start)/810);
      draw(mission, amount);
      if (amount < 1) frame = requestAnimationFrame(fly);
      else finish();
    }
    feedback.textContent = 'Flight in progress…';
    frame = requestAnimationFrame(fly);
    return;
  }
  if (!values.every((value,i) => Number.isFinite(value) && Math.abs(value - mission.answer[i]) < 0.0001)) {
    draw(mission);
    feedback.textContent = 'The command did not unlock the mission. Check your construction or calculation and try again.';
    proof.hidden = true;
    return;
  }
  completed[current] = true;
  try { localStorage.setItem(key, JSON.stringify(completed)); } catch {}
  tally.textContent = `${missions.filter((_, i) => isCleared(i)).length} / ${missions.length} missions cleared`;
  feedback.textContent = mission.effect;
  proof.hidden = false;
  proof.querySelector('p').textContent = mission.why;
  const start = performance.now();
  function animate(time) {
    const amount = Math.min(1, (time-start)/650);
    draw(mission, amount);
    if (amount < 1) frame = requestAnimationFrame(animate);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw(mission, 1);
  else frame = requestAnimationFrame(animate);
});
show();

// Keep environmental lights and the portal alive while the student thinks.
// Does not change the answer or autosubmit any mission.
setInterval(() => { if (current === 0 && !document.hidden && !reducedMotion.matches) draw(missions[0],midpointProgress); }, 100);
