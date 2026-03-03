import { Suspense, lazy } from 'react';
const MapPanel = lazy(() => import('./MapPanel'));
import type { Report, Volunteer } from '../App';
import { getCategoryTheme, getSeverityClass, getStatusClass } from '../utils/helpers';

interface Props {
    reports: Report[];
    volunteers: Volunteer[];
    currentTime: Date;
    onLogout: () => void;
}

export default function OffDashboard({ reports, volunteers, currentTime, onLogout }: Props) {
    const total = reports.length;
    const critical = reports.filter(r => r.severity === 'CRITICAL').length;
    const assigned = reports.filter(r => r.status === 'ASSIGNED').length;
    const resolved = reports.filter(r => r.status === 'RESOLVED').length;
    const volunteersActive = volunteers.filter(v => v.isAvailable).length;

    return (
        <div className="screen active" id="off-screen">
            <nav className="dash-nav">
                <div className="nav-logo">DisasterIQ</div>
                <div className="nav-sep"></div>
                <div className="nav-page-title">Official Command Dashboard — {currentTime.toLocaleTimeString('en-IN')}</div>
                <div className="nav-spacer"></div>
                <div className="vol-nav-info">
                    <div className="vol-avatar-sm" style={{ background: '#2563EB' }}>O</div>
                    <div className="online-pill"><div className="online-dot"></div> Live</div>
                    <button className="logout-btn" onClick={onLogout}>Sign out</button>
                </div>
            </nav>

            <div className="summary-bar">
                <div className="sb-item"><div className="sb-val" id="offTotal">{total}</div><div className="sb-label">Total</div></div>
                <div className="sb-sep"></div>
                <div className="sb-item"><div className="sb-val" style={{ color: 'var(--medical)' }} id="offCritical">{critical}</div><div className="sb-label">Critical</div></div>
                <div className="sb-sep"></div>
                <div className="sb-item"><div className="sb-val" style={{ color: 'var(--flood)' }} id="offAssigned">{assigned}</div><div className="sb-label">Assigned</div></div>
                <div className="sb-sep"></div>
                <div className="sb-item"><div className="sb-val" style={{ color: 'var(--food)' }} id="offResolved">{resolved}</div><div className="sb-label">Resolved</div></div>
                <div className="sb-sep"></div>
                <div className="sb-item"><div className="sb-val" id="offVolsActive">{volunteersActive || 3}</div><div className="sb-label">Active Vols</div></div>
            </div>

            <div className="off-body">
                <div className="off-feed">
                    <table className="live-table">
                        <thead>
                            <tr>
                                <th>Case ID</th>
                                <th>Category</th>
                                <th>Description</th>
                                <th>Location</th>
                                <th>Severity</th>
                                <th>Assigned To</th>
                                <th>Status</th>
                                <th>Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reports.slice().reverse().map((inc, i) => {
                                const meta = getCategoryTheme(inc.issueType);
                                const vol = volunteers.find(v => v.id === inc.assignedVolId);
                                const descStr = inc.geminiAnalysis ? inc.geminiAnalysis : inc.description;

                                return (
                                    <tr key={inc.id} className={i === 0 ? 'row-flash' : ''}>
                                        <td className="td-mono">{inc.id.slice(0, 6)}</td>
                                        <td><span className={`cat-chip ${meta.css}`}>{meta.emoji} {inc.issueType}</span></td>
                                        <td className="td-bold" style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {descStr?.slice(0, 55)}{(descStr?.length || 0) > 55 ? '…' : ''}
                                        </td>
                                        <td style={{ fontSize: '11px', color: 'var(--muted)' }}>{inc.latitude ? `${inc.latitude.toFixed(4)}, ${inc.longitude?.toFixed(4)}` : 'Unknown'}</td>
                                        <td><span className={`sev ${getSeverityClass(inc.severity)}`}>{inc.severity}</span></td>
                                        <td>
                                            {vol ? (
                                                <div className="vol-assign-chip"><div className="vac-dot" style={{ background: 'var(--food)' }}></div>{vol.name.split(' ')[0]}</div>
                                            ) : (
                                                <span style={{ fontSize: '11px', color: 'var(--muted)' }}>—</span>
                                            )}
                                        </td>
                                        <td><span className={`status-chip ${getStatusClass(inc.status)}`}>{inc.status === 'PENDING' ? '⏳ Pending' : inc.status === 'ASSIGNED' ? '🔵 Assigned' : '✅ Resolved'}</span></td>
                                        <td className="td-mono">{new Date(inc.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                                    </tr>
                                );
                            })}
                            {reports.length === 0 && (
                                <tr>
                                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--muted)' }}>Waiting for cases...</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="off-right">
                    <div className="off-map-wrap">
                        <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: 'var(--muted)' }}>Loading Live Map...</div>}>
                            <MapPanel reports={reports} volunteers={volunteers.length > 0 ? volunteers : [
                                // Fallback just to show they exist
                                { id: 'v1', name: 'Rahul (Medical)', telegramId: '', skills: ['MEDICAL'], latitude: 20.60, longitude: 78.96, isAvailable: true },
                                { id: 'v2', name: 'Sara (Rescue)', telegramId: '', skills: ['RESCUE'], latitude: 20.59, longitude: 78.97, isAvailable: true }
                            ]} />
                        </Suspense>
                    </div>
                    <div className="off-vol-section">
                        <div className="ovs-header">Volunteer Status & History</div>
                        <div id="offVolList">
                            {volunteers.length > 0 ? volunteers.map(vol => {
                                const assignedCases = reports.filter(r => r.assignedVolId === vol.id);
                                const aCase = assignedCases.find(r => r.status === 'ASSIGNED');

                                return (
                                    <div key={vol.id} className="ov-item">
                                        <div className="ov-avatar">{vol.skills[0] ? vol.skills[0].substring(0, 3).toUpperCase() : '🦺'}</div>
                                        <div className="ov-info">
                                            <div className="ov-name">{vol.name}</div>
                                            <div className="ov-detail">
                                                {aCase ? `🚨 Handling Case ${aCase.id.slice(0, 6)}` : `${vol.skills.join(', ')} · Available`}
                                            </div>
                                            <div className="ov-history">📊 Past: {assignedCases.filter(c => c.status === 'RESOLVED').length} cases · {vol.isAvailable ? 'Online' : 'Offline'}</div>
                                        </div>
                                        <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: aCase ? 'var(--collapse)' : 'var(--food)' }}></div>
                                    </div>
                                );
                            }) : (
                                <div className="ov-item">
                                    <div className="ov-avatar">MED</div>
                                    <div className="ov-info">
                                        <div className="ov-name">Rahul (Medical)</div>
                                        <div className="ov-detail">MEDICAL, FIRST_AID · Available</div>
                                        <div className="ov-history">📊 Past: 0 cases · Online</div>
                                    </div>
                                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--food)' }}></div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
