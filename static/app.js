const $ = id => document.getElementById(id);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numberFormatter=new Intl.NumberFormat('en-IN'), moneyFormatter=new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
const number = x => numberFormatter.format(Number(x || 0));
const money = x => '₹' + moneyFormatter.format(Number(x || 0));
const pages = ['Overview','Products','Suppliers','Stock movements','Forecast & alerts','Sales analytics','AI assistant','Import & reports'];
const icons = ['◫','▦','♧','⇄','⌁','▥','✦','⇩'];
const views = {'Overview':'overview','Products':'products','Suppliers':'suppliers','Stock movements':'movements','Forecast & alerts':'forecasts','Sales analytics':'analytics'};
let page = 'Overview', D = {}, currentPage = 1, search = '', generation = 0;
let lowPage = 1, lowSearch = '', optionPage = 1, optionSearch = '';
let pendingController,optionController,lowController;
let movementDraft={product:'',kind:'purchase',day:'',supplier:''}, movementBusy=false, searchTimer;
function focusRecentSale(){
 const x=D.recent_stock;if(!x)return;
 page='Stock movements';currentPage=1;search='';optionPage=1;optionSearch=x.code;
 movementDraft={product:String(x.id),kind:'sale',day:localDate(),supplier:''};
 refresh();
}
// In-memory only: private inventory never enters browser persistent storage.
const dashboardCache=new Map(), CACHE_MAX=40, CACHE_MS=30000;
let cacheEpoch=0;
const workspaceChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('inventra-inventory-v2'):null;
function clearDashboardCache(broadcast=true){
  cacheEpoch++; dashboardCache.clear();
  if(broadcast) workspaceChannel?.postMessage('changed');
}
if(workspaceChannel) workspaceChannel.onmessage=()=>clearDashboardCache(false);
function cachedData(url){
 const entry=dashboardCache.get(url);
 if(!entry)return null;
 if(performance.now()-entry.at>CACHE_MS){dashboardCache.delete(url);return null;}
 dashboardCache.delete(url);dashboardCache.set(url,entry);
 return entry.data;
}
async function dashboardData(url,signal){
 const hit=cachedData(url);
 if(hit)return hit;
 const version=cacheEpoch, data=await api(url,undefined,signal);
 if(version!==cacheEpoch&&!signal?.aborted)return await api(url,undefined,signal);
 if(version===cacheEpoch){
  dashboardCache.set(url,{at:performance.now(),data});
  if(dashboardCache.size>CACHE_MAX)dashboardCache.delete(dashboardCache.keys().next().value);
 }
 return data;
}
const inventoryWrites=new Set(['/api/product','/api/deactivate','/api/supplier','/api/movement','/api/reset','/api/import']);

function table(headers, rs) {
  return `<div class="scroll"><table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${headers.length}">No records yet</td></tr>`}</tbody></table></div>`;
}
const panel = (t,b) => `<div class="panel"><h3>${t}</h3>${b}</div>`;
const input = (n,p,t='text',v='') => `<input name="${n}" placeholder="${p}" aria-label="${p}" type="${t}" value="${esc(v)}" required ${t==='number'?'min="0" step="any"':''}>`;
const opts = a => (a||[]).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
const productOpts = a => a.map(x=>`<option value="${x.id}" data-stock="${Number(x.qty)}" data-price="${Number(x.price)}">${esc(x.code)} · ${esc(x.name)} (stock: ${number(x.qty)})</option>`).join('');
const localDate = () => {const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
function endpoint(view,p=1,q='') {
  return '/api/data?' + new URLSearchParams({view,page:p,q});
}
async function api(url,body,signal) {
 for(let attempt=0;;attempt++){
  let r;
  try{r=await fetch(url,{...(body===undefined?{}:{method:'POST',...(body instanceof FormData?{body}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}),signal,cache:'no-store'});}
  catch(e){if(e.name==='AbortError')throw e;if(body===undefined&&attempt<2){await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));continue;}throw Error('Connection to Flask failed. Check that the server is running and try again.');}
  if(body===undefined&&[502,503,504].includes(r.status)&&attempt<2){await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));continue;}
  let j;
  try{j=await r.json();}catch{throw Error('Unexpected server response. Check the Flask terminal.');}
  if(!r.ok)throw Error(j.error||'Request failed (HTTP '+r.status+').');
  if(body!==undefined&&inventoryWrites.has(url))clearDashboardCache();
  return j;
 }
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
  pendingController?.abort();optionController?.abort();lowController?.abort();clearTimeout(searchTimer);
  pendingController=new AbortController();
  const controller=pendingController;
  if(!keepNotice) $('notice').textContent='';
  nav();
  if(!views[page]) { status('● Your workspace'); D={}; render(); return; }
  const url=endpoint(views[page],currentPage,page==='Stock movements'?optionSearch:search);
  const hit=cachedData(url);
  if(hit){D=hit;currentPage=hit.page||1;render();status('● Your workspace');return;}
  loading(); status('● Loading data…');
  const timeout=setTimeout(()=>controller.abort(),12000);
  try {
    const data=await dashboardData(url,controller.signal);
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
function chooseHistoryProduct(id){
 const m=D.movements?.find(x=>x.id===id);if(!m||!m.active)return;
 clearTimeout(searchTimer);optionSearch=m.code;optionPage=1;
 const f=$('movement');if(!f)return;
 $('optionsearch').elements.query.value=m.code;f.elements.kind.value='sale';
 movementDraft={product:String(m.product),kind:'sale',day:f.elements.day.value,supplier:f.elements.supplier.value};
 loadOptions({products:[{id:m.product,code:m.code,name:m.name,qty:m.available,price:m.catalog_price}],total:1,page:1,page_size:100,search_mode:'code'});
 f.elements.qty.focus();
}
function go(p) {
  if(!pages.includes(p)) return;
  if(page==='AI assistant'&&p!=='AI assistant')stopVoice(true);
  clearTimeout(searchTimer); movementDraft={product:'',kind:'purchase',day:'',supplier:''};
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
    html=hero()+`<div class="cards">${[['Active products',number(s.active_products)],['Stock units',number(s.stock_units)],['Catalog inventory value',money(s.inventory_value)],['Low stock',number(s.low_stock)],['Sales revenue',money(s.sales_revenue)]].map(([n,v])=>`<div class="metric"><span class="metric-label">${n}</span><strong>${v}</strong></div>`).join('')}</div>`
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
    html=panel('Record transaction',searchBox('optionsearch',optionSearch,'Find active product by code or name')+`<div id="option-status" class="inline-message" role="status">Loading products…</div><form id="movement"><select name="product" aria-label="Product" required disabled><option value="">Select a product</option></select><select name="kind" aria-label="Transaction type"><option value="purchase">Stock in / purchase</option><option value="sale">Sale</option><option value="adjustment">Other stock out</option></select>${input('qty','Quantity','number')}<input name="unit_price" type="number" min="0" step="0.01" placeholder="Unit price (optional)" aria-label="Actual transaction unit price">${input('day','Date','date',localDate())}<select name="supplier" aria-label="Supplier"><option value="">Default supplier</option>${opts(D.suppliers)}</select><button type="submit" disabled>Record</button></form><div id="stock-guidance" class="stock-guidance" role="status">Select a product to see available stock.</div>`)
      +panel('Transaction history',pager(D)+table(['Date','Product','Type','Units','Unit price','Current stock','Action'],D.movements.map(x=>[esc(x.day),esc(x.name),esc(x.kind),number(x.qty),money(x.price),number(x.available),x.active?`<button type="button" class="secondary" onclick="chooseHistoryProduct(${Number(x.id)})">Sell this product</button>`:'Inactive']))+pager(D));
  }
  if(page==='Forecast & alerts') {
    html=panel('7-day demand forecast',`<p>30-day moving average baseline. Window: ${esc(D.forecast_from)} to ${esc(D.forecast_to)}. Zero-sales days are included; limited history reduces reliability.</p>`+searchBox('forecastsearch',search)+pager(D)+table(['Code','Product','Predicted units','Suggested reorder','Sales days','Anomaly'],D.forecasts.map(x=>[esc(x.code),esc(x.name),x.demand,number(x.reorder),number(x.observed_days),x.anomaly?'Unusual sales today':'—']))+pager(D))
      +panel('Low-stock alerts',searchBox('lowsearch',lowSearch)+'<div id="lowresults" role="status">Loading alerts…</div>');
  }
  if(page==='Sales analytics') {
    const a=D.days||[],m=D.metrics||{},p=D.purchases||{}, max=Math.max(1,...a.map(x=>x.revenue));
    html=`<div class="cards">${[['Sales revenue',money(m.revenue)],['Units sold',number(m.units)],['Sales transactions',number(m.transactions)],['Sales days',number(m.sales_days)]].map(([n,v])=>`<div class="metric"><span class="metric-label">${n}</span><strong>${v}</strong></div>`).join('')}</div>`
    +panel('Stock-in activity',`<div class="cards">${[['Recorded purchases',number(p.transactions)],['Units purchased',number(p.units)],['Purchase stock value',money(p.value)]].map(([n,v])=>`<div class="metric"><span class="metric-label">${n}</span><strong>${v}</strong></div>`).join('')}</div><p>Purchases increase inventory, not sales revenue.</p>${D.recent_stock?`<p>Available to sell: <strong>${esc(D.recent_stock.name)}</strong> · ${number(D.recent_stock.qty)} units</p><button onclick="focusRecentSale()">Record sale for this product →</button>`:''}`)
    +(!m.transactions?panel('No recorded sales yet',`<div class="analytics-empty"><p>${D.active_products?'Your product catalog is ready. If you imported current stock, you can sell it directly. Otherwise record stock in first. Product imports do not create historical sales.':'Import your product CSV or add a product first, then record a purchase and sale.'}</p><button onclick="go('Stock movements')">Record stock or sale →</button> <button class="secondary" onclick="go('Import & reports')">Import CSV</button></div>`):'')
    +panel('Best-selling products · top 20',sellers(D.sellers))
    +panel('Daily sales revenue · latest 100 sales days',a.map(x=>`<p>${esc(x.day)} · ${money(x.revenue)}</p><div class="bar" style="width:${100*x.revenue/max}%"></div>`).join('')||'<p>Revenue will appear after your first sale.</p>');
  }
  if(page==='AI assistant') {
    html=chatPanel();
  }
  if(page==='Import & reports') {
    html=panel('Import product CSV',`<p>Required columns: code/SKU, name, price. Optional: qty (current stock), category, threshold, supplier ID, active. Stock quantities are imported exactly when supplied; they are not sales.</p><form id="import"><label class="dropzone" id="dropzone"><input id="csvfile" type="file" name="file" accept=".csv,text/csv" required><span class="upload-icon">⇧</span><strong id="filename">Drop your CSV here</strong><span>or browse files · UTF-8 CSV · up to ${formatSize(uploadLimit())} · chunked upload</span><span class="browse">Choose CSV file</span></label><label for="import-mode" class="import-mode-label">Import mode</label><select id="import-mode" name="mode" aria-label="Import mode"><option value="replace">Replace existing product dataset</option><option value="append">Add or update products</option></select><p class="inline-message">Replace removes previous products and stock transactions after a valid import. Add or update retains existing records; if a stock quantity column is provided, it sets the current stock to that value. Existing sales history is retained.</p><button id="uploadbtn">Import CSV File</button><div id="uploadstate" role="status"></div><progress id="uploadprogress" max="100" value="0" hidden></progress></form><a class="btn" href="/static/sample.csv" download>Sample CSV</a>`)
      +panel('Download reports',['stock','low','sales','purchases'].map(k=>`<a class="btn" href="/api/report/${k}">${k} CSV</a> `).join(''))
      +panel('Start fresh','<p>Clear products, stock transactions and suppliers in your current workspace. This does not affect other visitors.</p><button type="button" id="resetworkspace" class="danger-button" onclick="resetWorkspace()">Clear workspace</button>');
  }
  $('content').innerHTML=html;
  form('product','/api/product');form('supplier','/api/supplier');setupMovement();
  if(page==='AI assistant')setupChat();
  bindSearch('catalogsearch',q=>{search=q;currentPage=1;refresh();});
  bindSearch('forecastsearch',q=>{search=q;currentPage=1;refresh();});
  bindSearch('lowsearch',q=>{lowSearch=q;lowPage=1;loadLow();});
  bindSearch('optionsearch',q=>{clearTimeout(searchTimer);movementDraft.product='';optionSearch=q;optionPage=1;loadOptions();});
  const optionInput=$('optionsearch')?.elements.query;
  if(optionInput)optionInput.oninput=()=>{
   clearTimeout(searchTimer);optionRequest++;optionController?.abort();movementDraft.product='';
   const f=$('movement');if(f){f.elements.product.value='';f.elements.product.disabled=true;f.querySelector('button[type=submit]').disabled=true;$('option-status').textContent='Searching…';updateStockGuidance();}
   searchTimer=setTimeout(()=>{if(page==='Stock movements'&&optionInput.isConnected){optionSearch=optionInput.value.trim();optionPage=1;loadOptions();}},150);
  };
  if(page==='Forecast & alerts') loadLow(lowPage===1&&!lowSearch?D.low_initial:null);
  if(page==='Stock movements') loadOptions(optionPage===1?D.product_options:null);
  setupUpload();
}
let lowRequest=0, optionRequest=0;
async function loadLow(initial=null) {
  const ticket=generation, request=++lowRequest, target=$('lowresults');
  if(!target)return;
  lowController?.abort();const controller=new AbortController();lowController=controller;const timer=setTimeout(()=>controller.abort(),8000);
  target.textContent='Loading alerts…';
  try {
    const d=initial||await dashboardData(endpoint('low',lowPage,lowSearch),controller.signal);
    if(ticket!==generation || request!==lowRequest || !target.isConnected)return;
    lowPage=d.page;
    target.innerHTML=pager(d,'moveLow')+table(['Code','Product','Stock','Threshold'],d.products.map(x=>[esc(x.code),esc(x.name),number(x.qty),number(x.threshold)]))+pager(d,'moveLow');
  }catch(e){if(ticket===generation&&request===lowRequest)target.textContent=e.name==='AbortError'?'Alert search timed out. Please retry.':e.message;}finally{clearTimeout(timer);}
}
function moveLow(p){lowPage=p;loadLow();}
function setupMovement(){
 const f=$('movement');if(!f)return;
 const {product,kind,qty,day,supplier}=f.elements;
 kind.value=movementDraft.kind;day.value=movementDraft.day||localDate();supplier.value=movementDraft.supplier;
 qty.min='1';qty.step='1';
 f.oninput=()=>{movementDraft={product:product.value,kind:kind.value,day:day.value,supplier:supplier.value};updateStockGuidance();};
 f.onsubmit=async e=>{
  e.preventDefault();if(movementBusy||f.querySelector('button[type=submit]').disabled)return;
  const ticket=generation;
  movementBusy=true;updateStockGuidance();
  try{
   const r=await api('/api/movement',Object.fromEntries(new FormData(f)));
   movementBusy=false;
   const msg=(r.kind==='purchase'?'Stock added':r.kind==='sale'?'Sale recorded':'Stock out recorded')+' · '+number(r.quantity)+' units · '+r.product.name+' · '+number(r.product.qty)+' available.';
   if(ticket!==generation){notify(msg,true);return;}
   movementDraft={product:String(r.product.id),kind:r.kind==='purchase'?'sale':r.kind,day:day.value,supplier:supplier.value};
   optionSearch=r.product.code;optionPage=1;
   await refresh();
   if(page==='Stock movements')$('notice').textContent=msg+(r.kind==='purchase'?' Same product selected for your next sale.':'');
   if(r.kind==='sale')notify('Sale recorded. Open Sales analytics for updated revenue.',true);
  }catch(e){if(ticket===generation)$('notice').textContent=e.message;}
  finally{movementBusy=false;updateStockGuidance();}
 };
}
function updateStockGuidance(){
 const f=$('movement'),target=$('stock-guidance');if(!f||!target)return;
 const {product,kind,qty}=f.elements;
 const selected=product.selectedOptions[0],stock=Number(selected?.dataset.stock),amount=Number(qty.value),priceInput=f.elements.unit_price;
 const actualPrice=priceInput?.value!==''&&priceInput?.value!=null?Number(priceInput.value):Number(selected?.dataset.price);
 const valid=Boolean(product.value)&&!product.disabled&&Number.isFinite(stock);
 const tooMuch=valid&&kind.value!=='purchase'&&amount>stock;
 f.querySelector('button[type=submit]').disabled=movementBusy||!valid||!Number.isInteger(amount)||amount<=0||!Number.isFinite(actualPrice)||actualPrice<0||tooMuch||(kind.value!=='purchase'&&stock===0);
 target.classList.toggle('stock-warning',valid&&kind.value!=='purchase'&&(stock===0||tooMuch));
 if(!valid){target.textContent='Select a product to see available stock.';return;}
 target.textContent='Available stock: '+number(stock)+' units. ';
 if(kind.value!=='purchase'&&(stock===0||tooMuch)){
  target.append(document.createTextNode('Not enough stock for this sale. '));
  const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Add stock for this product';
  b.onclick=()=>{kind.value='purchase';movementDraft.kind='purchase';updateStockGuidance();qty.focus();};target.append(b);
 }else target.append(document.createTextNode(kind.value==='purchase'?'Purchase increases stock.':'Only successful sales count toward sales revenue.'));
 if(valid&&Number.isFinite(actualPrice)&&Number.isInteger(amount)&&amount>0)target.append(document.createTextNode(' Transaction value: '+money(actualPrice*amount)+'.'));
}
async function loadOptions(initial=null) {
  const ticket=generation, request=++optionRequest, f=$('movement');
  if(!f)return;
  const select=f.elements.product, button=f.querySelector('button'), target=$('option-status');
  optionController?.abort();const controller=new AbortController();optionController=controller;const timer=setTimeout(()=>controller.abort(),8000);
  select.disabled=true;button.disabled=true;target.textContent='Loading products…';updateStockGuidance();
  try {
    const d=initial || await dashboardData(endpoint('product_options',optionPage,optionSearch),controller.signal);
    if(ticket!==generation||request!==optionRequest||!f.isConnected)return;
    optionPage=d.page;
    select.innerHTML='<option value="">Select a product</option>'+productOpts(d.products);
    select.disabled=!d.products.length;button.disabled=true;
    if(d.products.some(x=>String(x.id)===movementDraft.product))select.value=movementDraft.product;
    else if(d.products.length===1&&optionSearch)select.value=String(d.products[0].id);
    movementDraft.product=select.value;
    const price=f.elements.unit_price;
    const setPrice=()=>{if(price){price.value='';const v=Number(select.selectedOptions[0]?.dataset.price);price.placeholder=Number.isFinite(v)?'Default '+money(v):'Unit price (optional)';}};
    setPrice();select.onchange=()=>{movementDraft.product=select.value;setPrice();updateStockGuidance();};
    updateStockGuidance();
    target.innerHTML=d.total?(d.search_mode==='code'?'Matching product code. ':'')+'Choose a product, then enter the quantity. Record stock in before selling.'+pager(d,'moveOptions'):optionSearch?'No products match this search. Try another name or clear the search.':'No active products yet. <button type="button" class="secondary" onclick="go(\'Import & reports\')">Import CSV</button> <button type="button" class="secondary" onclick="go(\'Products\')">Add product</button>';
  }catch(e){if(ticket===generation&&request===optionRequest){target.innerHTML=esc(e.name==='AbortError'?'Product search timed out.':e.message)+' <button type="button" class="secondary" onclick="loadOptions()">Retry products</button>';}}finally{clearTimeout(timer);}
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
 try{await api('/api/reset',{confirm:true});importTask=null;go('Overview');notify('Workspace cleared. Ready for a new CSV.',true);}
 catch(e){notify(e.message,false);}
 finally{b.disabled=false;}
}
const chatState={messages:[],draft:'',loading:false,sending:false,recording:false,transcribing:false,autoSpeak:false,status:'',configured:null,voiceWaiting:false,partial:'',partialModel:''};
let chatHistoryAt=0, chatLoadId=0, voiceRecorder=null, voiceStream=null, voiceTimer=null, voiceCancel=false, browserRecognition=null, voiceTicket=0;
function chatPanel(){
 return `<section class="panel chat-panel">
 <div class="chat-header"><div><h3>Inventra AI assistant</h3><p>Ask questions about your inventory, sales, restocking and more.</p></div><div class="chat-actions"><span id="groq-indicator" class="chat-indicator">Groq</span><label class="voice-toggle"><input type="checkbox" id="auto-speak"> Speak replies</label><button type="button" class="secondary" id="stop-speech" onclick="stopSpeaking()">■ Stop audio</button><button type="button" class="secondary" id="clear-chat" onclick="clearChat()">Clear chat</button></div></div>
 <div class="chat-feed" id="chat-feed" role="log" aria-label="Conversation history" aria-live="polite"></div>
 <div class="chat-suggestions"><button type="button" class="secondary" onclick="sendChat('Summarize my inventory and sales.')">Inventory summary</button><button type="button" class="secondary" onclick="sendChat('Which products need restocking?')">Restocking advice</button><button type="button" class="secondary" onclick="sendChat('Analyze my best-selling products.')">Sales insights</button></div>
 <form id="chat" class="chat-composer"><textarea id="question" name="question" rows="2" maxlength="4000" placeholder="Type a question or use the microphone…" aria-label="Your message" required></textarea><div class="chat-compose-actions"><button id="mic-button" type="button" class="secondary" onclick="toggleVoice()" aria-label="Record voice question"><span aria-hidden="true">🎙</span> Microphone</button><button id="chat-send" type="submit">Send message →</button></div></form>
 <div class="chat-footnote"><span id="chat-status" role="status"></span><span>Microphone recordings are sent to Groq for transcription. Your conversation stays in this browser workspace until a server restart.</span></div>
 </section>`;
}
function drawChat(scroll=true){
 const feed=$('chat-feed');if(!feed)return;
 const s=chatState;
 const nearBottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<70;
 feed.innerHTML=(s.messages.length?s.messages.map((m,i)=>`<article class="chat-message chat-${esc(m.role)}"><div class="chat-meta"><strong>${m.role==='user'?'You':m.role==='assistant'?'Inventra AI':'Connection notice'}</strong>${m.model?`<span>${esc(m.model)}</span>`:''}</div><div class="chat-bubble">${esc(m.content)}</div>${m.role==='assistant'?`<button type="button" class="secondary message-speak" onclick="speakMessage(${i})">🔊 Read aloud</button>`:''}</article>`).join(''):'<div class="chat-empty"><span class="chat-emblem">◈</span><h3>How can I help you?</h3><p>Try asking about stock, sales, demand forecasts or business insights.</p></div>')+(s.sending?`<div class="chat-message chat-assistant"><div class="chat-meta"><strong>Inventra AI</strong><span id="stream-model">${esc(s.partialModel)}</span></div><div class="chat-bubble" id="stream-answer">${s.partial?esc(s.partial):'<span class="spinner" aria-hidden="true"></span> Preparing reply…'}</div></div>`:'');
 if(scroll||nearBottom)feed.scrollTop=feed.scrollHeight;
 $('chat-status').textContent=s.status;
 const configured=$('groq-indicator');configured.textContent=s.configured===true?'Groq configured':s.configured===false?'Groq key missing':'Groq';
 configured.classList.toggle('status-error',s.configured===false);
 $('chat-send').disabled=s.loading||s.sending||s.recording||s.transcribing||s.voiceWaiting;
 $('clear-chat').disabled=s.loading||s.sending||s.recording||s.transcribing||s.voiceWaiting;
 $('mic-button').disabled=s.loading||s.sending||s.transcribing||s.voiceWaiting;
 $('mic-button').classList.toggle('recording',s.recording);
 $('mic-button').innerHTML=s.recording?'■ Stop & send':'<span aria-hidden="true">🎙</span> Microphone';
 $('auto-speak').checked=s.autoSpeak;
}
async function loadChatHistory(){
 const ticket=++chatLoadId;
 chatState.loading=true;drawChat(false);
 try{
  const d=await api('/api/chat/history');
  if(ticket!==chatLoadId)return;
  chatState.messages=d.messages||[];chatState.configured=!!d.configured;chatHistoryAt=performance.now();
  chatState.status=d.configured?'':'Configure GROQ_API_KEY in .env or Render and restart.';
 }catch(e){if(ticket===chatLoadId)chatState.status=e.message;}
 finally{if(ticket===chatLoadId){chatState.loading=false;drawChat();}}
}
function setupChat(){
 const f=$('chat');if(!f)return;
 const q=$('question');q.value=chatState.draft;
 q.oninput=()=>{chatState.draft=q.value;};
 q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!chatState.sending)f.requestSubmit();}};
 f.onsubmit=e=>{e.preventDefault();sendChat(q.value);};
 $('auto-speak').onchange=e=>{chatState.autoSpeak=e.target.checked;if(!chatState.autoSpeak)stopSpeaking();};
 if(!chatState.sending&&!chatState.recording&&!chatState.transcribing&&!chatState.loading&&(!chatHistoryAt||performance.now()-chatHistoryAt>CACHE_MS))loadChatHistory();else drawChat();
}
function updateStreamBubble(){
 const bubble=$('stream-answer'),feed=$('chat-feed');
 if(!bubble||!feed)return;
 const nearBottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<90;
 if(chatState.partial)bubble.textContent=chatState.partial;
 $('stream-model').textContent=chatState.partialModel;
 $('chat-status').textContent=chatState.status;
 if(nearBottom)feed.scrollTop=feed.scrollHeight;
}
async function streamChat(question,onEvent){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),38000);
 let reader=null;
 try{
  const response=await fetch('/api/chat/stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question}),signal:controller.signal,cache:'no-store'});
  if(!response.ok){let j;try{j=await response.json()}catch{}throw Error(j?.error||'Chat request failed (HTTP '+response.status+').');}
  let pending='',final;
  function handle(line){
   if(!line.trim())return;
   const event=JSON.parse(line);
   if(event.type==='error')throw Error(event.error||'AI request failed.');
   if(event.type==='done')final=event;
   else onEvent(event);
  }
  if(response.body?.getReader){
   reader=response.body.getReader();const decoder=new TextDecoder();
   for(;;){
    const {done,value}=await reader.read();
    if(done){pending+=decoder.decode();break;}
    pending+=decoder.decode(value,{stream:true});
    let boundary;
    while((boundary=pending.indexOf('\n'))>=0){const line=pending.slice(0,boundary);pending=pending.slice(boundary+1);handle(line);}
   }
  }else pending=await response.text();
  pending.split('\n').forEach(handle);
  if(!final)throw Error('The reply was interrupted. Please retry.');
  return final;
 }catch(e){
  if(e.name==='AbortError')throw Error('Groq did not finish in time. Try again.');
  throw e;
 }finally{
  clearTimeout(timer);
  if(reader){try{await reader.cancel()}catch{}}
 }
}
async function sendChat(question,voice=false){
 question=String(question||'').trim();if(!question||chatState.loading||chatState.sending||chatState.recording||chatState.transcribing||chatState.voiceWaiting)return;
 if(question.length>4000){chatState.status='Use at most 4,000 characters per message.';drawChat();return;}
 chatState.sending=true;chatState.status='Preparing reply…';chatState.draft='';chatState.partial='';chatState.partialModel='';
 if($('question'))$('question').value='';
 chatState.messages.push({role:'user',content:question});drawChat();
 let paintPending=false;
 try{
  const d=await streamChat(question,event=>{
   if(event.type==='status')chatState.status=event.message;
   if(event.type==='delta'){
    chatState.partial+=event.text;chatState.partialModel=event.model||'';chatState.status='Receiving reply…';
   }
   // Update just the active answer, not the whole conversation on every token.
   if(!paintPending){paintPending=true;requestAnimationFrame(()=>{paintPending=false;updateStreamBubble();});}
  });
  chatState.messages.push({role:'assistant',content:d.answer,model:d.model});
  chatState.configured=d.configured;chatState.status='';chatHistoryAt=performance.now();
  if(voice||chatState.autoSpeak)speakText(d.answer);
 }catch(e){
  if(chatState.partial.trim())chatState.messages.push({role:'assistant',content:chatState.partial.trim()+'\n[Response interrupted.]',model:chatState.partialModel});
  chatState.status=e.message;chatState.messages.push({role:'error',content:e.message});chatHistoryAt=0;
 }finally{chatState.sending=false;chatState.partial='';chatState.partialModel='';drawChat();}
}

async function clearChat(){
 if(!confirm('Clear the conversation history for this workspace?'))return;
 try{await api('/api/chat/clear',{});stopSpeaking();chatState.messages=[];chatState.status='History cleared.';drawChat();}
 catch(e){chatState.status=e.message;drawChat();}
}
function stopSpeaking(){if('speechSynthesis' in window)window.speechSynthesis.cancel();}
function speakText(text){
 if(!('speechSynthesis' in window)){chatState.status='Spoken replies are not supported in this browser.';drawChat(false);return;}
 stopSpeaking();
 // Split longer answers into manageable utterances.
 const clean=String(text).replace(/[*#_`]/g,'');
 const parts=clean.match(/[^.!?\n]+[.!?\n]*/g)||[clean];
 let buffer='',chunks=[];
 for(const part of parts){
  if(buffer.length+part.length>220&&buffer){chunks.push(buffer);buffer='';}
  if(part.length>350){for(let i=0;i<part.length;i+=220)chunks.push(part.slice(i,i+220));}else buffer+=part;
 }
 if(buffer)chunks.push(buffer);
 for(const part of chunks){const speech=new SpeechSynthesisUtterance(part);speech.lang=navigator.language||'en-IN';speech.rate=1;window.speechSynthesis.speak(speech);}
}
function speakMessage(i){const m=chatState.messages[i];if(m?.role==='assistant')speakText(m.content);}
function releaseMic(){clearTimeout(voiceTimer);if(voiceStream){voiceStream.getTracks().forEach(t=>t.stop());voiceStream=null;}}
function stopVoice(cancel=false){
 if(cancel){voiceCancel=true;voiceTicket++;}
 if(voiceRecorder&&voiceRecorder.state==='recording')voiceRecorder.stop();
 if(browserRecognition){try{cancel?browserRecognition.abort():browserRecognition.stop();}catch{}}
 if(cancel){releaseMic();chatState.recording=false;chatState.voiceWaiting=false;chatState.transcribing=false;}
}
function browserVoice(){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition){chatState.status='Microphone recording is not supported. Use Chrome or Edge on HTTPS or localhost.';drawChat();return;}
 const recognition=new Recognition();browserRecognition=recognition;let text='',failed=false;
 recognition.lang=navigator.language||'en-IN';recognition.interimResults=false;recognition.continuous=false;
 voiceCancel=false;chatState.recording=true;chatState.status='Listening…';drawChat();
 recognition.onresult=e=>{text=Array.from(e.results).map(r=>r[0].transcript).join(' ');};
 recognition.onerror=e=>{failed=true;chatState.status='Speech recognition failed: '+e.error+'. You can type instead.';};
 recognition.onend=()=>{browserRecognition=null;chatState.recording=false;if(!voiceCancel&&!failed){if(text){chatState.status='';sendChat(text,true);}else chatState.status='No speech detected. Try again.';}drawChat();};
 try{recognition.start()}catch(e){chatState.recording=false;browserRecognition=null;chatState.status='Could not start microphone.';drawChat();}
}
async function toggleVoice(){
 if(chatState.recording){stopVoice();return;}
 if(chatState.loading||chatState.sending||chatState.transcribing||chatState.voiceWaiting)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){browserVoice();return;}
 const ticket=++voiceTicket;
 voiceCancel=false;chatState.voiceWaiting=true;chatState.status='Requesting microphone access…';drawChat();
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(ticket!==voiceTicket||page!=='AI assistant'){stream.getTracks().forEach(t=>t.stop());return;}
  voiceStream=stream;
  const formats=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];
  const format=formats.find(f=>MediaRecorder.isTypeSupported(f));
  const recorder=new MediaRecorder(voiceStream,format?{mimeType:format}:{});
  voiceRecorder=recorder;let chunks=[],recordingError=false;
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onerror=()=>{recordingError=true;releaseMic();chatState.recording=false;chatState.status='Microphone recording failed. Try again.';drawChat();};
  recorder.onstop=async()=>{
   releaseMic();voiceRecorder=null;chatState.recording=false;
   if(voiceCancel||recordingError||ticket!==voiceTicket){drawChat();return;}
   chatState.transcribing=true;chatState.status='Transcribing with Groq Whisper…';drawChat();
   try{
    const mime=recorder.mimeType||format||'audio/webm',ext=mime.includes('mp4')?'mp4':mime.includes('ogg')?'ogg':'webm';
    const blob=new Blob(chunks,{type:mime});
    const fd=new FormData();fd.append('audio',blob,'recording.'+ext);
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
    let d;try{d=await api('/api/chat/transcribe',fd,controller.signal);}finally{clearTimeout(timer);}
    if(ticket!==voiceTicket)return;
    chatState.transcribing=false;chatState.status='';await sendChat(d.text,true);
   }catch(e){if(ticket===voiceTicket)chatState.status=e.message;}
   finally{if(ticket===voiceTicket){chatState.transcribing=false;drawChat();}}
  };
  recorder.start();chatState.voiceWaiting=false;chatState.recording=true;chatState.status='Recording… click Stop & send when finished (maximum 45 seconds).';drawChat();
  voiceTimer=setTimeout(()=>stopVoice(),45000);
 }catch(e){
  releaseMic();if(ticket!==voiceTicket)return;
  chatState.voiceWaiting=false;chatState.recording=false;
  chatState.status='Microphone unavailable. Allow microphone access in your browser, or type your question.';drawChat();
 }
}

let importTask=null;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const uploadLimit=()=>Number(document.body.dataset.maxUploadMb||512)*1024*1024;
function drawUploadTask(){
 const t=importTask,f=$('import');
 if(!t||!f)return;
 const active=t.active, progress=$('uploadprogress');
 $('uploadbtn').disabled=active;$('csvfile').disabled=active;
 $('import-mode').disabled=active;
 if($('resetworkspace'))$('resetworkspace').disabled=active;
 $('filename').textContent=active?t.name+' · '+formatSize(t.size):($('csvfile').files[0]?.name||'Drop your CSV here');
 $('uploadstate').textContent=t.message;
 progress.hidden=false;progress.value=t.percent||0;
}
async function uploadRequest(url,options={},retries=3,timeout=90000){
 for(let i=0;;i++){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  try{
   const r=await fetch(url,{...options,signal:controller.signal,cache:'no-store'});
   let j;
   try{j=await r.json()}catch{j={error:'Unexpected response from the server.'}}
   if(r.ok)return j;
   const err=Error(j.error||'Upload request failed (HTTP '+r.status+').');
   err.retryable=r.status>=500&&r.status!==507||r.status===429;
   throw err;
  }catch(e){
   if(i>=retries||e.retryable===false)throw e;
   if(importTask){importTask.message='Connection interrupted. Retrying…';drawUploadTask();}
   await pause(700*2**i);
  }finally{clearTimeout(timer);}
 }
}
async function uploadLargeCSV(file,mode){
 const t={active:true,name:file.name,size:file.size,percent:0,message:'Preparing CSV upload…',jobId:null,phase:'uploading'};
 importTask=t;drawUploadTask();
 try{
  const start=await uploadRequest('/api/import/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name,size:file.size,mode})},0);
  t.jobId=start.id;
  let offset=0, started=performance.now();
  while(offset<file.size){
   const end=Math.min(file.size,offset+start.chunk_size);
   const chunk=file.slice(offset,end);
   const result=await uploadRequest('/api/import/chunk/'+encodeURIComponent(t.jobId)+'?offset='+offset,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:chunk});
   if(!Number.isInteger(result.received)||result.received<=offset||result.received>file.size)throw Error('Invalid upload progress response.');
   offset=result.received;t.percent=Math.round(offset/file.size*100);
   const rate=offset/Math.max((performance.now()-started)/1000,.1);
   t.message='Uploading '+t.percent+'% · '+formatSize(offset)+' / '+formatSize(file.size)+' · '+formatSize(rate)+'/s';
   drawUploadTask();
  }
  t.phase='processing';t.percent=0;t.message='Upload complete. Waiting for validation…';drawUploadTask();
  let job=await uploadRequest('/api/import/finish/'+encodeURIComponent(t.jobId),{method:'POST'});
  while(job.state==='queued'||job.state==='processing'||job.state==='uploading'){
   t.percent=job.state==='processing'?Math.min(99,Math.round(100*job.processed/job.size)):0;
   t.message=job.state==='queued'?'File uploaded. Waiting for processing…':job.processed>=job.size?'Finalizing inventory totals and search indexes…':`Validating and saving · ${number(job.rows)} rows processed · ${t.percent}%`;
   drawUploadTask();
   await pause(500);
   job=await uploadRequest('/api/import/status/'+encodeURIComponent(t.jobId),{},5,20000);
  }
  if(job.state!=='complete')throw Error(job.error||'CSV processing did not finish.');
  clearDashboardCache();
  t.active=false;t.percent=100;const summary=job.summary;
  t.message=summary?`Processed ${number(summary.rows)} CSV rows · ${number(summary.total_products)} products in workspace · ${number(summary.stock_units)} active stock units. ${summary.stock_rows?'Stock quantities imported.':'No stock quantity column supplied; new products start at zero.'}${summary.ignored_columns.length?' Unsupported columns not imported: '+summary.ignored_columns.join(', ')+'.':''}`:(mode==='replace'?'Replaced inventory with ':'Imported ')+number(job.rows)+' product rows successfully.';
  if($('csvfile'))$('csvfile').value='';
  drawUploadTask();notify(t.message,true);
  if(views[page])refresh();
 }catch(e){
  if(t.jobId&&t.phase==='uploading'){
   try{await uploadRequest('/api/import/cancel/'+encodeURIComponent(t.jobId),{method:'POST'},0,10000)}catch{}
  }
  t.active=false;t.percent=0;t.message=e.name==='AbortError'?'Connection timed out. Try again or check the dashboard.':e.message;
  drawUploadTask();notify(t.message,false);
 }
}
function setupUpload(){
 const f=$('import');if(!f)return;
 const file=$('csvfile'),zone=$('dropzone'),state=$('uploadstate');
 function selected(){const x=file.files[0];if(importTask?.active)return;importTask=null;$('filename').textContent=x?`${x.name} · ${formatSize(x.size)}`:'Drop your CSV here';state.textContent=x&&x.size>uploadLimit()?'File exceeds '+formatSize(uploadLimit())+'.':'';$('uploadprogress').hidden=true;}
 file.onchange=selected;
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag')};
 zone.ondragleave=()=>zone.classList.remove('drag');
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');if(!importTask?.active&&e.dataTransfer.files.length){file.files=e.dataTransfer.files;selected()}};
 f.onsubmit=e=>{
  e.preventDefault();if(importTask?.active)return;
  const x=file.files[0];
  if(!x||!x.name.toLowerCase().endsWith('.csv')||!x.size){state.textContent='Choose a non-empty CSV file.';return}
  if(x.size>uploadLimit()){state.textContent='File exceeds '+formatSize(uploadLimit())+'.';return}
  const mode=$('import-mode').value;
  if(mode==='replace'&&!confirm('Replace previous products and their stock transaction history with this CSV? Export reports first if needed.'))return;
  uploadLargeCSV(x,mode);
 };
 if(importTask)drawUploadTask();
}
function notify(msg,ok){const t=document.createElement('div');t.className='floating-result '+(ok?'good':'bad');t.setAttribute('role','status');t.textContent=msg;document.body.append(t);setTimeout(()=>t.remove(),6500)}

function formatSize(n){const units=["B","KB","MB","GB","TB"];let i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return `${n.toFixed(i?1:0)} ${units[i]}`}


setTimeout(()=>{const w=$('welcome');if(w)w.classList.add('visible')},350);
setTimeout(()=>{const w=$('welcome');if(w)w.classList.remove('visible')},8500);
refresh();
