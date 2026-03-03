import type { Report } from '../App';
import { ShieldAlert, AlertTriangle, CheckCircle2, Bot } from 'lucide-react';

export default function Sidebar({ reports }: { reports: Report[] }) {

    const criticalCount = reports.filter(r => r.severity === 'CRITICAL').length;
    const highCount = reports.filter(r => r.severity === 'HIGH').length;
    const resolvedCount = reports.filter(r => r.status === 'RESOLVED').length;
    const totalCount = reports.length;

    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <h1><ShieldAlert color="var(--accent-blue)" /> Disaster Intelligence</h1>
                <p className="text-secondary" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>Live operations tracking</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card bg-critical border-critical">
                    <div className="stat-value text-critical">{criticalCount}</div>
                    <div className="stat-label flex items-center gap-1">
                        <AlertTriangle size={14} /> Critical Cases
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-value text-high">{highCount}</div>
                    <div className="stat-label">High Priority</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: 'var(--accent-blue)' }}>{totalCount}</div>
                    <div className="stat-label">Total Reports</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value text-low">{resolvedCount}</div>
                    <div className="stat-label flex items-center gap-1">
                        <CheckCircle2 size={14} /> Resolved
                    </div>
                </div>
            </div>

            <div className="flex-1 report-list">
                <h3 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                    Recent Live Reports
                </h3>

                {reports.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        No reports logged yet.<br />Simulate a report via Telegram Bot.
                    </div>
                ) : (
                    reports.slice().reverse().map(report => (
                        <div key={report.id} className="report-card">
                            <div className="report-header">
                                <span className="report-type">{report.issueType}</span>
                                <span className={`report-badge badge-${report.severity.toLowerCase()}`}>
                                    {report.severity}
                                </span>
                            </div>
                            <p className="report-desc">{report.description || 'No description provided.'}</p>

                            {report.geminiAnalysis && (
                                <div className="gemini-analysis">
                                    <Bot size={16} className="gemini-icon" />
                                    <span>{report.geminiAnalysis}</span>
                                </div>
                            )}

                            <div className="report-meta">
                                <span>Status: {report.status}</span>
                                <span>{new Date(report.createdAt).toLocaleTimeString()}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
