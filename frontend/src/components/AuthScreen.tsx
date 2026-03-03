import { useState } from 'react';
import type { Volunteer } from '../App';

interface Props {
    onLoginOfficial: () => void;
    onLoginVolunteer: (vol: Volunteer) => void;
}

export default function AuthScreen({ onLoginOfficial, onLoginVolunteer }: Props) {
    const [role, setRole] = useState<'volunteer' | 'official'>('volunteer');
    const [mode, setMode] = useState<'login' | 'signup'>('login');

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

    const [errorMSG, setErrorMSG] = useState('');

    const toggleSkill = (skill: string) => {
        setSelectedSkills(prev =>
            prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
        );
    };

    const doAuth = () => {
        setErrorMSG('');
        if (mode === 'signup') {
            if (role === 'volunteer' && selectedSkills.length === 0) {
                setErrorMSG('Please select at least one skill.');
                return;
            }
            if (!fullName || !email || !password || !phone) {
                setErrorMSG('Please fill all required fields.');
                return;
            }

            const newVol = {
                email,
                password,
                name: fullName,
                phone,
                id: `VOL-${Date.now().toString().slice(-4)}`,
                skills: selectedSkills,
                latitude: 13.0600 + Math.random() * 0.1,
                longitude: 80.15 + Math.random() * 0.1,
                isAvailable: true
            };
            onLoginVolunteer(newVol);
            return;
        }

        // LOGIN
        if (role === 'official') {
            if (email === 'official@test.com' && password === 'pass123') {
                onLoginOfficial();
            } else {
                setErrorMSG('Invalid credentials. Demo: official@test.com / pass123');
            }
            return;
        }

        if (email === 'volunteer@test.com' && password === 'pass123') {
            onLoginVolunteer({
                email: 'volunteer@test.com',
                name: 'Karthik Selvam',
                id: 'VOL-KS01',
                skills: ['Rescue'],
                phone: '+91 98765 43210',
                latitude: 13.0685,
                longitude: 80.1714,
                isAvailable: true
            });
        } else {
            setErrorMSG('Invalid credentials. Demo: volunteer@test.com / pass123');
        }
    };

    return (
        <div className="screen active" id="auth-screen">
            <div className="auth-left">
                <div className="auth-logo">
                    <div className="logo-mark">🛡</div>
                    <div>
                        <div className="logo-text">DisasterIQ</div>
                        <span className="logo-sub">Response Network</span>
                    </div>
                </div>
                <h1 className="auth-headline">Respond<br />faster.<br /><em>Save lives.</em></h1>
                <p className="auth-desc">AI-powered disaster coordination connecting citizens, volunteers, and officials in real time across India.</p>
                <div className="auth-stats">
                    <div className="auth-stat"><div className="as-val">2.4k</div><div className="as-label">VOLUNTEERS</div></div>
                    <div className="auth-stat"><div className="as-val">18m</div><div className="as-label">AVG RESPONSE</div></div>
                    <div className="auth-stat"><div className="as-val">94%</div><div className="as-label">RESOLVE RATE</div></div>
                    <div className="auth-stat"><div className="as-val">28</div><div className="as-label">DISTRICTS</div></div>
                </div>
            </div>

            <div className="auth-right">
                <div className="auth-card">
                    <div className="role-tabs">
                        <button className={`role-tab ${role === 'volunteer' ? 'active' : ''}`} onClick={() => setRole('volunteer')}>🦺 Volunteer</button>
                        <button className={`role-tab ${role === 'official' ? 'active' : ''}`} onClick={() => setRole('official')}>🏛 Official</button>
                    </div>

                    <div className="auth-mode-toggle">
                        <button className={`mode-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Sign In</button>
                        <button className={`mode-btn ${mode === 'signup' ? 'active' : ''}`} onClick={() => setMode('signup')}>Sign Up</button>
                    </div>

                    {errorMSG && <div className="error-msg" style={{ display: 'block' }}>{errorMSG}</div>}

                    <div className="auth-form-title">{mode === 'signup' ? 'Create account' : 'Welcome back'}</div>
                    <div className="auth-form-sub">{mode === 'signup' ? `Register as a ${role}` : `Sign in to your ${role} account`}</div>

                    {mode === 'signup' && (
                        <div id="signupExtraFields">
                            <div className="field-group">
                                <label className="field-label">Full Name</label>
                                <input className="field-input" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="e.g. Karthik Selvam" />
                            </div>
                            <div className="field-group">
                                <label className="field-label">Phone Number</label>
                                <input className="field-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                            </div>
                            {role === 'volunteer' && (
                                <div id="skillSection">
                                    <label className="field-label" style={{ marginBottom: '8px', display: 'block' }}>Your Skills</label>
                                    <div className="skill-grid">
                                        {['Rescue', 'Medical', 'Technical', 'Logistics', 'Relief', 'Swimmer'].map(s => (
                                            <div
                                                key={s}
                                                className={`skill-chip ${selectedSkills.includes(s) ? 'selected' : ''}`}
                                                onClick={() => toggleSkill(s)}
                                            >
                                                {s}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="field-group">
                        <label className="field-label">Email Address</label>
                        <input className="field-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
                    </div>
                    <div className="field-group">
                        <label className="field-label">Password</label>
                        <input className="field-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={(e) => { if (e.key === 'Enter') doAuth() }} />
                    </div>

                    <button className="auth-submit" onClick={doAuth}>{mode === 'signup' ? 'Create Account →' : 'Sign In →'}</button>

                    <div className="auth-footer">
                        {mode === 'signup' ? (
                            <>Already have an account? <span className="auth-link" onClick={() => setMode('login')}>Sign in</span></>
                        ) : (
                            <>Don't have an account? <span className="auth-link" onClick={() => setMode('signup')}>Sign up free</span></>
                        )}
                    </div>

                    <div className="auth-footer" style={{ marginTop: '8px', fontSize: '11px', color: 'var(--muted)' }}>
                        Demo: volunteer@test.com / pass123 &nbsp;|&nbsp; official@test.com / pass123
                    </div>
                </div>
            </div>
        </div>
    );
}
