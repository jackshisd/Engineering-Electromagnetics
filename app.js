const primaryTopics = [
  'Introduction & vector calculus', 'Electrostatics', 'Electrostatics', 'Electrostatics',
  'Magnetostatics', 'Magnetostatics', 'Dynamic fields', 'Dynamic fields',
  'Plane-wave propagation', 'Plane-wave propagation', 'Plane-wave propagation',
  'Plane waves & transmission lines', 'Transmission lines', 'Transmission lines',
  'Transmission lines', 'Transmission lines', 'Transmission lines'
];
const lectures = primaryTopics.map((topic, i) => ({
  id: `main-${i + 1}`, number: i + 1, title: topic,
  collection: 'Emaminejad', pages: [27,23,21,17,18,21,17,18,21,28,17,20,24,22,19,21,25][i],
  file: `assets/emaminejad/${i === 0 ? 'Intro to Vector Calculus' : `Lecture ${i + 1}`}.pdf`
}));
const wangTopics = [
  'Course introduction', 'Transmission lines', 'Lossless transmission line',
  'Input impedance', 'Smith chart', 'SWR and voltage extrema', 'Transmission-line transients'
];
const wangLectures = wangTopics.map((topic, i) => ({
  id: `wang-${i + 1}`, number: i + 1, title: topic,
  collection: 'Wang', pages: [23,24,25,23,21,24,18][i],
  file: `assets/wang/Lecture${i + 1}.pdf`
}));
const homework = [1,2,3,4].map(n => ({ id: `hw-${n}`, number: n, title: `Homework ${n}`, file: `assets/wang/Homework${n}.pdf`, collection: 'Wang' }));
const demos = [
  { id: 'electric-field', title: 'Electric field of a point charge', group: 'Electrostatics', description: 'Change the charge and distance to see the direction and strength of its radial field.', formula: 'E = Q / (4πε₀r²)' },
  { id: 'gauss-law', title: 'Gauss’s law', group: 'Electrostatics', description: 'Move a charge across a closed surface. The net electric flux depends on enclosed charge.', formula: '∮ E · dA = Qenc / ε₀' },
  { id: 'plane-wave', title: 'Plane-wave propagation', group: 'Dynamic fields', description: 'Explore how wavelength and phase shift a traveling electromagnetic wave.', formula: 'v = fλ,  E(z,t) = E₀ sin(kz − ωt)' },
  { id: 'reflection', title: 'Transmission-line reflection', group: 'Transmission lines', description: 'Adjust load impedance and watch the reflected wave and standing-wave envelope change.', formula: 'Γ = (ZL − Z₀) / (ZL + Z₀)' }
];
const main = document.getElementById('main');
const nav = document.getElementById('side-nav');
const current = document.getElementById('topbar-current');
const sidebar = document.getElementById('sidebar');
const menuButton = document.getElementById('menu-button');
let cleanupDemo = null;
let currentCollection = 'Emaminejad';
let searchTerm = '';

function safe(text) { return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function route() { return decodeURIComponent(location.hash.slice(1) || 'home'); }
function link(label, path, selected = false, number = '') {
  return `<a class="nav-item ${selected ? 'selected' : ''}" href="#${path}" ${selected ? 'aria-current="page"' : ''}>${number ? `<span class="nav-number">${number}</span>` : ''}<span>${safe(label)}</span></a>`;
}
function renderNav(r) {
  nav.innerHTML = link('Course overview','home',r==='home') +
    link('Lecture slides','lectures',r==='lectures' || r.startsWith('lecture/')) +
    link('Homework','homework',r==='homework' || r.startsWith('homework/')) +
    '<div class="nav-group">Interactive demos</div>' +
    demos.map((d,i) => link(d.title,`demo/${d.id}`,r===`demo/${d.id}`,String(i+1).padStart(2,'0'))).join('') +
    '<div class="nav-group">Slide collections</div>' +
    link('Emaminejad · 17 lectures','lectures?collection=Emaminejad') +
    link('Wang · 7 lectures','lectures?collection=Wang');
}
function heading(back, title, subtitle) {
  return `<div class="page-heading"><a class="back-link" href="#${back}">← Course overview</a><h1>${safe(title)}</h1><p>${safe(subtitle)}</p></div>`;
}
function renderHome() {
  current.textContent = 'Course overview';
  main.innerHTML = `<section class="hero"><div class="hero-content"><div class="eyebrow">Interactive course companion</div><h1>See the fields.<br>Follow the waves.</h1><p>Lecture slides and hands-on demonstrations for ECE 101A Engineering Electromagnetics.</p><div class="button-row"><a class="button primary" href="#lectures">Explore lectures</a><a class="button" href="#demo/electric-field">Try a demo</a></div></div></section>
  <div class="section-head"><h2>Start with the fundamentals</h2><p>Four interactive models</p></div>
  <div class="card-grid">${demos.map(d=>`<a class="card" href="#demo/${d.id}"><div class="card-label">${safe(d.group)}</div><h3>${safe(d.title)}</h3><p>${safe(d.description)}</p><span class="card-link">Open demo</span></a>`).join('')}</div>
  <div class="section-head"><h2>Course materials</h2></div><div class="card-grid">
    <a class="card" href="#lectures?collection=Emaminejad"><div class="card-label">Lecture collection</div><h3>Emaminejad</h3><p>17 lectures, from vector calculus and static fields to plane waves and transmission lines.</p><span class="card-link">Browse slides</span></a>
    <a class="card" href="#lectures?collection=Wang"><div class="card-label">Lecture collection</div><h3>Wang</h3><p>Seven lectures with a focus on transmission lines, the Smith chart, standing waves, and transients.</p><span class="card-link">Browse slides</span></a>
    <a class="card" href="#homework"><div class="card-label">Practice material</div><h3>Homework</h3><p>Four PDF homework sets from the Wang collection, available to open or download.</p><span class="card-link">Browse homework</span></a>
  </div><div class="intro-note"><strong>About the demos.</strong> These visualizations use idealized textbook models. Adjust the controls to build intuition, then use the lecture slides for assumptions, derivations, and course notation.</div>`;
}
function lectureCard(item) {
  return `<a class="lecture-row" href="#lecture/${item.id}"><span class="lecture-number">${String(item.number).padStart(2,'0')}</span><span><h3>${safe(item.title)}</h3><p>${safe(item.collection)} · ${item.pages} pages</p></span><span class="open">Open</span></a>`;
}
function renderLectures(r) {
  const selected = new URLSearchParams(r.split('?')[1] || '').get('collection');
  if (selected === 'Wang' || selected === 'Emaminejad') currentCollection = selected;
  current.textContent = 'Lecture slides';
  main.innerHTML = heading('home','Lecture slides','Browse the two provided ECE 101A slide collections.') +
    `<div class="toolbar"><div class="tabs" role="group" aria-label="Slide collection"><button class="tab ${currentCollection==='Emaminejad'?'active':''}" data-collection="Emaminejad" type="button">Emaminejad · 17</button><button class="tab ${currentCollection==='Wang'?'active':''}" data-collection="Wang" type="button">Wang · 7</button></div><input class="search" id="lecture-search" type="search" placeholder="Search lecture topics" aria-label="Search lecture topics" value="${safe(searchTerm)}"></div><div class="lecture-list" id="lecture-list"></div>`;
  const update = () => {
    const rows = (currentCollection==='Wang'?wangLectures:lectures).filter(l => `${l.title} ${l.number}`.toLowerCase().includes(searchTerm.toLowerCase()));
    document.getElementById('lecture-list').innerHTML = rows.length ? rows.map(lectureCard).join('') : '<p class="empty">No matching lectures.</p>';
  };
  document.querySelectorAll('[data-collection]').forEach(btn=>btn.addEventListener('click',()=>{currentCollection=btn.dataset.collection;searchTerm='';location.hash=`lectures?collection=${currentCollection}`;render();}));
  document.getElementById('lecture-search').addEventListener('input',e=>{searchTerm=e.target.value;update();});
  update();
}
function renderHomework() {
  current.textContent = 'Homework';
  main.innerHTML = heading('home','Homework','Provided practice sets from the Wang collection.') +
    `<div class="lecture-list">${homework.map(h=>`<a class="lecture-row" href="#homework/${h.id}"><span class="lecture-number">${String(h.number).padStart(2,'0')}</span><span><h3>${safe(h.title)}</h3><p>PDF · Wang collection</p></span><span class="open">Open</span></a>`).join('')}</div>`;
}
function renderReader(item, type) {
  const isLecture = type === 'lecture';
  const list = isLecture ? item.collection==='Wang' ? wangLectures : lectures : homework;
  const idx = list.findIndex(x=>x.id===item.id);
  const file = encodeURI(item.file);
  current.textContent = `${isLecture?'Lecture':'Homework'} ${item.number}`;
  main.innerHTML = heading(isLecture?'lectures':'homework',`${isLecture?'Lecture':'Homework'} ${item.number}: ${item.title}`,`${item.collection} collection${item.pages?` · ${item.pages} pages`:''}`) +
  `<div class="reader-bar"><strong>${safe(item.title)}</strong><div class="button-row">${idx>0?`<a class="button" href="#${type}/${list[idx-1].id}">Previous</a>`:''}${idx<list.length-1?`<a class="button" href="#${type}/${list[idx+1].id}">Next</a>`:''}<a class="button primary" href="${file}" target="_blank" rel="noopener">Open PDF</a><a class="button" href="${file}" download>Download</a></div></div><iframe class="pdf-frame" title="${safe(item.title)} PDF" src="${file}#toolbar=1"></iframe><p class="reader-note">If the inline PDF does not appear, use Open PDF above.</p>`;
}
function slider(label,id,min,max,value,step,format) {
  return `<label class="control"><span class="control-label"><span>${label}</span><output id="${id}-value">${format(value)}</output></span><input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></label>`;
}
const configs = {
  'electric-field': { controls: [slider('Charge, Q','charge',-5,5,2,.1,v=>`${v} nC`),slider('Probe distance, r','distance',.5,5,2,.1,v=>`${v} m`)], note:'Arrows show the field direction around a single point charge. The probe marker sits on the positive horizontal axis.' },
  'gauss-law': { controls: [slider('Charge position','position',-3,3,0,.1,v=>`${v} m`),slider('Charge, Q','charge',-5,5,2,.1,v=>`${v} nC`)], note:'The dashed circle is a closed Gaussian surface. Sliding the charge across its boundary changes the enclosed charge.' },
  'plane-wave': { controls: [slider('Wavelength, λ','wavelength',1,5,2.5,.1,v=>`${v} m`),slider('Phase','phase',0,6.28,0,.01,v=>`${Number(v).toFixed(2)} rad`)], note:'Blue shows the electric field and teal shows the magnetic field in phase. The horizontal axis represents propagation distance.' },
  'reflection': { controls: [slider('Load impedance, ZL','load',0,200,100,1,v=>`${v} Ω`),slider('Phase','phase',0,6.28,0,.01,v=>`${Number(v).toFixed(2)} rad`)], note:'The dashed curves are incident and reflected waves; the solid curve is their sum. Characteristic impedance Z₀ is fixed at 50 Ω.' }
};
function renderDemo(d) {
  current.textContent = d.title;
  main.innerHTML = heading('home',d.title,d.description) +
    `<div class="demo-layout"><div class="demo-stage"><canvas id="demo-canvas" role="img" aria-label="Interactive visualization of ${safe(d.title)}"></canvas><p class="hint" id="demo-result" aria-live="polite"></p></div><div class="demo-panel"><h2>Explore the model</h2><p>${safe(configs[d.id].note)}</p>${configs[d.id].controls.join('')}<div class="formula">${safe(d.formula)}</div></div></div>`;
  const canvas = document.getElementById('demo-canvas');
  const inputs = [...document.querySelectorAll('.control input')];
  const state = {};
  const redraw = () => {
    inputs.forEach(input=>{state[input.id]=Number(input.value);document.getElementById(`${input.id}-value`).textContent=input.id==='phase'?`${state[input.id].toFixed(2)} rad`:input.id==='charge'?`${state[input.id].toFixed(1)} nC`:input.id==='distance'||input.id==='wavelength'?`${state[input.id].toFixed(1)} m`:input.id==='position'?`${state[input.id].toFixed(1)} m`:`${state[input.id].toFixed(0)} Ω`;});
    const rect=canvas.getBoundingClientRect(), ratio=window.devicePixelRatio||1;
    canvas.width=Math.max(400,Math.round(rect.width*ratio));canvas.height=Math.round(rect.height*ratio);
    const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
    const w=canvas.width/ratio,h=canvas.height/ratio;
    ctx.clearRect(0,0,w,h);
    if(d.id==='electric-field') drawField(ctx,w,h,state);
    if(d.id==='gauss-law') drawGauss(ctx,w,h,state);
    if(d.id==='plane-wave') drawWave(ctx,w,h,state);
    if(d.id==='reflection') drawReflection(ctx,w,h,state);
  };
  inputs.forEach(input=>input.addEventListener('input',redraw));
  window.addEventListener('resize',redraw);
  cleanupDemo=()=>window.removeEventListener('resize',redraw);
  redraw();
}
function line(ctx,x1,y1,x2,y2,color,width=1,dash=[]) {ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);}
function circle(ctx,x,y,r,fill,stroke) {ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function arrow(ctx,x,y,dx,dy,color) {const ex=x+dx,ey=y+dy,a=Math.atan2(dy,dx);line(ctx,x,y,ex,ey,color,1.6);line(ctx,ex,ey,ex-6*Math.cos(a-.5),ey-6*Math.sin(a-.5),color,1.6);line(ctx,ex,ey,ex-6*Math.cos(a+.5),ey-6*Math.sin(a+.5),color,1.6);}
function label(ctx,text,x,y,color='#617884',size=13) {ctx.fillStyle=color;ctx.font=`${size}px Inter, sans-serif`;ctx.fillText(text,x,y);}
function grid(ctx,w,h) {for(let x=30;x<w;x+=42)line(ctx,x,0,x,h,'#e8eff2');for(let y=20;y<h;y+=42)line(ctx,0,y,w,y,'#e8eff2');}
function drawField(ctx,w,h,s) {
  grid(ctx,w,h);const cx=w*.48,cy=h*.48,positive=s.charge>=0;
  for(let a=0;a<Math.PI*2;a+=Math.PI/8){const ux=Math.cos(a)*(positive?1:-1),uy=Math.sin(a)*(positive?1:-1);for(let r=45;r<Math.min(w,h)*.48;r+=54)arrow(ctx,cx+Math.cos(a)*r,cy+Math.sin(a)*r,ux*20,uy*20,'#70a9ca');}
  circle(ctx,cx,cy,18,positive?'#d98371':'#5b92c8');label(ctx,positive?'+':'−',cx-6,cy+6,'white',19);
  const px=Math.min(w-30,cx+35+s.distance*34);circle(ctx,px,cy,6,'#183e5a');label(ctx,'probe',px-18,cy-14);
  const e=s.charge*8.9876/(s.distance*s.distance);document.getElementById('demo-result').textContent=`At the probe: E = ${e.toFixed(2)} N/C ${e>=0?'outward':'inward'} along the radial direction. (Q in nC)`;
}
function drawGauss(ctx,w,h,s) {
  grid(ctx,w,h);const cx=w*.5,cy=h*.5,r=Math.min(135,w*.28),x=cx+s.position*52;
  ctx.setLineDash([8,6]);circle(ctx,cx,cy,r,null,'#3c789d');ctx.setLineDash([]);
  for(let a=0;a<Math.PI*2;a+=Math.PI/8){const ax=cx+Math.cos(a)*r,ay=cy+Math.sin(a)*r;arrow(ctx,ax,ay,Math.cos(a)*15,Math.sin(a)*15,'#7ab3c5');}
  circle(ctx,x,cy,17,s.charge>=0?'#d98371':'#5b92c8');label(ctx,s.charge>=0?'+':'−',x-6,cy+6,'white',19);
  label(ctx,'Gaussian surface',cx-r,cy-r-16);
  const inside=Math.abs(x-cx)<r, flux=inside?s.charge*112.94:0;
  document.getElementById('demo-result').textContent=`${inside?'Charge enclosed':'Charge outside surface'} · Net flux = ${flux.toFixed(1)} N·m²/C. The drawn field arrows are schematic.`;
}
function plot(ctx,w,h,fn,color,width=2,dash=[]) {ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);for(let x=26;x<w-26;x+=2){const y=fn(x);if(x===26)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();ctx.setLineDash([]);}
function drawAxes(ctx,w,h) {grid(ctx,w,h);line(ctx,26,h/2,w-26,h/2,'#9fb5c0',1.4);label(ctx,'distance z',w-95,h/2+23);}
function drawWave(ctx,w,h,s) {
  drawAxes(ctx,w,h);const k=2*Math.PI/(s.wavelength*72),center=h/2;
  plot(ctx,w,h,x=>center-90*Math.sin(k*(x-26)-s.phase),'#2679b0',3);
  plot(ctx,w,h,x=>center-48*Math.sin(k*(x-26)-s.phase),'#42a5a2',2);
  label(ctx,'Electric field E',26,39,'#2679b0');label(ctx,'Magnetic field H',165,39,'#298e8b');
  document.getElementById('demo-result').textContent=`Wavelength λ = ${s.wavelength.toFixed(1)} m. The electric and magnetic fields oscillate together as the wave moves along z.`;
}
function drawReflection(ctx,w,h,s) {
  drawAxes(ctx,w,h);const gamma=(s.load-50)/(s.load+50),center=h/2,k=2*Math.PI/175;
  const inc=x=>Math.sin(k*(x-26)-s.phase),ref=x=>gamma*Math.sin(k*(x-26)+s.phase);
  plot(ctx,w,h,x=>center-62*inc(x),'#83add1',1.5,[7,5]);
  plot(ctx,w,h,x=>center-62*ref(x),'#83c1bd',1.5,[7,5]);
  plot(ctx,w,h,x=>center-62*(inc(x)+ref(x)),'#195d91',3);
  label(ctx,'incident',26,38,'#5e91b8');label(ctx,'reflected',115,38,'#4a9a96');label(ctx,'total',225,38,'#195d91');
  const swr=Math.abs(gamma)===1?'∞':((1+Math.abs(gamma))/(1-Math.abs(gamma))).toFixed(2);
  document.getElementById('demo-result').textContent=`Reflection coefficient Γ = ${gamma.toFixed(2)} · Standing-wave ratio = ${swr}.`;
}
function render() {
  if(cleanupDemo){cleanupDemo();cleanupDemo=null;}
  const r=route();renderNav(r);main.scrollTop=0;window.scrollTo(0,0);
  if(r==='home')renderHome();
  else if(r.startsWith('lectures'))renderLectures(r);
  else if(r==='homework')renderHomework();
  else if(r.startsWith('lecture/')){const item=[...lectures,...wangLectures].find(x=>x.id===r.split('/')[1]);item?renderReader(item,'lecture'):renderHome();}
  else if(r.startsWith('homework/')){const item=homework.find(x=>x.id===r.split('/')[1]);item?renderReader(item,'homework'):renderHome();}
  else if(r.startsWith('demo/')){const item=demos.find(x=>x.id===r.split('/')[1]);item?renderDemo(item):renderHome();}
  else renderHome();
  sidebar.classList.remove('open');menuButton.setAttribute('aria-expanded','false');document.querySelector('.mobile-backdrop')?.classList.remove('open');
}
const backdrop=document.createElement('button');backdrop.className='mobile-backdrop';backdrop.setAttribute('aria-label','Close navigation');document.body.append(backdrop);
menuButton.addEventListener('click',()=>{const open=sidebar.classList.toggle('open');backdrop.classList.toggle('open',open);menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation');});
backdrop.addEventListener('click',()=>{sidebar.classList.remove('open');backdrop.classList.remove('open');menuButton.setAttribute('aria-expanded','false');});
window.addEventListener('hashchange',render);
render();
