import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowRight, Dna, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import App from './App'
import { clearDemoUser, getDemoUser, hasSupabaseConfig, setDemoUser, supabase, type AppUser } from './auth'

export default function AuthGate() {
  const [user, setUser] = useState<AppUser | null>(null)
  const [checking, setChecking] = useState(true)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) {
      setUser(getDemoUser())
      setChecking(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) setUser({ id: data.session.user.id, email: data.session.user.email || '' })
      setChecking(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { id: session.user.id, email: session.user.email || '' } : null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setMessage(''); setBusy(true)
    try {
      if (!email.trim() || password.length < 6) throw new Error('Enter a valid email and a password with at least 6 characters.')
      if (!supabase) {
        setUser(setDemoUser(email))
        setMessage('Demo session saved in this browser. Configure Supabase for real accounts and cross-device sign-in.')
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
        if (error) throw error
        if (data.session?.user) setUser({ id: data.session.user.id, email: data.session.user.email || email })
        else setMessage('Account created. Check your email to confirm the address, then sign in.')
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
        if (data.user) setUser({ id: data.user.id, email: data.user.email || email })
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.') }
    finally { setBusy(false) }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut()
    else clearDemoUser()
    setUser(null); setPassword(''); setMessage('')
  }

  if (checking) return <div className="auth-loading"><div className="brand-mark"><Dna size={22}/></div><span>Restoring your workspace…</span></div>
  if (user) return <App user={user} onSignOut={signOut} />

  return <div className="auth-screen">
    <div className="auth-glow auth-glow-one"/><div className="auth-glow auth-glow-two"/>
    <div className="auth-brand"><div className="brand-mark"><Dna size={22}/></div><div><b>OpenHumanTwin</b><small>COMPUTATIONAL PHYSIOLOGY LAB</small></div></div>
    <div className="auth-layout">
      <section className="auth-intro"><div className="auth-kicker"><Activity size={14}/> PERSONALIZED PHYSIOLOGY WORKSPACE</div><h1>Your physiology.<br/><em>One connected view.</em></h1><p>Sign in to return to your digital twin workspace, explore physiological systems and run research simulations.</p>
        <div className="auth-feature"><span><ShieldCheck size={17}/></span><div><b>Your workspace, remembered</b><small>Return to your account with a persistent sign-in session.</small></div></div>
        <div className="auth-feature"><span><Activity size={17}/></span><div><b>Explore connected systems</b><small>Cardiovascular and respiratory prototype modules.</small></div></div>
      </section>
      <section className="auth-card"><div className="auth-card-top"><span className="section-kicker">WELCOME TO OPENHUMANTWIN</span><h2>{mode === 'login' ? 'Sign in' : 'Create your account'}</h2><p>{mode === 'login' ? 'Continue to your physiology workspace.' : 'Create an account to keep your workspace accessible.'}</p></div>
        <div className="auth-tabs"><button className={mode === 'login' ? 'selected' : ''} onClick={() => {setMode('login');setError('');setMessage('')}}>Sign in</button><button className={mode === 'signup' ? 'selected' : ''} onClick={() => {setMode('signup');setError('');setMessage('')}}>Create account</button></div>
        <form onSubmit={submit} className="auth-form"><label>Email address<span className="auth-input"><Mail size={16}/><input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} required/></span></label><label>Password<span className="auth-input"><LockKeyhole size={16}/><input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" value={password} onChange={e=>setPassword(e.target.value)} minLength={6} required/></span></label>
          {error && <div className="auth-error">{error}</div>}{message && <div className="auth-message">{message}</div>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in to workspace' : 'Create account'}<ArrowRight size={16}/></button>
        </form>
        <div className="auth-footnote"><LockKeyhole size={13}/>{hasSupabaseConfig ? 'Secure email and password authentication' : 'Local demo sign-in · this browser only'}</div>
      </section>
    </div>
    <div className="auth-bottom">OPENHUMANTWIN · EDUCATIONAL PROTOTYPE · NOT FOR CLINICAL USE</div>
  </div>
}
