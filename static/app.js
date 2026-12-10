/*
 * 报价查询系统前端交互。
 * 主要功能入口：switchTab 页面切换；searchQuotes 搜索；copyQuote 复制；
 * loadDatabase 数据库列表；saveQuote 新增/修改；exportDatabase 导出。
 * 修改 COPY_FIELDS_DEFAULT 可调整首次启动的默认复制字段顺序。
 */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const COPY_FIELDS_DEFAULT = ['quote_date','product_code','market_price','discount','purchase_price','lead_time'];
const COPY_FIELDS = [
  ['quote_date','报价日期'],['product_code','货号'],['product_name','名称'],['market_price','原价/市场价'],['purchase_price','采购价格'],
  ['discount','折扣'],['discount_factor','折扣系数'],['lead_time','货期'],['salesperson','报价人'],
  ['recommended_discount','推荐销售折扣'],['recommended_price','推荐销售价格'],['raw_quote','原始报价聊天记录文本']
];
let copySelection = new Set(COPY_FIELDS_DEFAULT); // 只保存在当前页面内存中，不写入本地存储。
let currentQuotes = [];
let currentTab = 'search';
let dbItems = [];

async function api(url, opts={}) {
  const r = await fetch(url, opts);
  if (!r.ok) { let d={}; try { d=await r.json(); } catch {} throw Error(d.detail || '请求失败'); }
  const type=r.headers.get('content-type')||'';
  return type.includes('application/json') ? r.json() : r.blob();
}
function esc(v) { return String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toast(message, error=false) {
  const el=$('#toast'); el.textContent=message; el.className='toast show'+(error?' error':'');
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.className='toast',1800);
}
function switchTab(tab) {
  currentTab=tab;
  $$('.panel').forEach(x=>x.classList.toggle('hidden',x.id!==tab));
  $$('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));
  if(tab==='batches') loadBatches();
  if(tab==='database'){ loadDatabase(); loadSources(); }
}
$$('[data-tab]').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));

function renderCopyFields() {
  $('#copyFields').innerHTML=COPY_FIELDS.map(([key,label])=>`<label class="check"><input type="checkbox" data-copy-field="${key}" ${copySelection.has(key)?'checked':''}> ${label}</label>`).join('');
  $$('[data-copy-field]').forEach(c=>c.addEventListener('change',()=>c.checked?copySelection.add(c.dataset.copyField):copySelection.delete(c.dataset.copyField)));
}
renderCopyFields();

$('#searchBtn').onclick=searchQuotes;
async function searchQuotes() {
  try {
    const d=await api('/api/quotes/search?codes='+encodeURIComponent($('#codes').value));
    currentQuotes=d.map(x=>x.quote).filter(Boolean);
    $('#results').innerHTML=d.map(x=>{
      const q=x.quote;
      if(!q) return `<div class="item">货号 ${esc(x.requested_code)}：暂无报价</div>`;
      const high=Number(q.recommended_discount_factor)>0.9;
      return `<article class="item quote-card"><div class="section-head"><div><h3>${esc(q.product_code)} ${q.product_name?`· ${esc(q.product_name)}`:''}</h3><span class="muted">${q.source_type==='manual'?'手动新增':'Excel 数据'} · ${esc(q.quote_date)}</span></div><div><button onclick="copyQuote(${q.id})">一键复制</button><button class="secondary" onclick="showHistory('${encodeURIComponent(q.product_code)}')">历史报价</button></div></div>
      <div class="quote-grid"><div>原价/市场价<strong>${esc(q.market_price)}</strong></div><div>采购价格<strong>${esc(q.purchase_price)}</strong></div><div>折扣<strong>${esc(q.discount)}</strong></div><div>折扣系数<strong>${esc(q.discount_factor)}</strong></div><div>货期<strong>${esc(q.lead_time)}</strong></div><div>报价人<strong>${esc(q.salesperson)}</strong></div><div class="${high?'highlight':''}">推荐销售折扣<strong>${esc(q.recommended_discount)}</strong></div><div class="${high?'highlight':''}">推荐销售价格<strong>${esc(q.recommended_price)}</strong></div></div>
      ${q.raw_quote?`<details><summary>查看原始报价聊天记录</summary><div class="raw">${esc(q.raw_quote)}</div></details>`:''}</article>`;
    }).join('')||'<p class="muted">请输入货号后查询。</p>';
  } catch(e){ toast(e.message,true); }
}
window.copyQuote=async function(id) {
  const q=currentQuotes.find(x=>x.id===id); if(!q)return;
  const labels={product_code:'货号',product_name:'名称',market_price:'原价/市场价',purchase_price:'采购价格',discount:'折扣',discount_factor:'折扣系数',lead_time:'货期',salesperson:'报价人',quote_date:'报价日期',recommended_discount:'推荐销售折扣',recommended_price:'推荐销售价格',raw_quote:'原始报价聊天记录'};
  const lines=COPY_FIELDS.filter(([key])=>copySelection.has(key)).map(([key])=>{
    let v=q[key]??''; if(key==='quote_date')v=String(v).replaceAll('-','/');
    return v!==''?`${labels[key]}：${v}`:'';
  }).filter(Boolean);
  if(!lines.length){toast('请至少选择一个复制字段',true);return;}
  const text=lines.join('\n\n');
  try { await navigator.clipboard.writeText(text); toast('复制成功'); }
  catch(e){ try { const t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();toast('复制成功'); } catch { toast('复制失败',true); } }
};
window.showHistory=async function(code){
  try {const d=await api('/api/quotes/history/'+code);const html=d.map(q=>`${esc(q.quote_date)}　${esc(q.product_code)}　原价 ${esc(q.market_price)}　采购 ${esc(q.purchase_price)}　${esc(q.discount)}　${esc(q.lead_time)}`).join('\n\n');
    const w=window.open('','_blank','width=800,height=600');w.document.write(`<pre style="white-space:pre-wrap;font:14px sans-serif;padding:20px">${html||'暂无历史报价'}</pre>`);
  }catch(e){toast(e.message,true)}
};

$('#uploadBtn').onclick=async()=>{
  const f=$('#excel').files[0];if(!f){toast('请先选择 Excel 文件',true);return;}
  const fd=new FormData();fd.append('file',f);
  try{const d=await api('/api/batches',{method:'POST',body:fd});$('#uploadMsg').textContent=d.duplicate?'检测到相同文件，未重复导入':`上传成功，新增 ${d.inserted} 条报价记录`;$('#excel').value='';loadBatches();}
  catch(e){toast(e.message,true)}
};
async function loadBatches(){
  try{const d=await api('/api/batches');$('#batchesList').innerHTML=d.map(b=>`<div class="item"><b>#${b.id} ${esc(b.filename)}</b><p class="muted">上传：${esc(b.uploaded_at)}｜当前报价：${b.actual_count} 条</p><button class="secondary" onclick="viewBatch(${b.id})">查看数据</button><button class="danger" onclick="hideBatch(${b.id})">删除上传记录（仅隐藏）</button><div id="batch-${b.id}"></div></div>`).join('')||'<p class="muted">暂无可见上传记录</p>';}
  catch(e){toast(e.message,true)}
}
window.hideBatch=async id=>{if(!confirm('仅隐藏这条上传记录，不会删除其报价数据。是否继续？'))return;try{await api('/api/batches/'+id,{method:'DELETE'});loadBatches();toast('上传记录已隐藏')}catch(e){toast(e.message,true)}};
window.viewBatch=async id=>{try{const d=await api('/api/batches/'+id+'/quotes');$('#batch-'+id).innerHTML=`<p class="muted">共 ${d.length} 条报价</p>`+d.slice(0,30).map(q=>`<p class="muted">${esc(q.product_code)}｜${esc(q.quote_date)}｜${esc(q.market_price)}｜${esc(q.raw_quote).slice(0,100)}</p>`).join('')}catch(e){toast(e.message,true)}};

$('#dbSearchBtn').onclick=loadDatabase;
$('#newQuoteBtn').onclick=()=>showQuoteForm();
$('#backupBtn').onclick=async()=>{try{await api('/api/database/backup',{method:'POST'});loadBackups();toast('数据库备份成功')}catch(e){toast('备份失败：'+e.message,true)}};
$('#selectAll').onchange=e=>$$('[data-row-id]').forEach(c=>c.checked=e.target.checked);
async function loadDatabase(){
  try{
    const q=$('#dbSearch').value,source=$('#sourceFilter').value;
    const d=await api('/api/database/quotes?q='+encodeURIComponent(q)+'&source='+encodeURIComponent(source)+'&limit=10000');dbItems=d.items;
    $('#dbRows').innerHTML=dbItems.map(r=>`<tr><td><input type="checkbox" data-row-id="${r.id}"></td><td>${r.id}</td><td>${esc(r.product_code)}</td><td>${esc(r.product_name)}</td><td>${esc(r.market_price)}</td><td>${esc(r.purchase_price)}</td><td>${esc(r.discount)}</td><td>${esc(r.discount_factor)}</td><td class="${Number(r.recommended_discount_factor)>0.9?'highlight':''}">${esc(r.recommended_discount)}</td><td class="${Number(r.recommended_discount_factor)>0.9?'highlight':''}">${esc(r.recommended_price)}</td><td>${esc(r.lead_time)}</td><td>${esc(r.quote_date)}</td><td>${r.source_type==='manual'?'手动':'Excel'}</td><td><button class="small secondary" onclick="editQuote(${r.id})">修改</button><button class="small danger" onclick="deleteQuote(${r.id})">删除</button></td></tr>`).join('')||'<tr><td colspan="14">暂无数据</td></tr>';
    $('#dbInfo').textContent=`当前显示 ${d.shown} 条记录；数据库总记录 ${d.total} 条。`;
  }catch(e){toast(e.message,true)}
}
function showQuoteForm(row={}){
  const isEdit=!!row.id;
  const fields=[['product_code','货号'],['product_name','名称'],['market_price','原价/市场价'],['purchase_price','采购价格'],['discount','折扣（如52折）'],['discount_factor','折扣系数（如0.52）'],['lead_time','货期'],['salesperson','报价人'],['quote_date','报价日期'],['quote_time','报价时间'],['raw_quote','原始报价聊天记录文本']];
  $('#editForm').classList.remove('hidden');
  $('#editForm').innerHTML=`<div class="section-head"><h3>${isEdit?'修改报价数据':'新增报价数据'}</h3><button class="secondary" onclick="closeQuoteForm()">关闭</button></div><div class="form-grid">${fields.map(([k,l])=>`<label>${l}${k==='raw_quote'?`<textarea name="${k}">${esc(row[k]||'')}</textarea>`:`<input name="${k}" value="${esc(row[k]||'')}">`}</label>`).join('')}</div><p class="muted">采购价格或折扣系数缺失时，系统按规则补算；两者均有值时保留原始值，不自动覆盖。</p><button id="saveQuoteBtn">保存</button>`;
  $('#saveQuoteBtn').onclick=async()=>{
    const data={};fields.forEach(([k])=>data[k]=$(`#editForm [name="${k}"]`).value);
    data.discount_factor=data.discount_factor===''?null:Number(data.discount_factor);
    data.source_type=isEdit?(row.source_type||'manual'):'manual';data.batch_id=isEdit?row.batch_id:null;
    try{await api(isEdit?`/api/database/quotes/${row.id}`:'/api/database/quotes',{method:isEdit?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});closeQuoteForm();loadDatabase();toast('保存成功')}catch(e){toast(e.message,true)}
  };
}
window.closeQuoteForm=()=>{$('#editForm').classList.add('hidden');$('#editForm').innerHTML=''};
window.editQuote=id=>{const row=dbItems.find(x=>x.id===id);if(row)showQuoteForm(row)};
window.deleteQuote=async id=>{if(!confirm('确定删除这条报价记录？删除前会自动备份数据库。'))return;try{await api('/api/database/quotes/'+id,{method:'DELETE'});loadDatabase();toast('记录已删除')}catch(e){toast(e.message,true)}};

async function loadSources(){
  try{const d=await api('/api/batches/all-sources');
    $('#sourceList').innerHTML=d.map(b=>`<div class="source-row"><div><b>#${b.id} ${esc(b.filename)}</b><div class="muted">${b.upload_visible?'上传记录可见':'上传记录已隐藏'}｜报价 ${b.actual_count} 条 ${b.data_purged_at?'｜数据已清空':''}</div></div><div>${b.upload_visible?'':`<button class="small secondary" onclick="restoreBatch(${b.id})">恢复上传记录</button>`}<button class="small danger" onclick="purgeBatch(${b.id},${b.actual_count})">永久删除该批次报价</button></div></div>`).join('')||'<p class="muted">暂无 Excel 来源</p>';
    $('#exportBatch').innerHTML=d.map(b=>`<option value="${b.id}">#${b.id} ${esc(b.filename)}（${b.actual_count}条）</option>`).join('');loadBackups();
  }catch(e){toast(e.message,true)}
}
window.restoreBatch=async id=>{try{await api(`/api/batches/${id}/restore`,{method:'POST'});loadSources();loadBatches();toast('已恢复上传记录')}catch(e){toast(e.message,true)}};
window.purgeBatch=async(id,count)=>{if(!confirm(`即将永久删除该批次的 ${count} 条报价数据。系统会先自动备份，来源记录保留。确认继续？`))return;try{const d=await api(`/api/batches/${id}/data`,{method:'DELETE'});loadSources();loadDatabase();toast(`已删除 ${d.deleted_quotes} 条报价`)}catch(e){toast('删除失败：'+e.message,true)}};
$('#exportScope').onchange=()=>$('#exportBatch').classList.toggle('hidden',$('#exportScope').value!=='batch');
$('#exportBtn').onclick=async()=>{
  const scope=$('#exportScope').value;let url='/api/database/export?scope='+scope;
  if(scope==='filtered')url+='&q='+encodeURIComponent($('#dbSearch').value)+'&source='+encodeURIComponent($('#sourceFilter').value);
  if(scope==='batch')url+='&batch_id='+$('#exportBatch').value;
  if(scope==='selected'){const ids=$$('[data-row-id]:checked').map(x=>x.dataset.rowId);if(!ids.length){toast('请先勾选要导出的数据',true);return;}url+='&ids='+ids.join(',');}
  try{const blob=await api(url);const a=document.createElement('a');const u=URL.createObjectURL(blob);a.href=u;a.download='报价数据库导出.xlsx';a.click();URL.revokeObjectURL(u);toast('Excel 导出成功')}catch(e){toast('导出失败：'+e.message,true)}
};
loadBatches();

async function loadBackups(){
  try{const d=await api('/api/database/backups');$('#backupList').innerHTML=d.map(b=>`<div class="source-row"><div><b>${esc(b.name)}</b><div class="muted">${esc(b.modified_at)}｜${(b.size/1024/1024).toFixed(2)} MB</div></div><button class="small danger" onclick="restoreBackup('${encodeURIComponent(b.name)}')">恢复此备份</button></div>`).join('')||'<p class="muted">暂无备份文件</p>';}catch(e){toast(e.message,true)}
}
window.restoreBackup=async encoded=>{const name=decodeURIComponent(encoded);if(!confirm(`确认恢复备份「${name}」？当前数据库会先自动备份，然后被该备份内容替换。`))return;try{await api('/api/database/restore/'+encodeURIComponent(name),{method:'POST'});await loadDatabase();await loadSources();toast('数据库恢复成功')}catch(e){toast('恢复失败：'+e.message,true)}};
