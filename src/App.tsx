import { useEffect, useMemo, useState } from 'react'
import {
  Activity, HeartPulse, Wind, LayoutDashboard, UserRound, FlaskConical,
  ChartNoAxesCombined, Play, Pause, RotateCcw, ChevronRight, Dna, Info,
  Menu, X, Gauge, Waves, Clock3, CircleDot
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts'
import HumanModel from './HumanModel'
import { ATTRIBUTION } from 'open-anatomy-3d'
import type { AppUser } from './auth'
import { calculateSnapshot, explainPhysiology, type Inputs, type Scenario, type Snapshot, type PhysiologyInsight } from './physiology'

type Page = 'overview' | 'cardiovascular' | 'respiratory' | 'simulation' | 'profile' | 'analysis'
const initialInputs: Inputs = {
  baselineHr: 72, strokeVolume: 70, systolic: 120, diastolic: 80,
  respiratoryRate: 16, tidalVolume: 500,
}
const nav = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'cardiovascular', label: 'Cardiovascular', icon: HeartPulse },
  { id: 'respiratory', label: 'Respiratory', icon: Wind },
  { id: 'simulation', label: 'Simulation lab', icon: FlaskConical },
  { id: 'profile', label: 'Patient profile', icon: UserRound },
  { id: 'analysis', label: 'Research & analysis', icon: ChartNoAxesCombined },
] as const

function Metric({ label, value, unit, icon: Icon, accent = 'cyan', note }: {
  label: string, value: string | number, unit: string, icon: typeof Activity, accent?: string, note?: string
}) {
  return <div className="metric-card">
    <div className="metric-top"><span>{label}</span><span className={`metric-icon ${accent}`}><Icon size={17}/></span></div>
    <div className="metric-value">{value}<small>{unit}</small></div>
    {note && <div className="metric-note">{note}</div>}
  </div>
}

function Slider({ label, value, min, max, unit, onChange }: {
  label: string, value: number, min: number, max: number, unit: string, onChange: (n: number) => void
}) {
  return <label className="slider-control">
    <span>{label}<b>{value} {unit}</b></span>
    <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))}/>
    <span className="range-ends"><small>{min} {unit}</small><small>{max} {unit}</small></span>
  </label>
}

export default function App({ user, onSignOut }: { user: AppUser; onSignOut: () => void }) {
  const [page, setPage] = useState<Page>('overview')
  const [inputs, setInputs] = useState<Inputs>(() => {
    try { return { ...initialInputs, ...JSON.parse(localStorage.getItem(`oht-profile-${user.id}`) || '{}') } }
    catch { return initialInputs }
  })
  const [profileName, setProfileName] = useState('Demo profile')
  const [age, setAge] = useState(24)
  const [height, setHeight] = useState(175)
  const [weight, setWeight] = useState(68)
  const [scenario, setScenario] = useState<Scenario>('Resting')
  const [running, setRunning] = useState(false)
  const [time, setTime] = useState(0)
  const [history, setHistory] = useState<Snapshot[]>([])
  const [simulationChart, setSimulationChart] = useState<keyof Snapshot>('heartRate')
  const [mobileOpen, setMobileOpen] = useState(false)

  const snapshot = useMemo(() => calculateSnapshot(inputs, scenario, running ? time : Math.max(time, 18)), [inputs, scenario, time, running])
  const update = (key: keyof Inputs, value: number) => setInputs(old => ({ ...old, [key]: value }))

  useEffect(() => {
    localStorage.setItem(`oht-profile-${user.id}`, JSON.stringify(inputs))
  }, [inputs])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setTime(t => t + 1), 1000)
    return () => window.clearInterval(id)
  }, [running])

  useEffect(() => {
    if (!running) return
    setHistory(old => {
      const next = [...old, snapshot]
      return next.slice(-60)
    })
  }, [time, running]) // one point per simulation tick

  const start = () => {
    if (time === 0) setHistory([])
    setRunning(true)
  }
  const reset = () => { setRunning(false); setTime(0); setHistory([]) }
  const focus = page === 'cardiovascular' ? 'cardiovascular' : page === 'respiratory' ? 'respiratory' : 'overview'
  const title = nav.find(n => n.id === page)?.label ?? 'Overview'
  const chartData = history.length > 1 ? history : Array.from({ length: 12 }, (_, i) => calculateSnapshot(inputs, scenario, i * 2))
  const insights = useMemo(() => explainPhysiology(inputs, snapshot), [inputs, snapshot])

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Dna size={22}/></div><div><b>OpenHumanTwin</b><small>PHYSIOLOGY LAB <span>v0.2</span></small></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(item => {
        const Icon = item.icon
        return <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => { setPage(item.id); setMobileOpen(false) }}>
          <Icon size={18}/><span>{item.label}</span>{page === item.id && <ChevronRight size={15} className="nav-arrow"/>}
        </button>
      })}</nav>
      <div className="sidebar-bottom">
        <div className="status-dot"><i/> Prototype environment</div>
        <div className="version">EDUCATIONAL RESEARCH BUILD · 2026</div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
        <div><div className="eyebrow">DIGITAL PHYSIOLOGY / WORKSPACE</div><h1>{title}</h1></div>
        <div className="top-actions"><span className="live-indicator"><i/>{running ? 'SIMULATION RUNNING' : 'SYSTEM READY'}</span><span className="user-email" title={user.email}>{user.email}</span><button className="signout-button" onClick={onSignOut}>Sign out</button><div className="avatar">{(user.email[0] || 'U').toUpperCase()}</div></div>
      </header>

      <div className="page-content">
        {page === 'overview' && <>
          <div className="welcome-row"><div><h2>Human physiology, <em>in context.</em></h2><p>Explore selected physiological systems through an interactive computational model.</p></div><div className="profile-chip"><UserRound size={15}/>{profileName}</div></div>
          <div className="overview-grid">
            <section className="panel twin-panel">
              <div className="panel-heading"><div><span className="section-kicker">ANATOMICAL VISUALIZATION</span><h3>Human digital twin</h3></div><span className="model-tag"><CircleDot size={12}/> INTERACTIVE MODEL</span></div>
              <HumanModel focus="overview" heartRate={snapshot.heartRate} respiratoryRate={snapshot.respiratoryRate} tidalVolume={snapshot.tidalVolume}/>
              <div className="system-shortcuts">
                <button onClick={() => setPage('cardiovascular')}><span className="shortcut-dot heart"/>Cardiovascular<ChevronRight size={14}/></button>
                <button onClick={() => setPage('respiratory')}><span className="shortcut-dot lung"/>Respiratory<ChevronRight size={14}/></button>
              </div>
            </section>
            <section className="right-stack">
              <div className="panel summary-panel"><div className="panel-heading"><div><span className="section-kicker">CURRENT PROFILE</span><h3>Physiological snapshot</h3></div><span className="tiny-label">SIMULATED</span></div>
                <div className="metric-grid">
                  <Metric label="Heart rate" value={snapshot.heartRate} unit="BPM" icon={HeartPulse}/>
                  <Metric label="Blood pressure" value={`${snapshot.systolic}/${snapshot.diastolic}`} unit="mmHg" icon={Gauge}/>
                  <Metric label="Cardiac output" value={snapshot.cardiacOutput.toFixed(2)} unit="L/min" icon={Activity}/>
                  <Metric label="Respiratory rate" value={snapshot.respiratoryRate} unit="/min" icon={Wind}/>
                </div>
              </div>
              <div className="panel insight-panel"><div className="insight-icon"><Info size={17}/></div><div><b>About this prototype</b><p>Values are generated by simplified educational relationships. They are not clinical measurements or validated predictions.</p></div></div>
            </section>
          </div>
          <ExplanationPanel insights={insights} title="What is happening in the body?" subtitle="These explanations update automatically when you adjust a parameter."/>
          <div className="lower-grid">
            <section className="panel chart-panel"><div className="panel-heading"><div><span className="section-kicker">PHYSIOLOGICAL TREND</span><h3>Cardiovascular response</h3></div><span className="tiny-label">ILLUSTRATIVE</span></div><TrendChart data={chartData} dataKey="heartRate" color="#22d3ee" unit="BPM"/></section>
            <section className="panel quick-panel"><div className="panel-heading"><div><span className="section-kicker">QUICK CONTROLS</span><h3>Explore parameters</h3></div></div>
              <Slider label="Baseline heart rate" value={inputs.baselineHr} min={45} max={120} unit="BPM" onChange={v => update('baselineHr', v)}/>
              <Slider label="Respiratory rate" value={inputs.respiratoryRate} min={8} max={30} unit="/min" onChange={v => update('respiratoryRate', v)}/>
              <button className="text-button" onClick={() => setPage('profile')}>Edit full profile <ChevronRight size={15}/></button>
            </section>
          </div>
        </>}

        {page === 'cardiovascular' && <SystemPage title="Cardiovascular system" subtitle="Explore a simplified relationship between heart rate, stroke volume and cardiac output." color="heart">
          <div className="system-layout"><div className="panel organ-panel"><div className="panel-heading"><div><span className="section-kicker">SELECTED SYSTEM</span><h3>Heart visualization</h3></div><span className="model-tag">CARDIOVASCULAR</span></div><HumanModel focus="cardiovascular" heartRate={snapshot.heartRate} respiratoryRate={snapshot.respiratoryRate} tidalVolume={snapshot.tidalVolume} strokeVolume={inputs.strokeVolume} systolic={inputs.systolic} diastolic={inputs.diastolic}/></div>
            <div className="panel controls-panel"><div className="panel-heading"><div><span className="section-kicker">MODEL PARAMETERS</span><h3>Adjust inputs</h3></div></div>
              <Slider label="Heart rate" value={inputs.baselineHr} min={45} max={140} unit="BPM" onChange={v => update('baselineHr', v)}/>
              <Slider label="Stroke volume" value={inputs.strokeVolume} min={35} max={120} unit="mL" onChange={v => update('strokeVolume', v)}/>
              <Slider label="Systolic pressure" value={inputs.systolic} min={85} max={180} unit="mmHg" onChange={v => update('systolic', v)}/>
              <Slider label="Diastolic pressure" value={inputs.diastolic} min={50} max={110} unit="mmHg" onChange={v => update('diastolic', v)}/>
              <div className="equation-card"><span>MODEL RELATIONSHIP</span><strong>CO = HR × SV / 1000</strong><p>Cardiac output is calculated from heart rate and stroke volume.</p></div>
            </div></div>
          <div className="metric-grid four"><Metric label="Heart rate" value={snapshot.heartRate} unit="BPM" icon={HeartPulse}/><Metric label="Blood pressure" value={`${snapshot.systolic}/${snapshot.diastolic}`} unit="mmHg" icon={Gauge}/><Metric label="Stroke volume" value={inputs.strokeVolume} unit="mL" icon={Waves}/><Metric label="Cardiac output" value={snapshot.cardiacOutput.toFixed(2)} unit="L/min" icon={Activity}/></div>
          <ExplanationPanel insights={insights.filter(x => ['Heart rate','Stroke volume','Blood pressure','Calculated system outputs'].some(k => x.title.includes(k)))} title="Cardiovascular response" subtitle="How the selected values influence the heart and circulation in this model."/>
        </SystemPage>}

        {page === 'respiratory' && <SystemPage title="Respiratory system" subtitle="Explore breathing rate, tidal volume and minute ventilation." color="lung">
          <div className="system-layout"><div className="panel organ-panel"><div className="panel-heading"><div><span className="section-kicker">SELECTED SYSTEM</span><h3>Lung visualization</h3></div><span className="model-tag">RESPIRATORY</span></div><HumanModel focus="respiratory" heartRate={snapshot.heartRate} respiratoryRate={snapshot.respiratoryRate} tidalVolume={snapshot.tidalVolume}/><BreathingPulse rate={snapshot.respiratoryRate}/></div>
            <div className="panel controls-panel"><div className="panel-heading"><div><span className="section-kicker">MODEL PARAMETERS</span><h3>Adjust inputs</h3></div></div>
              <Slider label="Respiratory rate" value={inputs.respiratoryRate} min={8} max={35} unit="/min" onChange={v => update('respiratoryRate', v)}/>
              <Slider label="Tidal volume" value={inputs.tidalVolume} min={250} max={900} unit="mL" onChange={v => update('tidalVolume', v)}/>
              <div className="equation-card"><span>MODEL RELATIONSHIP</span><strong>VE = RR × TV / 1000</strong><p>Minute ventilation is calculated from respiratory rate and tidal volume.</p></div>
            </div></div>
          <div className="metric-grid four"><Metric label="Respiratory rate" value={snapshot.respiratoryRate} unit="/min" icon={Wind}/><Metric label="Tidal volume" value={snapshot.tidalVolume} unit="mL" icon={Waves}/><Metric label="Minute ventilation" value={snapshot.minuteVentilation.toFixed(2)} unit="L/min" icon={Activity}/><Metric label="Breathing pattern" value="Cyclic" unit="" icon={Activity}/></div>
          <ExplanationPanel insights={insights.filter(x => ['Respiratory rate','Tidal volume','Calculated system outputs'].some(k => x.title.includes(k)))} title="Respiratory response" subtitle="How breathing frequency and breath size affect ventilation in this model."/>
        </SystemPage>}

        {page === 'simulation' && <><div className="welcome-row"><div><h2>Simulation <em>laboratory.</em></h2><p>Run illustrative activity scenarios and observe how model variables change over time.</p></div><span className="tiny-label">DETERMINISTIC DEMO MODEL</span></div>
          <div className="simulation-layout"><section className="panel simulation-controls"><div className="panel-heading"><div><span className="section-kicker">SCENARIO CONFIGURATION</span><h3>Choose activity level</h3></div></div>
            {(['Resting', 'Light activity', 'Moderate activity'] as Scenario[]).map((s, i) => <button key={s} className={`scenario-option ${scenario === s ? 'selected' : ''}`} onClick={() => { setScenario(s); reset() }}><span className="scenario-number">0{i+1}</span><span><b>{s}</b><small>{['Baseline reference condition', 'Mild increase in model demand', 'Larger increase in model demand'][i]}</small></span><span className="scenario-radio"/></button>)}
            <div className="simulation-parameter-title"><span className="section-kicker">BASELINE PHYSIOLOGY</span><h3>Adjust simulation inputs</h3><p>These same six values drive the animated heart, vessels and lungs.</p></div>
            <Slider label="Heart rate" value={inputs.baselineHr} min={45} max={140} unit="BPM" onChange={v => update('baselineHr', v)}/>
            <Slider label="Stroke volume" value={inputs.strokeVolume} min={35} max={120} unit="mL/beat" onChange={v => update('strokeVolume', v)}/>
            <Slider label="Systolic pressure" value={inputs.systolic} min={85} max={180} unit="mmHg" onChange={v => update('systolic', v)}/>
            <Slider label="Diastolic pressure" value={inputs.diastolic} min={50} max={110} unit="mmHg" onChange={v => update('diastolic', v)}/>
            <Slider label="Respiratory rate" value={inputs.respiratoryRate} min={8} max={30} unit="breaths/min" onChange={v => update('respiratoryRate', v)}/>
            <Slider label="Tidal volume" value={inputs.tidalVolume} min={250} max={900} unit="mL/breath" onChange={v => update('tidalVolume', v)}/>
            <div className="simulation-actions"><button className="primary-button" onClick={start} disabled={running}><Play size={15}/> Start</button><button className="secondary-button" onClick={() => setRunning(false)} disabled={!running}><Pause size={15}/> Pause</button><button className="icon-button" onClick={reset} title="Reset"><RotateCcw size={16}/></button></div>
            <div className="elapsed"><Clock3 size={15}/>Elapsed time <b>{String(Math.floor(time/60)).padStart(2,'0')}:{String(time%60).padStart(2,'0')}</b></div>
          </section>
          <section className="panel simulation-results"><div className="panel-heading"><div><span className="section-kicker">LIVE MODEL OUTPUT</span><h3>Physiological response</h3></div><span className={`live-indicator ${running ? '' : 'muted'}`}><i/>{running ? 'RUNNING' : 'PAUSED'}</span></div>
            <HumanModel focus="overview" heartRate={snapshot.heartRate} respiratoryRate={snapshot.respiratoryRate} tidalVolume={snapshot.tidalVolume} strokeVolume={snapshot.strokeVolume} systolic={snapshot.systolic} diastolic={snapshot.diastolic}/>
            <div className="metric-grid simulation-metrics"><Metric label="Heart rate" value={snapshot.heartRate} unit="BPM" icon={HeartPulse}/><Metric label="Stroke volume" value={snapshot.strokeVolume} unit="mL/beat" icon={Waves}/><Metric label="Blood pressure" value={`${snapshot.systolic}/${snapshot.diastolic}`} unit="mmHg" icon={Gauge}/><Metric label="Respiratory rate" value={snapshot.respiratoryRate} unit="/min" icon={Wind}/><Metric label="Tidal volume" value={snapshot.tidalVolume} unit="mL/breath" icon={Waves}/><Metric label="Cardiac output" value={snapshot.cardiacOutput.toFixed(2)} unit="L/min" icon={Activity}/><Metric label="Minute ventilation" value={snapshot.minuteVentilation.toFixed(2)} unit="L/min" icon={Activity}/></div>
            <div className="simulation-chart-heading"><div className="chart-title">{({ heartRate: 'Heart rate', strokeVolume: 'Stroke volume', systolic: 'Systolic pressure', diastolic: 'Diastolic pressure', respiratoryRate: 'Respiratory rate', tidalVolume: 'Tidal volume', cardiacOutput: 'Cardiac output', minuteVentilation: 'Minute ventilation' } as Record<string, string>)[simulationChart] || 'Simulation trend'} over time</div><select aria-label="Choose simulation trend" value={String(simulationChart)} onChange={e => setSimulationChart(e.target.value as keyof Snapshot)}><option value="heartRate">Heart rate</option><option value="strokeVolume">Stroke volume</option><option value="systolic">Systolic pressure</option><option value="diastolic">Diastolic pressure</option><option value="respiratoryRate">Respiratory rate</option><option value="tidalVolume">Tidal volume</option><option value="cardiacOutput">Cardiac output</option><option value="minuteVentilation">Minute ventilation</option></select></div><TrendChart data={chartData} dataKey={simulationChart} color="#22d3ee" unit={({ heartRate: 'BPM', strokeVolume: 'mL/beat', systolic: 'mmHg', diastolic: 'mmHg', respiratoryRate: '/min', tidalVolume: 'mL/breath', cardiacOutput: 'L/min', minuteVentilation: 'L/min' } as Record<string, string>)[simulationChart] || ''}/>
          </section></div>
          <ExplanationPanel insights={insights} title="How the body is responding" subtitle="Current simulated values are compared with general adult resting reference ranges. Details update as you change inputs or activity level."/>
          <div className="disclaimer"><Info size={16}/> Scenario responses use simplified illustrative multipliers, not a validated exercise physiology model.</div>
        </>}

        {page === 'profile' && <><div className="welcome-row"><div><h2>Individual <em>profile.</em></h2><p>Configure a demonstration profile and adjust baseline model parameters.</p></div></div>
          <div className="profile-layout"><section className="panel profile-form"><div className="panel-heading"><div><span className="section-kicker">PROFILE SETTINGS</span><h3>Subject parameters</h3></div></div>
            <label className="field-label">Profile name<input value={profileName} onChange={e => setProfileName(e.target.value)}/></label>
            <div className="field-grid"><label className="field-label">Age (years)<input type="number" min="1" max="110" value={age} onChange={e => setAge(Number(e.target.value))}/></label><label className="field-label">Height (cm)<input type="number" min="80" max="230" value={height} onChange={e => setHeight(Number(e.target.value))}/></label><label className="field-label">Weight (kg)<input type="number" min="10" max="300" value={weight} onChange={e => setWeight(Number(e.target.value))}/></label></div>
            <div className="form-divider"/>
            <Slider label="Baseline heart rate" value={inputs.baselineHr} min={45} max={120} unit="BPM" onChange={v => update('baselineHr',v)}/>
            <Slider label="Stroke volume" value={inputs.strokeVolume} min={35} max={120} unit="mL" onChange={v => update('strokeVolume',v)}/>
            <Slider label="Respiratory rate" value={inputs.respiratoryRate} min={8} max={30} unit="/min" onChange={v => update('respiratoryRate',v)}/>
            <Slider label="Tidal volume" value={inputs.tidalVolume} min={250} max={900} unit="mL" onChange={v => update('tidalVolume',v)}/>
            <button className="primary-button save-button" onClick={() => { localStorage.setItem(`oht-profile-${user.id}`, JSON.stringify(inputs)); alert('Demo profile saved in this browser.') }}>Save profile <ChevronRight size={15}/></button>
          </section>
          <section className="panel profile-preview"><div className="profile-avatar"><UserRound size={34}/></div><span className="section-kicker">ACTIVE DEMO PROFILE</span><h3>{profileName || 'Unnamed profile'}</h3><div className="profile-facts"><span>Age <b>{age} years</b></span><span>Height <b>{height} cm</b></span><span>Weight <b>{weight} kg</b></span></div><div className="bmi-display"><small>Calculated BMI (informational)</small><strong>{height > 0 ? (weight / ((height/100)**2)).toFixed(1) : '—'}</strong></div><p className="muted-copy">This is a fictional demonstration profile. Do not enter real patient data.</p></section></div>
        </>}

        {page === 'analysis' && <><div className="welcome-row"><div><h2>Research & <em>analysis.</em></h2><p>Inspect the mathematical relationships and current illustrative model outputs.</p></div></div>
          <div className="analysis-grid"><section className="panel"><div className="panel-heading"><div><span className="section-kicker">CARDIOVASCULAR MODEL</span><h3>Cardiac output relationship</h3></div></div><div className="formula-large">CO = HR × SV / 1000</div><p className="muted-copy">Cardiac output is the volume of blood pumped by the heart per minute. This prototype estimates it from heart rate and stroke volume.</p><div className="analysis-values"><span>HR <b>{snapshot.heartRate} BPM</b></span><span>SV <b>{inputs.strokeVolume} mL</b></span><span>CO <b>{snapshot.cardiacOutput.toFixed(2)} L/min</b></span></div></section>
          <section className="panel"><div className="panel-heading"><div><span className="section-kicker">RESPIRATORY MODEL</span><h3>Minute ventilation relationship</h3></div></div><div className="formula-large">VE = RR × TV / 1000</div><p className="muted-copy">Minute ventilation is the total volume of air moved into or out of the lungs per minute, estimated here from respiratory rate and tidal volume.</p><div className="analysis-values"><span>RR <b>{snapshot.respiratoryRate} /min</b></span><span>TV <b>{snapshot.tidalVolume} mL</b></span><span>VE <b>{snapshot.minuteVentilation.toFixed(2)} L/min</b></span></div></section>
          <section className="panel analysis-wide"><div className="panel-heading"><div><span className="section-kicker">CURRENT MODEL STATE</span><h3>Output summary</h3></div><span className="tiny-label">SIMULATED DATA</span></div><div className="metric-grid four"><Metric label="Heart rate" value={snapshot.heartRate} unit="BPM" icon={HeartPulse}/><Metric label="Blood pressure" value={`${snapshot.systolic}/${snapshot.diastolic}`} unit="mmHg" icon={Gauge}/><Metric label="Cardiac output" value={snapshot.cardiacOutput.toFixed(2)} unit="L/min" icon={Activity}/><Metric label="Minute ventilation" value={snapshot.minuteVentilation.toFixed(2)} unit="L/min" icon={Wind}/></div></section></div>
          <div className="disclaimer"><Info size={16}/> This is an educational prototype. The scenario response equations are illustrative and have not been calibrated or validated against clinical datasets.</div>
        </>}
      </div>
      <footer className="footer"><span>OpenHumanTwin <b>v0.4</b></span><span>EDUCATIONAL PROTOTYPE · NOT FOR CLINICAL USE</span><span title={ATTRIBUTION}>Anatomy model attribution · CC BY 4.0</span></footer>
    </main>
  </div>
}

function ExplanationPanel({ insights, title, subtitle }: { insights: PhysiologyInsight[]; title: string; subtitle: string }) {
  return <section className="panel explanation-panel">
    <div className="panel-heading"><div><span className="section-kicker">LIVE PHYSIOLOGY EXPLANATION</span><h3>{title}</h3><p className="explanation-subtitle">{subtitle}</p></div><span className="tiny-label">RULE-BASED</span></div>
    <div className="explanation-grid">{insights.map((item, index) => <article className={`explanation-card ${item.status}`} key={`${item.title}-${index}`}>
      <div className="explanation-card-top"><b>{item.title}</b><span>{item.status === 'within-reference' ? 'REFERENCE' : item.status === 'above-reference' ? 'ABOVE RANGE' : item.status === 'below-reference' ? 'BELOW RANGE' : 'MODEL OUTPUT'}</span></div>
      <p className="explanation-summary">{item.summary}</p><p>{item.mechanism}</p>
    </article>)}</div>
    <p className="explanation-footnote">Reference bands are general adult resting comparisons, not diagnostic thresholds. Individual responses vary. This educational model does not diagnose or predict health outcomes.</p>
  </section>
}

function TrendChart({ data, dataKey, color, unit }: { data: Snapshot[], dataKey: keyof Snapshot, color: string, unit: string }) {
  return <div className="trend-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
    <defs><linearGradient id={`fill-${String(dataKey)}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.28}/><stop offset="95%" stopColor={color} stopOpacity={0.01}/></linearGradient></defs>
    <CartesianGrid stroke="#1b3045" strokeDasharray="3 4" vertical={false}/>
    <XAxis dataKey="time" tick={{ fill: '#71869b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}s`}/>
    <YAxis tick={{ fill: '#71869b', fontSize: 10 }} axisLine={false} tickLine={false} width={42}/>
    <Tooltip contentStyle={{ background: '#0d1b2b', border: '1px solid #263d53', borderRadius: 10, color: '#e6f1f8' }} formatter={(v) => [`${v} ${unit}`, String(dataKey)]} labelFormatter={v => `Time: ${v}s`}/>
    <Area type="monotone" dataKey={String(dataKey)} stroke={color} strokeWidth={2.2} fill={`url(#fill-${String(dataKey)})`} isAnimationActive={false}/>
  </AreaChart></ResponsiveContainer></div>
}
function SystemPage({ title, subtitle, children }: { title: string, subtitle: string, color: string, children: React.ReactNode }) {
  return <><div className="welcome-row"><div><h2>{title.split(' ')[0]} <em>module.</em></h2><p>{subtitle}</p></div><span className="tiny-label">MODEL MODULE / V0.4</span></div>{children}</>
}
function BreathingPulse({ rate }: { rate: number }) {
  return <div className="breathing-row"><span className="breathing-orb"/><div><b>Breathing visualization</b><small>{rate} cycles per minute · illustrative animation</small></div></div>
}