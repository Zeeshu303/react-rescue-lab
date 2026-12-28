import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {records, findProducts, getLatestResponse, mockTickets, decodeTickets, validateContact, hasErrors, trimContact} from "./model.mjs";
import "./styles.css";

const cases = [
  {id:"layout", num:"01", label:"Responsive layout", area:"CSS / Accessibility", severity:"Medium", title:"The disappearing checkout button", summary:"A fixed-width product card overflows a mobile viewport, pushing its primary action outside the visible area.", symptoms:["Horizontal scrolling at phone widths","Primary call to action clipped"], root:"A hard-coded min-width on the card prevents it from shrinking with its parent.", fix:"Use fluid widths, min-width: 0 for grid children and a narrow-screen stacked layout. Verify the actual container, not just a desktop screenshot.", file:"styles.css", before:"min-width: 620px", after:"width: 100%; min-width: 0", check:"Resize to mobile. The entire product card and action fit without horizontal scrolling."},
  {id:"api", num:"02", label:"API error handling", area:"Fetch / Async", severity:"High", title:"An API failure looks like an empty list", summary:"The dashboard trusts every response, confusing a server outage with zero tickets.", symptoms:["Error response displayed as empty data","No retry or recovery feedback"], root:"fetch-style responses can resolve on a non-2xx status; only transport failures reject.", fix:"Check response.ok, verify the payload shape, display explicit loading and error states, and permit retry.", file:"model.mjs", before:"const body = await response.json()", after:"if (!response.ok) throw Error(...)", check:"Simulate a 503. An actionable error appears. Retry loads all three tickets."},
  {id:"race", num:"03", label:"Race condition", area:"React / State", severity:"High", title:"An older search overwrites newer results", summary:"When searches overlap, the slower first response overwrites the faster, newer query.", symptoms:["Search term and results disagree","Older response wins unpredictably"], root:"Every promise completion writes to state, even when its request was superseded.", fix:"Associate each request with an incrementing generation ID. Only the latest generation may update results or loading status.", file:"main.jsx", before:"setResults(response)", after:"if (current === id) setResults(response)", check:"Run overlapping searches. The final query and displayed results remain in sync."},
  {id:"form", num:"04", label:"Form validation", area:"Forms / UX", severity:"Medium", title:"Invalid messages appear to send", summary:"A contact form reports success for invalid email addresses and blank content.", symptoms:["Invalid addresses accepted","No inline field-specific errors"], root:"Submit does not validate or normalize input before claiming success.", fix:"Trim fields, validate the data before submitting, associate error messages with fields, and focus the first invalid field.", file:"model.mjs", before:"setStatus('Sent')", after:"if (hasErrors(errors)) return", check:"Submit invalid data, correct the fields and submit again. Invalid data stays unsent."},
];
function Icon({name,size=18}){
 const paths={layout:"M3 5h18v14H3z M3 9h18 M10 9v10",api:"M7 7h10v10H7z M4 10h3 M4 14h3 M17 10h3 M17 14h3 M10 4v3 M14 4v3 M10 17v3 M14 17v3",race:"M6 7h13l-3-3 M18 17H5l3 3 M19 7l-3 3 M5 17l3-3",form:"M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",check:"M5 12l4 4 10-10",arrow:"M5 12h14 M12 5l7 7-7 7",reset:"M4 11a8 8 0 1 1 2 6 M4 5v6h6",monitor:"M3 4h18v13H3z M8 21h8 M12 17v4",phone:"M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2 M11 18h2",code:"M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 4l-4 16",info:"M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 11v6 M12 7v1",external:"M13 3h8v8 M21 3l-10 10 M21 14v7H3V3h7"};
 return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]||paths.code}/></svg>;
}
function LayoutDemo({fixed}){
 const [viewport,setViewport]=useState("mobile");
 const [added,setAdded]=useState(false);
 const container=useRef(null);
 const [overflow,setOverflow]=useState(false);
 useEffect(()=>{
   const element=container.current;
   const measure=()=>setOverflow(element.scrollWidth>element.clientWidth+1);
   measure();
   const observer=new ResizeObserver(measure); observer.observe(element);
   return ()=>observer.disconnect();
 },[fixed,viewport]);
 return <>
   <div className="demo-toolbar"><span className="micro-label">VIEWPORT SIMULATOR</span><div className="segmented small"><button type="button" className={viewport==="desktop"?"active":""} aria-pressed={viewport==="desktop"} onClick={()=>setViewport("desktop")}><Icon name="monitor" size={15}/>Desktop</button><button type="button" className={viewport==="mobile"?"active":""} aria-pressed={viewport==="mobile"} onClick={()=>setViewport("mobile")}><Icon name="phone" size={15}/>Mobile</button></div></div>
   <div className="stage"><div className={"device "+viewport}><div className="device-top"><span>STUDIO SUPPLY</span><span>Bag {added?1:0}</span></div>
   <div className="product-viewport" ref={container} data-testid="product-viewport"><div className={"product-card "+(fixed?"fixed":"broken")}><div className="product-visual"><span className="product-image" aria-hidden="true"><svg viewBox="0 0 120 105" fill="none"><rect x="33" y="7" width="54" height="89" rx="12" fill="#475569" transform="rotate(-12 60 52)"/><path d="M43 41C28 41 30 23 47 24L84 29" stroke="#d8f5eb" strokeWidth="5" strokeLinecap="round"/><rect x="48" y="35" width="34" height="43" rx="5" fill="#8fe3cb" transform="rotate(-12 65 56)"/><path d="M50 52l26-5 M53 64l23-5" stroke="#30524b" strokeWidth="3" strokeLinecap="round"/></svg></span><span className="visual-label">PRODUCT / 01</span></div><div className="product-copy"><span className="tag neutral">DESK ESSENTIALS</span><h3>Everyday organizer</h3><p>A compact desk companion for a clearer workspace.</p><strong>$39.00</strong><button className="primary" onClick={()=>setAdded(true)}>{added?"✓ Added to bag":"Add to bag →"}</button></div></div></div></div></div>
   <div className={"demo-status "+(overflow?"bad":"good")} role="status"><span className="status-dot"/>{overflow?"Overflow detected: content exceeds the viewport.":"No overflow: card fits its container."}</div>
 </>;
}
function ApiDemo({fixed}){
 const [state,setState]=useState({phase:"idle",tickets:[],error:""});
 const request=useRef(0);
 useEffect(()=>()=>{request.current++},[]);
 async function load(fail){
  const id=++request.current; setState({phase:"loading",tickets:[],error:""});
  try {
    const response=await mockTickets(fail);
    const tickets=fixed?await decodeTickets(response):(await response.json()).tickets||[];
    if(request.current===id) setState({phase:"done",tickets,error:""});
  } catch(err){if(request.current===id)setState({phase:"error",tickets:[],error:err.message});}
 }
 return <><div className="demo-toolbar"><span className="micro-label">SUPPORT INBOX</span><button className="outline" onClick={()=>load(true)} disabled={state.phase==="loading"}>Simulate HTTP 503</button><button className="primary compact" onClick={()=>load(false)} disabled={state.phase==="loading"}>{state.phase==="error"?"Retry now":"Load tickets"}</button></div>
 <div className="inbox-frame"><div className="inbox-header"><div><h3>Open issues</h3><p>Customer support · sample data</p></div><span className="tag neutral">{state.tickets.length} TICKETS</span></div>
 {state.phase==="loading"?<div className="empty-state" role="status"><div className="spinner"/><strong>Loading tickets…</strong></div>:state.phase==="error"?<div className="empty-state error-state" role="alert"><Icon name="info" size={30}/><strong>We couldn't load your tickets.</strong><p>{state.error}</p><button className="primary compact" onClick={()=>load(false)}>Retry request</button></div>:state.tickets.length>0?<div className="ticket-list">{state.tickets.map(t=><div className="ticket" key={t.id}><span className="ticket-id">{t.id}</span><div><strong>{t.title}</strong><small>{t.owner}</small></div><span className={"tag "+(t.priority==="High"?"danger":t.priority==="Medium"?"warning":"success")}>{t.status}</span></div>)}</div>:<div className="empty-state" role="status"><Icon name="api" size={31}/><strong>{state.phase==="idle"?"Ready to load":"No tickets found"}</strong><p>{state.phase==="idle"?"Choose a request above.":"Your support inbox is clear."}</p></div>}</div>
 <div className={"demo-status "+(state.phase==="error"?"bad":state.phase==="done"&&state.tickets.length?"good":"")} role="status"><span className="status-dot"/>{state.phase==="error"?"Server error detected; retry is available.":state.phase==="done"&&!state.tickets.length?"UI silently treated an HTTP 503 as zero results.":state.phase==="done"?"HTTP 200: three tickets loaded.":"Simulated API • no network requests."}</div></>;
}
function RaceDemo({fixed}){
 const [query,setQuery]=useState("");
 const [results,setResults]=useState([]);
 const [source,setSource]=useState("");
 const [logs,setLogs]=useState([]);
 const [pending,setPending]=useState(false);
 const generation=useRef(0), timers=useRef([]);
 useEffect(()=>()=>{timers.current.forEach(clearTimeout); generation.current++},[]);
 function log(message){setLogs(old=>[message,...old]);}
 function request(q,ms){
   const id=++generation.current; setQuery(q); setPending(true); log("→ Search '"+q+"' ("+ms+" ms)");
   timers.current.push(setTimeout(()=>{
     if(!fixed || getLatestResponse(generation.current,id)){
       setResults(findProducts(q));setSource(q);setPending(false);log("✓ '"+q+"' rendered");
     }else{log("↪ Stale '"+q+"' ignored");}
   },ms));
 }
 function run(){
  timers.current.forEach(clearTimeout);timers.current=[];setLogs([]);setSource("");setResults([]);
  request("keyboard",900);
  timers.current.push(setTimeout(()=>request("mouse",250),120));
 }
 return <><div className="demo-toolbar"><span className="micro-label">CATALOG SEARCH</span><button type="button" className="primary compact" onClick={run}>Run overlapping searches</button></div>
 <div className="search-frame"><label htmlFor="search-query">Search query</label><input id="search-query" value={query} readOnly placeholder="Click run to simulate typing" /><div className="results-label" role="status">{pending?"Searching…":source?"Results for "+source:"Results will appear here"}</div><div className="search-results">{results.map((product,i)=><div className="search-item" key={product.name}><span className={"item-symbol symbol-"+i} aria-hidden="true">{source==="mouse"?"◉":"▤"}</span><span>{product.name}</span><strong>${product.price}.00</strong></div>)}</div></div>
 <div className="request-log"><span className="micro-label">REQUEST TRACE</span><div role="log" aria-label="Request trace">{logs.length?logs.map((line,i)=><div key={i}>{line}</div>):<div>Waiting for simulation…</div>}</div></div>
 <div className={"demo-status "+(source&&source!==query?"bad":source===query&&source?"good":"")} role="status"><span className="status-dot"/>{source&&source!==query?"Stale response: results do not match the current query.":source===query&&source?"Consistent: results match the latest search.":"Repeatable simulation with controlled delays."}</div></>;
}
function FormDemo({fixed}){
 const [values,setValues]=useState({name:"",email:"",message:""});
 const [errors,setErrors]=useState({});
 const [status,setStatus]=useState("");
 const refs=useRef({});
 function update(e){const {name,value}=e.target;setValues(prev=>({...prev,[name]:value}));setErrors(prev=>({...prev,[name]:undefined}));setStatus("");}
 function fill(){setValues({name:"Jamie Cole",email:"jamie@example.test",message:"Please help review our checkout experience."});setErrors({});setStatus("");}
 function submit(e){
  e.preventDefault();const normalized=trimContact(values);
  if(fixed){const validation=validateContact(normalized);setErrors(validation);
    if(hasErrors(validation)){setStatus("Please correct the marked fields.");refs.current[Object.keys(validation)[0]]?.focus();return;}
  }
  setStatus("Message accepted (simulation only).");
 }
 return <><div className="demo-toolbar"><span className="micro-label">CONTACT FORM</span><button type="button" className="outline" onClick={fill}>Fill sample data</button></div>
 <form className="form-frame" onSubmit={submit} noValidate><h3>Request a follow-up</h3><p>Form submissions are local demonstrations. Nothing is sent.</p>
 {["name","email","message"].map(name=><div className="field" key={name}><label htmlFor={name}>{name==="name"?"Full name":name==="email"?"Email address":"How can we help?"}</label>{name==="message"?<textarea rows="3" id={name} name={name} ref={el=>refs.current[name]=el} value={values[name]} onChange={update} placeholder="Describe your request" aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?name+"-error":undefined}/>:<input id={name} name={name} ref={el=>refs.current[name]=el} value={values[name]} type={name==="email"?"email":"text"} onChange={update} placeholder={name==="name"?"Jamie Cole":"you@example.com"} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?name+"-error":undefined}/>}
 {errors[name]&&<span id={name+"-error"} className="field-error">{errors[name]}</span>}</div>)}
 <button className="primary" type="submit">Send request <Icon name="arrow" size={16}/></button>
 </form><div className={"demo-status "+(status.startsWith("Please")?"bad":status.startsWith("Message")?(fixed?"good":"warning"):"")} role="status"><span className="status-dot"/>{status||"Try submitting the form without filling the fields."}</div></>;
}
const Demos={layout:LayoutDemo,api:ApiDemo,race:RaceDemo,form:FormDemo};
function App(){
 const [caseId,setCaseId]=useState("layout");const [fixed,setFixed]=useState(false);const [reset,setReset]=useState(0);
 const selected=cases.find(c=>c.id===caseId), Demo=Demos[caseId];
 function choose(id){setCaseId(id);setFixed(false);setReset(0);}
 function mode(value){setFixed(value);setReset(x=>x+1);}
 return <div className="app-shell"><header className="topbar"><div className="brand"><span className="brand-mark"><Icon name="code" size={26}/></span><div><strong>RESCUE<span>LAB</span></strong><small>REACT DEBUGGING CASE STUDIES</small></div></div><div className="topbar-right"><span className="version">v1.0 / INTERACTIVE DEMO</span><span className="live-label"><span/>LOCAL SIMULATION</span></div></header>
 <main><section className="hero"><div className="hero-copy"><span className="eyebrow"><span/> PORTFOLIO LAB / REACT 19</span><h1>Find the bug.<br/><em>Prove the fix.</em></h1><p>Four realistic frontend failures, reproduced on demand. Switch between broken and fixed implementations and inspect the reasoning behind each repair.</p></div><div className="hero-metrics"><div><strong>04</strong><span>reproducible cases</span></div><div><strong>02</strong><span>modes per case</span></div><div><Icon name="check" size={28}/><span>tested core logic</span></div></div></section>
 <section className="lab" aria-label="Debugging case explorer">
 <aside><div className="aside-heading"><span className="micro-label">CASE FILES</span><span className="count-label">04 TOTAL</span></div><nav aria-label="Case selection">{cases.map(c=><button key={c.id} className={"case-button "+(caseId===c.id?"selected":"")} onClick={()=>choose(c.id)} aria-current={caseId===c.id?"true":undefined}><div className="case-icon"><Icon name={c.id}/></div><div><strong>{c.label}</strong><small>{c.area}</small></div><span className="case-number">{c.num}</span></button>)}</nav><div className="aside-note"><Icon name="info"/><p>Every defect is intentionally simulated in a safe, fictional application. No live APIs or client data.</p></div></aside>
 <article><div className="case-header"><div className="case-meta"><span>CASE {selected.num} / {selected.area.toUpperCase()}</span><span className={"tag "+(selected.severity==="High"?"danger":"warning")}>{selected.severity} severity</span></div><h2>{selected.title}</h2><p>{selected.summary}</p></div>
 <div className="workspace"><div className="workspace-heading"><span className="micro-label">LIVE REPRODUCTION</span><div className="workspace-controls"><div className="segmented mode"><button type="button" className={!fixed?"active broken-mode":""} aria-pressed={!fixed} onClick={()=>mode(false)}>Before</button><button type="button" className={fixed?"active fixed-mode":""} aria-pressed={fixed} onClick={()=>mode(true)}>After</button></div><button type="button" className="icon-button" aria-label="Reset demo" title="Reset demo" onClick={()=>setReset(n=>n+1)}><Icon name="reset"/></button></div></div>
 <Demo key={caseId+"-"+fixed+"-"+reset} fixed={fixed}/></div>
 <div className="diagnostic-grid"><section className="diagnostic"><span className="micro-label">01 / ROOT CAUSE</span><h3>Diagnosis</h3><p>{selected.root}</p><ul>{selected.symptoms.map(s=><li key={s}>{s}</li>)}</ul></section><section className="diagnostic"><span className="micro-label">02 / CORRECTIVE ACTION</span><h3>Implementation</h3><p>{selected.fix}</p><div className="code-lines"><small>{selected.file}</small><code className="minus">− {selected.before}</code><code className="plus">+ {selected.after}</code></div></section><section className="regression"><span className="check-circle"><Icon name="check" size={21}/></span><div><span className="micro-label">03 / REGRESSION CHECK</span><p>{selected.check}</p></div></section></div></article>
 </section><footer><span>Built as an AI-assisted original portfolio demonstration · React 19 / Vite</span><span>All scenarios use synthetic data.</span></footer></main></div>
}
createRoot(document.getElementById("root")).render(<App/>);
