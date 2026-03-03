import { useState, useEffect } from 'react';
import { Circle } from 'react-leaflet';
import { createPortal } from 'react-dom';
import type { Report } from '../App';

interface Props {
    report: Report;
    onClose: () => void;
}

export default function LocationFloodSimulator({ report, onClose }: Props) {
    const [isSimulating, setIsSimulating] = useState(false);
    const [waterLevel, setWaterLevel] = useState(0);
    const maxLevel = 8;
    const [hasTriggeredAlert, setHasTriggeredAlert] = useState(false);

    useEffect(() => {
        let timer: ReturnType<typeof setInterval>;
        if (isSimulating && waterLevel < maxLevel) {
            timer = setInterval(() => {
                setWaterLevel(prev => {
                    const next = prev + 1;
                    if (next >= maxLevel) {
                        setIsSimulating(false);
                        return maxLevel;
                    }
                    return next;
                });
            }, 3000);
        }
        return () => clearInterval(timer);
    }, [isSimulating, waterLevel]);

    useEffect(() => {
        if (waterLevel >= maxLevel && !hasTriggeredAlert) {
            setHasTriggeredAlert(true);
            try {
                fetch('http://localhost:5000/api/trigger-alert', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ alert: 'REGION_FULLY_INUNDATED', level: waterLevel, reportId: report.id })
                }).catch(e => console.log('Mock Alert Triggered', e));
            } catch (e) {
                console.log(e);
            }
        }
    }, [waterLevel, hasTriggeredAlert, report]);

    const remainingLevels = maxLevel - waterLevel;
    const estimatedTime = remainingLevels * 3;
    const progressPercent = (waterLevel / maxLevel) * 100;

    let riskLevel = 'LOW';
    let riskColor = '#10B981'; // green
    if (waterLevel >= 3 && waterLevel < 6) {
        riskLevel = 'MEDIUM';
        riskColor = '#F59E0B'; // orange
    } else if (waterLevel >= 6) {
        riskLevel = 'HIGH';
        riskColor = '#EF4444'; // red
    }
    const currentOpacity = Math.min((waterLevel / maxLevel) * 0.6, 0.6);

    const sidePanel = (
        <div
            style={{
                position: 'fixed',
                top: 0,
                right: 0,
                width: '380px',
                height: '100vh',
                backgroundColor: '#FFFFFF',
                boxShadow: '-4px 0 25px rgba(0,0,0,0.1)',
                zIndex: 99999, // extremely high z-index
                display: 'flex',
                flexDirection: 'column',
                fontFamily: 'var(--sans), "DM Sans", sans-serif',
                borderLeft: '1px solid #E5E7EB',
                animation: 'slideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
        >
            <style>
                {`
                @keyframes slideIn {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
                `}
            </style>

            <div style={{ padding: '24px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '18px', color: '#16150F' }}>Flood Command Center</div>
                <button onClick={onClose} style={{ background: '#F3F4F6', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', cursor: 'pointer', color: '#4B5563', transition: 'background 0.2s' }}>&times;</button>
            </div>

            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
                <div style={{ marginBottom: '24px' }}>
                    <div style={{ fontSize: '11px', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px', fontWeight: 600 }}>Location Name</div>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: '#16150F' }}>Zone {report.id.slice(0, 4)} Affected Area</div>
                </div>

                <div style={{ marginBottom: '24px' }}>
                    <div style={{ fontSize: '11px', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px', fontWeight: 600 }}>Incident Type</div>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: '#16150F' }}>🌊 {report.issueType.toUpperCase()}</div>
                </div>

                <div style={{ padding: '24px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div style={{ fontSize: '11px', color: '#6B7280', fontWeight: 700 }}>CURRENT WATER LEVEL</div>
                        <div style={{ fontSize: '28px', fontWeight: 800, color: '#16150F', lineHeight: 1 }}>{waterLevel}<span style={{ fontSize: '16px', color: '#6B7280', fontWeight: 600 }}>m</span></div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                        <div style={{ fontSize: '11px', color: '#6B7280', fontWeight: 700 }}>RISK STATUS</div>
                        <div style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 700, backgroundColor: riskColor + '22', color: riskColor }}>
                            {riskLevel}
                        </div>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#4B5563', fontWeight: 700, marginBottom: '8px' }}>
                            <span>FLOOD PROGRESS</span>
                            <span>{Math.round(progressPercent)}%</span>
                        </div>
                        <div style={{ height: '8px', width: '100%', background: '#E5E7EB', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${progressPercent}%`, background: riskColor, transition: 'width 0.3s ease, background-color 0.3s ease' }}></div>
                        </div>
                    </div>

                    <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', fontWeight: 700, color: waterLevel >= maxLevel ? '#EF4444' : '#4B5563' }}>
                        {waterLevel >= maxLevel ? (
                            '🚨 Region Fully Inundated 🚨'
                        ) : (
                            `Estimated Full Inundation in: ${estimatedTime} seconds`
                        )}
                    </div>
                </div>
            </div>

            {/* Sticky bottom footer for buttons so they are always visible! */}
            <div style={{ padding: '24px', borderTop: '1px solid #E5E7EB', backgroundColor: '#FFFFFF' }}>
                {waterLevel < maxLevel ? (
                    <button
                        onClick={() => setIsSimulating(!isSimulating)}
                        style={{
                            width: '100%',
                            backgroundColor: isSimulating ? '#EF4444' : '#2563EB',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '14px',
                            fontSize: '14px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'background 0.2s',
                            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.2)'
                        }}
                    >
                        {isSimulating ? 'Pause Simulation' : (waterLevel > 0 ? 'Resume Simulation' : 'Start Simulation')}
                    </button>
                ) : (
                    <button
                        onClick={() => {
                            setWaterLevel(0);
                            setIsSimulating(false);
                            setHasTriggeredAlert(false);
                        }}
                        style={{
                            width: '100%',
                            backgroundColor: '#F3F4F6',
                            color: '#4B5563',
                            border: '1px solid #D1D5DB',
                            borderRadius: '8px',
                            padding: '14px',
                            fontSize: '14px',
                            fontWeight: 700,
                            cursor: 'pointer'
                        }}
                    >
                        Reset Simulator
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <>
            {/* Draw a subtle local flood circle around this marker when level > 0 */}
            {waterLevel > 0 && report.latitude && report.longitude && (
                <Circle
                    center={[report.latitude, report.longitude]}
                    radius={500 + (waterLevel * 250)} // Radius expands based on water level
                    pathOptions={{ color: riskColor, fillColor: '#2563EB', fillOpacity: currentOpacity, weight: 2 }}
                />
            )}

            {createPortal(sidePanel, document.body)}
        </>
    );
}
