(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const amount=$('amount'),rate=$('rate'),rateUnit=$('rateUnit'),error=$('error'),copy=$('copy'),clear=$('clear');
  const mobileRate=$('mobileRate'),mobileAmount=$('mobileAmount'),keypadPanel=$('keypadPanel');
  const key='bajaa.exchangeRate.v1', mobileMedia=window.matchMedia('(max-width: 679px), (pointer: coarse)');
  let mode='usd',unit='old',computed=null,keyTarget=null,replaceNext=false;
  function mobile(){return mobileMedia.matches}
  function parse(value){
    const v=String(value).trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/[,،٬\s]/g,'').replace(/٫/g,'.');
    if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v))return NaN;
    return Number(v);
  }
  function format(n){return Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:2}):'—'}
  function calc(a,r,mode,unit){
    if(!Number.isFinite(a)||a<0)return null;
    const oldRate=Number.isFinite(r)&&r>0?r*(unit==='new'?100:1):NaN;
    if(mode==='usd'&&!Number.isFinite(oldRate))return null;
    const old=mode==='old'?a:mode==='new'?a*100:a*oldRate;
    if(!Number.isFinite(old))return null;
    const usd=mode==='usd'?a:Number.isFinite(oldRate)&&oldRate>0?old/oldRate:NaN;
    return {old,new:old/100,usd};
  }
  function readState(){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
  function saveState(){
    try{
      const n=parse(rate.value);
      if(n>0&&Number.isFinite(n))localStorage.setItem(key,JSON.stringify({rate:n,unit}));
      else if(rate.value.trim()==='')localStorage.removeItem(key);
    }catch{}
  }
  function updateMobileValue(button,input,placeholder){
    button.textContent=input.value||placeholder;
    button.classList.toggle('placeholder',!input.value);
  }
  function markActiveField(){
    [[rate,mobileRate],[amount,mobileAmount]].forEach(([input,button])=>{
      const active=keyTarget===input;
      button.setAttribute('aria-pressed',String(active));
      button.parentElement.classList.toggle('active-entry',active);
    });
  }
  function selectField(target){
    if(!mobile())return;
    keyTarget=target;replaceNext=!!target.value;markActiveField();
  }
  function setMobileMode(){
    document.documentElement.classList.toggle('mobile-entry',mobile());
    [rate,amount].forEach(input=>{input.readOnly=mobile();input.inputMode=mobile()?'none':'decimal'});
    keypadPanel.hidden=!mobile();
    if(mobile())selectField(keyTarget||(!(parse(rate.value)>0)?rate:amount));
    else{keyTarget=null;replaceNext=false;markActiveField()}
  }
  function copyValue(){return computed?computed[mode==='usd'?'new':'usd']:NaN}
  function copyLabel(){return mode==='usd'?' نسخ السعر الجديد':' نسخ المبلغ بالدولار'}
  function refresh(){
    computed=calc(parse(amount.value),parse(rate.value),mode,unit);
    $('newResult').textContent=format(computed?.new);
    $('oldResult').textContent=format(computed?.old);
    $('usdResult').textContent=format(computed?.usd);
    updateMobileValue(mobileRate,rate,'أدخل سعر الصرف');
    updateMobileValue(mobileAmount,amount,'0');
    copy.disabled=!Number.isFinite(copyValue());
    copy.lastChild.textContent=copyLabel();
    const invalidAmount=!!amount.value.trim()&&!Number.isFinite(parse(amount.value));
    const invalidRate=!!rate.value.trim()&&!(Number.isFinite(parse(rate.value))&&parse(rate.value)>0);
    error.hidden=!(invalidAmount||invalidRate);
    error.textContent=invalidRate?'أدخل سعر صرف صحيحاً أكبر من الصفر.':invalidAmount?'أدخل مبلغاً صحيحاً.':'';
  }
  function refreshUnit(){
    rateUnit.innerHTML=(unit==='old'?'بالليرة القديمة':'بالليرة الجديدة')+' <span aria-hidden="true">⇄</span>';
    $('rateFieldUnit').textContent=unit==='old'?'ل.س قديمة':'ل.س جديدة';
  }
  function refreshMode(){
    for(const b of document.querySelectorAll('[data-mode]')){
      const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
    }
    $('amountLabel').textContent=mode==='usd'?'المبلغ بالدولار':mode==='old'?'المبلغ بالليرة القديمة':'المبلغ بالليرة الجديدة';
    $('amountUnit').textContent=mode==='usd'?'USD':mode==='old'?'ل.س قديمة':'ل.س جديدة';
    $('usdCard').hidden=mode==='usd';$('newCard').hidden=mode==='new';$('oldCard').hidden=mode==='old';
    if(mode==='old')$('newCard').classList.add('result-old');else $('newCard').classList.remove('result-old');
  }
  function switchMode(next){
    if(next===mode)return;
    mode=next;amount.value='';refreshMode();refresh();
    if(mobile())selectField(amount);else amount.focus();
  }
  const saved=readState();
  if(saved&&Number.isFinite(saved.rate)&&saved.rate>0){rate.value=String(saved.rate);unit=saved.unit==='new'?'new':'old'}
  setMobileMode();refreshUnit();refreshMode();refresh();
  if(mobileMedia.addEventListener)mobileMedia.addEventListener('change',setMobileMode);
  else if(mobileMedia.addListener)mobileMedia.addListener(setMobileMode);
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>switchMode(b.dataset.mode)));
  amount.addEventListener('input',refresh);
  rate.addEventListener('input',()=>{saveState();refresh()});
  rate.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();amount.focus();amount.select()}});
  amount.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();amount.blur()}});
  rateUnit.addEventListener('click',()=>{
    const n=parse(rate.value);
    if(Number.isFinite(n)&&n>0)rate.value=String(unit==='old'?n/100:n*100);
    unit=unit==='old'?'new':'old';refreshUnit();saveState();refresh();
  });
  clear.addEventListener('click',()=>{amount.value='';refresh();if(mobile())selectField(amount);else amount.focus()});
  copy.addEventListener('click',async()=>{
    const n=copyValue();if(!Number.isFinite(n))return;
    const value=format(n);
    try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(value)}
    catch{
      const temp=document.createElement('textarea');temp.value=value;temp.readOnly=true;temp.inputMode='none';temp.style.position='fixed';temp.style.opacity='0';
      document.body.appendChild(temp);temp.select();const ok=document.execCommand('copy');temp.remove();
      if(!ok){error.hidden=false;error.textContent='تعذّر النسخ. حدّد الرقم وانسخه يدوياً.';return;}
    }
    copy.lastChild.textContent=' تم النسخ';
  });
  function pressKey(k){
    if(!keyTarget)return;
    let value=keyTarget.value;
    if(k==='back'){value=value.slice(0,-1);replaceNext=false}
    else if(k==='.'){
      if(replaceNext){value='';replaceNext=false}
      if(!value.includes('.'))value=(value||'0')+'.';
    }else if(/^[0-9]$/.test(k)){
      if(replaceNext||value==='0'){value='';replaceNext=false}
      if(value.length<19)value+=k;
    }else return;
    keyTarget.value=value;if(keyTarget===rate)saveState();refresh();
  }
  mobileRate.addEventListener('click',()=>selectField(rate));
  mobileAmount.addEventListener('click',()=>selectField(amount));
  document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>pressKey(b.dataset.key)));
  document.addEventListener('keydown',e=>{
    if(!keyTarget||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Backspace'){e.preventDefault();pressKey('back')}
    else if(/^[0-9.]$/.test(e.key)){e.preventDefault();pressKey(e.key)}
    else if(e.key==='Enter'&&keyTarget===rate&&e.target.tagName!=='BUTTON'){e.preventDefault();selectField(amount)}
  });
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
  if(typeof module!=='undefined')module.exports={parse,calc,format};
})();
