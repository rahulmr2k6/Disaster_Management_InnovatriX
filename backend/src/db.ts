import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

// Ensure data directory exists
if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

// Ensure db file exists
if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ reports: [], volunteers: [] }, null, 2));
}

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
    telegramId: string;
    name: string;
    skills: string[];
    latitude?: number;
    longitude?: number;
    isAvailable: boolean;
}

export const db = {
    read: () => JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')),
    write: (data: any) => fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2)),

    getReports: (): Report[] => db.read().reports,
    addReport: (report: Omit<Report, 'id' | 'createdAt'>): Report => {
        const data = db.read();
        const newReport: Report = {
            ...report,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
        };
        data.reports.push(newReport);
        db.write(data);
        return newReport;
    },
    updateReport: (id: string, updates: Partial<Report>): Report | undefined => {
        const data = db.read();
        const index = data.reports.findIndex((r: Report) => r.id === id);
        if (index !== -1) {
            data.reports[index] = { ...data.reports[index], ...updates };
            db.write(data);
            return data.reports[index];
        }
        return undefined;
    },

    getVolunteers: (): Volunteer[] => db.read().volunteers,
    updateVolunteer: (id: string, updates: Partial<Volunteer>): Volunteer | undefined => {
        const data = db.read();
        const index = data.volunteers.findIndex((v: Volunteer) => v.id === id);
        if (index !== -1) {
            data.volunteers[index] = { ...data.volunteers[index], ...updates };
            db.write(data);
            return data.volunteers[index];
        }
        return undefined;
    }
};
