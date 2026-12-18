import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { runSuite } from '../src/builder-engine.js';
import { TEMPLATES } from '../src/builder-templates.js';
const data=await readFile('src/data.js','utf8');
const base=await readFile('src/data-base.js','utf8');
const production=await readFile('src/production-concepts.js','utf8');
const app=await readFile('src/app.js','utf8');
const builder=await readFile('src/builder.js','utf8');
const builderCss=await readFile('src/builder.css','utf8');
const conceptModes=await readFile('src/concept-modes.js','utf8');
const analytics=await readFile('src/analytics.js','utf8');
const analyticsConfig=await readFile('src/analytics-config.js','utf8');
const analyticsCss=await readFile('src/analytics.css','utf8');
const buildPopular=await readFile('scripts/build-popular.mjs','utf8');
const packageJson=await readFile('package.json','utf8');
const index=await readFile('index.html','utf8');
const css=await readFile('src/styles.css','utf8');
for(const file of ['src/app.js','src/builder.js','src/builder-engine.js','src/builder-templates.js','src/concept-modes.js','src/analytics-config.js','src/analytics.js','scripts/build-popular.mjs']) execFileSync(process.execPath,['--check',file],{stdio:'pipe'});

// Each template must start with exactly the intended failures, and the intended fixes must make every test pass.
const g=(check,extra={})=>({type:'guardrail',check,...extra});
const builderCases={
  router:{start:3,fix:w=>{w.steps.push(g('grounded'));}},
  rag:{start:1,fix:w=>{w.steps[0].topK=2;w.steps.splice(1,0,g('sanitize'));w.steps.push(g('grounded'));}},
  agent:{start:2,fix:w=>{w.steps.unshift(g('sanitize'));w.steps[1].maxIterations=4;w.steps.push(g('grounded'));}},
  evaluator:{start:2,fix:w=>{w.steps.push(g('grounded'));}},
  approval:{start:3,fix:w=>{w.steps[0]=g('allowlist',{domains:'campus.ac.uk'});},fixedPass:2},
  memory:{start:0,fix:w=>{w.steps.unshift(g('sanitize'));}}
};
const passing=(w,t)=>runSuite(w,t.tests).filter(r=>r.grade.pass).length;
const builderBehaviour=TEMPLATES.every(t=>{
  const c=builderCases[t.id], w=JSON.parse(JSON.stringify(t));
  c.fix(w);
  return passing(t,t)===c.start && passing(w,t)===(c.fixedPass??t.tests.length);
});
const misplaced=(()=>{const t=TEMPLATES.find(x=>x.id==='rag'),w=JSON.parse(JSON.stringify(t));w.steps.push(g('sanitize'));w.steps.unshift(g('grounded'));return passing(w,t)===1;})();

const checks=[
  ['core concept data', base.includes("'loop-engineering'") && base.includes("'mcp'") && base.includes("'agent-evaluation'")],
  ['production concept data', production.includes("'harness-engineering'") && production.includes("'ag-ui'") && production.includes("'context-compaction'") && production.includes("'adversarial-evaluation'")],
  ['expanded data integration', data.includes('productionConceptRows') && data.includes('agentEngineeringCategory') && data.includes('baseConcepts')],
  ['learning paths', data.includes('learningPaths')],
  ['projects', data.includes('projects')],
  ['quiz', data.includes('quizzes')],
  ['guide search', app.includes('askGuide') && app.includes('scoreConcepts')],
  ['builder route', app.includes("r.page==='build'") && app.includes('bindBuilder') && app.includes("['playground', 'research-lab']")],
  ['builder UI', builder.includes('builderPage') && builder.includes('data-run-tests') && builder.includes('tracePanel')],
  ['builder templates behave as designed', builderBehaviour],
  ['guardrail placement matters', misplaced],
  ['concept pages link to builder', app.includes('templateForConcept') && conceptModes.includes('data-open-build')],
  ['builder + concept modes loaded', index.includes('builder.css') && index.includes('concept-modes.js') && index.includes('concept-modes.css')],
  ['old labs removed', !index.includes('research-lab') && !index.includes('playground-')],
  ['builder responsive CSS', builderCss.includes('@media(max-width:760px)')],
  ['analytics config', analyticsConfig.includes("provider: 'goatcounter'") && analyticsConfig.includes('respectDoNotTrack') && analyticsConfig.includes('siteCode')],
  ['analytics tracking', analytics.includes('window.goatcounter.count') && analytics.includes('trackCurrentRoute') && analytics.includes('enhanceConceptCount')],
  ['Most Read UI', analytics.includes('enhanceMostRead') && analytics.includes('enhancePopularSort') && analyticsCss.includes('analytics-most-read')],
  ['Most Read build', buildPopular.includes('analytics-popular.json') && buildPopular.includes('concepts.length') && packageJson.includes('build-popular.mjs')],
  ['analytics loaded', index.includes('analytics.js') && index.includes('analytics.css')],
  ['responsive CSS', css.includes('@media (max-width:760px)')],
  ['Aptos stack', css.includes('Aptos')]
];
for(const [name,ok] of checks){ if(!ok) throw new Error(`Smoke test failed: ${name}`); console.log(`✓ ${name}`); }

// Neuralese module: exercise the real deterministic lab logic, not just text presence.
const { neuraleseConcept, neuraleseLesson, neuraleseQuestions, scenarios, simulateHandoff, encodeToy, decodeToy } = await import('../src/neuralese.js');
const { concepts, conceptById, learningPaths, projects } = await import('../src/data.js');
const assert = (ok,label) => { if(!ok) throw new Error('Neuralese: '+label); console.log('✓ Neuralese: '+label); };
assert(conceptById.neuralese.title===neuraleseConcept.title && concepts.filter(c=>c.id==='neuralese').length===1, 'concept registered');
assert(learningPaths.find(p=>p.id==='researcher').modules.includes('neuralese') && projects.find(p=>p.id==='latent-handoff-experiment').concepts.every(id=>conceptById[id]), 'path and project integration');
assert(['multi-agent-system','manager-vs-handoff','a2a-tasks-messages-artifacts','mcp','agent-evaluation'].every(id=>conceptById[id]), 'related concepts exist');
assert(Object.values(scenarios).every(s=>JSON.stringify(decodeToy(encodeToy(s.fields)))===JSON.stringify(s.fields)), 'toy vector encoding round-trip');
const textRun=simulateHandoff({mode:'text'}), latentRun=simulateHandoff({mode:'latent'});
assert(textRun.success && latentRun.success && textRun.calls===latentRun.calls && latentRun.trace.some(e=>e.vector) && textRun.trace.every(e=>!e.vector),'same task, distinct payloads');
const blocked=simulateHandoff({mode:'latent',compatible:false,fallback:false});
assert(!blocked.success && blocked.calls===0 && blocked.transport==='Blocked','incompatible receiver fails closed');
const recovered=simulateHandoff({mode:'latent',compatible:false,fallback:true});
assert(recovered.success && recovered.transport==='Structured text fallback','validated fallback');
assert(['text','latent'].every(mode=>!simulateHandoff({scenario:'booking',mode}).success && simulateHandoff({scenario:'booking',mode}).calls===0 && simulateHandoff({scenario:'booking',mode,approved:true}).success),'approval gate in both modes');
assert(!simulateHandoff({scenario:'booking',mode:'latent',compatible:false,fallback:true}).success,'fallback preserves approval requirement');
assert(neuraleseQuestions.length===6 && neuraleseQuestions.every(q=>q.options[q.answer] && q.why),'assessment answers and feedback');
const moduleMarkup=neuraleseLesson();
assert(moduleMarkup.includes('https://youtu.be/ngugiD9nClQ') && moduleMarkup.includes('data-neuralese-lab') && moduleMarkup.includes('data-neuralese-quiz') && moduleMarkup.includes('not a claim'),'lesson, video and interactive mount points');
assert(app.includes('neuraleseLesson()') && app.includes('bindNeuralese()') && index.includes('neuralese.css'),'app and style integration');

const { missions, evaluateDelivery, encode, decode, gameMarkup } = await import('../src/neuralese-game.js');
assert(missions.length===4 && missions.every(m=>m.choices.some(c=>evaluateDelivery({...m,...c}).status==='success')),'every beginner game mission has a successful solution');
assert(missions.every(m=>m.choices.some(c=>evaluateDelivery({...m,...c}).status!=='success')),'every mission includes meaningful failure choices');
assert(evaluateDelivery({room:'library',care:'fragile',sentCare:''}).status==='incorrect','text omission loses fragile handling');
assert(decode(encode('studio','fragile'),'aligned').room==='studio' && decode(encode('studio','fragile'),'mismatch').room==='library','toy decoder mapping changes meaning');
assert(evaluateDelivery({room:'studio',care:'fragile',receiver:'mismatch',transport:'latent'}).status==='blocked','compatibility check blocks mismatched signal');
assert(evaluateDelivery({room:'studio',care:'fragile',receiver:'mismatch',transport:'latent',verify:false}).status==='incorrect','unchecked mismatch decodes wrong destination');
assert(evaluateDelivery({room:'studio',care:'fragile',receiver:'mismatch',transport:'latent',adapter:true}).status==='success','adapter translates toy signal');
assert(evaluateDelivery({room:'library',care:'fragile',restricted:true,transport:'latent'}).status==='blocked' && evaluateDelivery({room:'library',care:'fragile',restricted:true,transport:'latent',approved:true}).status==='success','permission gate separate from signal');
assert(gameMarkup().includes('data-neuralese-game') && gameMarkup().includes('data-neuralese-free') && neuraleseLesson().includes('Learn by playing'),'game and free playground included in lesson');
