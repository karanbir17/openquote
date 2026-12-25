(function(){
  'use strict';
  const C=window.QuoteCore, $=id=>document.getElementById(id), KEY='openquote-draft-v1';
  const fields=['business','customer','number','date','currency','tax','notes'];
  const blankRow=()=>({name:'',unit:'',qty:'1',rate:''});
  const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  const base=()=>({kind:'bill',business:'',customer:'',number:'B-001',date:today(),currency:'INR',tax:'0',notes:'',items:[blankRow()]});
  let state=base();
  const safe=(s,n)=>typeof s==='string'?s.slice(0,n):typeof s==='number'?String(s).slice(0,n):'';
  function normalize(x){
    if(!x||typeof x!=='object'||!Array.isArray(x.items)||x.items.length<1||x.items.length>100)throw Error('Invalid draft format.');
    const q=base();q.kind=x.kind==='quote'?'quote':'bill';
    for(const k of fields)q[k]=safe(x[k],k==='notes'?400:k==='business'||k==='customer'?70:30);
    q.currency=C.currencies.includes(q.currency)?q.currency:'INR';q.date=/^\d{4}-\d{2}-\d{2}$/.test(q.date)?q.date:today();
    q.items=x.items.map(r=>({name:safe(r?.name,90),unit:safe(r?.unit,30),qty:safe(r?.qty,12),rate:safe(r?.rate,15)}));
    return q;
  }
  function note(m){$('status').textContent=m}
  function getStored(){try{const raw=localStorage.getItem(KEY);if(raw){state=normalize(JSON.parse(raw));$('remember').checked=true;}}catch{note('Saved draft could not be read.');}}
  function persist(){try{if($('remember').checked)localStorage.setItem(KEY,JSON.stringify(state));else localStorage.removeItem(KEY);}catch{note('Device storage unavailable. Use JSON backup.');}}
  function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
  function editField(label, key, i, placeholder, mode='text'){
    const l=node('label','',label),input=node('input');input.type='text';input.placeholder=placeholder;input.inputMode=mode;input.value=state.items[i][key];input.maxLength=key==='name'?90:key==='unit'?30:key==='qty'?12:15;
    input.addEventListener('input',()=>{state.items[i][key]=input.value;updateLine(i);refresh()});l.append(input);return l;
  }
  function renderItems(){
    $('items').replaceChildren();
    state.items.forEach((r,i)=>{
      const card=node('div','item');card.dataset.index=i;
      const n=node('div','item-name');n.append(editField('Item '+(i+1),'name',i,'Product / service'));
      const remove=node('button','remove','Remove');remove.type='button';remove.setAttribute('aria-label','Remove item '+(i+1));remove.addEventListener('click',()=>{state.items.splice(i,1);if(!state.items.length)state.items.push(blankRow());renderItems();refresh()});n.append(remove);
      const v=node('div','item-values');v.append(editField('Quantity','qty',i,'1','decimal'),editField('Unit / pack','unit',i,'Optional'),editField('Rate','rate',i,'0.00','decimal'));
      const total=node('div','line-total');total.id='line-'+i;card.append(n,v,total);$('items').append(card);updateLine(i);
    });
  }
  function updateLine(i){let v=C.rowAmount(state.items[i]),e=$('line-'+i);if(e){e.textContent=v===null?'Enter valid quantity and rate':C.amount(v,state.currency);e.classList.toggle('invalid',v===null)}}
  function getDoc(){const items=state.items.filter(r=>r.name.trim()||r.rate.trim()||r.unit.trim()||r.qty!=='1');const t=C.totals(items,state.tax);return {items,t,valid:items.length>0&&items.every(r=>r.name.trim())&&t.valid}}
  function renderPaper(){
    const p=$('paper');p.replaceChildren();const {items,t}=getDoc(),label=state.kind==='quote'?'Quotation':'Simple bill';
    const h=node('div','paper-header');h.append(node('h3','',state.business.trim()||'Your business'),node('p','',label));
    const info=node('div','doc-info');const customer=node('div');customer.append(node('small','','Prepared for'),node('strong','',state.customer.trim()||'Customer'));const meta=node('div');meta.append(node('small','','Document / date'),node('strong','',state.number||'—'),node('div','',state.date||'—'));info.append(customer,meta);
    const tab=node('table','doc-table'),thead=node('thead'),hr=node('tr');['Item','Qty','Rate','Amount'].forEach(x=>hr.append(node('th','',x)));thead.append(hr);tab.append(thead);const body=node('tbody');
    (items.length?items:[{name:'Add your first item',unit:'',qty:'—',rate:''}]).forEach((r,i)=>{let tr=node('tr'),n=node('td','',r.name||'Untitled');if(r.unit)n.append(node('small','',r.unit));const rate=C.parseFixed(r.rate,2,100000000);tr.append(n,node('td','',r.qty||'—'),node('td','',rate===null?'—':C.amount(rate,state.currency)),node('td','',t.amounts?.[i]==null?'—':C.amount(t.amounts[i],state.currency)));body.append(tr)});tab.append(body);
    const sums=node('div','totals');const m=v=>v==null?'—':C.amount(v,state.currency);for(const [label,value,cls] of [['Subtotal',m(t.subtotal),''],['Tax'+(state.tax&&state.tax!=='0'?' ('+state.tax+'%)':''),m(t.tax),''],['Total',m(t.total),'grand']]){const line=node('div',cls);line.append(node('span','',label),node('strong','',value));sums.append(line)}
    p.append(h,info,tab,sums);if(state.notes.trim())p.append(node('div','doc-notes',state.notes));
  }
  function refresh(){renderPaper();persist()}
  function loadForm(){for(const k of fields)$(k).value=state[k];for(const k of ['bill','quote']){$(k).classList.toggle('selected',state.kind===k);$(k).setAttribute('aria-pressed',String(state.kind===k))}renderItems();refresh()}
  function validDoc(){const d=getDoc();if(!d.valid){note('Add at least one named item, valid quantities/rates and tax (0–100%).');return null}return d}
  function filename(){return ('openquote-'+(state.number||state.kind)).replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,70)}
  function download(blob,name){const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
  function wrap(ctx,text,width){const lines=[];let line='';for(const word of String(text).replace(/\n/g,' \n ').split(' ')){if(word==='\n'){lines.push(line);line='';continue}let next=line?line+' '+word:word;if(ctx.measureText(next).width>width&&line){lines.push(line);line=''}let left=word;while(ctx.measureText(left).width>width){let n=1;while(n<left.length&&ctx.measureText(left.slice(0,n+1)).width<=width)n++;if(line){lines.push(line);line=''}lines.push(left.slice(0,n));left=left.slice(n)}line=line?line+' '+left:left;}if(line||!lines.length)lines.push(line);return lines}
  function drawPhoto(items,start,totalPages,page,d){
    const canvas=node('canvas');canvas.width=1500;canvas.height=2120;const c=canvas.getContext('2d');const ink='#142e28',muted='#526961',accent='#e8efeb';c.fillStyle='#fff';c.fillRect(0,0,1500,2120);const f=(size,weight=400,color=ink)=>{c.font=weight+' '+size+'px Arial, sans-serif';c.fillStyle=color;c.textBaseline='top';c.textAlign='left'};const txt=(s,x,y,align='left')=>{c.textAlign=align;c.fillText(String(s),x,y);c.textAlign='left'};const lines=(s,x,y,w,step)=>{for(const l of wrap(c,s,w)){txt(l,x,y);y+=step}return y};const m=v=>C.amount(v,state.currency);
    c.fillStyle=ink;c.fillRect(0,0,1500,25);f(32,700,muted);txt(state.kind==='quote'?'QUOTATION':'SIMPLE BILL',75,75);f(50,700);let yy=lines(state.business||'Your business',75,125,1350,57);f(25,700,muted);txt('PREPARED FOR',75,yy+20);txt('DOCUMENT / DATE',1425,yy+20,'right');f(31,600);yy=lines(state.customer||'Customer',75,yy+56,850,38);txt((state.number||'—')+' · '+state.date,1425,yy-38,'right');let y=Math.max(yy+30,320);c.fillStyle=ink;c.fillRect(75,y,1350,57);f(25,700,'#fff');txt('ITEM / UNIT',95,y+16);txt('QTY',860,y+16,'right');txt('RATE',1110,y+16,'right');txt('AMOUNT',1400,y+16,'right');y+=57;
    const baseH=142;
    items.forEach((r,i)=>{const h=baseH; if(i%2===0){c.fillStyle='#f4f7f4';c.fillRect(75,y,1350,h)}f(25,600);let l=wrap(c,r.name,685);l.forEach((s,j)=>txt(s,95,y+12+j*27));if(r.unit){f(22,400,muted);txt(r.unit,95,y+14+l.length*27)}f(24);txt(r.qty,860,y+16,'right');txt(m(C.parseFixed(r.rate,2,100000000)),1110,y+16,'right');f(24,700);txt(m(d.t.amounts[start+i]),1400,y+16,'right');y+=h;});
    if(page===totalPages){y+=32;f(28,600);txt('Subtotal',900,y);txt(m(d.t.subtotal),1425,y,'right');y+=40;txt('Tax '+(state.tax||'0')+'%',900,y);txt(m(d.t.tax),1425,y,'right');y+=48;c.fillStyle=accent;c.fillRect(875,y,550,60);f(33,700);txt('TOTAL',895,y+12);txt(m(d.t.total),1405,y+12,'right');y+=85;if(state.notes){f(27);lines(state.notes,75,y,1350,34)}}else{f(26,600,muted);txt('Continued on next page',75,y+30)}
    c.fillStyle=ink;c.fillRect(75,2045,1350,3);f(25,400,muted);txt('OpenQuote · '+(state.number||'Document'),75,2060);txt('Page '+page+' of '+totalPages,1425,2060,'right');return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Photo generation failed.')),'image/png'));
  }
  async function photos(){const d=validDoc();if(!d)return;const button=$('photo');button.disabled=true;note('Preparing high-resolution photos…');try{const size=7, pages=Math.ceil(d.items.length/size),files=[];for(let i=0;i<pages;i++){const b=await drawPhoto(d.items.slice(i*size,i*size+size),i*size,pages,i+1,d);files.push(new File([b],filename()+'-'+(i+1)+'.png',{type:'image/png'}))}
    if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files,title:'OpenQuote document'});note('Photo share sheet opened.');return}catch(e){if(e.name==='AbortError'){note('Sharing canceled.');return}}}
    const out=$('status');out.replaceChildren(node('span','','Photos ready. '));files.forEach((file,i)=>{const a=node('a','text-btn','Download page '+(i+1));a.href=URL.createObjectURL(file);a.download=file.name;a.addEventListener('click',()=>setTimeout(()=>URL.revokeObjectURL(a.href),30000));out.append(a,document.createTextNode(' '))});if(files.length===1)download(files[0],files[0].name);
    }catch(e){note('Could not export photo. Try Print / Save PDF.')}finally{button.disabled=false}}
  for(const k of fields)$(k).addEventListener('input',()=>{state[k]=$(k).value;if(k==='currency')state.items.forEach((_,i)=>updateLine(i));refresh()});
  for(const k of ['bill','quote'])$(k).addEventListener('click',()=>{if(state.kind!==k){state.kind=k;if(/^[BQ]-001$/.test(state.number))state.number=k==='bill'?'B-001':'Q-001';loadForm()}});
  $('add').addEventListener('click',()=>{if(state.items.length>=100){note('Maximum 100 lines per document.');return}state.items.push(blankRow());renderItems();refresh();$('items').lastElementChild.querySelector('input').focus()});
  $('demo').addEventListener('click',()=>{if(!confirm('Replace the current draft with fictional demo data?'))return;state={...base(),kind:'quote',business:'Sample Workshop',customer:'Sample Retailer',number:'Q-DEMO',tax:'0',notes:'Illustrative example. Payment terms can be edited.',items:[{name:'Microfiber cleaning cloth',unit:'Pack of 12',qty:'3',rate:'120'},{name:'Counter display stand',unit:'Piece',qty:'2',rate:'350'},{name:'Repair service',unit:'',qty:'1',rate:'450'}]};loadForm();note('Fictional sample loaded.');});
  $('reset').addEventListener('click',()=>{if(confirm('Clear this document?')){state=base();loadForm();note('New blank document.')}});
  $('forget').addEventListener('click',()=>{$('remember').checked=false;persist();note('Saved local draft cleared. Current editor remains open.')});
  $('remember').addEventListener('change',persist);$('print').addEventListener('click',()=>{if(validDoc())window.print()});$('photo').addEventListener('click',photos);
  $('json').addEventListener('click',()=>{download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),filename()+'.json');note('Draft exported. Keep this file private if it contains customer details.')});
  $('import').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>1000000)throw Error('File too large');const next=normalize(JSON.parse(await file.text()));if(confirm('Replace current draft with imported file?')){state=next;loadForm();note('Draft imported.')}}catch{note('Invalid or too-large JSON file.')}finally{e.target.value=''}});
  getStored();loadForm();
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
