'use strict';
const $=id=>document.getElementById(id);
const copy={
 'en-IN':{problem:'Welcome to GridCare. Tell me your electricity problem.',area:'Which demo service area: North or South?',confirm:'Confirm this complaint? Say yes or no.',retry:'I did not understand. Please repeat or type.',done:'Complaint registered.',hazard:'Stay away from the wire or equipment. Contact the utility emergency service immediately. This demo does not dispatch help.',fallback:'Voice unavailable. Use typed input.',unknown:'Please describe the electricity problem in more detail.'},
 'gu-IN':{problem:'નમસ્તે. તમારી વીજળીની સમસ્યા જણાવો.',area:'તમારો વિસ્તાર ઉત્તર કે દક્ષિણ?',confirm:'ફરિયાદ નોંધાવવી છે? હા કે ના કહો.',retry:'સમજાયું નથી. ફરી બોલો અથવા લખો.',done:'ફરિયાદ નોંધાઈ ગઈ છે.',hazard:'વીજ તારથી દૂર રહો. તાત્કાલિક વીજ કંપનીની ઇમરજન્સી સેવાનો સંપર્ક કરો. આ માત્ર ડેમો છે.',fallback:'અવાજ ઉપલબ્ધ નથી. લખીને જણાવો.',unknown:'સમસ્યા વિશે વધુ માહિતી આપો.'},
 'hi-IN':{problem:'नमस्ते। अपनी बिजली की समस्या बताइए।',area:'आपका डेमो क्षेत्र उत्तर या दक्षिण?',confirm:'शिकायत दर्ज करें? हाँ या नहीं बोलें।',retry:'समझ नहीं आया। फिर बोलें या लिखें।',done:'शिकायत दर्ज हो गई है।',hazard:'बिजली के तार से दूर रहें। तुरंत बिजली कंपनी की आपात सेवा से संपर्क करें। यह केवल डेमो है।',fallback:'आवाज़ उपलब्ध नहीं है। लिखकर बताएं।',unknown:'समस्या के बारे में अधिक जानकारी दें।'}
};
const labels={"en-IN": {"title": "Your electricity. Your voice.", "intro": "Speak your complaint, confirm it, and track its progress.", "language": "Language", "speak": "Speak", "repeat": "Repeat question", "input": "Recognised speech / typed fallback", "next": "Continue", "reset": "Start over", "tracker": "Demo ticket tracker", "north": "North", "south": "South", "yes": "Yes", "no": "No", "minute": "minutes", "pending": "ETA pending", "listening": "Listening…", "review": "Review transcript, then Continue.", "voiceMissing": "Voice output unavailable. Read the prompt.", "closed": "Closed", "estimated": "Estimated (simulated)", "awaiting": "Awaiting team"}, "gu-IN": {"title": "તમારી વીજળી. તમારો અવાજ.", "intro": "ફરિયાદ બોલો, ખાતરી કરો અને પ્રગતિ જુઓ.", "language": "ભાષા", "speak": "બોલો", "repeat": "પ્રશ્ન ફરી સાંભળો", "input": "ઓળખાયેલ વાણી / લખવાનો વિકલ્પ", "next": "આગળ વધો", "reset": "ફરી શરૂ કરો", "tracker": "ડેમો ફરિયાદ ટ્રેકર", "north": "ઉત્તર", "south": "દક્ષિણ", "yes": "હા", "no": "ના", "minute": "મિનિટ", "pending": "અંદાજ ઉપલબ્ધ નથી", "listening": "સાંભળી રહ્યા છીએ…", "review": "લખાણ તપાસો અને આગળ વધો.", "voiceMissing": "ગુજરાતી અવાજ ઉપલબ્ધ નથી. પ્રશ્ન વાંચો.", "closed": "બંધ", "estimated": "અંદાજિત (ડેમો)", "awaiting": "ટીમની રાહ"}, "hi-IN": {"title": "आपकी बिजली। आपकी आवाज़।", "intro": "शिकायत बोलें, पुष्टि करें और प्रगति देखें।", "language": "भाषा", "speak": "बोलें", "repeat": "प्रश्न दोहराएँ", "input": "पहचानी गई वाणी / लिखने का विकल्प", "next": "आगे बढ़ें", "reset": "फिर शुरू करें", "tracker": "डेमो शिकायत ट्रैकर", "north": "उत्तर", "south": "दक्षिण", "yes": "हाँ", "no": "नहीं", "minute": "मिनट", "pending": "समय का अनुमान उपलब्ध नहीं", "listening": "सुन रहे हैं…", "review": "लिखित संदेश जाँचें और आगे बढ़ें।", "voiceMissing": "आवाज़ उपलब्ध नहीं है। प्रश्न पढ़ें।", "closed": "बंद", "estimated": "अनुमानित (डेमो)", "awaiting": "टीम की प्रतीक्षा"}};
let receiptId=null, completed=null;
let step=0, description='', area='', recognition=null, busy=false, data={tickets:[],teams:[]};
const words=()=>copy[$('lang').value];
const ui=()=>labels[$('lang').value];
const areaLabel=a=>a==='North'?ui().north:ui().south;
function normalizeAnswer(s){return s.normalize('NFC').toLowerCase().replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[,.!।?]+/g,' ').trim().replace(/\s+/g,' ');}
function parseArea(s){const t=normalizeAnswer(s), n=/north|ઉત્તર|ઉતર|उत्तर|उतर|uttar|utar/i.test(t), z=/south|દક્ષિણ|दक्षिण|dakshin|dakshina/i.test(t);return n===z?null:n?'North':'South';}
function parseConfirm(s){
 const t=normalizeAnswer(s);
 if(/^(no(?: thank you)?|ના|નહીં|નહી|नहीं|नही|न|nahin|nahi)$/.test(t))return false;
 if(/^(yes(?: please| confirm)?|confirm|ok|okay|(?:હા|હાં|હં)(?: જી| પ્લીઝ| કૃપા કરીને)?|(?:हाँ|हां|हा|हँ)(?: जी| प्लीज| प्लीज़| कृपया)?|(?:ha|haan|han|haa)(?: please| ji)?)$/.test(t))return true;
 return null;
}
function controls(){
 for(const id of ['mic','next','speech'])$(id).disabled=busy||!!completed||(id==='mic'&&!!recognition);
 $('reset').disabled=busy; $('repeat').disabled=busy; $('lang').disabled=busy;
 $('areaChoices').hidden=step!==1||!!completed; $('confirmChoices').hidden=step!==2||!!completed;
 for(const id of ['north','south','yes','no'])$(id).disabled=busy;
}
function localize(){for(const [id,key] of Object.entries({consumerTitle:'title',consumerIntro:'intro',languageLabel:'language',mic:'speak',repeat:'repeat',inputLabel:'input',next:'next',reset:'reset',trackerTitle:'tracker',north:'north',south:'south',yes:'yes',no:'no'}))$(id).textContent=(id==='mic'?'🎙 ':'')+ui()[key];$('consumer').lang=$('lang').value;}
function receiptText(t){return words().done+' GC '+t.id+'. '+(t.eta===null?ui().pending:t.eta+' '+ui().minute)+(t.priority==='Critical'?'. '+words().hazard:'');}
let audio=null, audioUrl=null, audioRequest=null, speechGeneration=0;
function stopVoice(){
 speechGeneration++;
 if(audioRequest){audioRequest.abort();audioRequest=null;}
 if(audio){audio.pause();audio=null;}
 if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=null;}
 if('speechSynthesis' in window)speechSynthesis.cancel();
}
async function guSpeak(s, generation){
 const request=new AbortController();audioRequest=request;
 try{
  const r=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:s}),signal:request.signal});
  if(!r.ok)throw Error('TTS unavailable');
  const blob=await r.blob();if(generation!==speechGeneration)return;
  audioUrl=URL.createObjectURL(blob);audio=new Audio(audioUrl);
  audio.onended=()=>{if(generation===speechGeneration)stopVoice();};
  audio.onerror=()=>{if(generation===speechGeneration){stopVoice();$('notice').textContent=ui().voiceMissing;}};
  await audio.play();
 }catch(e){if(generation===speechGeneration){stopVoice();$('notice').textContent=ui().voiceMissing+' ફરી સાંભળવા બટન દબાવો.';}}
 finally{if(audioRequest===request)audioRequest=null;}
}
function say(s){
 $('prompt').textContent=s;stopVoice();
 const lang=$('lang').value, generation=speechGeneration;
 const voices='speechSynthesis' in window?speechSynthesis.getVoices():[];
 const voice=voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase())||voices.find(v=>v.lang.toLowerCase().split('-')[0]===lang.split('-')[0]);
 if(lang==='gu-IN'&&!voice){guSpeak(s,generation);return;}
 if(!('speechSynthesis' in window)){ $('notice').textContent=words().fallback; return; }
 const u=new SpeechSynthesisUtterance(s);u.lang=lang;if(voice)u.voice=voice;
 u.onerror=e=>{if(generation!==speechGeneration||['canceled','interrupted'].includes(e.error))return;if(lang==='gu-IN')guSpeak(s,generation);else $('notice').textContent=words().fallback+' (Speech output: '+e.error+')';};
 speechSynthesis.speak(u);
}
function question(){stopListening();controls();say(completed?receiptText(completed):step===0?words().problem:step===1?words().area:description+' • '+areaLabel(area)+'. '+words().confirm);}
function reset(){if(busy)return;stopListening();step=0;completed=null;receiptId=null;$('receipt').replaceChildren();description='';area='';$('speech').value='';$('notice').textContent='';question();}
function hazard(s){return /live wire|fallen wire|sparking|fire|shock|તાર તૂટી|તાર પડ|આગ|કરંટ|तार गिर|करंट|आग|चिंगारी/i.test(s);}
async function api(path,body){const r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const d=await r.json();if(!r.ok)throw Error(d.error);return d;}
async function advance(){
 if(busy||completed)return;
 stopListening();$('notice').textContent='';
 const s=$('speech').value.trim();
 if(!s){say(words().retry);return;}
 if(step===0){
  if(s.length<4){say(words().unknown);return;}
  description=s;step=1;$('speech').value='';
  controls();if(hazard(s)){$('notice').textContent=words().hazard;say(words().hazard+' '+words().area);}else question();
 }else if(step===1){
  const selected=parseArea(s);if(!selected){say(words().retry+' '+words().area);return;}area=selected;
  step=2;$('speech').value='';question();
 }else{
  const answer=parseConfirm(s);if(answer===false){reset();return;}
  if(answer!==true){say(words().retry+' '+words().confirm);return;}
  busy=true;controls();
  try{const t=await api('ticket',{description,area});completed=t;receiptId=t.id;$('speech').value='';$('receipt').replaceChildren(ticket(t,false,true));say(receiptText(t));try{await refresh();}catch(e){$('notice').textContent=ui().review+' (Tracker refresh failed)';}}catch(e){$('notice').textContent=e.message;}finally{busy=false;controls();}
 }
}
let listenTimer=null;
function stopListening(){
 clearTimeout(listenTimer);listenTimer=null;
 const r=recognition;recognition=null;
 if(r){try{r.abort();}catch(e){}}
 controls();
 if($('notice').textContent===ui().listening)$('notice').textContent='';
}
function listen(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){$('notice').textContent=words().fallback;return;}
 if(recognition||busy||completed)return;
 stopVoice();
 const r=new SR();recognition=r;r.lang=$('lang').value;r.interimResults=true;r.maxAlternatives=3;r.continuous=false;
 let received=false;
 $('mic').disabled=true;
 const finish=(error)=>{if(recognition!==r)return;stopListening();$('notice').textContent=received?ui().review:words().retry+(error?' (Speech: '+error+')':'');};
 r.onstart=()=>{if(recognition===r)$('notice').textContent=ui().listening;};
 r.onresult=e=>{
  if(recognition!==r)return;
  const parts=Array.from(e.results).map(x=>x[0].transcript.trim()).filter(Boolean);
  const transcript=parts.join(' ');if(!transcript)return;
  received=true;$('speech').value=transcript;$('notice').textContent=ui().review;
  if(step===0&&hazard(transcript)){finish();say(words().hazard);}
 };
 r.onerror=e=>finish(e.error);
 r.onend=()=>finish();
 try{r.start();listenTimer=setTimeout(()=>{if(recognition===r){try{r.stop();}catch(e){finish();}if(recognition===r)listenTimer=setTimeout(()=>finish('timeout'),2500);}},10000);}catch(e){finish(e.name||'unavailable');}
}
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;}
function button(text,fn){const b=el('button',text);b.onclick=async()=>{try{await fn();await refresh();}catch(e){alert(e.message);}};return b;}
function ticket(t,actions,consumer=false){
 const n=el('article','','ticket '+(t.priority==='Critical'?'critical':''));
 const team=data.teams.find(x=>x.id===t.team);
 n.append(el('strong',`GC-${t.id} • ${t.category} • ${t.priority}`),el('p',t.description),el('p',`${consumer?areaLabel(t.area):t.area} | ${team?team.name:consumer?ui().awaiting:'Awaiting team'} | ${t.status}`),el('p',consumer?(t.status==='Resolved'?ui().closed:t.eta===null?ui().pending:`${ui().estimated}: ${t.eta} ${ui().minute}`):t.status==='Resolved'?'Closed':t.eta===null?'ETA unavailable — manual review':`Estimated ${t.eta} minutes (simulated)`));
 if(t.priority==='Critical')n.append(el('p','Safety escalation flag — human emergency review required. No real dispatch.'));
 if(actions&&t.team&&t.status!=='Resolved'){
 if(t.status==='Assigned')n.append(button('Start work',()=>api('status',{id:t.id,status:'In Progress'})));
 n.append(button('Resolve',()=>api('status',{id:t.id,status:'Resolved'})));
 }
 return n;
}
async function refresh(){
 data=await api('state');
 const receipt=data.tickets.find(t=>t.id===receiptId);if(receipt)$('receipt').replaceChildren(ticket(receipt,false,true));
 for(const id of ['tracker','queue','jobs'])$(id).replaceChildren(...data.tickets.filter(t=>id!=='jobs'||t.status!=='Resolved').map(t=>ticket(t,id==='jobs',id==='tracker')));
 $('teams').replaceChildren(...data.teams.map(t=>{const n=el('div','','ticket');n.append(el('strong',t.name+' • '+(t.available?'Available':'Unavailable')),button(t.available?'Set unavailable':'Set available',()=>api('team',{id:t.id,available:!t.available})));return n;}));
 const pending=data.tickets.filter(t=>t.status!=='Resolved');
 $('metrics').replaceChildren(...[['Total',data.tickets.length],['Pending',pending.length],['Critical',pending.filter(t=>t.priority==='Critical').length],['Resolved',data.tickets.length-pending.length]].map(([label,v])=>{const n=el('div','','metric');n.append(el('strong',v),el('span',label));return n;}));
}
$('mic').onclick=listen;
$('next').onclick=advance;
$('repeat').onclick=question;
$('reset').onclick=reset;
$('lang').onchange=()=>{ $('notice').textContent='';localize();question();refresh().catch(console.error);};
for(const [id,value] of Object.entries({north:'North',south:'South',yes:'yes',no:'no'}))$(id).onclick=()=>{$('speech').value=value;advance();};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{stopVoice();stopListening();for(const s of document.querySelectorAll('main section'))s.hidden=s.id!==b.dataset.tab;refresh().catch(console.error);};
localize();controls();$('prompt').textContent=words().problem;
refresh().catch(e=>$('notice').textContent=e.message);
