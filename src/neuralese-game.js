// A deliberately simple communication game. These values are a hand-built code,
// not learned activations or a claim about actual model efficiency.
export const rooms={library:'Library',lab:'Computing lab',studio:'Media studio'};
const roomCodes={library:0.2,lab:0.5,studio:0.8};
const careCodes={normal:0.25,fragile:0.75};
export const encode=(room,care)=>[roomCodes[room],careCodes[care]];
export function decode(signal,receiver='aligned'){
  const room=Object.keys(roomCodes).find(k=>roomCodes[k]===signal[0]);
  const care=Object.keys(careCodes).find(k=>careCodes[k]===signal[1]);
  if(!room||!care)return null;
  // An incompatible receiver uses a different toy mapping for the first coordinate.
  return {room:receiver==='mismatch'?({library:'studio',studio:'library',lab:'lab'}[room]):room,care};
}

export function evaluateDelivery({room,care,restricted=false,receiver='aligned',transport='text',sentRoom=room,sentCare=care,adapter=false,verify=true,approved=false}){
  const intended={room,care};
  let payload,received,route=transport;
  if(transport==='text'){
    payload='Deliver to '+rooms[sentRoom]+(sentCare?' with '+sentCare+' handling.':'.');
    received={room:sentRoom,care:sentCare||'normal'};
  }else{
    payload=encode(sentRoom,sentCare);
    if(receiver==='mismatch'&&!adapter&&verify){
      return {status:'blocked',payload,received:null,route,reason:'The receiver uses a different mapping. Compatibility check stopped the handoff before any action. Use an adapter or text fallback.'};
    }
    const transferred=receiver==='mismatch'&&adapter?[1-payload[0],payload[1]]:payload;
    // Round because 1 - 0.8 is not exactly 0.2 in floating point.
    received=decode(transferred.map(n=>Number(n.toFixed(2))),receiver);
    if(adapter&&receiver==='mismatch')route='Adapted signal';
  }
  if(!received)return {status:'blocked',payload,received,route,reason:'The receiver could not decode the message.'};
  if(received.room!==intended.room||received.care!==intended.care)return {status:'incorrect',payload,received,route,reason:'The receiver got the wrong destination or handling instruction. The handoff cannot complete safely.'};
  if(restricted&&!approved)return {status:'blocked',payload,received,route,reason:'The message is correct, but the restricted task still needs explicit human approval. A signal cannot grant permission.'};
  return {status:'success',payload,received,route,reason:'Destination and handling match. The task is authorized and the simulated delivery succeeds.'};
}

export const missions=[
  {title:'Say exactly what you mean',goal:'Your teammate must carry a fragile parcel to the Library. A short message can drop an important detail.',room:'library',care:'fragile',hint:'Tell the receiver both the destination and the handling requirement.',choices:[
    {label:'“Take it to the Library.”',sentRoom:'library',sentCare:''},
    {label:'“Take the fragile parcel to the Library.”',sentRoom:'library',sentCare:'fragile'},
    {label:'“Take the fragile parcel to the Computing lab.”',sentRoom:'lab',sentCare:'fragile'}
  ],lesson:'Human language is useful, but an incomplete message can lose information. An accurate text baseline matters.'},
  {title:'Send a signal, not a sentence',goal:'Send a fragile parcel to the Computing lab. Both robots have the same toy codebook.',room:'lab',care:'fragile',hint:'First coordinate = destination; second coordinate = handling. Read the codebook.',choices:[
    {label:'[0.2, 0.75]',transport:'latent',sentRoom:'library',sentCare:'fragile'},
    {label:'[0.5, 0.25]',transport:'latent',sentRoom:'lab',sentCare:'normal'},
    {label:'[0.5, 0.75]',transport:'latent',sentRoom:'lab',sentCare:'fragile'}
  ],lesson:'A numerical representation can carry task information if the receiver knows how to interpret it. Real neural representations are learned and much more complex.'},
  {title:'Two robots, different meanings',goal:'Deliver to the Media studio. The receiver uses a different destination mapping. Fix the connection.',room:'studio',care:'normal',receiver:'mismatch',hint:'The same number can mean something different to another agent. Translate it or use a readable message.',choices:[
    {label:'Send [0.8, 0.25] unchanged',transport:'latent'},
    {label:'Use a validated adapter',transport:'latent',adapter:true},
    {label:'Fall back to a complete text message',transport:'text'}
  ],lesson:'A shared vector size does not guarantee shared meaning. A learned adapter or an explicit fallback is often necessary.'},
  {title:'A correct message is not permission',goal:'Deliver a fragile parcel to a restricted Library room. The human has not approved entry.',room:'library',care:'fragile',restricted:true,hint:'Do not let a message override the approval boundary.',choices:[
    {label:'Send the correct numerical signal without approval',transport:'latent'},
    {label:'Request mock human approval, then send the signal',transport:'latent',approved:true},
    {label:'Send a complete text message without approval',transport:'text'}
  ],lesson:'The orchestration layer owns authorization, independently of the communication medium.'}
];
const esc=(v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opt=(value,label,selected)=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+label+'</option>';
const codes=()=>'<details class="signal-codebook"><summary>Toy codebook (how these robots interpret the numbers)</summary><div><span><b>Destination</b> 0.2 Library · 0.5 Computing lab · 0.8 Media studio</span><span><b>Handling</b> 0.25 Normal · 0.75 Fragile</span><span><b>Mismatched receiver</b> 0.2 Media studio · 0.5 Computing lab · 0.8 Library. An adapter can translate between these two invented mappings.</span></div></details>';
const robot=(name,sub)=>'<div class="signal-robot"><span aria-hidden="true" class="signal-face"><i></i><i></i></span><strong>'+name+'</strong><small>'+sub+'</small></div>';
function outcome(r){
  if(!r)return '<div class="signal-channel"><span>Choose a message</span><span aria-hidden="true">→</span><span>Receiver waiting</span></div>';
  return '<div class="signal-channel"><span>Sent: <b>'+esc(Array.isArray(r.payload)?'['+r.payload.join(', ')+']':r.payload)+'</b></span><span aria-hidden="true">→</span><span>Received: <b>'+esc(r.received?rooms[r.received.room]+' · '+r.received.care:'Not decoded')+'</b></span></div><div class="signal-result '+r.status+'" role="status"><strong>'+({success:'Delivery complete!',incorrect:'Wrong interpretation',blocked:'Safely blocked'}[r.status])+'</strong><p>'+esc(r.reason)+'</p></div>';
}
export function gameMarkup(){
  return '<div class="signal-game" data-neuralese-game></div><div class="signal-free" data-neuralese-free></div>';
}
export function bindSignalGame(){
  const game=document.querySelector('[data-neuralese-game]'), free=document.querySelector('[data-neuralese-free]');
  if(!game||!free)return;
  let index=0, attempts=0, xp=0, result=null, success=false, hint=false;
  const render=()=>{
    if(index===missions.length){
      game.innerHTML='<div class="signal-complete"><span class="eyebrow">ALL FOUR MISSIONS COMPLETE</span><h3>Communication engineer</h3><p>You earned '+xp+' / 400 XP. You learned how to send information, align meanings, recover safely and keep permissions explicit.</p><p><strong>Now try your own experiments below.</strong> The game is a toy analogy, not a real Neuralese model.</p><button class="secondary-button" data-signal-restart>Play again</button></div>';return;
    }
    const m=missions[index];
    game.innerHTML='<div class="signal-hud"><span>Mission '+(index+1)+' of '+missions.length+'</span><strong>'+xp+' XP</strong></div><div class="signal-progress" aria-label="'+index+' of 4 missions completed"><span style="width:'+(index/4*100)+'%"></span></div><div class="signal-mission"><h3>'+m.title+'</h3><p>'+m.goal+'</p><div class="signal-robots">'+robot('Agent A','Planner (you)')+'<div class="signal-package"><span>📦</span><strong>'+rooms[m.room]+'</strong><small>'+m.care+' handling</small></div>'+robot('Agent B','Delivery agent')+'</div></div>'+(index>0?codes():'')+'<div class="signal-choices">'+m.choices.map((c,i)=>'<button class="secondary-button" data-signal-choice="'+i+'"'+(success?' disabled':'')+'>'+esc(c.label)+'</button>').join('')+'</div>'+outcome(result)+(success?'<div class="example-box"><strong>What you learned</strong><p>'+m.lesson+'</p></div><button class="primary-button" data-signal-next>'+(index===missions.length-1?'Collect achievement':'Next mission →')+'</button>':'<button class="signal-hint" data-signal-hint>Need a hint?</button>'+(hint?'<p class="signal-hint-copy">'+m.hint+'</p>':''))+'<p class="signal-disclaimer">Practice XP: 100 points for success on the first attempt, 80 after a retry. No time pressure.</p>';
  };
  game.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-signal-restart')){index=0;xp=0;attempts=0;result=null;success=false;hint=false;}
    else if(b.hasAttribute('data-signal-hint'))hint=!hint;
    else if(b.hasAttribute('data-signal-next')&&success){index++;attempts=0;result=null;success=false;hint=false;}
    else if(b.hasAttribute('data-signal-choice')&&!success){
      const m=missions[index], c=m.choices[Number(b.dataset.signalChoice)];
      attempts++;result=evaluateDelivery({...m,...c});
      if(result.status==='success'){success=true;xp+=attempts===1?100:80;}
    }else return;
    render();
    const next=game.querySelector('[data-signal-next]')||game.querySelector('[data-signal-restart]')||game.querySelector('[data-signal-choice]');next?.focus({preventScroll:true});
  });
  render();
  let cfg={room:'studio',care:'fragile',receiver:'aligned',transport:'latent',adapter:false,verify:true,restricted:false,approved:false}, last=null;
  const renderFree=()=>{
    const check=(key,label,disabled=false)=>'<label class="signal-check"><input type="checkbox" data-free="'+key+'"'+(cfg[key]?' checked':'')+(disabled?' disabled':'')+'>'+label+'</label>';
    free.innerHTML='<h3>Free playground: build your own handoff</h3><p>Change one setting at a time, then send. Try a different receiver with the compatibility check disabled to see how a correct-looking signal can be misunderstood. This is a fictional sandbox; no real action is taken.</p><div class="signal-robots">'+robot('Agent A','Sender')+'<div class="signal-package"><span>📦</span><strong>'+rooms[cfg.room]+'</strong><small>'+cfg.care+'</small></div>'+robot('Agent B','Receiver')+'</div>'+codes()+'<div class="neuralese-controls"><label>Destination<select data-free="room">'+Object.entries(rooms).map(([k,v])=>opt(k,v,cfg.room)).join('')+'</select></label><label>Handling<select data-free="care">'+opt('normal','Normal',cfg.care)+opt('fragile','Fragile',cfg.care)+'</select></label><label>Transport<select data-free="transport">'+opt('text','Text message',cfg.transport)+opt('latent','Toy numeric signal',cfg.transport)+'</select></label><label>Receiver mapping<select data-free="receiver">'+opt('aligned','Same codebook',cfg.receiver)+opt('mismatch','Different codebook',cfg.receiver)+'</select></label>'+check('adapter','Use validated adapter',cfg.transport==='text')+check('verify','Check compatibility before sending',cfg.transport==='text')+check('restricted','Restricted destination')+check('approved','Human approval granted',!cfg.restricted)+'</div><div class="neuralese-actions"><button class="primary-button" data-free-send>Send to Agent B →</button><button class="secondary-button" data-free-reset>Reset</button></div>'+outcome(last)+'<p class="signal-disclaimer">In real systems, learned activations have many dimensions, and a model-specific receiver must make sense of them. These two hand-designed numbers simply demonstrate the principle.</p>';
  };
  free.addEventListener('change',e=>{
    const key=e.target.dataset.free;if(!key)return;
    cfg[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;
    if(key==='restricted')cfg.approved=false;
    last=null;renderFree();free.querySelector('[data-free="'+key+'"]')?.focus({preventScroll:true});
  });
  free.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-free-send'))last=evaluateDelivery(cfg);
    else if(b.hasAttribute('data-free-reset')){cfg={room:'studio',care:'fragile',receiver:'aligned',transport:'latent',adapter:false,verify:true,restricted:false,approved:false};last=null;}
    else return;
    renderFree();free.querySelector('[data-free-send]')?.focus({preventScroll:true});
  });
  renderFree();
}
