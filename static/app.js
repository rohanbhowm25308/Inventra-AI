const $ = id => document.getElementById(id);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = x => Number(x || 0).toLocaleString('en-IN');
const money = x => '₹' + Number(x || 0).toLocaleString('en-IN', {maximumFractionDigits:2});
const pages = ['Overview','Products','Suppliers','Stock movements','Forecast & alerts','Sales analytics','AI assistant','Import & reports'];
const icons = ['◫','▦','♧','⇄','⌁','▥','✦','⇩'];
const views = {'Overview':'overview','Products':'products','Suppliers':'suppliers','Stock movements':'movements','Forecast & alerts':'forecasts','Sales analytics':'analytics'};
let page = 'Overview', D = {}, currentPage = 1, search = '', generation = 0;
let lowPage = 1, lowSearch = '', optionPage = 1, optionSearch = '';
let pendingController;

function table(headers, rs) {
  return `<div class="scroll"><table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${headers.length}">No records yet</td></tr>`}</tbody></table></div>`;
}
const panel = (t,b) => `<div class="panel"><h3>${t}</h3>${b}</div>`;
const input = (n,p,t='text',v='') => `<input name="${n}" placeholder="${p}" aria-label="${p}" type="${t}" value="${esc(v)}" required ${t==='number'?'min="0" step="any"':''}>`;
const opts = a => (a||[]).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
const productOpts = a => a.map(x=>`<option value="${x.id}">${esc(x.code)} · ${esc(x.name)} (stock: ${number(x.qty)})</option>`).join('');
const localDate = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
function endpoint(view,p=1,q='') {
  return '/api/data?' + new URLSearchParams({view,page:p,q});
}
async function api(url,body,signal) {
  const r = await fetch(url,{...(body===undefined?{}:{method:'POST',...(body instanceof FormData?{body}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}),signal});
  let j;
  try { j = await r.json(); }
  catch { throw Error('The server returned an unexpected response. Check that the Flask app is running.'); }
  if(!r.ok) throw Error(j.error || 'Request failed (HTTP '+r.status+').');
  return j;
}
function nav() {
  $('title').textContent=page;
  $('nav').innerHTML=pages.map((p,i)=>`<button class="${p===page?'active':''}" ${p===page?'aria-current="page"':''} data-index="${i}"><span class="nav-icon">${icons[i]}</span>${p}</button>`).join('');
  $('nav').querySelectorAll('button').forEach(b=>b.onclick=()=>go(pages[Number(b.dataset.index)]));
}
function status(message,error=false) {
  $('status').textContent=message;
  $('status').classList.toggle('status-error',error);
}
function hero() {
  return `<div class="hero"><div><small>INVENTORY COMMAND CENTER</small><h2>Make every stock decision count.</h2><p>Monitor inventory, anticipate demand and manage operations from one workspace.</p><button onclick="go('Products')">Manage inventory →</button> <button class="secondary" onclick="go('Forecast & alerts')">View forecasts</button></div><div class="hero-art" aria-hidden="true"><span>◈</span></div></div>`;
}
function loading() {
  $('content').innerHTML=(page==='Overview'?hero():'')+panel('Loading workspace','<div class="loading-line"><span class="spinner" aria-hidden="true"></span><span>Retrieving inventory data…</span></div>');
}
async function refresh({keepNotice=false}={}) {
  const ticket=++generation;
  pendingController?.abort();
  pendingController=new AbortController();
  const controller=pendingController;
  if(!keepNotice) $('notice').textContent='';
  nav();
  if(!views[page]) { status('● Your workspace'); D={}; render(); return; }
  loading(); status('● Loading data…');
  const timeout=setTimeout(()=>controller.abort(),60000);
  try {
    const data=await api(endpoint(views[page],currentPage,search),undefined,controller.signal);
    if(ticket!==generation) return;
    D=data; currentPage=data.page||1;
    render();
    status('● Your workspace');
  } catch(e) {
    if(ticket!==generation) return;
    const msg=e.name==='AbortError'?'The request timed out. Retry or check your Flask terminal.':e.message;
    $('notice').textContent=msg;
    status('● Data unavailable',true);
    $('content').innerHTML=(page==='Overview'?hero():'')+panel('Unable to load data',`<p>${esc(msg)}</p><button onclick="refresh()">Retry</button>`);
  } finally { clearTimeout(timeout); }
}
function go(p) {
  if(!pages.includes(p)) return;
  page=p; currentPage=1; search=''; lowPage=1; lowSearch=''; optionPage=1; optionSearch='';
  refresh();
}
function movePage(p) {currentPage=p;refresh();}
function pager(d,callback='movePage') {
  const last=Math.max(1,Math.ceil(d.total/d.page_size));
  const first=d.total?(d.page-1)*d.page_size+1:0;
  const end=Math.min(d.page*d.page_size,d.total);
  return `<div class="pager"><span>Showing ${number(first)}–${number(end)} of ${number(d.total)} records</span><div><button class="secondary" onclick="${callback}(1)" ${d.page<=1?'disabled':''}>First</button> <button class="secondary" onclick="${callback}(${d.page-1})" ${d.page<=1?'disabled':''}>Previous</button> <span class="page-label">Page ${number(d.page)} of ${number(last)}</span> <button class="secondary" onclick="${callback}(${d.page+1})" ${d.page>=last?'disabled':''}>Next</button> <button class="secondary" onclick="${callback}(${last})" ${d.page>=last?'disabled':''}>Last</button></div></div>`;
}
function searchBox(id,value,placeholder='Search by code, name or category') {
  return `<form class="search-form" id="${id}"><input name="query" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(value)}"><button type="submit">Search</button><button class="secondary" type="button" data-clear>Clear</button></form>`;
}
function bindSearch(id,callback) {
  const f=$(id);
  if(!f) return;
  f.onsubmit=e=>{e.preventDefault();callback(f.elements.query.value.trim());};
  f.querySelector('[data-clear]').onclick=()=>{f.elements.query.value='';callback('');};
}
function sellers(a=[]) {
  return a.map(x=>`<p>${esc(x.name)} · ${number(x.units)} units</p><div class="bar" style="width:${100*x.units/(a[0].units||1)}%"></div>`).join('')||'<p>No sales yet</p>';
}
function form(id,url,cb) {
  const f=$(id);
  if(!f)return;
  f.onsubmit=async e=>{
    e.preventDefault();
    const b=f.querySelector('button[type="submit"],button');
    b.disabled=true;
    const ticket=generation;
    try {
      const result=await api(url,Object.fromEntries(new FormData(f)));
      if(ticket!==generation)return;
      if(cb) cb(result);
      else {await refresh();if(ticket+1===generation)$('notice').textContent='Saved successfully';}
    } catch(e) {if(ticket===generation)$('notice').textContent=e.message;}
    finally { b.disabled=false; }
  };
}
function render() {
  let html='';
  if(page==='Overview') {
    const s=D.stats;
    html=hero()+`<div class="cards">${[['Active products',number(s.active_products)],['Stock units',number(s.stock_units)],['Inventory value',money(s.inventory_value)],['Low stock',number(s.low_stock)],['Sales revenue',money(s.sales_revenue)]].map(([n,v])=>`<div class="metric"><span class="metric-label">${n}</span><strong>${v}</strong></div>`).join('')}</div>`
    +(!s.active_products?panel('Your inventory is empty','<p>Import a CSV to populate this workspace. No previous visitor data is loaded.</p><button onclick="go(\'Import & reports\')">Import CSV →</button>'):'')
    +panel('Best sellers',sellers(D.sellers))
    +panel('Low stock',`<p>Showing ${number(D.low.length)} of ${number(s.low_stock)} low-stock products.</p>`+table(['Code','Product','Available','Threshold'],D.low.map(x=>[esc(x.code),esc(x.name),number(x.qty),number(x.threshold)]))+`<button class="secondary" onclick="go('Forecast & alerts')">View all alerts</button>`);
  }
  if(page==='Products') {
    html=panel('Add or edit product',`<form id="product"><input type="hidden" name="id">${input('code','Unique code')}${input('name','Product name')}${input('category','Category')}${input('price','Price','number')}${input('threshold','Low-stock threshold','number',5)}<select name="supplier" aria-label="Supplier"><option value="">No supplier</option>${opts(D.suppliers)}</select><button type="submit">Save product</button></form>`)
      +panel('Product catalog',searchBox('catalogsearch',search)+pager(D)+table(['Code','Name','Category','Price','Stock','Status','Actions'],D.products.map(x=>[esc(x.code),esc(x.name),esc(x.category),money(x.price),number(x.qty),x.active?'Active':'Inactive',`<button onclick="editProduct(${x.id})">Edit</button> <button onclick="toggle(${x.id})">${x.active?'Deactivate':'Activate'}</button>`]))+pager(D));
  }
  if(page==='Suppliers') {
    html=panel('Supplier details',`<form id="supplier"><input type="hidden" name="id">${input('name','Supplier name')}${input('contact','Contact details')}<button type="submit">Save supplier</button></form>`)
      +panel('Suppliers',table(['Name','Contact','Action'],D.suppliers.map(x=>[esc(x.name),esc(x.contact),`<button onclick="editSupplier(${x.id})">Edit</button>`])));
  }
  if(page==='Stock movements') {
    html=panel('Record transaction',searchBox('optionsearch',optionSearch,'Find active product by code or name')+`<div id="option-status" class="inline-message" role="status">Loading products…</div><form id="movement"><select name="product" aria-label="Product" required disabled><option value="">Select a product</option></select><select name="kind" aria-label="Transaction type"><option value="purchase">Stock in / purchase</option><option value="sale">Sale</option><option value="adjustment">Other stock out</option></select>${input('qty','Quantity','number')}${input('day','Date','date',localDate())}<select name="supplier" aria-label="Supplier"><option value="">Default supplier</option>${opts(D.suppliers)}</select><button type="submit" disabled>Record</button></form>`)
      +panel('Transaction history',pager(D)+table(['Date','Product','Type','Units','Unit price'],D.movements.map(x=>[esc(x.day),esc(x.name),esc(x.kind),number(x.qty),money(x.price)]))+pager(D));
  }
  if(page==='Forecast & alerts') {
    html=panel('7-day demand forecast','<p>30-day moving average baseline. Zero-sales days are included; limited history reduces reliability.</p>'+searchBox('forecastsearch',search)+pager(D)+table(['Code','Product','Predicted units','Suggested reorder','Sales days','Anomaly'],D.forecasts.map(x=>[esc(x.code),esc(x.name),x.demand,number(x.reorder),number(x.observed_days),x.anomaly?'Unusual sales today':'—']))+pager(D))
      +panel('Low-stock alerts',searchBox('lowsearch',lowSearch)+'<div id="lowresults" role="status">Loading alerts…</div>');
  }
  if(page==='Sales analytics') {
    const a=D.days, max=Math.max(1,...a.map(x=>x.revenue));
    html=panel('Best-selling products · top 20',sellers(D.sellers))
      +panel('Daily sales revenue · latest 100 sales days',a.map(x=>`<p>${esc(x.day)} · ${money(x.revenue)}</p><div class="bar" style="width:${100*x.revenue/max}%"></div>`).join('')||'<p>No sales yet</p>');
  }
  if(page==='AI assistant') {
    html=panel('Groq business assistant',`<p>Ask about inventory, sales or restocking.</p><form id="chat">${input('question','Which products need restocking?')}<button type="submit">Ask AI</button></form><div id="answer" style="white-space:pre-wrap"></div>`);
  }
  if(page==='Import & reports') {
    html=panel('Import product CSV',`<p>Required columns: code, name, price. Optional: category, threshold, supplier (ID). Stock is recorded separately.</p><form id="import"><label class="dropzone" id="dropzone"><input id="csvfile" type="file" name="file" accept=".csv,text/csv" required><span class="upload-icon">⇧</span><strong id="filename">Drop your CSV here</strong><span>or browse files · UTF-8 CSV · no fixed size limit</span><span class="browse">Choose CSV file</span></label><label for="import-mode" class="import-mode-label">Import mode</label><select id="import-mode" name="mode" aria-label="Import mode"><option value="replace">Replace existing product dataset</option><option value="append">Add or update products</option></select><p class="inline-message">Replace removes previous products and stock transactions after a valid import. Add or update retains current records.</p><button id="uploadbtn">Import products</button><div id="uploadstate" role="status"></div><progress id="uploadprogress" max="100" value="0" hidden></progress></form><a class="btn" href="/static/sample.csv" download>Sample CSV</a>`)
      +panel('Download reports',['stock','low','sales','purchases'].map(k=>`<a class="btn" href="/api/report/${k}">${k} CSV</a> `).join(''))
      +panel('Start fresh','<p>Clear products, stock transactions and suppliers in your current workspace. This does not affect other visitors.</p><button type="button" id="resetworkspace" class="danger-button" onclick="resetWorkspace()">Clear workspace</button>');
  }
  $('content').innerHTML=html;
  form('product','/api/product');form('supplier','/api/supplier');form('movement','/api/movement');
  form('chat','/api/chat',j=>{$('answer').textContent=j.answer;});
  bindSearch('catalogsearch',q=>{search=q;currentPage=1;refresh();});
  bindSearch('forecastsearch',q=>{search=q;currentPage=1;refresh();});
  bindSearch('lowsearch',q=>{lowSearch=q;lowPage=1;loadLow();});
  bindSearch('optionsearch',q=>{optionSearch=q;optionPage=1;loadOptions();});
  if(page==='Forecast & alerts') loadLow();
  if(page==='Stock movements') loadOptions();
  setupUpload();
}
let lowRequest=0, optionRequest=0;
async function loadLow() {
  const ticket=generation, request=++lowRequest, target=$('lowresults');
  if(!target)return;
  target.textContent='Loading alerts…';
  try {
    const d=await api(endpoint('low',lowPage,lowSearch));
    if(ticket!==generation || request!==lowRequest || !target.isConnected)return;
    lowPage=d.page;
    target.innerHTML=pager(d,'moveLow')+table(['Code','Product','Stock','Threshold'],d.products.map(x=>[esc(x.code),esc(x.name),number(x.qty),number(x.threshold)]))+pager(d,'moveLow');
  }catch(e){if(ticket===generation&&request===lowRequest)target.textContent=e.message;}
}
function moveLow(p){lowPage=p;loadLow();}
async function loadOptions() {
  const ticket=generation, request=++optionRequest, f=$('movement');
  if(!f)return;
  const select=f.elements.product, button=f.querySelector('button'), target=$('option-status');
  select.disabled=true;button.disabled=true;target.textContent='Loading products…';
  try {
    const d=await api(endpoint('product_options',optionPage,optionSearch));
    if(ticket!==generation||request!==optionRequest||!f.isConnected)return;
    optionPage=d.page;
    select.innerHTML='<option value="">Select a product</option>'+productOpts(d.products);
    select.disabled=!d.products.length;button.disabled=!d.products.length;
    target.innerHTML=(d.total?'Choose a product from this batch, or search for another.':'No active products match this search.')+pager(d,'moveOptions');
  }catch(e){if(ticket===generation&&request===optionRequest)target.textContent=e.message;}
}
function moveOptions(p){optionPage=p;loadOptions();}
function editProduct(id) {
  const x=D.products.find(x=>x.id===id), f=$('product');
  if(!x||!f)return;
  Object.entries(x).forEach(([k,v])=>{const el=f.elements.namedItem(k);if(el)el.value=v??'';});
  f.scrollIntoView({behavior:'smooth',block:'center'});f.elements.code.focus({preventScroll:true});
}
function editSupplier(id) {
  const x=D.suppliers.find(x=>x.id===id), f=$('supplier');
  if(!x||!f)return;
  Object.entries(x).forEach(([k,v])=>{const el=f.elements.namedItem(k);if(el)el.value=v??'';});
  f.elements.name.focus();
}
async function toggle(id) {
  try {await api('/api/deactivate',{id});await refresh();}
  catch(e){$('notice').textContent=e.message;}
}

async function resetWorkspace(){
 const b=$('resetworkspace');
 if(!b||b.disabled||!confirm('Clear all products, suppliers and stock transactions in your workspace? This cannot be undone.'))return;
 b.disabled=true;
 try{await api('/api/reset',{confirm:true});go('Overview');notify('Workspace cleared. Ready for a new CSV.',true);}
 catch(e){notify(e.message,false);}
 finally{b.disabled=false;}
}
function setupUpload(){const f=$('import');if(!f)return;const file=$('csvfile'),zone=$('dropzone'),state=$('uploadstate'),progress=$('uploadprogress'),btn=$('uploadbtn');let busy=false;function selected(){const x=file.files[0];$('filename').textContent=x?`${x.name} · ${formatSize(x.size)}`:'Drop your CSV here';state.textContent='';}file.onchange=selected;zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag')};zone.ondragleave=()=>zone.classList.remove('drag');zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');if(!busy&&e.dataTransfer.files.length){file.files=e.dataTransfer.files;selected()}};f.onsubmit=e=>{e.preventDefault();if(busy)return;const x=file.files[0];if(!x||!x.name.toLowerCase().endsWith('.csv')){state.textContent='Choose a valid CSV file.';return}const mode=$('import-mode').value;
 if(mode==='replace'&&!confirm('Replace previous products and their stock transaction history with this CSV? Export your reports first if needed.'))return;
 const reset=$('resetworkspace'), modeSelect=$('import-mode');
 busy=true;btn.disabled=true;file.disabled=true;modeSelect.disabled=true;if(reset)reset.disabled=true;progress.hidden=false;progress.value=0;state.textContent='Uploading…';const fd=new FormData();fd.append('file',x);fd.append('mode',mode);const req=new XMLHttpRequest();req.open('POST','/api/import');req.upload.onprogress=e=>{if(e.lengthComputable){progress.value=100*e.loaded/e.total;state.textContent=`Uploading ${Math.round(progress.value)}%`}};req.upload.onload=()=>{progress.removeAttribute('value');state.textContent='Validating and saving products…'};function finish(msg,ok){busy=false;btn.disabled=false;file.disabled=false;modeSelect.disabled=false;if(reset)reset.disabled=false;progress.value=ok?100:0;state.textContent=msg;notify(msg,ok)}req.onload=()=>{let j;try{j=JSON.parse(req.responseText)}catch{j={error:'Server returned an unexpected response'}}if(req.status>=200&&req.status<300){finish(`${mode==="replace"?"Replaced inventory with":"Imported"} ${j.count} product rows successfully.`,true);file.value='';if(f.isConnected)$('filename').textContent='Drop your CSV here';if(views[page])refresh()}else finish(j.error||'Upload failed',false)};req.onerror=()=>finish('Connection lost. Check the server and retry.',false);req.send(fd)}}
function notify(msg,ok){const t=document.createElement('div');t.className='floating-result '+(ok?'good':'bad');t.setAttribute('role','status');t.textContent=msg;document.body.append(t);setTimeout(()=>t.remove(),6500)}

function formatSize(n){const units=["B","KB","MB","GB","TB"];let i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return `${n.toFixed(i?1:0)} ${units[i]}`}


setTimeout(()=>{const w=$('welcome');if(w)w.classList.add('visible')},350);
setTimeout(()=>{const w=$('welcome');if(w)w.classList.remove('visible')},8500);
refresh();
