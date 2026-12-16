/* StillProblem clean continent globe — opening interface.
   Data comes live from data/problems.json (same file as the board), grouped
   by country, so a newly published problem adds/updates its country marker
   with no code change. Continent outlines are deliberately coarse/clean,
   sampled as land dots — an atlas feel, not a survey map. */
(function () {
"use strict";
var home = document.getElementById('globe-home'); if (!home) return;
var stage = document.getElementById('globe-stage'), preview = document.getElementById('globe-preview');
var canvas = document.createElement('canvas');
canvas.id = 'globe-canvas';
canvas.setAttribute('aria-label', 'Clean globe with continent silhouettes and country problem markers. Drag to rotate, tap a glowing country.');
stage.appendChild(canvas);
var ctx = canvas.getContext('2d');

/* Approximate country centroids (lat, lon) for the official list:
   195 UN-recognised countries + Hong Kong. Marker placement only. */
var COORDS = {
"Afghanistan":[34,67],"Albania":[41,20],"Algeria":[28,2],"Andorra":[42.5,1.5],"Angola":[-12.5,18],
"Antigua and Barbuda":[17.1,-61.8],"Argentina":[-35,-65],"Armenia":[40,45],"Australia":[-25,134],
"Austria":[47.6,14],"Azerbaijan":[40.5,47.5],"Bahamas":[25,-77.5],"Bahrain":[26,50.6],
"Bangladesh":[24,90],"Barbados":[13.2,-59.6],"Belarus":[53.5,28],"Belgium":[50.6,4.6],"Belize":[17.2,-88.7],
"Benin":[9.5,2.6],"Bhutan":[27.5,90.4],"Bolivia":[-17,-65],"Bosnia and Herzegovina":[44,18],
"Botswana":[-22,24],"Brazil":[-10,-52],"Brunei":[4.7,115],"Bulgaria":[42.7,25.5],"Burkina Faso":[12.3,-1.7],
"Burundi":[-3.4,29.9],"Cabo Verde":[16,-24],"Cambodia":[12.7,105],"Cameroon":[6,12.5],"Canada":[57,-102],
"Central African Republic":[7,21],"Chad":[15.5,18.7],"Chile":[-32,-71],"China":[35,105],"Colombia":[4,-74],
"Comoros":[-12,44],"Congo":[-1,15],"Costa Rica":[10,-84],"Côte d'Ivoire":[7.6,-5.6],"Croatia":[45.3,16.4],
"Cuba":[21.5,-78],"Cyprus":[35.1,33],"Czechia":[49.8,15.5],"Democratic Republic of the Congo":[-3,23],
"Denmark":[56,10],"Djibouti":[11.8,42.6],"Dominica":[15.4,-61.4],"Dominican Republic":[19,-70.7],
"Ecuador":[-1.8,-78.2],"Egypt":[27,30],"El Salvador":[13.8,-88.9],"Equatorial Guinea":[1.5,10.3],
"Eritrea":[15.2,39.8],"Estonia":[59,25],"Eswatini":[-26.5,31.5],"Ethiopia":[9.1,40.5],"Fiji":[-17.7,178],
"Finland":[64,26],"France":[46.6,2.5],"Gabon":[-0.8,11.6],"Gambia":[13.4,-16.6],"Georgia":[42.3,43.7],
"Germany":[51,10],"Ghana":[8,-1.2],"Greece":[39,22],"Grenada":[12.1,-61.7],"Guatemala":[15.5,-90.3],
"Guinea":[10,-11],"Guinea-Bissau":[12,-15],"Guyana":[5,-59],"Haiti":[19,-72.4],"Honduras":[15.2,-86.4],
"Hong Kong":[22.3,114.2],"Hungary":[47.2,19.5],"Iceland":[65,-18.7],"India":[21,78],"Indonesia":[-2,118],
"Iran":[32.4,53.7],"Iraq":[33.2,44.4],"Ireland":[53.2,-8.2],"Israel":[31,35],"Italy":[42.8,12.8],
"Jamaica":[18.1,-77.3],"Japan":[37,138],"Jordan":[31.2,36.6],"Kazakhstan":[48,67],"Kenya":[0,38],
"Kiribati":[1.4,173],"Kuwait":[29.3,47.5],"Kyrgyzstan":[41.8,74.6],"Laos":[19.9,102.5],"Latvia":[56.9,24.6],
"Lebanon":[33.9,35.9],"Lesotho":[-29.6,28.2],"Liberia":[6.5,-9.3],"Libya":[27,17],"Liechtenstein":[47.2,9.6],
"Lithuania":[56,24],"Luxembourg":[49.8,6.1],"Madagascar":[-19.9,46.9],"Malawi":[-13.3,34.3],
"Malaysia":[4.2,102],"Maldives":[3.2,73.2],"Mali":[17.6,-2],"Malta":[35.9,14.4],"Marshall Islands":[7.1,171.3],
"Mauritania":[21,-12],"Mauritius":[-20.2,57.5],"Mexico":[23,-102],"Micronesia":[7,151],"Moldova":[47.4,28.4],
"Monaco":[43.7,7.4],"Mongolia":[46.9,103.8],"Montenegro":[42.7,19.4],"Morocco":[32,-6],"Mozambique":[-17.3,35.5],
"Myanmar":[21.9,96],"Namibia":[-22.6,17.1],"Nauru":[-0.5,166.9],"Nepal":[28.4,84.1],"Netherlands":[52.2,5.3],
"New Zealand":[-42,173],"Nicaragua":[13,-85],"Niger":[16,9.7],"Nigeria":[9,8],"North Korea":[40.3,127],
"North Macedonia":[41.6,21.7],"Norway":[62,10],"Oman":[21.5,57],"Pakistan":[30,70],"Palau":[7.5,134.6],
"Palestine":[31.9,35.2],"Panama":[8.5,-80.8],"Papua New Guinea":[-6.3,147],"Paraguay":[-23.4,-58.4],
"Peru":[-9,-75],"Philippines":[13,122],"Poland":[51.9,19.4],"Portugal":[39.6,-8],"Qatar":[25.3,51.2],
"Romania":[45.9,25],"Russia":[60,90],"Rwanda":[-2,30],"Saint Kitts and Nevis":[17.3,-62.8],
"Saint Lucia":[13.9,-60.9],"Saint Vincent and the Grenadines":[13.2,-61.2],"Samoa":[-13.8,-172],
"San Marino":[43.9,12.5],"São Tomé and Príncipe":[0.2,6.6],"Saudi Arabia":[24,45],"Senegal":[14.4,-14.5],
"Serbia":[44,20.8],"Seychelles":[-4.7,55.5],"Sierra Leone":[8.6,-11.8],"Singapore":[1,104],
"Slovakia":[48.7,19.7],"Slovenia":[46.1,14.9],"Solomon Islands":[-9.6,160],"Somalia":[5.2,46.2],
"South Africa":[-29,25],"South Korea":[36.5,127.9],"South Sudan":[7.9,30],"Spain":[40.2,-3.6],
"Sri Lanka":[7.9,80.7],"Sudan":[15,30],"Suriname":[4,-56],"Sweden":[62,15],"Switzerland":[46.8,8.2],
"Syria":[35,38],"Tajikistan":[38.9,71.3],"Tanzania":[-6.4,35],"Thailand":[15,101],"Timor-Leste":[-8.8,126],
"Togo":[8.6,1.2],"Tonga":[-20,-175],"Trinidad and Tobago":[10.4,-61.3],"Tunisia":[33.9,9.6],
"Turkey":[39,35.2],"Turkmenistan":[39.1,59.4],"Tuvalu":[-7.1,177.6],"Uganda":[1.4,32.4],"Ukraine":[49,32],
"United Arab Emirates":[24.2,54.3],"United Kingdom":[54,-2],"United States":[39,-98],"Uruguay":[-32.5,-55.8],
"Uzbekistan":[41.4,64.6],"Vanuatu":[-16.3,167],"Vatican City":[41.9,12.45],"Venezuela":[7.1,-66.2],
"Vietnam":[16,108],"Yemen":[15.6,47.6],"Zambia":[-14.5,28],"Zimbabwe":[-19,29.9]};

/* Simplified continent outlines (lon,lat), sampled as land dots. */
var LAND = [
[[-168,66],[-140,70],[-125,71],[-110,68],[-95,69],[-85,66],[-80,73],[-70,62],[-65,50],[-70,44],[-74,40],[-76,35],[-80,32],[-81,26],[-84,30],[-89,30],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-83,9],[-79,9],[-83,15],[-90,14],[-95,16],[-102,20],[-105,23],[-110,24],[-114,30],[-117,33],[-122,37],[-124,46],[-130,54],[-145,60],[-160,58]],
[[-58,64],[-52,60],[-44,60],[-40,63],[-32,68],[-22,70],[-20,76],[-30,82],[-45,80],[-55,76],[-58,70]],
[[-79,9],[-72,12],[-64,10],[-52,5],[-44,-3],[-35,-8],[-39,-15],[-40,-22],[-48,-26],[-52,-33],[-58,-39],[-65,-41],[-65,-45],[-68,-50],[-68,-55],[-71,-54],[-74,-50],[-73,-44],[-73,-37],[-71,-30],[-70,-20],[-75,-15],[-79,-8],[-81,-4],[-80,1],[-77,4]],
[[-17,15],[-10,31],[0,36],[10,37],[20,32],[30,31],[35,28],[38,22],[43,12],[51,12],[48,5],[42,-2],[40,-10],[36,-20],[33,-26],[28,-33],[20,-35],[17,-32],[15,-27],[12,-18],[13,-10],[9,-1],[9,4],[4,6],[-8,4],[-13,8]],
[[-9,37],[-9,43],[-2,48],[0,50],[7,54],[10,57],[18,56],[21,59],[24,65],[30,70],[50,69],[70,72],[90,75],[110,74],[130,72],[150,70],[170,67],[178,65],[162,60],[156,51],[142,50],[140,40],[129,33],[122,31],[120,25],[108,15],[109,9],[104,2],[100,7],[98,16],[92,21],[88,22],[80,13],[77,8],[72,20],[66,25],[61,25],[57,27],[52,29],[48,30],[50,26],[56,26],[59,22],[55,17],[45,12],[43,12],[38,21],[35,28],[30,36],[27,37],[22,37],[19,42],[12,44],[8,44],[3,43],[0,39],[-2,37]],
[[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[136,-35],[140,-38],[145,-38],[150,-37],[153,-30],[153,-25],[146,-19],[142,-11],[142,-17],[136,-15],[132,-11],[126,-14],[122,-17],[118,-20]],
[[43,-12],[50,-16],[47,-24],[45,-25],[44,-20],[43,-17]],
[[-5,50],[-3,53],[-5,58],[-2,58],[0,52],[1,51]],
[[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,42],[139,38],[136,34],[132,33]],
[[95,5],[100,0],[105,-6],[110,-7],[114,-8],[110,-3],[102,2],[97,5]],
[[119,0],[125,-1],[131,-3],[136,-2],[141,-3],[146,-6],[150,-9],[142,-8],[132,-4],[124,-2],[120,-3]],
[[117,5],[122,7],[126,9],[122,14],[120,18],[118,16],[120,10]],
[[167,-45],[172,-41],[176,-38],[178,-37],[174,-41],[169,-46]]
];
var ISLAND_DOTS = [[80,8],[121,24],[103,1],[115,0],[122,-9],[147,-42],[19,65],[-18,65],[-77,21],[-70,19]];
function inside(lon, lat, poly) {
  var c = false;
  for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) c = !c;
  }
  return c;
}
var landDots = [];
for (var lat = -58; lat <= 82; lat += 1.25) {
  var step = 1.25 / Math.max(.28, Math.cos(lat * Math.PI / 180));
  for (var lon = -180; lon < 180; lon += step) {
    if (LAND.some(function (p) { return inside(lon, lat, p); })) landDots.push([lat, lon]);
  }
}
ISLAND_DOTS.forEach(function (d) { landDots.push(d); });

var COUNTRIES = [], markers = [], selected = null;
var rotLon = 112, rotLat = 18, zoom = 1, filter = 'all', drag = null;
var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var paused = reduced, last = performance.now(), W = 0, H = 0;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
  return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function slug(name) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function resize() {
  var r = home.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = r.width; H = r.height;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();
var rad = function (d) { return d * Math.PI / 180; };
function project(la, lo) {
  var phi = rad(la), lam = rad(lo - rotLon), phi0 = rad(rotLat);
  var x = Math.cos(phi) * Math.sin(lam);
  var y = Math.sin(phi) * Math.cos(phi0) - Math.cos(phi) * Math.cos(lam) * Math.sin(phi0);
  var z = Math.sin(phi) * Math.sin(phi0) + Math.cos(phi) * Math.cos(lam) * Math.cos(phi0);
  var R = Math.min(W, H) * (W < 700 ? .39 : .42) * zoom;
  var cx = W * (W < 700 ? .5 : .58), cy = H * (W < 700 ? .43 : .52);
  return { x: cx + x * R, y: cy - y * R, z: z, R: R, cx: cx, cy: cy };
}
function state(c) {
  /* green only when every problem is Solved (nationwide + proven results);
     yellow when a service is mapped but not proven nationwide (partially
     solved, or a mix); amber when every problem is an open gap. */
  if (c.problems.every(function (p) { return p.label === 'Solved'; })) return 'solved';
  if (c.problems.every(function (p) { return p.label === 'Open gap'; })) return 'gap';
  return 'partial';
}
function visible(c) {
  return filter === 'all' || c.problems.some(function (p) {
    return filter === 'has' ? p.has : !p.has; });
}
function draw(now) {
  var dt = Math.min(50, now - last); last = now;
  if (!paused && !drag && !selected) rotLon = (rotLon + dt * .004) % 360;
  ctx.clearRect(0, 0, W, H);
  var bg = ctx.createRadialGradient(W * .58, H * .45, 0, W * .58, H * .45, Math.max(W, H) * .75);
  bg.addColorStop(0, '#11130f'); bg.addColorStop(.55, '#070707'); bg.addColorStop(1, '#030303');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  var c = project(0, rotLon), R = c.R;
  ctx.beginPath(); ctx.arc(c.cx, c.cy, R, 0, 7);
  ctx.fillStyle = '#0b0e0d'; ctx.fill();
  ctx.strokeStyle = 'rgba(245,215,110,.28)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 1;
  var la, lo, p, started;
  for (lo = -150; lo < 180; lo += 30) {
    ctx.beginPath(); started = false;
    for (la = -80; la <= 80; la += 4) { p = project(la, lo);
      if (p.z > 0) { started ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); started = true; }
      else started = false; }
    ctx.stroke();
  }
  for (la = -60; la <= 60; la += 30) {
    ctx.beginPath(); started = false;
    for (lo = -180; lo <= 180; lo += 4) { p = project(la, lo);
      if (p.z > 0) { started ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); started = true; }
      else started = false; }
    ctx.stroke();
  }
  for (var i = 0; i < landDots.length; i++) {
    p = project(landDots[i][0], landDots[i][1]);
    if (p.z <= .015) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.25, R * .0038) * (0.65 + .45 * p.z), 0, 7);
    ctx.fillStyle = 'rgba(232,228,214,' + (.18 + .62 * p.z) + ')'; ctx.fill();
  }
  markers = [];
  COUNTRIES.forEach(function (country) {
    if (!visible(country)) return;
    var p = project(country.lat, country.lon);
    if (p.z <= .04) return;
    var st = state(country);
    var col = st === 'solved' ? '#58d68d' : st === 'gap' ? '#f0ad4e' : '#f5d76e';
    var r = 5 + Math.min(7, country.problems.length * 1.5);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 7 + Math.sin(now / 500 + country.lon) * 1.5, 0, 7);
    ctx.fillStyle = col + '22'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = '#050505'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#050505'; ctx.font = '700 10px "IBM Plex Mono",monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(country.problems.length, p.x, p.y + .5);
    if (selected === country || country.problems.length >= 3) {
      ctx.fillStyle = 'rgba(244,241,232,.92)'; ctx.font = '600 11px "IBM Plex Mono",monospace';
      ctx.fillText(country.name, p.x, p.y - r - 13);
    }
    markers.push({ country: country, x: p.x, y: p.y, r: r + 12 });
  });
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

function voteAgg(country) {
  var mine = {};
  try { mine = JSON.parse(localStorage.getItem('sb-votes-v2') || '{}') || {}; } catch (e) {}
  var agree = 0, disagree = 0;
  country.problems.forEach(function (p) {
    var live = window.SPVote && SPVote.totalsFor(p.id);
    var recorded = window.SPVote ? SPVote.mineFor(p.id) : undefined;
    var extra = recorded !== undefined ? 0 : 1;
    agree += (live ? live.agree || 0 : p.votesAgree) + (extra && mine[p.id] === 'agree' ? 1 : 0);
    disagree += (live ? live.disagree || 0 : p.votesDisagree) + (extra && mine[p.id] === 'disagree' ? 1 : 0);
  });
  var total = agree + disagree;
  return { agree: agree, disagree: disagree, total: total,
           pct: total ? Math.round(agree / total * 100) : 0 };
}
function show(country) {
  selected = country;
  var solved = country.problems.filter(function (p) { return p.label === 'Solved'; }).length;
  var partial = country.problems.filter(function (p) { return p.label === 'Partially solved'; }).length;
  var gap = country.problems.length - solved - partial;
  var v = voteAgg(country);
  var list = country.problems.map(function (p) {
    var href = (window.SEO_LINKS && SEO_LINKS[p.id]) || ('#notice-' + p.id);
    return '<div class="globe-problem"><span class="status ' +
      (p.label === 'Solved' ? 'solved' : p.label === 'Open gap' ? 'gap' : 'partial') + '">' +
      esc(p.label) + '</span>' +
      '<a href="' + esc(href) + '"><b>' + esc(p.title) + '</b></a>' +
      '<span>' + esc(p.category) + (p.service ? ' · ' + esc(p.service) : '') + '</span></div>';
  }).join('');
  preview.innerHTML =
    '<button type="button" class="close" aria-label="Close preview">×</button>' +
    '<div class="num">' + country.problems.length + ' PROBLEM' + (country.problems.length > 1 ? 'S' : '') +
    ' · ' + solved + ' SOLVED · ' + partial + ' PARTIALLY SOLVED · ' + gap + ' OPEN GAP</div>' +
    '<h2>' + esc(country.name) + '</h2>' + list +
    '<div class="vote-mini"><span class="va">' + v.pct + '% agree</span>' +
    '<span class="vd">' + (v.total ? 100 - v.pct : 0) + '% disagree</span></div>' +
    '<div class="vote-mini-bar" aria-hidden="true"><span style="width:' + v.pct + '%"></span>' +
    '<i style="width:' + (v.total ? 100 - v.pct : 0) + '%"></i></div>' +
    '<div class="vote-mini-meta">' + (v.total
      ? v.agree + ' agree · ' + v.disagree + ' disagree · ' + v.total + ' voters'
      : 'No votes yet') + '</div>' +
    '<a class="open-board" href="/country/' + slug(country.name) + '/">Country page →</a>' +
    '<a class="open-board" href="#noticeboard">Open on the board ↓</a>' +
    (window.StillShare ? StillShare.row(
      'Everyday problems in ' + country.name,
      country.problems.length + ' problems · ' + solved + ' solved · ' + partial +
        ' partially solved · ' + gap + ' open gap' +
        (v.total ? ' · ' + v.pct + '% agree' : ''),
      location.origin + '/country/' + slug(country.name) + '/',
      { country: country.name,
        problem: country.problems.length === 1 ? country.problems[0].title
          : 'Everyday problems in ' + country.name,
        label: gap === country.problems.length ? 'Open gap'
          : solved === country.problems.length ? 'Solved' : 'Partially solved',
        vote: country.problems.length + ' problems · ' + solved + ' solved · ' +
          partial + ' partially solved · ' + gap + ' open gap' +
          (v.total ? ' · ' + v.pct + '% agree · ' + (100 - v.pct) +
            '% disagree (' + v.total + ' voters)' : ' · No votes yet') }) : '');
  preview.classList.add('show'); home.classList.add('preview-open');
  if (W > 760) {
    preview.style.left = 'auto'; preview.style.right = '18px'; preview.style.top = '112px';
  }
}
function hide() { selected = null; preview.classList.remove('show'); home.classList.remove('preview-open'); }
preview.addEventListener('click', function (e) {
  if (e.target.closest('.close') || e.target.closest('.open-board') ||
      e.target.closest('.globe-problem a')) hide();
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });

function build(problems) {
  var byCountry = {};
  problems.forEach(function (p) {
    var local = (p.existing_solutions || []).some(function (x) {
      var c = String(x.country || '');
      return c === p.country || c.indexOf(p.country + ' ') === 0 ||
        c === 'Global' || c.indexOf('Global') === 0; });
    var svc = (p.existing_solutions && p.existing_solutions[0])
      ? p.existing_solutions[0].name : '';
    (byCountry[p.country] = byCountry[p.country] || []).push({
      id: p.id, title: p.title, category: p.category, has: !!svc, service: svc,
      label: (local && p.solved_proof && p.solved_proof.url && p.solved_proof.text)
        ? 'Solved' : local ? 'Partially solved' : 'Open gap',
      votesAgree: Math.max(0, typeof p.votes_agree === 'number' ? p.votes_agree : (p.votes || 0)),
      votesDisagree: Math.max(0, typeof p.votes_disagree === 'number' ? p.votes_disagree : 0)
    });
  });
  COUNTRIES = Object.keys(byCountry).sort().filter(function (name) {
    return COORDS[name];
  }).map(function (name) {
    return { name: name, lat: COORDS[name][0], lon: COORDS[name][1],
             problems: byCountry[name] };
  });
  var intro = document.getElementById('globe-intro');
  if (intro) intro.innerHTML = '<button type="button" class="intro-summary" aria-expanded="false">' +
    'Everyday problems, challenged to AI' +
    ' <span class="intro-chevron" aria-hidden="true">\u25be</span></button>' +
    '<span class="intro-more">: <b>partially solved</b> where a service is mapped ' +
    '(not yet nationwide or proven), <b>open gap</b> where none is. Every problem asks <b>can AI solve this — and where does AI stop?</b> Tap a glowing country, vote, or submit yours.</span>' +
    '<span class="globe-cta"><a href="#noticeboard">Vote \u2193</a><a href="#report">Submit yours \u2193</a><a href="opportunities/">Open gaps \u2192</a><a href="digital/">Digital world \u2192</a></span>';
}
/* Phones: the intro card starts folded to one summary line so it never
   covers the globe; tapping the line opens the explanation. Desktop
   always shows the full text (see globe.css). */
document.addEventListener('click', function (e) {
  var t = e.target.closest && e.target.closest('.intro-summary');
  if (!t) return;
  var intro = document.getElementById('globe-intro');
  if (!intro) return;
  var open = intro.classList.toggle('open');
  t.setAttribute('aria-expanded', open ? 'true' : 'false');
  var ch = t.querySelector('.intro-chevron');
  if (ch) ch.textContent = open ? '\u25b4' : '\u25be';
});
fetch('data/problems.json').then(function (r) { return r.json(); })
  .then(function (j) { build(j.problems || []); })
  .catch(function () {
    var f = document.getElementById('globe-fallback');
    if (f) f.style.display = 'block';
  });

canvas.addEventListener('pointerdown', function (e) {
  drag = { x: e.clientX, y: e.clientY, lon: rotLon, lat: rotLat, moved: false };
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});
canvas.addEventListener('pointermove', function (e) {
  if (!drag) return;
  var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
  rotLon = drag.lon - dx * .28;
  rotLat = Math.max(-55, Math.min(65, drag.lat + dy * .18));
});
canvas.addEventListener('pointerup', function (e) {
  var wasDrag = drag && drag.moved; drag = null;
  if (wasDrag) return;
  var r = canvas.getBoundingClientRect();
  var x = e.clientX - r.left, y = e.clientY - r.top;
  var m = markers.slice().reverse().find(function (m) {
    return Math.hypot(x - m.x, y - m.y) <= m.r; });
  if (m) show(m.country); else hide();
});
canvas.addEventListener('pointercancel', function () { drag = null; });
home.addEventListener('wheel', function (e) {
  e.preventDefault();
  zoom = Math.max(.55, Math.min(1.8, zoom - e.deltaY * .001));
}, { passive: false });
var pinch = 0;
canvas.addEventListener('touchmove', function (e) {
  if (e.touches.length === 2) {
    var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                       e.touches[0].clientY - e.touches[1].clientY);
    if (pinch) zoom = Math.max(.55, Math.min(1.8, zoom + (d - pinch) * .004));
    pinch = d;
  }
}, { passive: true });
canvas.addEventListener('touchend', function () { pinch = 0; });

document.querySelectorAll('#globe-toggle button').forEach(function (b) {
  b.addEventListener('click', function () {
    document.querySelectorAll('#globe-toggle button').forEach(function (x) {
      x.classList.remove('on'); });
    b.classList.add('on'); filter = b.dataset.f; hide();
  });
});
document.getElementById('globe-shuffle').addEventListener('click', function () {
  var list = COUNTRIES.filter(visible);
  if (!list.length) return;
  var c = list[Math.floor(Math.random() * list.length)];
  rotLon = c.lon; rotLat = Math.max(-35, Math.min(55, c.lat)); show(c);
});
var pauseBtn = document.getElementById('globe-pause');
if (reduced) pauseBtn.textContent = '▶';
pauseBtn.addEventListener('click', function () {
  paused = !paused; pauseBtn.textContent = paused ? '▶' : 'Ⅱ';
});
document.getElementById('globe-full').addEventListener('click', function () {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (home.requestFullscreen) home.requestFullscreen();
});
document.getElementById('globe-zin').addEventListener('click', function () {
  zoom = Math.min(1.8, zoom + .15); });
document.getElementById('globe-zout').addEventListener('click', function () {
  zoom = Math.max(.55, zoom - .15); });
var sb = document.getElementById('globe-searchbox'), q = document.getElementById('globe-q');
document.getElementById('globe-search-btn').addEventListener('click', function () {
  sb.style.display = sb.style.display === 'block' ? 'none' : 'block';
  home.classList.toggle('search-open', sb.style.display === 'block');
  if (sb.style.display === 'block') q.focus();
});
document.getElementById('globe-filter-btn').addEventListener('click', function () {
  filter = filter === 'all' ? 'open' : (filter === 'open' ? 'has' : 'all');
  document.querySelectorAll('#globe-toggle button').forEach(function (x) {
    x.classList.toggle('on', x.dataset.f === filter); });
  hide();
});
q.addEventListener('input', function () {
  var v = q.value.toLowerCase(); if (!v) return;
  var c = COUNTRIES.find(function (x) {
    return (x.name + ' ' + x.problems.map(function (p) {
      return p.title + ' ' + p.category; }).join(' ')).toLowerCase().indexOf(v) > -1;
  });
  if (c) { rotLon = c.lon; rotLat = Math.max(-35, Math.min(55, c.lat)); show(c); }
});
document.getElementById('globe-board-btn').addEventListener('click', function () {
  var b = document.getElementById('noticeboard');
  if (b) b.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
});
document.getElementById('globe-globe-btn').addEventListener('click', function () {
  home.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
});
})();
