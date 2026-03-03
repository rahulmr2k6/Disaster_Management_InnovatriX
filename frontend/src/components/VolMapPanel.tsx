import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Report, Volunteer } from '../App';
import L from 'leaflet';
import { getCategoryTheme, getSeverityClass } from '../utils/helpers';
import LocationFloodSimulator from './LocationFloodSimulator';
import RoutingMachine from './RoutingMachine';

// Fix for default marker icons in React Leaflet
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Props {
    reports: Report[];
    currentUser: Volunteer;
    activeCase?: Report;
}

export default function VolMapPanel({ reports, currentUser, activeCase }: Props) {
    const [simReport, setSimReport] = useState<Report | null>(null);

    const center: [number, number] = currentUser.latitude && currentUser.longitude
        ? [currentUser.latitude, currentUser.longitude]
        : [20.5937, 78.9629];

    return (
        <MapContainer
            center={center}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {currentUser.latitude && currentUser.longitude && (
                <Marker
                    position={[currentUser.latitude, currentUser.longitude]}
                    icon={L.divIcon({
                        html: `<div style="width:14px;height:14px;border-radius:50%;background:#16150F;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`,
                        className: '', iconSize: [14, 14], iconAnchor: [7, 7]
                    })}
                >
                    <Popup>
                        <b>📍 You</b><br />{currentUser.name}
                    </Popup>
                </Marker>
            )}

            {reports.map((report) => {
                if (!report.latitude || !report.longitude) return null;
                const meta = getCategoryTheme(report.issueType);

                // Highlight active case with pulse
                const isPulse = activeCase && activeCase.id === report.id;

                const incIcon = L.divIcon({
                    html: `<div style="width:${isPulse ? '15px' : '13px'};height:${isPulse ? '15px' : '13px'};border-radius:50%;background:${meta.color};border:2.5px solid white;box-shadow:0 2px ${isPulse ? '12px ' + meta.color + '88' : '8px ' + meta.color + '55'};${isPulse ? 'animation:markerPulse 1.5s infinite' : ''}"></div>`,
                    className: '', iconSize: [15, 15], iconAnchor: [7.5, 7.5]
                });

                return (
                    <Marker
                        key={report.id}
                        position={[report.latitude, report.longitude]}
                        icon={incIcon}
                    >
                        <Popup>
                            <div style={{ minWidth: '180px', display: 'flex', flexDirection: 'column', gap: '8px', fontFamily: 'var(--sans)' }}>
                                <div style={{ fontWeight: 700, fontSize: '14px', color: '#16150F' }}>
                                    {meta.emoji} {report.issueType.toUpperCase()}
                                </div>
                                <div style={{ fontSize: '12px', color: '#4B5563', fontWeight: 500 }}>
                                    Area: Zone {report.id.slice(0, 4)}
                                </div>
                                <div>
                                    <span className={`sev ${getSeverityClass(report.severity)}`} style={{ fontSize: '10px', padding: '3px 6px' }}>
                                        {report.severity} RISK
                                    </span>
                                </div>
                                <div style={{ fontSize: '11px', color: '#6B7280', fontWeight: 600 }}>
                                    👥 Est. Affected: {report.peopleAffected || Math.floor(Math.random() * 50) + 5}
                                </div>

                                {meta.label === 'FLOOD' && report.latitude && report.longitude && (
                                    <button
                                        onClick={() => setSimReport(report)}
                                        style={{
                                            marginTop: '6px',
                                            background: '#2563EB',
                                            color: 'white',
                                            padding: '8px',
                                            borderRadius: '6px',
                                            fontSize: '12px',
                                            fontWeight: 700,
                                            border: 'none',
                                            cursor: 'pointer',
                                            display: 'block',
                                            width: '100%',
                                            transition: 'background 0.2s'
                                        }}
                                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1D4ED8'}
                                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#2563EB'}
                                    >
                                        View Simulation
                                    </button>
                                )}
                            </div>
                        </Popup>
                    </Marker>
                );
            })}

            {activeCase?.latitude && activeCase?.longitude && currentUser.latitude && currentUser.longitude && (
                <RoutingMachine
                    from={[currentUser.latitude, currentUser.longitude]}
                    to={[activeCase.latitude, activeCase.longitude]}
                    color={getCategoryTheme(activeCase.issueType).color}
                />
            )}

            {simReport && simReport.latitude && simReport.longitude && (
                <LocationFloodSimulator report={simReport} onClose={() => setSimReport(null)} />
            )}
        </MapContainer>
    );
}
