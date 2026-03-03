import { useState, Suspense, lazy } from 'react';
import type { Report } from '../App';
import { getCategoryTheme, getSeverityClass } from '../utils/helpers';
const VolMapPanel = lazy(() => import('./VolMapPanel'));

interface Props {
    currentUser: any;
    reports: Report[];
    onLogout: () => void;
    onAcceptCase: (id: string) => void;
    onRejectCase: (id: string) => void;
}

export default function VolDashboard({ currentUser, reports, onLogout, onAcceptCase, onRejectCase }: Props) {
    const [focusedReportId, setFocusedReportId] = useState<string | null>(null);

    const myAssignedCases = reports.filter(r => r.assignedVolId === currentUser.id);
    const activeCase = reports.find(r => r.id === focusedReportId) || myAssignedCases.find(r => r.status === 'ASSIGNED');

    const pendingReports = reports
        .filter(r => r.status === 'PENDING' || (r.status === 'ASSIGNED' && r.assignedVolId === currentUser.id))
        .sort((a, b) => {
            // Push assigned cases to the bottom
            if (a.status === 'ASSIGNED' && b.status !== 'ASSIGNED') return 1;
            if (a.status !== 'ASSIGNED' && b.status === 'ASSIGNED') return -1;
            // Otherwise sort by newest first
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

    const navigateToCase = (inc: Report) => {
        const lat1 = currentUser.latitude;
        const lon1 = currentUser.longitude;
        const lat2 = inc.latitude;
        const lon2 = inc.longitude;

        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat1},${lon1}&destination=${lat2},${lon2}&travelmode=driving&dir_action=navigate`;
        window.open(googleMapsUrl, '_blank');
    };

    return (
        <div className="screen active" id="vol-screen">
            <nav className="dash-nav">
                <div className="nav-logo">DisasterIQ</div>
                <div className="nav-sep"></div>
                <div className="nav-page-title">Volunteer Dashboard</div>
                <div className="nav-spacer"></div>
                <div className="vol-nav-info">
                    <div className="vol-avatar-sm">{currentUser.name[0]}</div>
                    <div className="online-pill"><div className="online-dot"></div> Online</div>
                    <button className="logout-btn" onClick={onLogout}>Sign out</button>
                </div>
            </nav>

            <div className="dash-body-layout">
                <div className="left-panel">
                    <div className="vol-profile-box">
                        <div className="vpb-top">
                            <div className="vol-avatar-lg">{currentUser.name[0]}</div>
                            <div>
                                <div className="vol-name">{currentUser.name}</div>
                                <div className="vol-id">{currentUser.id}</div>
                                <div className="vol-phone">{currentUser.phone}</div>
                                <div className="vol-skills">
                                    {currentUser.skills?.map((s: string) => <span key={s} style={{ marginRight: '4px' }}>{s}</span>)}
                                </div>
                            </div>
                        </div>
                        <div className="vol-stats-row">
                            <div className="vsr-item">
                                <div className="vsr-val">12</div>
                                <div className="vsr-label">DONE</div>
                            </div>
                            <div className="vsr-item">
                                <div className="vsr-val">{activeCase ? 1 : 0}</div>
                                <div className="vsr-label">ACTIVE</div>
                            </div>
                        </div>
                    </div>

                    <div className="requests-header">
                        <div className="rh-title">Citizen Requests</div>
                        <div className="rh-count">{reports.filter(r => r.status === 'PENDING').length} pending</div>
                    </div>

                    <div className="requests-list">
                        {pendingReports.length === 0 ? (
                            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--muted)', fontSize: '13px' }}>
                                No active requests. Waiting for incoming cases...
                            </div>
                        ) : (
                            pendingReports.map(inc => {
                                const meta = getCategoryTheme(inc.issueType);
                                const isMine = inc.assignedVolId === currentUser.id;

                                return (
                                    <div
                                        key={inc.id}
                                        className={`request-card-item ${isMine ? 'accepted' : ''}`}
                                        onClick={() => setFocusedReportId(inc.id)}
                                        style={focusedReportId === inc.id ? { border: '2px solid #2563EB', outline: '4px solid rgba(37,99,235,0.1)', transform: 'translateY(-2px)', cursor: 'pointer' } : { cursor: 'pointer' }}
                                    >
                                        <div className="rc-inner">
                                            <div className="rc-stripe" style={{ background: meta.color }}></div>
                                            <div className="rc-body">
                                                <div className="rc-top">
                                                    <span className={`rc-cat ${meta.css}`}>{meta.emoji} {meta.label}</span>
                                                    <span className="rc-time">{new Date(inc.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                                <div className="rc-title">{meta.emoji} {inc.issueType} Area</div>
                                                <div className="rc-desc">{inc.description || inc.geminiAnalysis}</div>
                                                <div className="rc-meta">
                                                    <span>📍 {inc.latitude ? `${inc.latitude.toFixed(2)}, ${inc.longitude?.toFixed(2)}` : 'Unknown'}</span>
                                                    <span>👥 ~{inc.peopleAffected || 1} people</span>
                                                    <span className={`sev ${getSeverityClass(inc.severity)}`}>{inc.severity.toUpperCase()}</span>
                                                </div>

                                                {inc.status === 'PENDING' ? (
                                                    <div className="rc-actions">
                                                        <button className="btn-accept" onClick={() => onAcceptCase(inc.id)}>✓ Accept</button>
                                                        <button className="btn-cancel">✕</button>
                                                    </div>
                                                ) : isMine ? (
                                                    <>
                                                        <div className="accepted-badge">✅ You accepted this case</div>
                                                        <div className="notif-strip show">📱 Citizen notified via Telegram bot</div>
                                                        <div className="rc-actions" style={{ marginTop: '10px' }}>
                                                            <button className="btn-nav" onClick={() => navigateToCase(inc)}>🚗 Google Maps</button>
                                                            <button className="btn-cancel" onClick={() => onRejectCase(inc.id)}>Reject</button>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div style={{ fontSize: '11px', color: 'var(--muted)', padding: '4px 0' }}>Assigned to another volunteer</div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="right-panel">
                    <div className="map-topbar">
                        <div className="map-title-chip">🗺 India — Live Map</div>
                        <div className="map-legend">
                            <div className="legend-item"><div className="legend-dot" style={{ background: '#1a1917' }}></div>You</div>
                            <div className="legend-item"><div className="legend-dot" style={{ background: 'var(--flood)' }}></div>Flood</div>
                            <div className="legend-item"><div className="legend-dot" style={{ background: 'var(--medical)' }}></div>Medical</div>
                            <div className="legend-item"><div className="legend-dot" style={{ background: 'var(--collapse)' }}></div>Collapse</div>
                        </div>
                    </div>
                    <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: 'var(--muted)' }}>Loading Maps Module...</div>}>
                        <VolMapPanel reports={reports} currentUser={currentUser} activeCase={activeCase} />
                    </Suspense>
                </div>
            </div>
        </div>
    );
}
