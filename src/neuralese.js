import { gameMarkup, bindSignalGame } from './neuralese-game.js';

export const neuraleseConcept = {
  id: 'neuralese',
  category: 'agent-engineering',
  level: 'advanced',
  title: 'Neuralese & Latent Agent-to-Agent Communication',
  short: 'Can two AI agents share information without talking in words? Play four missions to find out, then explore the research and engineering behind it.',
  keywords: ['neuralese','neaurlese','latent reasoning','latent communication','agent-to-agent','agent to agent tasks','hidden states','continuous thought','KV cache','Coconut','LatentMAS','Cache-to-Cache','Interlat'],
  analogy: 'Imagine two robots. One can say “Deliver the parcel to the library”, or send a numerical signal the other robot understands. The idea is to share information without first turning it into words.',
  why: 'A language model already computes numerical activations. Decoding them to text then encoding that text again can discard useful information and add generation work. Researchers ask whether compatible agents can bypass some of that process.',
  how: ['A planner receives a goal and its constraints.', 'Run the sender model and capture the chosen internal representations.', 'Check compatibility and transform the representation if required.', 'Condition the receiving model on the representation and the explicit task envelope.', 'Validate the returned evidence and actions outside the model.'],
  example: 'A research planner delegates retrieval to a specialist, passes task context to a critic and asks a writer to produce a readable report. The orchestration layer retains the task ID, evidence, budget, permissions and status.',
  mistake: 'Assuming two arbitrary vectors can be passed between arbitrary models, or that opaque state is equivalent to encryption or trustworthy reasoning.',
  when: 'Research or prototype this when model internals are accessible, there is a compatible receiver, and task quality, latency, resource use and safety can be measured against text or structured-message baselines.',
  practice: 'Use the lab to compare text and toy numerical handoffs for the same task. Change model compatibility and authorization, inspect the trace, and explain why a verified fallback matters.'
};

export const neuraleseReferences = [
  {year:2017, title:'Translating Neuralese', authors:'Andreas, Dragan & Klein', url:'https://aclanthology.org/P17-1022/', note:'Early learned inter-agent communication; investigates how to interpret messages by their effect on a listening agent.'},
  {year:2024, title:'Training Large Language Models to Reason in a Continuous Latent Space (Coconut)', authors:'Hao et al.', url:'https://arxiv.org/abs/2412.06769', note:'Feeds a final-layer hidden state back as the next input embedding within one model. This is latent reasoning, not itself a multi-agent protocol.'},
  {year:2025, title:'Cache-to-Cache: Direct Semantic Communication Between Large Language Models', authors:'Fu et al.', url:'https://arxiv.org/abs/2510.03215', note:'Projects and combines sender and receiver key/value attention caches using a learned mechanism. Reported performance depends on the evaluated models and tasks.'},
  {year:2025, title:'Latent Collaboration in Multi-Agent Systems (LatentMAS)', authors:'Zou et al.', url:'https://arxiv.org/abs/2511.20639', note:'Uses latent thought generation and shared latent working memory in a training-free framework. The reported benchmark results are not a guarantee for arbitrary agents.'},
  {year:2026, title:'Enabling Agents to Communicate Entirely in Latent Space (Interlat)', authors:'Du et al.', url:'https://aclanthology.org/2026.acl-long.1248/', note:'Transfers sender hidden-state sequences to a receiving actor through a communication adapter, with learned compression for compact messages.'}
];

export const neuraleseQuestions = [
  {q:'Which statement distinguishes latent reasoning from latent communication?', options:['Both always require two agents.','Reasoning can stay inside one model; communication transfers representations between agents.','Both are ordinary text compression.'], answer:1, why:'Coconut demonstrates an internal reasoning loop; inter-agent methods additionally transfer state across a system boundary.'},
  {q:'What is a KV cache in a transformer?', options:['Cached attention keys and values from previous positions.','A universally readable dictionary of thoughts.','An encrypted transcript of tool calls.'], answer:0, why:'A cache holds attention tensors that help avoid recomputing prior context. Its layout and semantics depend on the model.'},
  {q:'What if the receiver cannot interpret the sender’s latent representation?', options:['Execute anyway: all vectors mean the same thing.','Silently truncate the tensor.','Use a validated adapter or fall back to a structured message.'], answer:2, why:'Identical shapes alone cannot establish semantic compatibility; validate model versions, alignment and task outcomes.'},
  {q:'Which information should remain explicit at a delegation boundary?', options:['Task ID, permissions, schema, status and evidence references.','Only the sender activation tensor.','Only the final human-readable answer.'], answer:0, why:'A task contract and evidence trace remain necessary for accountability and safe tool use.'},
  {q:'Why are the numerical values in this lab not genuine Neuralese?', options:['Because all latent methods transmit English.','They are hand-designed toy features, not neural activations computed by a model.','Because real models cannot exchange tensors.'], answer:1, why:'The lab is a deterministic illustration of a handoff contract; actual methods need model access and evaluation.'},
  {q:'How should a research team test a proposed latent communication system?', options:['Count fewer visible words and declare success.','Use a single successful demo.','Compare task accuracy, evidence fidelity, latency, bandwidth, compute and control failures against matched baselines.'], answer:2, why:'Efficiency and reliability depend on the entire system, including tensor transfer and receiver computation.'}
];

export const scenarios = {
  research: {
    title:'Research assistant', goal:'Find credible evidence on AI in higher education and draft a supported summary.',
    worker:'Researcher', action:'Retrieve candidate evidence', result:'Two candidate sources found in a fictional local dataset; the critic accepts one and rejects the other.',
    output:'Draft a cautious summary using the accepted evidence. No actual papers were retrieved.',
    fields:[1,0,2,1], details:'Retrieve evidence, read-only, maximum two calls, verify evidence before writing.'
  },
  booking: {
    title:'University room booking', goal:'Prepare a room-booking request for a teaching workshop.',
    worker:'Booking agent', action:'Submit a booking request', result:'A fictional room is eligible; no real booking is made.',
    output:'A simulated booking request is submitted after approval; no external system is contacted.',
    fields:[2,1,1,1], details:'Prepare booking, write action, maximum one call, verify availability and obtain approval.'
  }
};

// Pedagogical encoding only: these four dimensions are manually defined task features,
// not learned hidden states, embeddings, attention tensors or model inference.
export function encodeToy(fields) {
  return fields.map((v,i)=>Number((v * [0.41,0.67,0.24,0.83][i]).toFixed(2)));
}
export function decodeToy(vector) {
  return vector.map((v,i)=>Math.round(v/[0.41,0.67,0.24,0.83][i]));
}

export function simulateHandoff({scenario='research', mode='text', compatible=true, fallback=true, approved=false}={}) {
  const s=scenarios[scenario];
  if(!s || !['text','latent'].includes(mode)) throw new Error('Unknown lab configuration');
  const vector=encodeToy(s.fields);
  const envelope='Task '+(scenario==='research'?'R-01':'B-01')+' · owner: Planner · receiver: '+s.worker+' · permission: '+(s.fields[1]?'approval required':'read only')+' · call budget: '+s.fields[2];
  const trace=[{agent:'Planner',status:'Prepared',detail:'Goal: '+s.goal, payload:envelope}];
  let transport=mode==='latent'?'Toy numerical handoff':'Text handoff';
  if(mode==='latent'&&!compatible) {
    trace.push({agent:'Orchestrator',status:'Rejected',detail:'Receiver schema/model version does not match the sender. Do not interpret the vector.', vector});
    if(!fallback) return {trace,transport:'Blocked',outcome:'Blocked: incompatible handoff',success:false,calls:0};
    transport='Structured text fallback';
    trace.push({agent:'Orchestrator',status:'Recovered',detail:'Use the original authorized task contract, not a guess at opaque values.',payload:s.details});
  } else if(mode==='latent') {
    const decoded=decodeToy(vector);
    trace.push({agent:s.worker,status:'Received',detail:'Toy receiver recovered the four predefined features: '+decoded.join(', ')+'.',vector});
  } else {
    trace.push({agent:s.worker,status:'Received',detail:'Receiver reads a human-readable delegation message.',payload:s.details});
  }
  trace.push({agent:'Critic / policy gate',status:'Checked',detail:'Check task identity, scope, call budget and the requirement for independent verification.'});
  if(s.fields[1]&&!approved) {
    trace.push({agent:'Policy gate',status:'Awaiting approval',detail:'Write action blocked: a valid approval is required. No simulated tool call is made.'});
    return {trace,transport,outcome:'Awaiting approval — no action taken',success:false,calls:0};
  }
  trace.push({agent:s.worker,status:'Executed (mock)',detail:s.action+'. '+s.result});
  trace.push({agent:'Critic → Writer',status:'Verified (mock)',detail:s.output});
  return {trace,transport,outcome:'Completed in simulation',success:true,calls:s.fields[2]};
}

const section=(heading,body)=>'<section class="lesson-section neuralese-section"><div><h2>'+heading+'</h2>'+body+'</div></section>';
const link=(url,text)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+text+'</a>';
const cells=arr=>arr.map(x=>'<span>'+x+'</span>').join('');
export function neuraleseLesson() {
  return '<div class="neuralese-module">'+
  section('Learn by playing: Agent Signal Challenge',
    '<div class="example-box"><strong>Neuralese in one minute</strong><p>Imagine two robots delivering a parcel. One can send the other an English sentence, or share a numerical signal that the receiver understands. Real AI already represents information as numbers internally. Researchers are exploring whether agents can pass some of those representations directly instead of writing every intermediate message. Try the game first; the technical explanation comes afterwards.</p></div><p>Play as the planning agent. Complete four missions by selecting messages, translating incompatible signals and protecting task permissions. You will receive feedback after every attempt.</p>'+gameMarkup()+
    '<details class="signal-pedagogy"><summary>For educators: how the game supports learning</summary><p>Clear goals, progressive challenge, immediate corrective feedback, retries, mastery-based experience points and a final free-play sandbox make the underlying decisions visible. The missions are game-based learning; the XP and achievement are motivational mechanics, not assessment of real model performance. See <a href="https://doi.org/10.1007/s10648-019-09498-w" target="_blank" rel="noopener noreferrer">Sailer and Homner (2020), The Gamification of Learning: a Meta-analysis</a>.</p></details>')+
  section('Continue with the video',
    '<div class="neuralese-video"><div><span class="eyebrow">VIDEO BY OMER RAZA</span><h3>Researchers are teaching AI to stop thinking in words</h3><p>Watch the introduction, then distinguish latent reasoning from agent-to-agent communication.</p>'+link('https://youtu.be/ngugiD9nClQ','Watch on YouTube →')+'</div><a class="neuralese-play" href="https://youtu.be/ngugiD9nClQ" target="_blank" rel="noopener noreferrer" aria-label="Watch the introductory video">▶</a></div><p class="neuralese-note">The video opens on YouTube; no third-party video is loaded until you choose to watch.</p>'+
    '<div class="example-box"><strong>Learning objectives</strong><ul><li>Distinguish tokens, hidden states, latent reasoning and latent communication.</li><li>Explain a compatible sender-to-receiver handoff and task delegation envelope.</li><li>Compare design choices, failure modes and evaluation metrics through a deterministic lab.</li></ul></div>')+
  section('What is Neuralese?',
    '<p>Neuralese is an informal term for learned, machine-oriented communication rather than ordinary natural language. In early multi-agent research, agents learned numerical messages to coordinate behavior. Today some LLM research explores direct exchange of hidden states or attention caches. These methods are related, but there is no single standard Neuralese encoding.</p><p>Language models already use numbers internally, even when they produce text. “Stop thinking in words” is an accessible metaphor for avoiding some intermediate token generation, not a claim that models have human thoughts or that language disappears from their inputs, tools or outputs.</p>'+
    '<div class="neuralese-grid"><article><h3>Tokens</h3><p>Discrete IDs representing text fragments. Easy to transmit, inspect and decode.</p></article><article><h3>Hidden states</h3><p>Context-dependent vectors at model layers and sequence positions; their meaning depends on the trained model.</p></article><article><h3>Latent reasoning</h3><p>Carry a continuous state through additional reasoning steps within one model without decoding every intermediate step to text.</p></article><article><h3>Latent communication</h3><p>Transfer internal representations to another compatible model or agent so it can condition its computation on them.</p></article></div>')+
  section('How the communication works',
    '<div class="neuralese-architecture"><h3>Text-mediated handoff</h3><div class="neuralese-flow">'+cells(['Sender model','Decode tokens','Text message','Tokenize / encode','Receiver model'])+'</div><h3>Latent handoff (research)</h3><div class="neuralese-flow">'+cells(['Sender state','Extract tensor','Adapter / interface','Receiver conditioning'])+'</div><p class="neuralese-note">Both paths also require an explicit task envelope, a runtime and evidence checks.</p></div>'+
    '<ol><li><strong>Compute:</strong> the sender processes its goal, context and state. A transformer produces vectors at each layer and position.</li><li><strong>Extract:</strong> choose a representation, for example a final-layer sequence H with shape [positions, hidden width], or the key/value tensors cached by attention.</li><li><strong>Align:</strong> match model/checkpoint versions, shapes, positions, precision and semantics. A learned adapter may project the sender representation into the receiver space; matching shape alone is insufficient.</li><li><strong>Inject:</strong> the receiver consumes the aligned state as a latent prefix, input representation or cache, depending on the method. It runs its own computation to produce a decision or action.</li><li><strong>Validate:</strong> an external runtime checks permissions, tool arguments, budgets, evidence and task completion. A human-facing answer can still be generated in text.</li></ol>'+
    '<div class="example-box"><strong>Technical distinction</strong><p>A text embedding API usually produces a vector for retrieval or similarity search; it does not normally expose the internal activations required for these handoffs. Actual experiments may require open weights, custom inference code, access to hidden states or K/V caches, and model-specific adapters. Typical hosted chat APIs do not offer arbitrary cross-model state injection.</p></div>')+
  section('Delegating tasks between agents',
    '<p>Consider a university research workflow: a planner delegates information retrieval to a researcher, a critic checks the evidence, and a writer produces a human-readable report. A latent payload may carry reasoning context, but the workflow must still define what is being requested and who is responsible.</p>'+
    '<div class="neuralese-grid"><article><h3>Task envelope</h3><pre>task_id: R-01\nowner: planner\nreceiver: researcher\nscope: read-only\nbudget: 2 calls\nstatus: delegated</pre></article><article><h3>Payload + evidence</h3><p>Text, structured JSON or a compatible latent tensor can carry context. Store evidence IDs, model and adapter versions, results and approval status separately. Never let hidden state grant authority.</p></article></div>'+
    '<p><strong>A2A vs Neuralese:</strong> A2A describes interoperable discovery, tasks, messages and artifacts. MCP connects applications to tools and context. Neither is a universal specification for transferring LLM activations. A private experimental latent transport may exist beneath an explicit orchestration contract; use validated text or structured fallback across incompatible systems.</p>')+
  section('Interactive lab: text vs latent handoffs',
    '<div data-neuralese-lab></div>')+
  section('Research methods and evidence',
    '<p>These papers address different points in the research journey, from learned communication and single-model reasoning to direct inter-model and multi-agent collaboration.</p><div class="neuralese-papers">'+neuraleseReferences.map(r=>'<article><span class="eyebrow">'+r.year+' · '+r.authors+'</span><h3>'+link(r.url,r.title)+'</h3><p>'+r.note+'</p></article>').join('')+'</div><p class="neuralese-note">Reported improvements are specific to the experimental conditions in the papers. They should not be treated as general performance guarantees.</p>')+
  section('Benefits, risks and engineering controls',
    '<div class="neuralese-grid"><article><h3>Potential benefits</h3><ul><li>Avoid intermediate decoding and re-encoding.</li><li>Preserve details discarded by text summaries.</li><li>Share reasoning context for collaborative tasks.</li></ul></article><article><h3>Open challenges</h3><ul><li>Tensor bandwidth, memory and compute may exceed text costs.</li><li>Model and checkpoint incompatibility.</li><li>Harder interpretation, debugging and auditing.</li><li>Hidden state can encode sensitive information or malicious instructions; it is not encryption.</li></ul></article></div><div class="warning-box"><strong>Design for accountability</strong><p>Enforce authorization outside the models. Log task IDs, model versions, state schema, tool calls and evidence references. Limit tensor access, avoid retaining sensitive states unnecessarily, use validated fallbacks, and require human approval for consequential actions.</p></div>')+
  section('Evaluate a real system',
    '<p>Run the same tasks on a single-agent baseline, natural-language multi-agent collaboration, structured messages and latent collaboration. Keep tools, task set, model versions and budgets comparable; include mismatches, adversarial context and unavailable resources.</p><div class="neuralese-grid"><article><h3>Effectiveness</h3><p>Task completion, correctness, evidence quality, constraint violations, failure recovery.</p></article><article><h3>Efficiency</h3><p>End-to-end latency, generated tokens, tensor bytes, peak memory, compute and cost. Count encoding, transfer and receiving computation.</p></article></div><p>Report uncertainty and failure cases, not just successful runs. Compare multiple seeds or repeated runs where outputs vary.</p>')+
  section('Knowledge assessment','<div data-neuralese-quiz></div>')+
  '</div>';
}

export function bindNeuralese() {
  const lab=document.querySelector('[data-neuralese-lab]');
  const quiz=document.querySelector('[data-neuralese-quiz]');
  if(!lab||!quiz)return;
  bindSignalGame();
  const config={scenario:'research',mode:'text',compatible:true,fallback:true,approved:false};
  let visible=0;
  const renderLab=()=>{
    const model=simulateHandoff(config);
    const s=scenarios[config.scenario];
    const done=visible>=model.trace.length;
    const selected=(a,b)=>a===b?' selected':'';
    const checked=v=>v?' checked':'';
    lab.innerHTML='<div class="neuralese-lab"><div class="warning-box"><strong>Simulation, not live AI</strong><p>The four numerical dimensions below are hand-coded mock features. They are not real neural activations, a learned adapter, live inference or measured performance. All tools and results are fictional.</p></div>'+
      '<div class="neuralese-controls"><label>Task scenario<select data-lab-key="scenario">'+Object.entries(scenarios).map(([k,v])=>'<option value="'+k+'"'+selected(k,config.scenario)+'>'+v.title+'</option>').join('')+'</select></label><label>Communication<select data-lab-key="mode"><option value="text"'+selected('text',config.mode)+'>Natural language</option><option value="latent"'+selected('latent',config.mode)+'>Toy latent</option></select></label>'+
      '<label><input type="checkbox" data-lab-key="compatible"'+checked(config.compatible)+(config.mode==='text'?' disabled':'')+'> Compatible sender and receiver</label><label><input type="checkbox" data-lab-key="fallback"'+checked(config.fallback)+(config.mode==='text'?' disabled':'')+'> Allow structured fallback</label><label><input type="checkbox" data-lab-key="approved"'+checked(config.approved)+(config.scenario==='research'?' disabled':'')+'> Human approves mock write action</label></div>'+
      '<div class="example-box"><strong>Task</strong><p>'+s.goal+'</p></div><div class="neuralese-actions"><button class="primary-button" data-lab-next'+(done?' disabled':'')+'>'+(visible===0?'Start handoff':done?'Finished':'Next event')+'</button><button class="secondary-button" data-lab-run'+(done?' disabled':'')+'>Run all</button><button class="secondary-button" data-lab-reset>Reset</button></div>'+
      '<div class="neuralese-trace" aria-live="polite"><p class="neuralese-note">'+visible+' / '+model.trace.length+' events displayed</p>'+model.trace.slice(0,visible).map(t=>'<article><div><strong>'+t.agent+'</strong><span>'+t.status+'</span></div><p>'+t.detail+'</p>'+(t.payload?'<pre>'+t.payload+'</pre>':'')+(t.vector?'<div class="neuralese-vector" aria-label="Toy numeric vector">'+t.vector.map((v,i)=>'<span><small>f'+(i+1)+'</small><b>'+v.toFixed(2)+'</b></span>').join('')+'</div>':'')+'</article>').join('')+(done?'<div class="example-box"><strong>'+model.outcome+'</strong><p>Transport: '+model.transport+' · Mock tool calls: '+model.calls+'</p></div>':'')+'</div><p class="neuralese-note">Try the same task in both modes. Then turn off compatibility and fallback, or try the booking scenario without approval. Compare what is preserved and where the workflow stops. No time, token or cost savings are claimed by this toy model.</p></div>';
  };
  lab.addEventListener('change',e=>{
    const key=e.target.dataset.labKey;if(!key)return;
    config[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;
    visible=0;
    if(key==='scenario')config.approved=false;
    renderLab();
    lab.querySelector('[data-lab-key="'+key+'"]')?.focus();
  });
  lab.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const length=simulateHandoff(config).trace.length;
    if(b.hasAttribute('data-lab-next'))visible=Math.min(length,visible+1);
    else if(b.hasAttribute('data-lab-run'))visible=length;
    else if(b.hasAttribute('data-lab-reset'))visible=0;
    else return;
    const type=Array.from(b.attributes).find(a=>a.name.startsWith('data-lab-'))?.name;
    renderLab();
    const next=lab.querySelector('['+type+']');
    (next?.disabled?lab.querySelector('[data-lab-reset]'):next)?.focus();
  });
  renderLab();

  let answers=Array(neuraleseQuestions.length).fill(null);
  const renderQuiz=()=>{
    const count=answers.filter(x=>x!==null).length;
    const score=answers.filter((x,i)=>x===neuraleseQuestions[i].answer).length;
    quiz.innerHTML='<div class="neuralese-quiz"><p aria-live="polite"><strong>'+count+' / '+neuraleseQuestions.length+' answered</strong>'+(count===neuraleseQuestions.length?' · Score: '+score+'/'+count:'')+'</p>'+neuraleseQuestions.map((q,i)=>'<fieldset><legend>'+(i+1)+'. '+q.q+'</legend>'+q.options.map((o,j)=>'<button class="secondary-button '+(answers[i]!==null?(j===q.answer?'is-correct':j===answers[i]?'is-wrong':''):'')+'" data-nq="'+i+'" data-answer="'+j+'"'+(answers[i]!==null?' disabled':'')+'>'+o+'</button>').join('')+(answers[i]!==null?'<p class="neuralese-feedback">'+(answers[i]===q.answer?'Correct. ':'Not quite. ')+q.why+'</p>':'')+'</fieldset>').join('')+'<button class="secondary-button" data-nq-reset>Restart assessment</button></div>';
  };
  quiz.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-nq-reset'))answers=Array(neuraleseQuestions.length).fill(null);
    else if(b.hasAttribute('data-nq')){const i=Number(b.dataset.nq);if(answers[i]!==null)return;answers[i]=Number(b.dataset.answer);}
    else return;
    const index=b.dataset.nq;
    renderQuiz();
    const target=index===undefined?quiz.querySelector('[data-nq="0"]'):quiz.querySelector('[data-nq="'+(Number(index)+1)+'"]:not(:disabled)')||quiz.querySelector('[data-nq-reset]');
    target?.focus();
  });
  renderQuiz();
}
