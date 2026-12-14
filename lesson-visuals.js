// Entries follow each lesson's checkpoints, then its quiz questions.
// A dash means the prompt stands on its own. A grid plots only given points.
// Geometry sketches are schematic, so lengths and angles must be reasoned from their labels.
const references = {
  '1-1': [
    'segment|L|M|N|9|?|16', 'splitAngle|P|Q|R|S|27°|41°|?',
    'numberLine|−8|3', 'segment|A|M|C|2x + 3|x + 4|22',
    'splitAngle|A|B|C|D|?|29°|96°'
  ],
  '1-2': ['copySegment','compass','compass','copyAngle','bisectArc'],
  '1-3': ['grid|join','grid|join','grid|join','grid|join','grid|join|Endpoint|Midpoint'],
  '1-4': ['flow|2|6|18|54|?', '-', 'flow|1|4|9|16|?', '-', '-'],
  '1-5': ['flow|If a figure is a square|Then it has four sides', '-', 'flow|Square|Rectangle', 'flow|Divisible by 10|Even', '-'],
  '1-6': ['flow|Printer online|Accepts jobs', 'flow|A|B|C', '-', 'flow|Divisible by 12|Divisible by 4', 'flow|Perpendicular lines|Right angle|90°'],
  '1-7': ['segment|A|B|C|7|7|AB + BC','cross|∠1|∠3||||||∠2','segment|P|M|Q|PM|MQ|PQ','-','cross|3x°|x + 40°'],
  '1-8': ['-','triangle||||Angle 1|Angle 2|Angle 3', 'table|Box|1|2|3/Items|?|?|?', 'table|Box|1|2|3/Maximum per box|5|5|5', '-'],
  '2-1': ['parallel|corresponding|118°|?', 'parallel|same side|126°|?', 'parallel|alternate|53°|?', 'parallel|corresponding|4x + 6|6x − 14', 'parallel|same side|3x|2x + 30'],
  '2-2': ['parallel|corresponding|63°|63°|test', 'parallel|same side|95°|80°|test', 'parallel|alternate|41°|41°|test', 'parallel|corresponding|3x + 5|5x − 19|test', 'parallel|same side|∠1|∠2|test'],
  '2-3': ['triangle||||35°|75°|?', 'exterior|48°|?|125°', 'triangle||||x°|2x°|3x°', 'linear|112°|?', 'exterior|x°|58°|(3x + 8)°'],
  '2-4': ['grid|equation|−3|7', 'grid|line|x|4', 'grid|join', '-', 'grid|equation|3|−4'],
  '3-1': ['grid|axis|y|0', 'grid|axis|x|5', 'grid|axis|x|0', 'grid|axis|y|2', 'grid|equation|1|0'],
  '3-2': ['grid|vector', 'grid|join|Start|Image', 'grid|point', 'grid|vectors', 'segment|A||B|9||'],
  '3-3': ['grid|rotate', 'grid|point|Point|Center', 'grid|rotate', 'grid|rotate', '-'],
  '3-4': ['-', 'grid|axis|x|0', '-', 'grid|twoAxes|0|3', 'grid|point'],
  '3-5': ['quad|rectangle', 'polygon|8', 'triangle', 'quad|rectangle', '-'],
  '4-1': ['pair|DEF|XYZ', '-', 'pair|JKL|RST', 'pair|ABC|DEF|2x + 3|15', 'triangle'],
  '4-2': ['triangle|A|B|C|?|58°|||||equal', 'triangle|X|Y|Z|∠X||∠Z', 'triangle||||38°|?|||||equal', 'triangle|||||||||equilateral', 'triangle||||100°|40°'],
  '4-3': ['triangle|||||||5|7|9', 'triangle|X|Y|Z|?| | |XY||XZ', 'overlap|A|B|C|D', 'pair|ABC|PQR', '-'],
  '4-4': ['triangle|R|P|Q||∠P|∠Q', 'pair|ABC|DEF', 'pair|ABC|DEF', 'pair|ABC|DEF|||different', '-'],
  '4-5': ['right|P|Q|R', 'right||||?|8|10', 'right|||||15|17', 'right||||||Same hypotenuse', 'right'],
  '4-6': ['overlap|K|L|M|N', 'cross|||A|B|C|D|O', 'overlap|Q|P|R|S', 'pair|AOB|COD', '-'],
  '5-1': ['grid|join', 'splitAngle|A|B|C|D|?|?|56°', 'triangle|P|A|B||||7 cm||7 cm', 'splitAngle|A|B|C|D|2x + 8|3x − 7|', 'bisectorDistance|6 cm|?'],
  '5-2': ['triangle|A|B|C','triangle|A|B|C','grid|join','incircle|4.5 cm','triangle|A|B|C'],
  '5-3': ['median|21 cm|?|', 'triangle', 'median|?| |8 cm', 'right||Q||90°', 'median|||'],
  '5-4': ['-', 'triangle|Y|X|Z|Largest ∠', 'triangle|||||||7 cm|12 cm|?', 'triangle|A|B|C||||8|10|6', 'triangle|||||||8|x|11'],
  '5-5': ['hinge|6|10|52°|61°', 'hinge|6|9|?|?|8|10|P|Q','hinge|4|7|∠|∠','hinge|8|10|?|?|11|13','hinge|?|?|75°|55°'],
  '6-1': ['polygon|8','polygon|10|exterior','-','polygon|12','-'],
  '6-2': ['quad|kite|BD = 18','quad|trapezoid|12||18|?', 'quad|trapezoid||72°', 'quad|trapezoid|9||?|13','quad|kite'],
  '6-3': ['quad|parallelogram||117°','quad|parallelogram|Diagonal = 26 cm','quad|parallelogram|7|9','quad|parallelogram||72°','quad|parallelogram|AM = 2x + 1; MC = 13'],
  '6-4': ['quad|quadrilateral|AB and CD: slope 0|AD and BC: slope 2','quad|quadrilateral','quad|quadrilateral|8||8','grid|join|A|B|C','-'],
  '6-5': ['quad|rectangle|BM = 7','quad|rhombus|Diagonals: 10 and 24','quad|square','quad|square|Diagonal = 10√2 cm','quad|rectangle'],
  '6-6': ['quad|parallelogram||90°','quad|parallelogram|Perpendicular diagonals, different lengths','quad|parallelogram|7|7','quad|quadrilateral|Equal, perpendicular, bisecting diagonals','quad|rectangle|6|8'],
  '7-1': ['grid|point','grid|point|Point|Center','segment|A||B|7||','segment|Center||Point|15 → 6||','-'],
  '7-2': ['triangle','-','triangle|||||||3|4|5','pair|ABC|DEF|8|12|different','grid|point'],
  '7-3': ['pair|JKL|XYZ|||different','hinge|4 / 10|6 / 15|∠|∠','right','pair|ABC|DEF|5 / 7|15 / ?|different','table|Triangle|Side 1|Side 2|Side 3/First|4|6|8/Second|6|9|13'],
  '7-4': ['altitude','altitude|3|12|?','-', 'altitude|9|16||25', 'altitude|4|?|8'],
  '7-5': ['proportion|3|5|6|?','proportion|||||7.5 cm|?','proportion|5|8|15|?','proportion|||||11.5 cm|?','proportion|6 cm||||?|25 cm|Whole side = 15 cm'],
  '8-1': ['right|||||6|10','triangle|||||||6|7|8','right|||30°|4||?','right||||7|24|?','triangle|||||||8|15|17','quad|square|9 cm'],
  '8-2': ['right||||5|12|13|θ','right|||θ|9|12','right|||θ||8|17','right|||60°||?|14 cm','right|A||B'],
  '8-3': ['triangle|A|B|C|30°||90°|c = ?|a = 5','table|Given angle A|Candidate angle B/55°|70° or 110°','triangle|A|B|C|30°|45°|| |a = 8|b = ?','table|Given angle A|Candidate angle B/80°|65° or 115°','triangle|A|B|C||||c|a|b'],
  '8-4': ['triangle||||60°|||6|?|6','triangle||||||∠C|5|5|5','right||||9|12|?','triangle||||||∠C|9|5|6','triangle||||120°|||4|?|4'],
  '8-5': ['elevation|45°|12 m|1.5 m|?', 'triangle||||Included ∠|||Known|?|Known','right|||30°|?| |10 m','elevation|45°|18 m||?|depression','triangle|Buoy|Boat 1|Boat 2|60°|||4 km|?|7 km'],
  '9-1': ['quad|parallelogram|Slope 3|Slope −1/3','baseHeight|10|y = −2|(4, 4)','grid|join','grid|closed','grid|closed'],
  '9-2': ['quad|rectangle|w|h','coordinateMidsegment','quad|quadrilateral','triangle|A(0,0)|B(2b,0)|C(2c,2h)','quad|rectangle|w|h'],
  '9-3': ['circle|radius|r = ?','-','grid|point','grid|join','-'],
  '9-4': ['grid|axis|y|1|Focus','grid|axis|y|−3|Focus','grid|axis|y|0|Focus','focusDistance|5 units|4 units','-'],
  '10-1': ['circle|sector|120°|6 cm','circle|sector|90°|8 cm','circle|sector|π/3|9 cm','circle|sector|75°','circle|sector|60°|?|Area = 6π cm²','circle|segmentArea|90°|6 cm'],
  '10-2': ['circle|tangent|A|C','circle|twoTangents|13 cm|?','grid|join|Center|Tangent point','circle|tangentRight|13|5|?','circle|twoTangents|3x + 1|2x + 8'],
  '10-3': ['circle|twoChords|90°|90°','circle|chordDistance|16|6|?', 'circle|compareChords|2|5','circle|chordDistance|?|8|10','circle|chordDistance|9||9'],
  '10-4': ['circle|inscribed|?|146°','circle|cyclic|96°|?', 'circle|inscribed|34°|?', 'circle|doubleInscribed|80°','circle|diameter'],
  '10-5': ['circle|secants|58°|142°','circle|crossing|5|6|3|x','circle|tangentSecant|9|25|?', 'circle|crossingArcs|112°|38°','circle|secantParts|3|13|4|?', 'circle|tangentSecant|6|?|12'],
  '11-1': ['solid|cylinderSlice','right||||Rotation axis', 'solid|sphereSlice', 'solid|rectangleAxis|3|8','solid|pyramidSlice'],
  '11-2': ['solid|prism|Base area = 24 cm²|7 cm','solid|cylinder|d = 6 cm|7 cm','solid|cylinder|r = 4 cm|?|V = 96π cm³','solidsCompare|prism|oblique','solid|prism|3 m × 5 m|8 m'],
  '11-3': ['solid|pyramid|Base area = 30 m²|12 m','solid|cone|d = 12 cm|5 cm','solidsCompare|pyramid|prism','solid|cone|r = 8|?| |17','solid|composite|6 cm × 6 cm|7 cm|4 cm'],
  '11-4': ['solid|sphere|d = 10 cm','solid|hemisphere|r = 4 cm','solid|sphere|r = 3 m','solidsCompare|sphere|sphere|r|2r','solid|hemisphere|r = 4 cm'],
  '12-1': ['sample|1|8', 'venn|0.4|0.5|0.2','table|Event|Probability/Occurs|0.36/Does not occur|?', 'sample|1|10','sample|1|6'],
  '12-2': ['table|Group|Count/All volunteers|60/Library volunteers|24/Bilingual library volunteers|6', 'table|Event|Probability/B|0.30/B given A|0.30','table|Group|Count/All dancers|40/Jazz dancers|16/Jazz and tap dancers|10','table|Event|Probability/A|0.40/B given A|0.25/A and B|?', 'tiles|4|6'],
  '12-3': ['slots|7 finalists|First|Second|Third', 'slots|8 people|Team member|Team member','table|Design choice|Options/Color|3/Shape|4/Texture|2','slots|6 distinct photos|First photo|Second photo|Third photo','slots|7 distinct snacks|Snack|Snack|Snack'],
  '12-4': ['table|Score|0|1|2/Probability|0.20|0.45|p','tree|3','table|Trial group|Count/All trials|40/Score of 2|12','-','tree|4|S|F'],
  '12-5': ['table|Outcome|Points|Probability/Payoff|10|0.30/Otherwise|0|?', 'table|Game|Amount/Entry cost|$4/Expected payout|$3.25','table|Value of X|Probability/2|0.6/7|?', 'slots|20 events|Occurs: 0.35|Does not occur: ?', 'table|Outcome|Payout|Probability/Win|$20|0.20/Otherwise|$0|?/Entry cost|$5|—'],
  '12-6': ['table|Outcome|Net points|Probability/Gain|+4|1/3/Loss|?|?', 'table|Plan|Fixed cost|Possible fee|Fee chance/X|$25|$80|1/4/Y|$42|—|—','table|Outcome|Net gain|Probability/Win|+$4|0.5/Lose|−$3|?', 'slots|6 equally likely numbers|First draw|Second draw','table|Option|Fixed cost|Possible fee|Fee chance/A|$120|—|—/B|$90|$200|p'],
  'review-5': ['grid|join','triangle|A|B|C','median|?|12|','triangle|||||||4|9|?','hinge|Matched|Matched|?|?|Shorter|Longer||R'],
  'review-12': ['venn|0.45|0.30|0.15','table|Group|Count/Surveyed|50/Bus riders|20/Bus riders who bring lunch|12','slots|9 different people|Group member|Group member','tree|4','table|Outcome|Points|Probability/Earn|+6|0.2/Lose|−2|?', 'table|Plan|Fixed cost|Possible fee|Fee chance/A|$18|$20|10%/B|$21|—|—'],
  '12-6-lab': ['capacity|4|3', '-', 'capacity|4|2', 'table|Group|Count/Flagged items|25/Sound items|80/Flagged and sound items|5', 'table|Risk comparison|Probability/Policy cutoff|10%/Estimated risk|12%']
};

export function questionReference(lesson, index) {
  return references[lesson]?.[index] || '';
}

const names = {
  segment:'Segment', numberLine:'Number line', splitAngle:'Angle with an interior ray',
  copySegment:'Copying a segment with a compass', compass:'Equal-radius compass arcs',
  copyAngle:'Matching compass arcs on two angles', bisectArc:'Compass arc crossing both rays',
  linear:'Angles on a straight line', cross:'Intersecting lines', parallel:'Two lines and a transversal',
  triangle:'Triangle', exterior:'Triangle with a side extended', right:'Right triangle',
  pair:'Two triangles', overlap:'Triangles with a shared side', hinge:'Two triangles with marked arms',
  quad:'Quadrilateral', polygon:'Regular polygon', median:'Triangle with a median',
  altitude:'Right triangle with an altitude to its hypotenuse', proportion:'Triangle with a parallel segment',
  coordinateMidsegment:'Coordinate triangle with a midsegment', circle:'Circle diagram', solid:'Solid figure', solidsCompare:'Two solid figures', elevation:'Sight line and vertical distance',
  baseHeight:'Triangle with a horizontal base', bisectorDistance:'Perpendicular distances to two rays',
  incircle:'Circle inside a triangle', focusDistance:'Distances to a focus and a directrix', grid:'Coordinate plane',
  venn:'Overlapping events', tiles:'Tiles before the first draw', tree:'Probability tree', capacity:'Reservations and capacity'
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function tableReference(rows) {
  const table = element('table', '', 'lesson-data');
  const head = table.createTHead().insertRow();
  rows[0].forEach(value => {
    const cell = element('th', value);
    cell.scope = 'col';
    head.append(cell);
  });
  const body = table.createTBody();
  rows.slice(1).forEach(([label, ...values]) => {
    const row = body.insertRow();
    const header = element('th', label);
    header.scope = 'row';
    row.append(header);
    values.forEach(value => { row.insertCell().textContent = value; });
  });
  return table;
}

function draw(canvas, height) {
  const scale = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
  canvas.width = 360 * scale;
  canvas.height = height * scale;
  canvas.style.aspectRatio = '360 / ' + height;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const purple = '#633ba0';
  const ink = '#342448';
  function path(points, {color = purple, dash = false, fill, close = false} = {}) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (close) ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = color;
    ctx.setLineDash(dash ? [5, 5] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function ellipse(x, y, rx, ry, {color = purple, dash = false, fill} = {}) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = color;
    ctx.setLineDash(dash ? [5, 5] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function label(text, x, y, align = 'center', size = 15) {
    if (!text?.trim()) return;
    ctx.font = '600 ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#faf7ff';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = ink;
    ctx.fillText(text, x, y);
    ctx.lineWidth = 2;
  }
  function dot(x, y) { ellipse(x, y, 3, 3, {fill:purple}); }
  function arc(x, y, r, from, to) {
    ctx.beginPath();
    ctx.arc(x, y, r, from * Math.PI / 180, to * Math.PI / 180);
    ctx.strokeStyle = purple;
    ctx.stroke();
  }
  return {path, ellipse, label, dot, arc};
}

function drawGrid(pen, args, prompt) {
  const {path, label, dot} = pen;
  const [mode, a, b, pointLabel] = args;
  const num = value => Number(value.replace('−','-'));
  const points = [...prompt.matchAll(/\((-?−?\d+(?:\.\d+)?),\s*(-?−?\d+(?:\.\d+)?)\)/g)]
    .map(([, x, y]) => [num(x),num(y)]);
  const plotted = mode === 'vector' ? points.slice(0,1) : mode === 'vectors' ? [] : points;
  const extent = Math.max(4, ...points.flat().map(Math.abs),
    ...((mode === 'axis' || mode === 'line' || mode === 'equation') ? [Math.abs(num(b))] : [])) + 1;
  const step = extent > 12 ? 4 : extent > 8 ? 2 : 1;
  const limit = Math.ceil(extent / step) * step;
  const px = x => 180 + x * 94 / limit;
  const py = y => 112 - y * 94 / limit;
  const xy = ([x, y]) => [px(x), py(y)];
  const [left, right, top, bottom] = [px(-limit), px(limit), py(limit), py(-limit)];
  for (let i = -limit; i <= limit; i += step) {
    const color = i === 0 ? '#786294' : '#dfd4ee';
    path([[px(i),top],[px(i),bottom]],{color});
    path([[left,py(i)],[right,py(i)]],{color});
  }
  label('x',right + 12,py(0));
  label('y',px(0),top - 8);
  label('0',px(0) - 8,py(0) + 10,'center',11);
  label(String(step),px(step),py(0) + 11,'center',10);
  label(String(step),px(0) - 9,py(step),'center',10);
  if (mode === 'equation') {
    const m = num(a), intercept = num(b);
    const ends = [Math.max(-limit, Math.min((-limit - intercept) / m, (limit - intercept) / m)),
      Math.min(limit, Math.max((-limit - intercept) / m, (limit - intercept) / m))];
    path(ends.map(x => xy([x,m*x + intercept])));
  }
  if (mode === 'axis' || mode === 'line' || mode === 'twoAxes') {
    const axis = (direction, value) => {
      const v = num(value);
      if (direction === 'x') path([[px(v),top],[px(v),bottom]],{dash:true});
      else path([[left,py(v)],[right,py(v)]],{dash:true});
      label(direction + ' = ' + value, direction === 'x' ? px(v) + 8 : right + 7,
        direction === 'x' ? top + 8 : py(v),'left',12);
    };
    if (mode === 'twoAxes') { axis('x',a); axis('x',b); }
    else axis(a,b);
  }
  if (mode === 'join' || mode === 'closed') path(plotted.map(xy),{close:mode === 'closed'});
  if (mode === 'rotate') dot(px(0),py(0));
  plotted.forEach((point, i) => {
    const [x,y] = xy(point);
    const name = (mode === 'axis' ? pointLabel : args[i+1]) || '';
    const rightSide = i % 2 === 1 || y <= 27;
    dot(x,y);
    label(name ? name + ' (' + point.join(', ') + ')' : '(' + point.join(', ') + ')',
      x + (rightSide ? 8 : -8),y + (i % 2 ? 12 : -11),rightSide ? 'left' : 'right',12);
  });
  if (mode === 'vectors') {
    points.forEach((point,i) => {
      path([xy([0,0]),xy(point)],{color:i ? '#9f5229' : '#633ba0'});
      dot(...xy(point));
      label('(' + point.join(', ') + ')',px(point[0]),py(point[1]) - 12);
    });
  }
}

function drawGeometry(pen, kind, args) {
  const {path, ellipse, label, dot, arc} = pen;
  const [a,b,c,d,e,f,g,h,i,j] = args;
  const fill = '#eee4fd';
  const outline = points => path(points,{close:true,fill});
  const mark = (x,y,up = true) => path([[x,y+(up?-11:11)],[x+11,y+(up?-11:11)],[x+11,y]]);
  const brace = (left,right,y,text) => {
    if (!text) return;
    path([[left,y-4],[left,y],[right,y],[right,y-4]]);
    label(text,(left+right)/2,y+13);
  };
  switch (kind) {
    case 'segment':
    case 'numberLine': {
      path([[46,54],[314,54]]);
      const points = kind === 'numberLine' ? [a,'',b] : [a,b,c];
      points.forEach((name,index) => {
        if (!name) return;
        const x = [48,180,312][index];
        dot(x,54);
        label(name,x,72);
      });
      if (b && c) { label(d,112,36); label(e,246,36); }
      else label(d,180,36);
      brace(48,312,87,f);
      break;
    }
    case 'splitAngle':
      path([[282,30],[79,108],[302,108]]);
      path([[79,108],[285,74]]);
      label(a,294,26); label(b,63,112); label(c,315,108); label(d,299,70);
      label(e,181,62); label(f,187,93);
      label(g ? 'Whole angle: ' + g : '',220,126,'center',13);
      break;
    case 'linear':
      path([[40,96],[320,96]]); path([[160,96],[240,21]]);
      label(a,112,76); label(b,224,80);
      break;
    case 'cross':
      path([[66,112],[294,25]]); path([[66,25],[294,112]]);
      label(a,177,43); label(b,179,94);
      label(c,59,121); label(d,306,22); label(e,61,17); label(f,307,116); label(g,176,75); label(h,123,71);
      break;
    case 'parallel': {
      const checking = d === 'test';
      path([[35,45],[325,45]]);
      path([[35,105],[325,checking ? 94 : 105]]);
      path([[113,129],[224,21]]);
      label(a + ' angles',80,17,'center',12);
      label(b,215,a === 'corresponding' ? 31 : 59);
      label(c,a === 'alternate' ? 119 : 165,83);
      break;
    }
    case 'copySegment':
      path([[56,42],[192,42]]); path([[56,106],[307,106]]);
      [[56,42],[192,42],[56,106],[192,106]].forEach(p => dot(...p));
      arc(56,106,136,-15,12);
      label('A',56,25); label('B',192,25); label('P',56,122); label('Q',192,122);
      break;
    case 'compass':
      path([[119,88],[241,88]]);
      arc(119,88,78,-65,-25); arc(241,88,78,-155,-115);
      arc(119,88,78,24,64); arc(241,88,78,116,156);
      [[119,88],[241,88],[180,39],[180,137]].forEach(p => dot(...p));
      label('A',106,87); label('B',254,87); label('X',180,26); label('Y',180,151);
      break;
    case 'copyAngle':
    case 'bisectArc': {
      const bases = kind === 'copyAngle' ? [37,203] : [112];
      bases.forEach(x => {
        path([[x+98,26],[x,112],[x+121,112]]);
        arc(x,112,77,-44,5);
        dot(x+58,61); dot(x+77,112);
      });
      break;
    }
    case 'triangle':
    case 'exterior': {
      const apex = [175,31], left = [64,125], right = [282,125];
      outline([apex,left,right]);
      if (kind === 'exterior') {
        path([right,[334,125]]);
        label(a,173,53); label(b,107,111); label(c,301,105);
      } else {
        label(a,175,15); label(b,57,141); label(c,291,141);
        label(d,175,52); label(e,101,112); label(f,252,111);
        label(g,106,70); label(h,177,142); label(i,248,68);
        if (j) {
          path([[113,73],[123,84]]); path([[227,85],[238,73]]);
          if (j === 'equilateral') path([[173,120],[173,130]]);
        }
      }
      break;
    }
    case 'right':
      outline([[86,28],[86,126],[283,126]]);
      mark(86,126);
      label(a,77,16); label(b,72,141); label(c?.includes('°') || c === 'θ' ? '' : c,295,141);
      label(c?.includes('°') || c === 'θ' ? c : '',227,112);
      label(d,d === 'Rotation axis' ? 150 : 58,76); label(e,181,142); label(f,195,62); label(g,101,58);
      break;
    case 'pair':
    case 'hinge': {
      const shapes = kind === 'hinge' ? ['',''] : [a,b];
      [20,190].forEach((x,n) => {
        const wide = kind === 'hinge' || (e === 'different' && n === 1);
        const tip = x+(wide ? 69 : 52);
        const end = x+(wide ? 155 : 133);
        outline([[tip,43],[x+15,121],[end,121]]);
        const letters = Array.from(shapes[n] || '');
        label(letters[0],tip,29); label(letters[1],x+10,134); label(letters[2],end+6,134);
        if (kind === 'hinge') {
          label(a,x+28,81); label(b,x+137,81);
          label(n ? d : c,tip,66); label(n ? f : e,x+83,138);
          label(n ? h : g,x+83,19);
        } else label(n ? d : c,x+83,150);
      });
      break;
    }
    case 'overlap':
      path([[62,82],[179,26],[299,82],[179,138],[62,82],[299,82]]);
      label(a,49,82); label(b,179,13); label(c,314,82); label(d,179,149);
      break;
    case 'quad': {
      const shape = a;
      const vertices = {
        parallelogram:[[107,46],[288,46],[248,125],[67,125]],
        quadrilateral:[[100,38],[283,49],[247,125],[67,122]],
        rectangle:[[76,42],[284,42],[284,126],[76,126]],
        square:[[129,29],[231,29],[231,131],[129,131]],
        rhombus:[[180,33],[294,85],[180,137],[66,85]],
        kite:[[180,20],[272,76],[180,140],[88,76]],
        trapezoid:[[117,40],[243,40],[289,125],[71,125]]
      }[shape];
      outline(vertices);
      if (shape === 'trapezoid' && e) path([[94,82],[266,82]],{dash:true});
      if (['kite','rhombus'].includes(shape) || /diagonal|AM =|BM =|BD =/i.test(b || '') || !b && !c && shape === 'square') {
        path([vertices[0],vertices[2]]); path([vertices[1],vertices[3]]);
      }
      if (shape === 'kite') {
        ['A','B','C','D'].forEach((name,n) => label(name,vertices[n][0]+[0,12,0,-12][n],vertices[n][1]+[-12,0,11,0][n]));
        label('O',169,88);
      }
      if (b) label(b,180,shape === 'kite' ? 159 : 15,'center',b.length > 29 ? 12 : 15);
      if (c) label(c,shape === 'trapezoid' ? 106 : 73,109,'center',c.length > 17 ? 11 : 15);
      if (d) label(d,180,143);
      if (e) label(e,180,82);
      if (b?.startsWith('AM =') || b?.startsWith('BM =')) {
        ['A','B','C','D'].forEach((name,n) => label(name,vertices[n][0]+(n===0 || n===3 ? -13 : 13),vertices[n][1]));
        label('M',181,91);
      }
      break;
    }
    case 'polygon': {
      const points = Array.from({length:Number(a)},(_, n) => {
        const radians = n * 2 * Math.PI / Number(a) - Math.PI/2;
        return [180 + 61*Math.cos(radians), 79 + 61*Math.sin(radians)];
      });
      outline(points);
      if (b === 'exterior') {
        const [p,q] = points;
        path([p,[p[0] + (p[0]-q[0])*1.6,p[1] + (p[1]-q[1])*1.6]]);
        label('?',155,30);
      }
      break;
    }
    case 'median':
    case 'altitude':
    case 'proportion': {
      const top = [154,24];
      const left = [kind === 'altitude' ? 78 : 52,124];
      const right = [kind === 'altitude' ? 286 : 308,124];
      outline([top,left,right]);
      if (kind === 'median') {
        path([top,[180,124]]);
        label('Vertex',154,13); label('Side midpoint',180,143);
        if (b || c) { dot(171,89); label('Centroid',225,90); }
        label(a ? 'Full median: ' + a : '',72,154,'center',12);
        label(b,149,67); label(c,154,109);
      } else if (kind === 'altitude') {
        path([top,[154,124]]); mark(154,124);
        label('C',154,11); label('A',44,139); label('B',316,139); label('D',155,139);
        label(a,103,110); label(b,227,110); label(c,170,83);
        label(d ? 'Hypotenuse: ' + d : '',230,155,'center',12);
      } else {
        path([[103,74],[231,74]]);
        label('A',154,13); label('B',41,132); label('C',319,132);
        label('D',97,81); label('E',238,81);
        label(a,118,43); label(b,63,93); label(c,202,43); label(d,275,94);
        label(e,166,64); label(f,180,143); label(g,180,154,'center',12);
      }
      break;
    }
    case 'coordinateMidsegment':
      outline([[149,37],[56,128],[302,128]]);
      path([[102.5,82.5],[225.5,82.5]]);
      label('A(0, 0)',57,144); label('B(2b, 0)',298,144);
      label('C(2c, 2h)',149,22);
      label('(c, h)',87,71); label('(b + c, h)',259,71);
      break;
    case 'baseHeight':
      outline([[84,126],[265,126],[171,29]]);
      path([[171,29],[171,126]],{dash:true});
      label(c,171,16); label(a,174,143); label(b,301,126);
      break;
    case 'elevation':
      path([[65,128],[292,128],[292,28]]);
      if (e === 'depression') {
        path([[65,28],[292,28],[65,128]]); label(a,238,46);
      } else {
        path([[65,128],[65,105],[292,105]],{dash:true});
        path([[65,105],[292,28]]);
        label(a,130,92); label(c,51,116,'right');
      }
      label(b,180,143); label(d,306,78);
      break;
    case 'bisectorDistance':
      path([[283,29],[75,82],[283,135]]);
      path([[75,82],[272,82]],{dash:true});
      path([[213,47],[223,82],[213,117]]);
      dot(223,82); label(a,193,63); label(b,245,102);
      break;
    case 'incircle':
      outline([[180,18],[77,137],[283,137]]);
      ellipse(180,91,46,46);
      dot(180,91); path([[180,91],[180,137]]);
      label(a,205,112);
      break;
    case 'focusDistance':
      dot(119,40); dot(213,91);
      path([[52,139],[307,139]]); path([[119,40],[213,91],[213,139]],{dash:true}); mark(213,139);
      label('Focus',108,24); label('Point',245,90);
      label(a,169,53); label(b,189,114); label('Directrix',88,154);
      break;
  }
}

function drawCircle(pen, mode, values) {
  const {path,ellipse,label,dot,arc} = pen;
  const [a,b,c,d] = values;
  const center = [177,83], radius = 58;
  const point = degrees => {
    const angle = degrees * Math.PI/180;
    return [center[0]+radius*Math.cos(angle),center[1]+radius*Math.sin(angle)];
  };
  ellipse(...center,radius,radius);
  if (['sector','segmentArea','radius'].includes(mode)) {
    dot(...center);
    if (mode === 'radius') {
      path([center,point(0)]); label(a,202,72);
    } else {
      const measure = a?.startsWith('π') ? 60 : parseInt(a,10) || 70;
      path([point(-measure),center,point(0)]);
      arc(...center,23,-measure,0);
      if (mode === 'segmentArea') path([point(-measure),point(0)]);
      label(a,213,57); label(b,208,96); label(c,278,125,'center',13);
    }
    return;
  }
  if (['tangent','tangentRight','twoTangents'].includes(mode)) {
    dot(...center);
    if (mode === 'tangent') {
      path([center,point(0)]); path([[235,24],[235,142]]);
      label(a,248,83); label(b,167,96);
      return;
    }
    const external = [293,83];
    const angle = Math.acos(radius/(external[0]-center[0])) * 180/Math.PI;
    const upper = point(-angle), lower = point(angle);
    path([upper,external]);
    if (mode === 'twoTangents') {
      path([external,lower]);
      label(a,253,49); label(b,253,116); label('P',305,83);
    } else {
      path([upper,center,external]);
      label(a,253,97); label(b,181,54); label(c,253,47);
    }
    return;
  }
  if (['inscribed','doubleInscribed','diameter','cyclic'].includes(mode)) {
    if (mode === 'diameter') {
      path([point(180),point(0),point(-53),point(180)]);
      label('A',107,87); label('B',247,87); label('C',219,32);
    } else if (mode === 'cyclic') {
      path([-82,-4,95,176].map(point),{close:true});
      label(a,180,43); label(b,177,124);
    } else {
      const vertex = point(-151);
      path([point(-47),vertex,point(50)]);
      if (mode === 'doubleInscribed') path([point(-47),point(145),point(50)]);
      label(mode === 'doubleInscribed' ? a : b,252,83);
      if (mode === 'inscribed') label(a,145,69);
    }
    return;
  }
  if (['twoChords','compareChords','chordDistance'].includes(mode)) {
    const upper = mode === 'chordDistance' ? -44 : -50;
    path([point(180-upper),point(upper)]);
    if (mode !== 'chordDistance') path([point(147),point(33)]);
    dot(...center);
    if (mode === 'chordDistance') {
      const p = point(upper);
      if (b) path([center,[center[0],p[1]]],{dash:true});
      if (c) path([center,p],{dash:true});
      label(a,177,34); label(b,163,65); label(c,202,65);
    } else if (mode === 'compareChords') {
      path([[177,128],[177,37]],{dash:true}); label(a,194,98); label(b,194,56);
    } else { label(a,177,17); label(b,177,150); }
    return;
  }
  if (mode === 'crossing' || mode === 'crossingArcs') {
    path([point(-146),point(34)]); path([point(-48),point(132)]);
    if (mode === 'crossing') {
      label(a,149,51); label(b,208,109); label(c,209,58); label(d,147,107);
    } else { label(a,178,16); label(b,178,149); }
    return;
  }
  const external = [43,83];
  if (mode === 'tangentSecant') {
    const angle = Math.acos(radius/(center[0]-external[0])) * 180/Math.PI;
    path([external,point(180+angle)]);
    path([external,point(0)]);
    label(a,78,70); label(c,95,53);
    path([[43,135],[43,142],[235,142],[235,135]]);
    label('Whole: ' + b,139,155,'center',13);
  } else {
    const slope = .25;
    const offset = center[0] - external[0];
    const quadratic = 1 + slope*slope;
    const root = Math.sqrt(quadratic*radius*radius - slope*slope*offset*offset);
    const positions = [(offset-root)/quadratic, (offset+root)/quadratic];
    const upper = positions.map(x => [external[0]+x,83-slope*x]);
    const lower = positions.map(x => [external[0]+x,83+slope*x]);
    path([external,...upper]); path([external,...lower]);
    if (mode === 'secants') { label(a,109,83); label(b,252,83); }
    else { label(a,80,60); label(b,172,41); label(c,80,106); label(d,172,122); }
  }
}

function drawSolid(pen, mode, args, offset = 0, scale = 1) {
  const map = ([x,y]) => [offset + x*scale, y*scale + (1-scale)*40];
  const path = (points, options) => pen.path(points.map(map), options);
  const ellipse = (x,y,rx,ry,options) => pen.ellipse(...map([x,y]),rx*scale,ry*scale,options);
  const label = (value,x,y) => pen.label(value,...map([x,y]),'center',scale < 1 ? 12 : 14);
  const [base,height,detail,slant] = args;
  const tint = '#eee4fd';
  const back = {dash:true};
  if (mode.startsWith('sphere') || mode === 'hemisphere') {
    if (mode === 'hemisphere') {
      const points = Array.from({length:25},(_,i) => [170+54*Math.cos(Math.PI*i/24),65+54*Math.sin(Math.PI*i/24)]);
      path(points,{close:true,fill:tint});
    } else ellipse(170,76,55,55,{fill:tint});
    if (mode !== 'hemisphere') ellipse(170,76,55,15,mode === 'sphereSlice' ? {fill:'#dcc8f7'} : back);
    else ellipse(170,65,54,13,{fill:'#dcc8f7'});
    if (base?.startsWith('d =')) path([[116,76],[224,76]]);
    if (base?.startsWith('r')) path([[170,mode === 'hemisphere' ? 65 : 76],[224,mode === 'hemisphere' ? 65 : 76]]);
    label(base,170,151);
    return;
  }
  if (mode.startsWith('cylinder') || mode === 'cone') {
    ellipse(168,119,65,17,{fill:tint});
    if (mode === 'cone') {
      path([[103,119],[168,25],[233,119]]);
      path([[168,25],[168,119]],back);
      if (base?.startsWith('r =')) path([[168,119],[233,119]]);
      else if (base?.startsWith('d =')) path([[103,119],[233,119]]);
      label(slant,222,65); label(height,157,76);
    } else {
      path([[103,119],[103,39]]); path([[233,119],[233,39]]);
      ellipse(168,39,65,17,{fill:tint});
      if (mode === 'cylinderSlice') ellipse(168,79,65,17,{fill:'#dcc8f7'});
      if (base?.startsWith('r =')) path([[168,39],[233,39]]);
      else if (base?.startsWith('d =')) path([[103,39],[233,39]]);
      label(height,259,80);
    }
    label(base,168,151); label(detail,270,112);
    return;
  }
  if (mode === 'rectangleAxis') {
    path([[106,34],[215,34],[215,126],[106,126]],{close:true,fill:tint});
    path([[106,16],[106,142]],back);
    label('Rotation axis',75,16); label(base,160,21); label(height,235,83);
    return;
  }
  const bottom = [[101,121],[201,121],[238,98],[138,98]];
  const top = bottom.map(([x,y]) => [x+(mode === 'oblique' ? 35 : 0),y-65]);
  if (mode.startsWith('pyramid') || mode === 'composite') {
    const floor = mode === 'composite' ? top : bottom;
    const apex = mode === 'composite' ? [170,16] : [170,24];
    path(floor,{close:true,fill:tint});
    floor.forEach((p,i) => path([apex,p],i === 3 ? back : {}));
    if (mode === 'pyramidSlice') {
      path(floor.map(([x,y]) => [(x+apex[0])/2,(y+apex[1])/2]),{close:true,fill:'#dcc8f7'});
    }
    if (mode === 'composite') label(detail,215,24);
    else { path([apex,[170,108]],back); label(height,180,69); }
  }
  if (['prism','oblique','composite'].includes(mode)) {
    path(bottom,{close:true}); path(top,{close:true,fill:tint});
    bottom.forEach((p,i) => path([p,top[i]],i === 3 ? back : {}));
    label(height,256,83);
  }
  label(base,169,148);
}

function drawProbability(pen, kind, args) {
  const {path,ellipse,label,dot} = pen;
  if (kind === 'venn') {
    ellipse(145,81,55,42,{fill:'#eee4fd'});
    ellipse(213,81,55,42);
    label('A',120,81); label('B',235,81); label(args[2],179,81);
    label('P(A) = '+args[0],103,140); label('P(B) = '+args[1],257,140);
  } else if (kind === 'tiles') {
    for (let i=0; i<Number(args[0])+Number(args[1]); i++) {
      const x=78+(i%5)*51, y=60+Math.floor(i/5)*49;
      const blue = i < Number(args[0]);
      ellipse(x,y,15,15,{fill:blue?'#c4defc':'#ccebd8',color:blue?'#385e92':'#36704e'});
      label(blue?'B':'G',x,y);
    }
    label('Before the first draw',180,145);
  } else if (kind === 'tree') {
    const [trials,first='H',second='T'] = args;
    const start = [50,80], branches = [[119,45],[119,113]];
    branches.forEach(([x,y],index) => {
      path([start,[x,y]]); dot(x,y);
      label(index ? second : first,x-10,y+(index?14:-14));
      [[194,y-21],[194,y+21]].forEach(([xx,yy],i) => {
        path([[x,y],[xx,yy]]); dot(xx,yy);
        label(i ? second : first,xx+9,yy,'left',13);
      });
    });
    dot(...start);
    label(trials+' trials',280,69);
    label('First two shown',280,90,'center',13);
    label('Each branch: 1/2',280,116,'center',13);
  } else if (kind === 'capacity') {
    const [reservations,seats] = args;
    label('Reservations',180,28);
    label('Seats',180,92);
    [Number(reservations),Number(seats)].forEach((count,row) => {
      for (let i=0; i<count; i++) {
        const x=180+(i-(count-1)/2)*42, y=row?122:56;
        ellipse(x,y,13,13,{fill:row?'#eee4fd':'#dbe9fa'});
        label(String(i+1),x,y,'center',12);
      }
    });
  }
}

function describe(kind, args, prompt) {
  const [a,b,c,d,e,f] = args;
  if (kind === 'segment') return b
    ? 'Collinear points ' + [a,b,c].join(', ') + ' in that order. ' + [a+b+' = '+d,b+c+' = '+e,a+c+' = '+f].join('. ') + '.'
    : 'Segment ' + a+c + ' is labeled ' + d + '.';
  if (kind === 'splitAngle') return 'Rays from ' + b + ' to ' + a + ', ' + d + ' and ' + c + ' in order. The two parts are labeled ' + e + ' and ' + f + '. ' + (args[6] ? 'Whole angle: ' + args[6] + '.' : '');
  if (kind === 'grid') return 'Coordinate plane with the given ' + (/\(-?−?\d+,\s*-?−?\d+\)/.test(prompt) ? 'points' : 'line') + ' from the question.' + (a === 'twoAxes' ? ' The vertical lines are x = '+b+' and x = '+c+'.' : '');
  if (kind === 'circle' || kind === 'solid') return names[kind] + ' showing ' + a.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase() + '. Labels: ' + args.slice(1).filter(x => x.trim()).join(', ') + '.';
  const labels = args.filter(x => x.trim()).join(', ');
  return names[kind] + (labels ? '. Labels: ' + labels : '') + '.';
}

export function makeQuestionVisual(reference, prompt) {
  if (!reference || reference === '-') return null;
  const [kind,...args] = reference.split('|');
  const figure = element('figure','','question-visual');
  if (kind === 'table') {
    figure.append(tableReference(reference.slice(6).split('/').map(row => row.split('|'))));
    return figure;
  }
  if (['slots','flow','sample'].includes(kind)) {
    const tray = element('div','','visual-items');
    tray.setAttribute('role','list');
    const items = kind === 'sample'
      ? Array.from({length:Number(args[1])-Number(args[0])+1},(_,i) => String(Number(args[0])+i))
      : args;
    items.forEach((value,i) => {
      if (i && kind === 'flow') {
        const arrow = element('span','→','visual-arrow');
        arrow.setAttribute('aria-hidden','true');
        tray.append(arrow);
      }
      const tile = element('span',value,'visual-chip');
      tile.setAttribute('role','listitem');
      tray.append(tile);
    });
    figure.append(tray);
    if (kind === 'sample') figure.append(element('figcaption','Possible outcomes'));
    return figure;
  }
  const canvas = element('canvas');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',describe(kind,args,prompt));
  const height = kind === 'grid' ? 224 : ['splitAngle','linear','cross','parallel','segment','numberLine','copySegment','copyAngle','bisectArc'].includes(kind) ? 138 : 170;
  const pen = draw(canvas,height);
  if (kind === 'grid') drawGrid(pen,args,prompt);
  else if (kind === 'circle') drawCircle(pen,args[0],args.slice(1));
  else if (kind === 'solid') drawSolid(pen,args[0],args.slice(1));
  else if (kind === 'solidsCompare') {
    drawSolid(pen,args[0],[args[2]],0,.65);
    drawSolid(pen,args[1],[args[3]],160,.9);
  } else if (['venn','tiles','tree','capacity'].includes(kind)) drawProbability(pen,kind,args);
  else drawGeometry(pen,kind,args);
  figure.append(canvas);
  if (!['grid','numberLine','tiles','tree','capacity','venn'].includes(kind))
    figure.append(element('figcaption','Sketch may not be to scale.'));
  return figure;
}
