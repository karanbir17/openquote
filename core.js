/* OpenQuote — MIT licensed. All calculation in integer minor units. */
(function(root){
  'use strict';
  const currencies=['INR','USD','EUR','GBP','AED'];
  const MAX_PRICE=100000000, MAX_QTY=100000;
  function parseFixed(raw, places, max) {
    const s=String(raw??'').trim();
    if(!/^(?:\d+)(?:\.\d+)?$/.test(s)) return null;
    const [whole,frac='']=s.split('.');
    if(frac.length>places) return null;
    const v=Number(whole)*10**places+Number(frac.padEnd(places,'0'));
    return Number.isSafeInteger(v)&&v<=max*10**places?v:null;
  }
  function rowAmount(row) {
    const qty=parseFixed(row.qty,3,MAX_QTY),rate=parseFixed(row.rate,2,MAX_PRICE);
    if(qty===null||qty<=0||rate===null)return null;
    const n=BigInt(qty)*BigInt(rate);
    const v=Number((n+500n)/1000n);
    return Number.isSafeInteger(v)?v:null;
  }
  function totals(items,taxRate='0') {
    const amounts=items.map(rowAmount);
    if(amounts.some(v=>v===null)) return {valid:false,amounts};
    const subtotal=amounts.reduce((a,b)=>a+b,0);
    const rate=parseFixed(taxRate===''?'0':taxRate,2,100);
    if(!Number.isSafeInteger(subtotal)||rate===null)return {valid:false,amounts};
    const tax=Number((BigInt(subtotal)*BigInt(rate)+5000n)/10000n);
    const total=subtotal+tax;
    return Number.isSafeInteger(total)?{valid:true,amounts,subtotal,tax,total}:{valid:false,amounts};
  }
  const amount=(cents,currency='INR')=>new Intl.NumberFormat('en-IN',{style:'currency',currency:currencies.includes(currency)?currency:'INR'}).format(cents/100);
  const api={currencies,parseFixed,rowAmount,totals,amount};
  if(typeof module!=='undefined')module.exports=api;else root.QuoteCore=api;
})(typeof window!=='undefined'?window:globalThis);
