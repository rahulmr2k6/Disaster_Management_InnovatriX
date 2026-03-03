import { useEffect, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import AuthScreen from './components/AuthScreen';
import VolDashboard from './components/VolDashboard';
import OffDashboard from './components/OffDashboard';

export interface Report {
  id: string;
  citizenId: string;
  issueType: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  peopleAffected?: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'PENDING';
  status: 'PENDING' | 'ASSIGNED' | 'RESOLVED';
  geminiAnalysis?: string;
  assignedVolId?: string;
  createdAt: string;
}

export interface Volunteer {
  id: string;
  telegramId?: string;
  name: string;
  skills: string[];
  latitude: number;
  longitude: number;
  isAvailable: boolean;
  phone?: string;
  email?: string;
  password?: string;
}

const socket = io('http://localhost:5000');

function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  const [activeScreen, setActiveScreen] = useState<'auth' | 'vol' | 'off'>('auth');
  const [currentUser, setCurrentUser] = useState<Volunteer | null>(null);

  useEffect(() => {
    // Clock
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);

    // Fetch initial data
    axios.get('http://localhost:5000/api/reports')
      .then(res => setReports(res.data))
      .catch(err => console.error("Failed to fetch reports", err));

    axios.get('http://localhost:5000/api/volunteers')
      .then(res => setVolunteers(res.data))
      .catch(err => console.error("Failed to fetch volunteers", err));

    // Listen for real-time updates
    socket.on('initial_data', (data) => {
      if (data.reports) setReports(data.reports);
      if (data.volunteers) setVolunteers(data.volunteers);
    });

    socket.on('new_report', (data) => {
      setReports(data.reports || data);
    });

    return () => {
      clearInterval(timer);
      socket.off('initial_data');
      socket.off('new_report');
    };
  }, []);

  const handleLoginOfficial = () => {
    setActiveScreen('off');
  };

  const handleLoginVolunteer = (vol: Volunteer) => {
    setCurrentUser(vol);
    setActiveScreen('vol');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveScreen('auth');
  };

  // Volunteer actions
  const handleAcceptCase = (id: string) => {
    setReports(prev => prev.map(r =>
      r.id === id ? { ...r, status: 'ASSIGNED', assignedVolId: currentUser?.id } : r
    ));
    socket.emit('accept_case', {
      id,
      volId: currentUser?.id,
      volName: currentUser?.name,
      volPhone: currentUser?.phone
    });
  };

  const handleRejectCase = (id: string) => {
    setReports(prev => prev.map(r =>
      r.id === id ? { ...r, status: 'PENDING', assignedVolId: undefined } : r
    ));
    // Emit to backend if sockets support it
    // socket.emit('reject_case', { id });
  };

  return (
    <>
      <div className="toast" id="toast"></div>

      {activeScreen === 'auth' && (
        <AuthScreen
          onLoginOfficial={handleLoginOfficial}
          onLoginVolunteer={handleLoginVolunteer}
        />
      )}

      {activeScreen === 'vol' && currentUser && (
        <VolDashboard
          currentUser={currentUser}
          reports={reports}
          onLogout={handleLogout}
          onAcceptCase={handleAcceptCase}
          onRejectCase={handleRejectCase}
        />
      )}

      {activeScreen === 'off' && (
        <OffDashboard
          reports={reports}
          volunteers={volunteers}
          currentTime={currentTime}
          onLogout={handleLogout}
        />
      )}
    </>
  );
}

export default App;
