const primaryTopics = [
  'Introduction & vector calculus', 'Electrostatics', 'Electrostatics', 'Electrostatics',
  'Magnetostatics', 'Magnetostatics', 'Dynamic fields', 'Dynamic fields',
  'Plane-wave propagation', 'Plane-wave propagation', 'Plane-wave propagation',
  'Plane waves & transmission lines', 'Transmission lines', 'Transmission lines',
  'Transmission lines', 'Transmission lines', 'Transmission lines'
];
const lectures = primaryTopics.map((topic, i) => ({
  id: `main-${i + 1}`, number: i + 1, title: topic,
  pages: [27,23,21,17,18,21,17,18,21,28,17,20,24,22,19,21,25][i],
  file: `assets/emaminejad/${i === 0 ? 'Intro to Vector Calculus' : `Lecture ${i + 1}`}.pdf`
}));
const demos = [
  { id: 'divergence-theorem', title: 'Divergence theorem', group: 'Vector calculus', description: 'Move a box through a field and compare the divergence inside it with the net flux through its faces.', formula: '∫V (∇ · E) dV = ∮S E · ds' },
  { id: 'stokes-theorem', title: 'Stokes’ theorem', group: 'Vector calculus', description: 'Move a loop through a field and compare the curl across its surface with the circulation around its edge.', formula: '∫S (∇ × B) · ds = ∮C B · dl' },
  { id: 'electric-field', title: 'Electric field of a point charge', group: 'Electrostatics', description: 'Change the charge and distance to see the direction and strength of its radial field.', formula: 'E = Q / (4πε₀r²)' },
  { id: 'gauss-law', title: 'Gauss’s law', group: 'Electrostatics', description: 'Move a charge across a closed surface. The net electric flux depends on enclosed charge.', formula: '∮ E · dA = Qenc / ε₀' },
  { id: 'magnetic-wire', title: 'Magnetic field around a wire', group: 'Magnetostatics', description: 'Change the current and probe distance to see the circular magnetic field around a straight wire.', formula: 'B = μ₀I / (2πr)' },
  { id: 'plane-wave', title: 'Plane-wave propagation', group: 'Dynamic fields', description: 'Explore how wavelength and phase shift a traveling electromagnetic wave.', formula: 'v = fλ,  E(z,t) = E₀ sin(kz − ωt)' },
  { id: 'reflection', title: 'Transmission-line reflection', group: 'Transmission lines', description: 'Adjust load impedance and watch the reflected wave and standing-wave envelope change.', formula: 'Γ = (ZL − Z₀) / (ZL + Z₀)' }
];
const main = document.getElementById('main');
const nav = document.getElementById('side-nav');
const current = document.getElementById('topbar-current');
const sidebar = document.getElementById('sidebar');
const menuButton = document.getElementById('menu-button');
const themeButton = document.getElementById('theme-button');
let cleanupDemo = null;
let cleanupReader = null;
let readerGeneration = 0;
let searchTerm = '';

function safe(text) { return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function route() { return decodeURIComponent((location.hash.slice(1) || 'home').split('?')[0]); }
function link(label, path, selected = false, number = '') {
  return `<a class="nav-item ${selected ? 'selected' : ''}" href="#${path}" ${selected ? 'aria-current="page"' : ''}>${number ? `<span class="nav-number">${number}</span>` : ''}<span>${safe(label)}</span></a>`;
}
function renderNav(r) {
  nav.innerHTML = link('Course overview','home',r==='home') +
    link('All lecture slides','lectures',r==='lectures') +
    '<div class="nav-group">Lecture slides</div>' +
    lectures.map(l => link(`Lecture ${l.number}: ${l.title}`,`lecture/${l.id}`,r===`lecture/${l.id}`,String(l.number).padStart(2,'0'))).join('') +
    '<div class="nav-group">Interactive demos</div>' +
    demos.map((d,i) => link(d.title,`demo/${d.id}`,r===`demo/${d.id}`,String(i+1).padStart(2,'0'))).join('');
}
function heading(back, title, subtitle) {
  return `<div class="page-heading"><a class="back-link" href="#${back}">← Course overview</a><h1>${safe(title)}</h1><p>${safe(subtitle)}</p></div>`;
}
function renderHome() {
  current.textContent = 'Course overview';
  main.innerHTML = `<section class="hero"><div class="hero-content"><div class="eyebrow">Interactive course companion</div><h1>See the fields.<br>Follow the waves.</h1><p>Lecture slides and hands-on demonstrations for ECE 101A Engineering Electromagnetics.</p><div class="button-row"><a class="button primary" href="#lectures">Explore lectures</a><a class="button" href="#demo/electric-field">Try a demo</a></div></div></section>
  <div class="section-head"><h2>Start with the fundamentals</h2><p>${demos.length} interactive models</p></div>
  <div class="card-grid">${demos.map(d=>`<a class="card" href="#demo/${d.id}"><div class="card-label">${safe(d.group)}</div><h3>${safe(d.title)}</h3><p>${safe(d.description)}</p><span class="card-link">Open demo</span></a>`).join('')}</div>
  <div class="section-head"><h2>The 17 lectures</h2><p>From static fields to transmission lines</p></div><div class="lecture-list">${lectures.slice(0,4).map(lectureCard).join('')}</div><div class="button-row" style="margin-top:16px"><a class="button" href="#lectures">Browse all 17 lectures</a></div>
  <div class="intro-note"><strong>About the demos.</strong> These visualizations use idealized textbook models. Adjust the controls to build intuition, then use the lecture slides for assumptions, derivations, and course notation.</div>`;
}
function lectureCard(item) {
  return `<a class="lecture-row" href="#lecture/${item.id}"><span class="lecture-number">${String(item.number).padStart(2,'0')}</span><span><h3>${safe(item.title)}</h3><p>ECE 101A · ${item.pages} pages</p></span><span class="open">Open</span></a>`;
}
function renderLectures() {
  current.textContent = 'Lecture slides';
  main.innerHTML = heading('home','Lecture slides','All 17 ECE 101A lectures, from vector calculus through transmission lines.') +
    `<div class="toolbar"><input class="search" id="lecture-search" type="search" placeholder="Search lecture topics" aria-label="Search lecture topics" value="${safe(searchTerm)}"></div><div class="lecture-list" id="lecture-list"></div>`;
  const update = () => {
    const rows = lectures.filter(l => `${l.title} ${l.number}`.toLowerCase().includes(searchTerm.toLowerCase()));
    document.getElementById('lecture-list').innerHTML = rows.length ? rows.map(lectureCard).join('') : '<p class="empty">No matching lectures.</p>';
  };
  document.getElementById('lecture-search').addEventListener('input',e=>{searchTerm=e.target.value;update();});
  update();
}
function renderReader(item) {
  const idx = lectures.findIndex(x=>x.id===item.id);
  const file = encodeURI(item.file);
  const requestedSlide = Number(new URLSearchParams(location.hash.split('?')[1] || '').get('slide'));
  const initialSlide = Number.isInteger(requestedSlide) && requestedSlide >= 1 && requestedSlide <= item.pages ? requestedSlide : 1;
  current.textContent = `Lecture ${item.number}`;
  main.innerHTML = heading('lectures',`Lecture ${item.number}: ${item.title}`,`ECE 101A · ${item.pages} pages`) +
  `<div class="reader-bar"><strong>${safe(item.title)}</strong><div class="button-row">${idx>0?`<a class="button" href="#lecture/${lectures[idx-1].id}">Previous lecture</a>`:''}${idx<lectures.length-1?`<a class="button" href="#lecture/${lectures[idx+1].id}">Next lecture</a>`:''}<a class="button primary" href="${file}" target="_blank" rel="noopener">Open PDF</a><a class="button" href="${file}" download>Download</a></div></div><div class="lecture-reader-layout"><section class="lecture-pdf-pane" aria-label="Scrollable lecture slides"><div class="pane-heading"><span>LECTURE SLIDES</span><strong id="slide-indicator" aria-live="polite">Slide ${initialSlide} of ${item.pages}</strong></div><div class="pdf-toolbar"><button class="reader-icon-button" id="slide-prev" type="button" aria-label="Previous slide">←</button><label class="slide-page-label" for="slide-number">Slide <input id="slide-number" type="number" min="1" max="${item.pages}" value="${initialSlide}"> of ${item.pages}</label><button class="reader-icon-button" id="slide-next" type="button" aria-label="Next slide">→</button><button class="notes-toggle" id="notes-toggle" type="button">Hide explanation dots</button><div class="reader-zoom"><button class="reader-icon-button" id="zoom-out" type="button" aria-label="Zoom out">−</button><button class="reader-fit" id="zoom-fit" type="button" aria-label="Fit slides to width">100%</button><button class="reader-icon-button" id="zoom-in" type="button" aria-label="Zoom in">+</button></div></div><div class="pdf-scroll" id="pdf-scroll" role="region" aria-label="Scrollable lecture slides"><p class="pdf-loading" role="status">Loading lecture slides…</p></div></section><section class="lecture-demo-pane" aria-label="Interactive lecture demo"><div class="pane-heading"><span id="demo-kicker">DEMO FOR SLIDE ${initialSlide}</span><strong id="demo-title"></strong></div><div id="demo-mount"></div></section></div><p class="reader-note">Scroll the slides on the left; the right pane follows the slide in view. Point at or select a blue ? dot for an explanation of that slide.</p>`;
  let activeDemoId;
  const updateDemo = (slide) => {
    const id = demoForSlide(item.number, slide);
    document.getElementById('demo-kicker').textContent = id ? `DEMO FOR SLIDE ${slide}` : `SLIDE ${slide}`;
    if(id === activeDemoId) return;
    if(cleanupDemo){cleanupDemo();cleanupDemo=null;}
    activeDemoId = id;
    const mount = document.getElementById('demo-mount');
    const title = document.getElementById('demo-title');
    const demo = demos.find(x => x.id === id);
    if(demo){title.textContent=demo.title;mount.innerHTML=demoMarkup(demo);initDemo(demo);}
    else {title.textContent='No matching demo';mount.innerHTML='<div class="lecture-empty-demo"><strong>No demo on this slide.</strong><p>Keep scrolling. A related model appears when the lecture reaches a mapped concept.</p></div>';}
  };
  updateDemo(initialSlide);
  const generation = readerGeneration;
  import('./lecture-reader.js').then(({mountLectureReader}) => {
    if(generation !== readerGeneration) return;
    cleanupReader = mountLectureReader({ item, file, initialSlide, onSlideChange:updateDemo });
  }).catch(error => {
    if(generation === readerGeneration) document.getElementById('pdf-scroll').innerHTML=`<p class="pdf-load-error">Could not start the slide reader. Use Open PDF above. ${safe(error.message)}</p>`;
  });
}
const slideDemoRanges = {
  1: [[18,20,'divergence-theorem'],[21,22,'stokes-theorem']],
  2: [[1,8,'electric-field'],[9,13,'gauss-law'],[14,23,'electric-field']],
  3: [[11,11,'gauss-law'],[15,16,'electric-field'],[19,19,'gauss-law']],
  4: [[9,17,'electric-field']],
  5: [[7,16,'magnetic-wire']],
  6: [[10,18,'magnetic-wire']],
  8: [[13,18,'plane-wave']],
  9: [[7,21,'plane-wave']],
  10: [[4,28,'plane-wave']],
  11: [[4,17,'plane-wave']],
  12: [[18,20,'reflection']],
  13: [[3,24,'reflection']],
  14: [[2,22,'reflection']],
  15: [[2,19,'reflection']],
  16: [[2,21,'reflection']],
  17: [[2,25,'reflection']]
};
function demoForSlide(lecture, slide) { return slideDemoRanges[lecture]?.find(([first,last]) => slide >= first && slide <= last)?.[2] || null; }
function slider(label,id,min,max,value,step,format) {
  return `<label class="control"><span class="control-label"><span>${label}</span><output id="${id}-value">${format(value)}</output></span><input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></label>`;
}
const signed = v => { const n = Number(v).toFixed(2); return n === '-0.00' ? '0.00' : n.replace('-','−'); };
const theoremFormats = { strength:signed, offset:signed, size:v=>Number(v).toFixed(1), cells:v=>`${v} × ${v}` };
const theoremControls = shape => [
  slider('Field strength, k','strength',-2,2,1,.1,theoremFormats.strength),
  slider(`${shape} center, x₀`,'offset',-2,2,.5,.1,theoremFormats.offset),
  slider(`${shape} side, L`,'size',1,3,2,.1,theoremFormats.size),
  slider('Subdivisions','cells',1,6,2,1,theoremFormats.cells)
];
const configs = {
  'divergence-theorem': { controls: theoremControls('Box'), note:'A cross-section of a box with unit depth in z, in the field E = k(½x² x̂ + y ŷ), so ∇ · E = k(x + 1). Red cells are sources and blue cells are sinks. Flux leaving one cell enters its neighbor, so interior faces cancel and only the outer faces remain. Try x₀ = −1.' },
  'stokes-theorem': { controls: theoremControls('Loop'), note:'A flat square surface in the field B = k(−y x̂ + ½x² ŷ), so (∇ × B) · ẑ = k(x + 1). The normal points out of the page, so C runs counterclockwise by the right-hand rule. Neighboring cells traverse shared edges in opposite directions, so only the outer contour remains. Try x₀ = −1.' },
  'electric-field': { controls: [slider('Charge, Q','charge',-5,5,2,.1,v=>`${v} nC`),slider('Probe distance, r','distance',.5,5,2,.1,v=>`${v} m`)], note:'Arrows show the field direction around a single point charge. The probe marker sits on the positive horizontal axis.' },
  'gauss-law': { controls: [slider('Charge position','position',-3,3,0,.1,v=>`${v} m`),slider('Charge, Q','charge',-5,5,2,.1,v=>`${v} nC`)], note:'The dashed circle is a closed Gaussian surface. Sliding the charge across its boundary changes the enclosed charge.' },
  'magnetic-wire': { controls: [slider('Current, I','current',-10,10,4,.1,v=>`${v} A`),slider('Probe distance, r','distance',.2,5,2,.1,v=>`${v} m`)], note:'The center dot is a wire viewed end-on. Curved field lines follow the right-hand rule; reversing current reverses their direction.' },
  'plane-wave': { controls: [slider('Wavelength, λ','wavelength',1,5,2.5,.1,v=>`${v} m`),slider('Phase','phase',0,6.28,0,.01,v=>`${Number(v).toFixed(2)} rad`)], note:'Blue shows the electric field and teal shows the magnetic field in phase. The horizontal axis represents propagation distance.' },
  'reflection': { controls: [slider('Load impedance, ZL','load',0,200,100,1,v=>`${v} Ω`),slider('Phase','phase',0,6.28,0,.01,v=>`${Number(v).toFixed(2)} rad`)], note:'The dashed curves are incident and reflected waves; the solid curve is their sum. Characteristic impedance Z₀ is fixed at 50 Ω.' }
};
function demoMarkup(d) {
  return `<div class="demo-layout"><div class="demo-stage"><canvas id="demo-canvas" role="img" aria-label="Interactive visualization of ${safe(d.title)}"></canvas><p class="hint" id="demo-result" aria-live="polite"></p></div><div class="demo-panel"><h2>Explore the model</h2><p>${safe(configs[d.id].note)}</p>${configs[d.id].controls.join('')}<div class="formula">${safe(d.formula)}</div></div></div>`;
}
function renderDemo(d) {
  current.textContent = d.title;
  main.innerHTML = heading('home',d.title,d.description) + demoMarkup(d);
  initDemo(d);
}
function initDemo(d) {
  const canvas = document.getElementById('demo-canvas');
  const inputs = [...document.querySelectorAll('.control input')];
  const state = {};
  const redraw = () => {
    inputs.forEach(input=>{state[input.id]=Number(input.value);document.getElementById(`${input.id}-value`).textContent=theoremFormats[input.id]?theoremFormats[input.id](state[input.id]):input.id==='phase'?`${state[input.id].toFixed(2)} rad`:input.id==='charge'?`${state[input.id].toFixed(1)} nC`:input.id==='current'?`${state[input.id].toFixed(1)} A`:input.id==='distance'||input.id==='wavelength'?`${state[input.id].toFixed(1)} m`:input.id==='position'?`${state[input.id].toFixed(1)} m`:`${state[input.id].toFixed(0)} Ω`;});
    const rect=canvas.getBoundingClientRect(), ratio=window.devicePixelRatio||1;
    canvas.width=Math.max(400,Math.round(rect.width*ratio));canvas.height=Math.round(rect.height*ratio);
    const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
    const w=canvas.width/ratio,h=canvas.height/ratio;
    ctx.clearRect(0,0,w,h);
    if(d.id==='divergence-theorem') drawDivergence(ctx,w,h,state);
    if(d.id==='stokes-theorem') drawStokes(ctx,w,h,state);
    if(d.id==='electric-field') drawField(ctx,w,h,state);
    if(d.id==='gauss-law') drawGauss(ctx,w,h,state);
    if(d.id==='magnetic-wire') drawMagneticWire(ctx,w,h,state);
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
// Both theorem demos share a square region of side L centered at (x₀, 0), split into n × n cells.
function theoremScene(ctx,w,h,s,field,density) {
  const scale=Math.min(w/8,h/4.6),X=x=>w/2+x*scale,Y=y=>h/2-y*scale;
  const n=s.cells,cell=s.size/n,left=s.offset-s.size/2,bottom=-s.size/2;
  grid(ctx,w,h);
  const xMax=Math.floor((w/2-16)/scale/.5)*.5,yMax=Math.floor((h/2-16)/scale/.5)*.5;
  for(let x=-xMax;x<=xMax;x+=.5)for(let y=-yMax;y<=yMax;y+=.5){
    const [fx,fy]=field(x,y),m=Math.hypot(fx,fy);if(m<1e-9)continue;
    const len=.42*scale*m/(m+1),dx=fx/m*len,dy=-fy/m*len;arrow(ctx,X(x)-dx/2,Y(y)-dy/2,dx,dy,'#a9c8d8');
  }
  let total=0;const cells=[];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=left+(i+.5)*cell,y=bottom+(j+.5)*cell,d=density(x,y),amount=d*cell*cell;total+=amount;
    ctx.fillStyle=`rgba(${d>=0?'217,115,90':'70,130,200'},${Math.min(.6,Math.abs(d)*.13)})`;
    ctx.fillRect(X(x-cell/2),Y(y+cell/2),cell*scale,cell*scale);
    cells.push({x:X(x),y:Y(y),value:amount,px:cell*scale});
  }
  for(let i=1;i<n;i++){
    line(ctx,X(left+i*cell),Y(bottom),X(left+i*cell),Y(-bottom),'#6f8f9e',1,[4,4]);
    line(ctx,X(left),Y(bottom+i*cell),X(left+s.size),Y(bottom+i*cell),'#6f8f9e',1,[4,4]);
  }
  ctx.strokeStyle='#244f6b';ctx.lineWidth=2.5;ctx.strokeRect(X(left),Y(-bottom),s.size*scale,s.size*scale);
  return {X,Y,cells,total,left,right:left+s.size,bottom,top:-bottom,scale};
}
function centeredLabel(ctx,text,x,y,color,size) {ctx.textAlign='center';ctx.font=`${size}px Inter, sans-serif`;ctx.strokeStyle='#ffffffd9';ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeText(text,x,y);label(ctx,text,x,y,color,size);ctx.textAlign='start';}
// Midpoint-rule integral of f along [a,b]; kept separate from the cell sum so the two sides are computed independently.
function integrate(f,a,b,steps=400) {const dt=(b-a)/steps;let sum=0;for(let i=0;i<steps;i++)sum+=f(a+(i+.5)*dt)*dt;return sum;}
function drawDivergence(ctx,w,h,s) {
  const k=s.strength,E=(x,y)=>[k*x*x/2,k*y],v=theoremScene(ctx,w,h,s,E,x=>k*(x+1));
  const {X,Y,left,right,bottom,top}=v;
  for(const c of v.cells)if(c.px>=40)centeredLabel(ctx,signed(c.value),c.x,c.y+4,'#20485e',12);
  const drawFlux=(x,y,nx,ny)=>{
    const [fx,fy]=E(x,y),flux=fx*nx+fy*ny;if(Math.abs(flux)<1e-9)return;
    const len=8+20*Math.abs(flux)/(Math.abs(flux)+1),ux=nx*len,uy=-ny*len,px=X(x),py=Y(y);
    if(flux>0)arrow(ctx,px,py,ux,uy,'#c2553a');else arrow(ctx,px+ux,py+uy,-ux,-uy,'#2f6fb5');
  };
  for(let i=0;i<4;i++){const t=(i+.5)/4*s.size;drawFlux(right,bottom+t,1,0);drawFlux(left,bottom+t,-1,0);drawFlux(left+t,top,0,1);drawFlux(left+t,bottom,0,-1);}
  const faces=[integrate(y=>E(right,y)[0],bottom,top),integrate(y=>-E(left,y)[0],bottom,top),integrate(x=>E(x,top)[1],left,right),integrate(x=>-E(x,bottom)[1],left,right)];
  const flux=faces.reduce((a,b)=>a+b,0);
  document.getElementById('demo-result').textContent=`Volume ∫(∇ · E) dV = ${signed(v.total)} and surface ∮E · ds = ${signed(flux)}. Outward flux by face: right ${signed(faces[0])}, left ${signed(faces[1])}, top ${signed(faces[2])}, bottom ${signed(faces[3])}. ${Math.abs(flux)<.005?'No net source inside.':flux>0?'Net source inside.':'Net sink inside.'}`;
}
function drawStokes(ctx,w,h,s) {
  const k=s.strength,B=(x,y)=>[-k*y,k*x*x/2],v=theoremScene(ctx,w,h,s,B,x=>k*(x+1));
  const {X,Y,left,right,bottom,top}=v;
  for(const c of v.cells){
    if(Math.abs(c.value)>1e-9){
      const r=c.px*.34,ccw=c.value>0,color=ccw?'#c2553a':'#2f6fb5',end=ccw?-Math.PI*1.75:Math.PI*.75,start=ccw?-Math.PI*.25:-Math.PI*.75;
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.arc(c.x,c.y,r,start,end,ccw);ctx.stroke();
      const ex=c.x+r*Math.cos(end),ey=c.y+r*Math.sin(end),a=end+(ccw?-1:1)*Math.PI/2,head=Math.min(6,r*.6);
      for(const turn of [-.5,.5])line(ctx,ex,ey,ex-head*Math.cos(a+turn),ey-head*Math.sin(a+turn),color,1.6);
    }
    if(c.px>=56)centeredLabel(ctx,signed(c.value),c.x,c.y+4,'#20485e',12);
  }
  const mx=X((left+right)/2),my=Y(0);
  for(const [x,y,dx,dy] of [[mx,Y(bottom),1,0],[X(right),my,0,-1],[mx,Y(top),-1,0],[X(left),my,0,1]]){
    ctx.beginPath();ctx.fillStyle='#244f6b';ctx.moveTo(x+dx*9,y+dy*9);ctx.lineTo(x-dx*6-dy*7,y-dy*6+dx*7);ctx.lineTo(x-dx*6+dy*7,y-dy*6-dx*7);ctx.fill();
  }
  label(ctx,'C',X(right)+8,Y(top)-4,'#244f6b',15);
  const edges=[integrate(x=>B(x,bottom)[0],left,right),integrate(y=>B(right,y)[1],bottom,top),integrate(x=>-B(x,top)[0],left,right),integrate(y=>-B(left,y)[1],bottom,top)];
  const circulation=edges.reduce((a,b)=>a+b,0);
  document.getElementById('demo-result').textContent=`Surface ∫(∇ × B) · ds = ${signed(v.total)} and contour ∮B · dl = ${signed(circulation)}. Line integral by edge: bottom ${signed(edges[0])}, right ${signed(edges[1])}, top ${signed(edges[2])}, left ${signed(edges[3])}. ${Math.abs(circulation)<.005?'No net circulation.':circulation>0?'Net counterclockwise circulation.':'Net clockwise circulation.'}`;
}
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
function drawMagneticWire(ctx,w,h,s) {
  grid(ctx,w,h);const cx=w*.5,cy=h*.5,clockwise=s.current<0;
  for(const r of [55,95,135]){
    circle(ctx,cx,cy,r,null,'#7aaec8');
    for(const angle of [.3,2.4,4.5]){const x=cx+r*Math.cos(angle),y=cy+r*Math.sin(angle);const tx=clockwise?-Math.sin(angle):Math.sin(angle),ty=clockwise?Math.cos(angle):-Math.cos(angle);arrow(ctx,x-tx*9,y-ty*9,tx*18,ty*18,'#176fa9');}
  }
  circle(ctx,cx,cy,17,'#244f6b');label(ctx,s.current>=0?'•':'×',cx-7,cy+6,'white',21);
  const px=Math.min(w-25,cx+20+s.distance*28);circle(ctx,px,cy,6,'#d98465');label(ctx,'probe',px-18,cy-14);
  const b=2e-7*s.current/s.distance*1e6;
  document.getElementById('demo-result').textContent=`At the probe: B = ${b.toFixed(2)} μT. ${s.current>=0?'Counterclockwise':'Clockwise'} field around the wire.`;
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
  readerGeneration++;
  if(cleanupReader){cleanupReader();cleanupReader=null;}
  if(cleanupDemo){cleanupDemo();cleanupDemo=null;}
  const r=route();renderNav(r);main.scrollTop=0;window.scrollTo(0,0);
  main.classList.toggle('lecture-page',r.startsWith('lecture/'));
  if(r==='home')renderHome();
  else if(r==='lectures')renderLectures();
  else if(r.startsWith('lecture/')){const item=lectures.find(x=>x.id===r.split('/')[1]);item?renderReader(item):renderHome();}
  else if(r.startsWith('demo/')){const item=demos.find(x=>x.id===r.split('/')[1]);item?renderDemo(item):renderHome();}
  else renderHome();
  sidebar.classList.remove('open');menuButton.setAttribute('aria-expanded','false');document.querySelector('.mobile-backdrop')?.classList.remove('open');
}
const backdrop=document.createElement('button');backdrop.className='mobile-backdrop';backdrop.setAttribute('aria-label','Close navigation');document.body.append(backdrop);
menuButton.addEventListener('click',()=>{const open=sidebar.classList.toggle('open');backdrop.classList.toggle('open',open);menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation');});
backdrop.addEventListener('click',()=>{sidebar.classList.remove('open');backdrop.classList.remove('open');menuButton.setAttribute('aria-expanded','false');});
window.addEventListener('hashchange',render);
function syncThemeButton() { const dark=document.documentElement.dataset.theme==='dark';themeButton.textContent=dark?'Light mode':'Dark mode';themeButton.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');themeButton.setAttribute('aria-pressed',String(dark)); }
themeButton.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('ece101a-theme',next)}catch{}syncThemeButton();});
syncThemeButton();
render();
