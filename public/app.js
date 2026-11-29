'use strict';
const $=id=>document.getElementById(id);
const copy={
 'en-IN':{problem:'Welcome to GridCare. Tell me your electricity problem.',area:'Which demo service area: North or South?',confirm:'Confirm this complaint? Say yes or no.',retry:'I did not understand. Please repeat or type.',done:'Complaint registered.',hazard:'Stay away from the wire or equipment. Contact the utility emergency service immediately. This demo does not dispatch help.',fallback:'Voice unavailable. Use typed input.',unknown:'Please describe the electricity problem in more detail.'},
 'gu-IN':{problem:'નમસ્તે. તમારી વીજળીની સમસ્યા જણાવો.',area:'તમારો વિસ્તાર ઉત્તર કે દક્ષિણ?',confirm:'ફરિયાદ નોંધાવવી છે? હા કે ના કહો.',retry:'સમજાયું નથી. ફરી બોલો અથવા લખો.',done:'ફરિયાદ નોંધાઈ ગઈ છે.',hazard:'વીજ તારથી દૂર રહો. તાત્કાલિક વીજ કંપનીની ઇમરજન્સી સેવાનો સંપર્ક કરો. આ માત્ર ડેમો છે.',fallback:'અવાજ ઉપલબ્ધ નથી. લખીને જણાવો.',unknown:'સમસ્યા વિશે વધુ માહિતી આપો.'},
 'hi-IN':{problem:'नमस्ते। अपनी बिजली की समस्या बताइए।',area:'आपका डेमो क्षेत्र उत्तर या दक्षिण?',confirm:'शिकायत दर्ज करें? हाँ या नहीं बोलें।',retry:'समझ नहीं आया। फिर बोलें या लिखें।',done:'शिकायत दर्ज हो गई है।',hazard:'बिजली के तार से दूर रहें। तुरंत बिजली कंपनी की आपात सेवा से संपर्क करें। यह केवल डेमो है।',fallback:'आवाज़ उपलब्ध नहीं है। लिखकर बताएं।',unknown:'समस्या के बारे में अधिक जानकारी दें।'}
};
let receiptId=null;
let step=0, description='', area='', recognition=null, busy=false, data={tickets:[],teams:[]};
const words=()=>copy[$('lang').value];
function say(s){
 $('prompt').textContent=s;
 if(!('speechSynthesis' in window)){ $('notice').textContent=words().fallback; return; }
 speechSynthesis.cancel();
 const lang=$('lang').value, voices=speechSynthesis.getVoices();
 const voice=voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase())||voices.find(v=>v.lang.toLowerCase().split('-')[0]===lang.split('-')[0]);
 if(voices.length && !voice && lang==='gu-IN'){ $('notice').textContent='ગુજરાતી અવાજ ઉપલબ્ધ નથી. Please read the Gujarati prompt or select Hindi/English for voice output.'; return; }
 const u=new SpeechSynthesisUtterance(s);u.lang=lang;if(voice)u.voice=voice;
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))$('notice').textContent=words().fallback+' (Speech output: '+e.error+')';};
 speechSynthesis.speak(u);
}
function question(){say(step===0?words().problem:step===1?words().area:description+' • '+area+'. '+words().confirm);}
function reset(){step=0;description='';area='';$('speech').value='';$('notice').textContent='';question();}
function hazard(s){return /live wire|fallen wire|sparking|fire|shock|તાર તૂટી|તાર પડ|આગ|કરંટ|तार गिर|करंट|आग|चिंगारी/i.test(s);}
async function api(path,body){const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const d=await r.json();if(!r.ok)throw Error(d.error);return d;}
async function advance(){
 if(busy)return;
 const s=$('speech').value.trim();
 if(!s){say(words().retry);return;}
 if(step===0){
  if(s.length<4){say(words().unknown);return;}
  description=s;step=1;$('speech').value='';
  if(hazard(s)){$('notice').textContent=words().hazard;say(words().hazard+' '+words().area);}else question();
 }else if(step===1){
  if(/north|ઉત્તર|उत्तर|uttar/i.test(s))area='North';else if(/south|દક્ષિણ|दक्षिण|dakshin/i.test(s))area='South';else{say(words().retry+' '+words().area);return;}
  step=2;$('speech').value='';question();
 }else{
  if(/^(no|ના|नहीं|नही|न|nahin)[.!।]?$/i.test(s)){reset();return;}
  if(!/^(yes|હા|हाँ|हां|हा|haan|confirm|ok)[.!।]?$/i.test(s)){say(words().retry+' '+words().confirm);return;}
  busy=true;
  try{const t=await api('ticket',{description,area});await refresh();receiptId=t.id;$('receipt').replaceChildren(ticket(t,false));step=0;$('speech').value='';say(words().done+' GC '+t.id+'. '+(t.eta===null?'ETA pending':t.eta+' min')+(t.priority==='Critical'?'. '+words().hazard:''));}catch(e){$('notice').textContent=e.message;}finally{busy=false;}
 }
}
function listen(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){$('notice').textContent=words().fallback;return;}
 if(recognition)return;
 if('speechSynthesis' in window)speechSynthesis.cancel();
 const r=new SR();recognition=r;r.lang=$('lang').value;r.interimResults=false;r.maxAlternatives=1;
 r.onstart=()=>{$('notice').textContent='Listening…';$('mic').disabled=true;};
 r.onresult=e=>{const result=e.results[0][0];$('speech').value=result.transcript;$('notice').textContent=result.confidence>0&&result.confidence<.55?words().retry:'Review transcript, then Continue.';if(step===0&&hazard(result.transcript))say(words().hazard);};
 r.onerror=()=>{$('notice').textContent=words().fallback+' '+words().retry;};
 r.onend=()=>{recognition=null;$('mic').disabled=false;};
 try{r.start();}catch(e){recognition=null;$('notice').textContent=words().fallback;}
}
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,fn){const b=el('button',text);b.onclick=async()=>{try{await fn();await refresh();}catch(e){alert(e.message);}};return b;}
function ticket(t,actions){
 const n=el('article','','ticket '+(t.priority==='Critical'?'critical':''));
 const team=data.teams.find(x=>x.id===t.team);
 n.append(el('strong',`GC-${t.id} • ${t.category} • ${t.priority}`),el('p',t.description),el('p',`${t.area} | ${team?team.name:'Awaiting team'} | ${t.status}`),el('p',t.status==='Resolved'?'Closed':t.eta===null?'ETA unavailable — manual review':`Estimated ${t.eta} minutes (simulated)`));
 if(t.priority==='Critical')n.append(el('p','Safety escalation flag — human emergency review required. No real dispatch.'));
 if(actions&&t.team&&t.status!=='Resolved'){
 if(t.status==='Assigned')n.append(button('Start work',()=>api('status',{id:t.id,status:'In Progress'})));
 n.append(button('Resolve',()=>api('status',{id:t.id,status:'Resolved'})));
 }
 return n;
}
async function refresh(){
 data=await api('state');
 const receipt=data.tickets.find(t=>t.id===receiptId);if(receipt)$('receipt').replaceChildren(ticket(receipt,false));
 for(const id of ['tracker','queue','jobs'])$(id).replaceChildren(...data.tickets.filter(t=>id!=='jobs'||t.status!=='Resolved').map(t=>ticket(t,id==='jobs')));
 $('teams').replaceChildren(...data.teams.map(t=>{const n=el('div','','ticket');n.append(el('strong',t.name+' • '+(t.available?'Available':'Unavailable')),button(t.available?'Set unavailable':'Set available',()=>api('team',{id:t.id,available:!t.available})));return n;}));
 const pending=data.tickets.filter(t=>t.status!=='Resolved');
 $('metrics').replaceChildren(...[['Total',data.tickets.length],['Pending',pending.length],['Critical',pending.filter(t=>t.priority==='Critical').length],['Resolved',data.tickets.length-pending.length]].map(([label,v])=>{const n=el('div','','metric');n.append(el('strong',v),el('span',label));return n;}));
}
$('mic').onclick=listen;
$('next').onclick=advance;
$('repeat').onclick=question;
$('reset').onclick=reset;
$('lang').onchange=question;
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{for(const s of document.querySelectorAll('main section'))s.hidden=s.id!==b.dataset.tab;refresh().catch(console.error);};
$('prompt').textContent=words().problem;
refresh().catch(e=>$('notice').textContent=e.message);
