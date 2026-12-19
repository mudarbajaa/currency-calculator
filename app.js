(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const amount=$('amount'), rate=$('rate'), rateSection=$('rateSection'), rateUnit=$('rateUnit');
  const error=$('error'), copy=$('copy'), clear=$('clear');
  const newResult=$('newResult'), oldResult=$('oldResult');
  const key='bajaa.exchangeRate.v1';
  let mode='usd', unit='old', computed=null;
  const mobileRate=$('mobileRate'),mobileAmount=$('mobileAmount');
  const calculatorPanel=$('calculatorPanel'),keypadPanel=$('keypadPanel');
  const mobileMedia=window.matchMedia('(max-width: 679px), (pointer: coarse)');
  let keyTarget=null,replaceNext=false;
  function mobile(){return mobileMedia.matches}
  function setMobileMode(){
    document.documentElement.classList.toggle('mobile-entry',mobile());
    [rate,amount].forEach(input=>{input.readOnly=mobile();input.inputMode=mobile()?'none':'decimal'});
    if(!mobile()&&keyTarget)closeKeypad();
  }
  function updateMobileValue(button,input,placeholder){
    button.textContent=input.value||placeholder;
    button.classList.toggle('placeholder',!input.value);
  }
  function readState(){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
  function saveState(){
    try{
      const n=parse(rate.value);
      if(n>0) localStorage.setItem(key,JSON.stringify({rate:n,unit}));
      else if(rate.value.trim()==='')localStorage.removeItem(key);
    }catch{}
  }
  function parse(value){
    const v=String(value).trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/[,،٬\s]/g,'').replace(/٫/g,'.');
    if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)) return NaN;
    return Number(v);
  }
  function format(n){return n.toLocaleString('en-US',{maximumFractionDigits:2})}
  function calc(a,r,mode,unit){
    if(!Number.isFinite(a)||a<0||(mode==='usd'&&(!Number.isFinite(r)||r<=0))) return null;
    const old=mode==='old'?a:a*r*(unit==='new'?100:1);
    return Number.isFinite(old)?{old,new:old/100}:null;
  }
  function refresh(){
    computed=calc(parse(amount.value),parse(rate.value),mode,unit);
    newResult.textContent=computed?format(computed.new):'—';
    oldResult.textContent=computed?format(computed.old):'—';
    $('keyNew').textContent=computed?format(computed.new):'—';
    $('keyOld').textContent=computed?format(computed.old):'—';
    updateMobileValue(mobileRate,rate,'أدخل سعر الصرف');
    updateMobileValue(mobileAmount,amount,'0');
    if(keyTarget)$('keypadValue').textContent=keyTarget.value||'0';
    copy.disabled=!computed;
    copy.lastChild.textContent=' نسخ السعر الجديد';
    const invalidAmount=!!amount.value.trim()&&!Number.isFinite(parse(amount.value));
    const invalidRate=mode==='usd'&&!!rate.value.trim()&&!(parse(rate.value)>0);
    error.hidden=!(invalidAmount||invalidRate);
    error.textContent=invalidRate?'أدخل سعر صرف صحيحاً أكبر من الصفر.':invalidAmount?'أدخل مبلغاً صحيحاً.':'';
    $('keypadError').hidden=error.hidden;
    $('keypadError').textContent=error.textContent;
  }
  function refreshUnit(){
    rateUnit.innerHTML=(unit==='old'?'بالليرة القديمة':'بالليرة الجديدة')+' <span aria-hidden="true">⇄</span>';
    $('rateFieldUnit').textContent=unit==='old'?'ل.س قديمة':'ل.س جديدة';
  }
  function switchMode(next){
    if(next===mode)return;
    mode=next;
    for(const b of document.querySelectorAll('[data-mode]')){const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
    rateSection.hidden=mode==='old';
    $('amountLabel').textContent=mode==='usd'?'المبلغ بالدولار':'المبلغ بالليرة القديمة';
    $('amountUnit').textContent=mode==='usd'?'USD':'ل.س قديمة';
    amount.value='';
    refresh();
    if(mobile())openKeypad(amount);else amount.focus();
  }
  const saved=readState();
  if(saved&&Number.isFinite(saved.rate)&&saved.rate>0){rate.value=String(saved.rate);unit=saved.unit==='new'?'new':'old'}
  setMobileMode();
  if(mobileMedia.addEventListener)mobileMedia.addEventListener('change',setMobileMode);
  else if(mobileMedia.addListener)mobileMedia.addListener(setMobileMode);
  refreshUnit();
  refresh();
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>switchMode(b.dataset.mode)));
  amount.addEventListener('input',refresh);
  rate.addEventListener('input',()=>{saveState();refresh()});
  rate.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();amount.focus();amount.select()}});
  rateUnit.addEventListener('click',()=>{
    const n=parse(rate.value);
    if(Number.isFinite(n)&&n>0) rate.value=String(unit==='old'?n/100:n*100);
    unit=unit==='old'?'new':'old';refreshUnit();saveState();refresh();
  });
  clear.addEventListener('click',()=>{amount.value='';refresh();if(mobile())openKeypad(amount);else amount.focus()});
  copy.addEventListener('click',async()=>{
    if(!computed)return;
    const value=format(computed.new);
    try{
      if(!navigator.clipboard)throw Error();
      await navigator.clipboard.writeText(value);
    }catch{
      const temp=document.createElement('textarea');temp.value=value;temp.readOnly=true;temp.inputMode='none';temp.style.position='fixed';temp.style.opacity='0';
      document.body.appendChild(temp);temp.select();
      const ok=document.execCommand('copy');temp.remove();
      if(!ok){error.hidden=false;error.textContent='تعذّر النسخ. حدّد الرقم وانسخه يدوياً.';return;}
    }
    copy.lastChild.textContent=' تم النسخ';
  });
  // On mobile, a dedicated numeric editor keeps both conversions in view
  // without triggering the native keyboard or changing the browser viewport.
  function openKeypad(target){
    if(!mobile())return;
    keyTarget=target;
    replaceNext=!!target.value;
    if(document.activeElement&&typeof document.activeElement.blur==='function')document.activeElement.blur();
    $('keypadTitle').textContent=target===rate?'سعر صرف الدولار الواحد':$('amountLabel').textContent;
    $('keypadUnit').textContent=target===rate?$('rateFieldUnit').textContent:$('amountUnit').textContent;
    calculatorPanel.hidden=true;
    keypadPanel.hidden=false;
    refresh();
    window.scrollTo(0,0);
    $('keypadTitle').focus({preventScroll:true});
  }
  function closeKeypad(){
    const target=keyTarget;
    if(!target)return;
    if(target===rate)saveState();
    keyTarget=null;
    replaceNext=false;
    keypadPanel.hidden=true;
    calculatorPanel.hidden=false;
    refresh();
    window.scrollTo(0,0);
    if(mobile())(target===rate?mobileRate:mobileAmount).focus({preventScroll:true});
  }
  function pressKey(key){
    if(!keyTarget)return;
    let value=keyTarget.value;
    if(key==='clear'){value='';replaceNext=false}
    else if(key==='back'){value=value.slice(0,-1);replaceNext=false}
    else if(key==='.'){
      if(replaceNext){value='';replaceNext=false}
      if(!value.includes('.'))value=(value||'0')+'.';
    }else if(/^[0-9]$/.test(key)){
      if(replaceNext||value==='0'){value='';replaceNext=false}
      if(value.length<19)value+=key;
    }else return;
    keyTarget.value=value;
    if(keyTarget===rate)saveState();
    refresh();
  }
  mobileRate.addEventListener('click',()=>openKeypad(rate));
  mobileAmount.addEventListener('click',()=>openKeypad(amount));
  $('keyDone').addEventListener('click',closeKeypad);
  $('keyClear').addEventListener('click',()=>pressKey('clear'));
  document.querySelectorAll('[data-key]').forEach(button=>button.addEventListener('click',()=>pressKey(button.dataset.key)));
  document.addEventListener('keydown',event=>{
    if(!keyTarget)return;
    if(event.key==='Escape'){event.preventDefault();closeKeypad()}
    else if(event.key==='Backspace'){event.preventDefault();pressKey('back')}
    else if(/^[0-9.]$/.test(event.key)){event.preventDefault();pressKey(event.key)}
    else if(event.key==='Enter'&&event.target.tagName!=='BUTTON'){event.preventDefault();closeKeypad()}
  });
  amount.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();amount.blur()}});
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
  if(typeof module!=='undefined') module.exports={parse,calc,format};
})();
