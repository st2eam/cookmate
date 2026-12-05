// Cookmate recipe illustrations: inked ingredients and colored paper, drawn to a square canvas.
const paper = [
  ['#eacaa2', '#f5e2be', '#ad7155'], ['#ddd7a9', '#eeebcc', '#6f8171'],
  ['#e8bca6', '#f4d8bf', '#9c625a'], ['#e5cea7', '#fae9c7', '#758567'],
];
const glazes = {
  dry: null, steam: '#e9d3a8', broth: '#c08c55', gold: '#dea14e', red: '#ad4833', dark: '#794d3b',
  white: '#eddcc0', porridge: '#e0c397', rice: '#e9d5ad', green: '#8a9966', purple: '#9d7385',
  amber: '#bc783d', clear: '#b7c9bd', orange: '#df8b46', silver: '#a7acaa',
};

function randomFrom(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function ink(ctx, shape, fill, stroke, width = .8) {
  const path = new Path2D(shape);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
}

function oval(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function box(ctx, x, y, w, h, radius, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

const shapes = {
  leaf: ['M-15 5 Q-18-2-13-5 Q-17-11-9-12 Q-5-16 0-11 Q5-15 11-11 Q17-11 16-3 Q20 1 13 5 Q11 10 4 8 Q0 13-4 8 Q-10 10-15 5Z', 'M-12 4 Q-4 3 12-6 M-4 1 L-7-6 M2-2 L8 2'],
  pod: ['M-16 3 Q-11-6-6-4 Q0-8 6-4 Q12-6 15-2 Q17 3 9 6 Q4 8-2 6 Q-10 9-16 3Z', 'M-11 2 Q0-2 11 0'],
  strip: ['M-17-3 Q0-5 15-4 L17 0 L14 4 Q-4 2-16 4Z', 'M-13-1 Q0-2 12-1'],
  sliver: ['M-14 2 Q-4-6 6-4 Q11-6 16-5 Q8 0 0 2 Q-9 7-14 2Z', 'M-9 2 Q1-3 10-3'],
  chunk: ['M-15-2 Q-10-8-6-8 L6-9 Q10-7 13-5 L15 2 L9 7 Q4 9-5 8 L-12 6Z', 'M-12-1 L-5 3 L7 2 L12-3 M-5 3 L-4 7'],
  slab: ['M-15-4 L-8-9 L10-8 L15-4 L13 6 L6 9 L-11 7 L-15 3Z', 'M-13-3 L7-2 L13-5 M7-2 L6 7'],
  layered: ['M-18-5 Q-10-9 11-7 L17-3 L16 5 Q1 9-15 6Z', 'M-16-3 Q0 0 15-3 M-15 1 Q-1 4 15 0 M-13 4 Q0 6 13 3'],
  coin: ['M-12 2 Q-13-6-4-9 Q4-12 11-6 Q16 0 9 7 Q3 11-6 8 Q-11 7-12 2Z', 'M-8 0 Q-7-5-1-6 Q4-8 9-4 M-6 6 Q1 8 8 3'],
  bean: ['M-8 4 Q-12-2-5-7 Q3-10 8-4 Q13 1 6 6 Q0 10-8 4Z', 'M-6-2 Q-4-6 2-5'],
  fungus: ['M-13 6 Q-19 1-13-3 Q-11-9-4-7 Q-2-13 4-9 Q11-13 14-6 Q18-2 13 2 Q15 8 7 7 Q2 12-4 8 Q-10 11-13 6Z', 'M-10 3 Q-6-3 0 1 Q5-7 11-3 M0 1 Q0 5 5 6'],
  cap: ['M-3 7 L-3 2 L-13 1 Q-13-8-3-10 Q10-11 14-2 Q12 2 4 2 L5 7 Q0 11-3 7Z', 'M-12-1 Q-3 2 12-2 M-4 3 L0 4 L4 2'],
  broccoli: ['M6 9 L9 3 Q5 4 3 1 Q-1 6-6 1 Q-12 3-14-2 Q-17-4-14-8 Q-13-12-8-10 Q-5-16 0-11 Q5-15 9-11 Q16-11 15-5 Q18-3 14 1 L11 10Z', 'M-11-6 Q-8-9-6-6 M-3-8 Q1-12 4-8 M8-5 Q12-8 13-5 M7 1 L10 6'],
  cutlet: ['M-22 1 Q-24-5-18-9 Q-18-13-10-12 L-5-14 Q4-15 7-12 Q15-14 16-10 Q23-9 23-4 L22 2 Q24 7 17 8 Q14 14 7 12 Q0 15-3 11 Q-12 14-14 9 Q-22 9-22 1Z', 'M-20 0 Q-17-8-10-9 M-6-10 Q1-13 5-9 M10 9 Q16 8 19 4'],
  link: ['M-20 4 Q-25 1-22-3 Q-18-6-10-6 L14-5 Q23-6 23 0 Q22 6 15 6 L-14 6Z', 'M-18-1 Q-9-3 0-2 L16-2 M12-5 L10-1 M7-5 L6-1 M2-5 L0-1'],
  knot: ['M-14-2 Q-9-9-3-5 L1-2 Q7-7 14-6 L16-2 Q8 0 6 2 L12 6 L9 9 Q4 7 0 5 Q-6 9-12 6 Q-16 4-14-2Z', 'M-12-2 Q-7-5-5-2 L5 5 M-11 3 L-5 1 M2 1 L9-3'],
  roll: ['M-16-5 Q-5-11 12-8 Q17-6 17-1 Q17 5 12 6 Q-4 11-15 6 Q-20 1-16-5Z', 'M-13-5 Q-18 0-12 4 M-10-3 L6-6 M-6 6 L11 3'],
  mantou: ['M-14 5 Q-17 1-13-6 Q-10-12-2-11 Q10-13 15-6 Q18-3 16 4 Q14 9 2 10 Q-11 11-14 5Z', 'M-11 1 Q-11-6-3-8 Q7-10 13-3'],
  crescent: ['M-15 4 Q-12-7 0-10 Q13-12 15-1 Q12 3 7 2 Q-2-4-8 5 Q-12 9-15 4Z', 'M-13 4 Q-7-4 0-6 Q6-8 12-4'],
  fillet: ['M-18-3 Q-9-9 1-7 L16-6 L19 0 Q9 9-5 8 Q-12 8-18 3Z', 'M-16-2 Q-4-5 16-4 M-8-1 L-1 5 M2-2 L10 3'],
  fishHead: ['M-24 4 Q-14-10-1-11 Q13-12 18-6 L22-10 L24 0 L21 11 Q8 10-3 13 Q-14 13-22 8 L-19 6Z', 'M-5-8 Q-13-2-8 5 Q-5 8-1 9 M-22 7 L-15 7'],
  drum: ['M-15 5 Q-19 0-12-3 L-7-4 Q-4-11 5-11 Q18-10 17 0 Q16 9 6 10 Q-3 10-8 6 L-11 8 Q-16 9-15 5Z', 'M-2-4 Q4-9 11-6 M2 6 Q11 7 14 1'],
  shrimp: ['M-15 7 L-16 1 Q-11 2-9-1 Q-11-10 0-11 Q13-11 15-3 Q16 8 4 9 Q1 8 2 5 Q10 3 7-2 Q2-3-1 3 L-7 6Z', 'M-8-3 L-2 0 M-5-8 L0-3 M3-9 L4-4 M10-6 L7-1 M13 0 L8 1 M13 4 L6 4'],
  ring: ['M-12 0 A12 7 0 1 1 12 0 A12 7 0 1 1-12 0Z M-6 0 A6 3 0 1 0 6 0 A6 3 0 1 0-6 0Z', 'M-10 2 Q-5 8 8 4'],
  dumpling: ['M-13 3 Q-14-2-10-4 L-11-9 Q-5-9 0-5 Q6-9 12-8 L10-3 Q16 1 11 6 Q2 11-6 8 Q-10 9-13 3Z', 'M-8-5 Q0 2 9-5 M-8 5 Q0 0 10 5'],
  bun: ['M-14 3 Q-17-4-9-8 Q-6-13 0-10 Q5-13 9-9 Q17-6 16 2 Q13 9 2 10 Q-11 11-14 3Z', 'M-10 3 Q-5-6 0-5 Q7-7 12 1 M-5-8 L-6-3 M5-7 L8-9 M-1-7 L-1-10'],
  packet: ['M-15-4 Q-12-8 7-7 Q16-6 17-2 L15 4 Q13 8-8 8 Q-16 7-15-4Z', 'M-13-2 Q-10 2-12 5 M-5-4 Q4-6 13-3 M-6 5 L12 3'],
  shaomai: ['M-10-7 L-7-11 L-2-9 L2-11 L7-8 L12-10 L13-4 L10 5 Q6 11-4 9 Q-11 8-12 3Z', 'M-9-5 Q1-1 10-6 M-7-2 L-6 6 M1 0 L2 6 M7-3 L7 4'],
  riceBall: ['M-16 3 L-12-5 Q-6-10 0-11 Q6-12 10-7 L15 0 Q19 8 5 10 Q-11 12-16 3Z', 'M-12 2 Q-3 6 12 1'],
  noodle: ['M-20 1 Q-15-9-8-4 Q4 6 11-1 Q15-6 21-4 M-20 5 Q-14-3-9 1 Q3 10 12 3 Q18-2 22-1 M-18-4 Q-14-11-6-7 Q4 1 10-5 Q17-10 20-7', ''],
};

// Contour, ink palette (body/shade/highlight), dimensions; reusable across the composed plates.
const pieces = {
  cabbage: ['leaf', '#bac574', '#6a814d', '#e9e4a6', 1, .77],
  greens: ['leaf', '#507c52', '#315d45', '#9ba968', 1, .75],
  sprout: ['sliver', '#c1b96d', '#8d8146', '#eae2aa'], stem: ['strip', '#7a9f55', '#4b6845', '#c0c674', .95, .68],
  pepper: ['crescent', '#79984e', '#476848', '#bdc376'], chili: ['crescent', '#c6523b', '#8c352c', '#e28757', .69, .48],
  scallion: ['ring', '#5d8b59', '#3d6446', '#b3c481', .42, .6],
  bean: ['bean', '#98a85b', '#687a4b', '#c8cb82', .78, .85], 'red-bean': ['bean', '#9f5148', '#753c39', '#ce8276', .66, .73],
  pea: ['bean', '#789a53', '#546d43', '#aec571', .53, .62], chestnut: ['bean', '#d09857', '#965d3e', '#edbf7a', 1.2, 1.08],
  carrot: ['strip', '#dc8050', '#a9573d', '#efad66', .8, .65], yam: ['slab', '#ebd7ae', '#b9a071', '#faf0d1', .94, .8],
  lotus: ['coin', '#e0c393', '#b09165', '#f5ddb6'], date: ['bean', '#9b4737', '#723b33', '#ca7361', 1.14, .75],
  tofu: ['slab', '#e6d4aa', '#b29b6a', '#f8edcd'], 'bean-curd': ['slab', '#bd854e', '#885737', '#e4b57b', .87, .83],
  'tofu-skin': ['packet', '#cdaa6c', '#947347', '#e8cc91'], mushroom: ['cap', '#a38363', '#6c5443', '#d7be99'],
  ear: ['fungus', '#65493e', '#483830', '#9e7564', .9, .75], kelp: ['knot', '#60714b', '#3e533d', '#8c985d'],
  wintermelon: ['slab', '#c8c68c', '#97985e', '#e5dfad'], pumpkin: ['crescent', '#de9945', '#a55c38', '#f1bf6c', 1.4, 1.05],
  onion: ['ring', '#e3cab0', '#b28b75', '#f7dec5'], tomato: ['crescent', '#c95742', '#963c34', '#f18a64', 1.22, .96],
  beef: ['chunk', '#96503d', '#703a32', '#c58562'], pork: ['layered', '#b77755', '#874d3b', '#edb88c', 1, .94],
  shred: ['sliver', '#c38b64', '#945e48', '#eab995'], chicken: ['chunk', '#cb935c', '#9e603e', '#eabb80'],
  'white-chicken': ['fillet', '#e4bc80', '#ab804f', '#f4d8a6', .88, 1],
  drumstick: ['drum', '#cd8c4d', '#9a5939', '#ecc085', 1.08, 1.1], fish: ['fillet', '#e0cda2', '#92765d', '#f7e1b6'],
  'fish-head': ['fishHead', '#c6bd9b', '#726750', '#f1dfb7'], shrimp: ['shrimp', '#e48c68', '#ac5c4a', '#f7c198'],
  squid: ['ring', '#ead0b2', '#b68f7e', '#fae6c6'], meatball: ['coin', '#b47752', '#884f38', '#d8a175', 1.25, 1.3],
  'glutinous-ball': ['coin', '#decc9d', '#a98b5b', '#fbebc5', 1.17, 1.24],
  'quail-egg': ['bean', '#f1d7a1', '#bb9765', '#faf0c8', .92, 1.22], yolk: ['coin', '#eab254', '#bd7e3d', '#fbd688', .73, .78],
  egg: ['fungus', '#e7b74f', '#b7813e', '#f8d780'], 'steamed-egg': ['coin', '#edd080', '#bd974d', '#fff0b2', 1.3, 1.15],
  'preserved-egg': ['crescent', '#72564d', '#533c38', '#b29572'], sausage: ['coin', '#b45a4a', '#81392f', '#e39072', 1.08, .75],
  cutlet: ['cutlet', '#cf934e', '#9d623b', '#f3bb68', 1.13, 1.06], wing: ['drum', '#c9894d', '#965538', '#e4aa67'],
  fry: ['strip', '#e5ae53', '#b2793a', '#fcd587', 1.18, .86], noodles: ['noodle', null, '#c39356', '#f1cd84', 1.45, 1.2],
  'rice-cake': ['packet', '#e5c9a4', '#b8966d', '#fae6c4', .85, .86], garlic: ['bean', '#e4c68f', '#b39864', '#f9dfaf', .55, .64],
  seeds: ['sliver', '#ecd59d', '#bb9a67', '#fff3bd', .32, .33],
  rice: ['bean', '#ebd8ad', '#c1a777', '#fff0cb', .54, .34], 'sweet-potato': ['slab', '#d9905c', '#9f5b55', '#fac18b', .8, .83],
  wonton: ['dumpling', '#e8cc94', '#b89055', '#f7dfa9', 1.2, 1.2], cucumber: ['coin', '#a2b367', '#5a824e', '#d9da8f', .89, .7],
  bun: ['bun', '#e8d3a8', '#b9a078', '#fff1ce', 1.14, 1.24], 'green-bun': ['bun', '#a5ad69', '#6a8053', '#d1ce89', 1.14, 1.24],
  'wheat-bun': ['bun', '#b79163', '#87634a', '#dfbd8a', 1.14, 1.24], roll: ['roll', '#e3ba7c', '#af8957', '#f9d596', 1.3, 1.2],
  'spring-roll': ['packet', '#d6a056', '#a96b42', '#f0c37c', 1.3, .81], shaomai: ['shaomai', '#dfbb7b', '#b18652', '#f7daa0', 1.15, 1.35],
  'potato-cake': ['coin', '#d6a35c', '#ac7745', '#f6cc84', 1.3, 1.05],
  'fried-rice-cake': ['slab', '#cb8d4b', '#935e38', '#ecbb73', 1.15, 1.1], 'rice-ball': ['riceBall', '#b29472', '#88654e', '#e6c49b', 1.13, 1.23],
  'silver-ear': ['fungus', '#e9cfa4', '#c8a674', '#fae8c2'], pear: ['slab', '#ead5a0', '#bc9b5e', '#faeac8'],
  'egg-ribbon': ['sliver', '#ebc369', '#c49a52', '#ffdf95', 1.18, .88],
  broccoli: ['broccoli', '#55834e', '#3a6141', '#a2ae65', .91, .9],
  'bamboo-shoot': ['slab', '#e0ca87', '#a98f57', '#f3df9e', 1, .55],
  gizzard: ['coin', '#a05c52', '#714443', '#c68274', .98, .68],
  'yellow-stem': ['strip', '#d7c36d', '#ab924e', '#ede095', 1, .5],
  'lotus-seed': ['bean', '#e0c38c', '#ac9268', '#f5d8aa', .62, .68],
  'blood-curd': ['slab', '#92534c', '#784543', '#c17d6b', .82, .85],
  'shrimp-ball': ['coin', '#e8a486', '#b36a59', '#fad6ac', 1, 1.14],
  'meat-patty': ['chunk', '#b17b54', '#8e563d', '#d49962', 1.24, 1.38],
  'sausage-link': ['link', '#b76d50', '#853e2f', '#e19869', 1, 1.24],
  mantou: ['mantou', '#eddbb7', '#b8a585', '#fcf0d9', 1.14, 1.32],
};

function drawPiece(ctx, key, x, y, angle, scale, random) {
  const [contour, fill, shade, light, sx = 1, sy = 1] = pieces[key];
  const [shape, marks] = shapes[contour];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale * sx, scale * sy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (key === 'noodles') {
    ink(ctx, shape, null, shade, 2.9);
    ctx.translate(0, -.9);
    ink(ctx, shape, null, light, 1.8);
  } else {
    ctx.translate(.8, 1.3);
    ink(ctx, shape, '#3a271c38');
    ctx.translate(-.8, -1.3);
    ink(ctx, shape, fill, shade);
    ink(ctx, marks, null, light, 1.12);
    if (['glutinous-ball', 'cutlet', 'wing', 'rice-ball', 'fried-rice-cake', 'potato-cake', 'wheat-bun'].includes(key)) {
      const large = key === 'cutlet';
      for (let i = 0; i < (large ? 65 : 15); i++) {
        const a = random() * Math.PI * 2;
        const r = Math.sqrt(random());
        oval(ctx, Math.cos(a) * r * (large ? 20 : 10), Math.sin(a) * r * (large ? 10 : 5.5),
          .45 + random(), .3 + random() * .45, i % 3 ? light : shade, a);
      }
    }
    if (key === 'roll') {
      oval(ctx, -14, 0, 2.6, 4.3, '#ae865b', -.25);
      oval(ctx, -14.1, 0, 1.5, 2.4, '#758952', -.25);
    }
    if (key === 'lotus') {
      for (let i = 0; i < 6; i++) oval(ctx, Math.cos(i * Math.PI / 3) * 6.5, Math.sin(i * Math.PI / 3) * 4.9, 1.2, .8, shade);
    }
    if (key === 'fish-head') {
      oval(ctx, -14, 0, 2.4, 2.4, '#f5e1b5');
      oval(ctx, -14.4, .1, 1.15, 1.3, '#4c4638');
    }
    if (key === 'tomato' || key === 'cucumber') {
      for (let i = 0; i < 4; i++) oval(ctx, -6 + i * 4, key === 'tomato' ? -4.7 : -.2 + Math.cos(i * 1.6), 1.1, .55, light, -.3);
    }
  }
  ctx.restore();
}

const tableware = {
  plate: [72, 58, '#c9bda2', '#faf0d2', '#97936d', '#efe3c4'],
  oval: [76, 52, '#bcae90', '#f6ead0', '#73866e', '#e8dbbd'],
  bowl: [65, 58, '#728371', '#e9e9c7', '#567965', '#cecda3'],
  clay: [68, 54, '#7c6453', '#a1785c', '#583e35', '#ba8a67'],
  copper: [67, 56, '#95634a', '#d09465', '#6d4a3d', '#dba175'],
  steamer: [69, 56, '#ab7950', '#dbac6c', '#91613e', '#edc18a'],
  board: [69, 52, '#aa7653', '#d9a874', '#b88955', '#d9a874'],
};

function drawMeal(ctx, vessel, glaze, ingredients, random) {
  const [rx, ry, side, rim, trim, interior] = tableware[vessel];
  ctx.translate(90, 91);
  ctx.rotate((random() - .5) * .29);
  ctx.shadowColor = '#51332166';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 6;
  if (vessel === 'board') {
    box(ctx, -rx, -ry + 5, 2 * rx, 2 * ry, 17, side);
    ctx.shadowColor = 'transparent';
    box(ctx, -rx, -ry, 2 * rx, 2 * ry, 17, rim);
    for (let i = 0; i < 7; i++) {
      const y = -36 + i * 12;
      ink(ctx, `M-59 ${y} Q0 ${y + (random() - .5) * 18} 61 ${y - 3}`, null, '#88583244', .9);
    }
    oval(ctx, -55, -34, 2.3, 2.3, side);
  } else {
    if (vessel === 'clay' || vessel === 'copper') {
      box(ctx, -83, -14, 30, 26, 9, side);
      box(ctx, 53, -14, 30, 26, 9, side);
    }
    oval(ctx, 0, 5, rx, ry, side);
    ctx.shadowColor = 'transparent';
    oval(ctx, 0, 0, rx, ry, rim);
    oval(ctx, 0, 0, rx - 3.5, ry - 3.5, trim);
    oval(ctx, 0, 0, rx - 5.5, ry - 5.5, rim);
    oval(ctx, 0, 0, rx - 12, ry - 12, interior);
    if (vessel === 'steamer') {
      for (let i = -4; i <= 4; i++) {
        const y = i * 8;
        const x = (rx - 15) * Math.sqrt(1 - (y / (ry - 12)) ** 2);
        ink(ctx, `M${-x} ${y} h${2 * x}`, null, '#9868417c', 1.3);
      }
    } else if (vessel === 'plate' || vessel === 'oval') {
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        oval(ctx, Math.cos(a) * (rx - 8.5), Math.sin(a) * (ry - 8.5), 1.85, .67, trim, a + Math.PI / 2);
      }
    }
  }

  const liquid = glazes[glaze];
  if (liquid) {
    oval(ctx, 0, 1.5, rx - 14, ry - 14, '#563a2d38');
    oval(ctx, 0, 0, rx - 15, ry - 15, liquid);
    for (let i = 0; i < 37; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random());
      oval(ctx, Math.cos(a) * r * (rx - 17), Math.sin(a) * r * (ry - 17), .9 + random() * 2, .45 + random() * .9,
        i % 3 === 0 ? '#7348304c' : '#fbe9bc72', a);
    }
  }

  const onRice = glaze === 'rice' && vessel === 'plate';
  for (const [key, count, size] of ingredients) {
    const phase = random() * Math.PI * 2;
    const points = [];
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.39996;
      const r = count === 1 ? .05 : Math.sqrt((i + .4) / count);
      const spread = count <= 4 && size >= 1.4 ? .66 : .89;
      const x = Math.cos(a) * r * (rx - 24) * spread + (random() - .5) * 8;
      const y = Math.sin(a) * r * (ry - 20) * spread + (random() - .5) * 6;
      const offsetX = onRice ? x * .74 + (key === 'rice' ? -21 : 13) : x;
      points.push([offsetX, y, (random() - .5) * (key === 'noodles' ? 3.7 : 4.8), size * (.86 + random() * .29)]);
    }
    points.sort((a, b) => a[1] - b[1]);
    for (const point of points) drawPiece(ctx, key, ...point, random);
  }
}

const packages = {
  bottle: ['M-11-54 H11 L12-37 Q16-27 23-21 Q26-15 26-7 V47 Q26 55 19 58 H-19 Q-26 55-26 47 V-7 Q-26-17-22-22 Q-14-28-12-37Z',
    'M-10-37 L11-37 M-21-12 Q0-7 22-12 M-21 37 Q0 41 22 37 M-21 44 Q0 48 22 44 M-20 51 Q0 55 20 51'],
  can: ['M-21-49 Q0-54 21-49 L28-40 V45 L22 53 Q0 57-22 53 L-28 45 V-40Z',
    'M-27-38 Q0-33 27-38 M-27 44 Q0 49 27 44'],
  carton: ['M-24-55 L18-58 L27-41 L30 48 L14 57 L-28 50 L-28-39Z',
    'M-28-38 L14-36 L27-41 M14-36 V57 M-24-55 L14-51 L18-58 M14-51 V-36'],
};

function drawDrink(ctx, vessel, color, ingredients, random) {
  ctx.translate(90, 86);
  oval(ctx, 4, 59, vessel === 'mug' ? 55 : 43, 6, '#4e372d27');
  ctx.rotate((random() - .5) * .22);
  if (packages[vessel]) {
    const [body, details] = packages[vessel];
    const accent = { amber: '#738665', clear: '#66817d', red: '#923d37', orange: '#e5a348', green: '#547956', dark: '#433b35', silver: '#838883', white: '#66877c' }[color] ?? '#725b59';
    ink(ctx, body, glazes[color], '#765e50', 1.15);
    ctx.save();
    ctx.clip(new Path2D(body));
    ink(ctx, 'M-34-21 Q-8-12 32-22 L34 23 Q-1 27-34 16Z', accent);
    ink(ctx, 'M-30 12 Q-10-2 10 3 Q19 5 29-2 L31 4 Q12 16-12 13 L-30 18Z', '#f5dfb678');
    ink(ctx, 'M-18-44 L-15-34 L-15 42 L-20 46 L-22 40 L-22-31Z', '#fff4ce58');
    ink(ctx, details, null, '#faf0cc90', 1.5);
    ctx.restore();
    if (vessel === 'bottle') box(ctx, -12, -58, 24, 11, 2, accent);
    if (vessel === 'can') {
      oval(ctx, 0, -47, 21, 4, '#d5cbbb');
      oval(ctx, 1, -47, 6, 1.8, '#878779');
      oval(ctx, 1, -47, 3.6, .9, '#cdc5af');
    }
    return;
  }

  const low = vessel === 'mug';
  const top = low ? -17 : -43;
  const width = low ? 43 : 34;
  if (low) {
    ink(ctx, 'M35-5 Q64-15 65 8 Q63 31 34 35 L33 25 Q53 21 55 9 Q54 0 38 7Z', '#b77a59', '#8e5845');
    oval(ctx, -2, 53, 57, 10, '#c4aa82');
    oval(ctx, -2, 49, 56, 10, '#e8d3a8');
  }
  ink(ctx, `M${-width} ${top} L${-width + 6} 41 Q0 63 ${width - 6} 41 L${width} ${top}Z`, low ? '#d49a74' : '#eee0bd', '#b49777');
  if (!low) {
    ink(ctx, 'M-29-28 L-24 37 Q0 52 24 37 L29-28Z', glazes[color]);
    ink(ctx, 'M-27-18 L-22 37 Q-19 42-16 43 L-21-18Z', '#faf1d280');
  }
  const liquidTop = low ? top + 2 : -28;
  oval(ctx, 0, top, width, low ? 21 : 14, low ? '#f0d3ad' : '#f5e8c938');
  oval(ctx, 0, liquidTop, width - 4, low ? 16 : 10, glazes[color]);
  for (const [key, count, size] of ingredients) {
    for (let i = 0; i < count; i++) {
      const x = (random() - .5) * width * 1.3;
      const y = liquidTop + (random() - .5) * (low ? 14 : 7);
      drawPiece(ctx, key, x, y, random() * Math.PI, Math.min(.9, size) * .62, random);
    }
  }
  ink(ctx, `M${-width + 9} ${liquidTop - 1} Q-11 ${liquidTop - 8} 12 ${liquidTop - 5}`, null, '#fff0c6a8', 1.8);
}

export function drawRecipe(canvas, id, [vessel, glaze, ...layers]) {
  const drink = vessel in packages || vessel === 'mug' || vessel === 'glass';
  if ((!drink && !Object.hasOwn(tableware, vessel)) || !Object.hasOwn(glazes, glaze) || (drink && !glazes[glaze])) {
    throw new Error(`Unknown illustration vessel or base: ${id}`);
  }
  const ingredients = layers.map((layer) => {
    const [key, count, size = '1'] = layer.split(':');
    if (!Object.hasOwn(pieces, key) || !Number.isInteger(+count) || +count < 1 || +count > 100 || !(+size > 0 && +size <= 6)) {
      throw new Error(`Invalid ingredient drawing for ${id}: ${layer}`);
    }
    return [key, +count, +size];
  });
  const random = randomFrom(id);
  const [base, linen, thread] = paper[Math.floor(random() * paper.length)];
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.setTransform(canvas.width / 180, 0, 0, canvas.height / 180, 0, 0);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 180, 180);
  if (random() < .55) {
    ink(ctx, 'M0 0 H89 L0 84Z', linen);
    ink(ctx, 'M0 74 L78 0 M0 69 L72 0', null, thread + '56', .9);
  } else {
    ink(ctx, 'M180 180 H95 L180 101Z', linen);
    ink(ctx, 'M106 180 L180 111 M113 180 L180 117', null, thread + '56', .9);
  }
  ctx.save();
  if (drink) drawDrink(ctx, vessel, glaze, ingredients, random);
  else drawMeal(ctx, vessel, glaze, ingredients, random);
  ctx.restore();

  // A light printed-paper grain, applied to the raster rather than using a filter asset.
  const bitmap = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < bitmap.data.length; i += 4) {
    const grain = (random() - .5) * 7 + (random() - .5) * 5;
    bitmap.data[i] += grain;
    bitmap.data[i + 1] += grain;
    bitmap.data[i + 2] += grain;
  }
  ctx.putImageData(bitmap, 0, 0);
}
