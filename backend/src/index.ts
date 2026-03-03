import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import setupBot, { telegramBot } from './bot';
import { db } from './db';

dotenv.config();

// Inject Mock Volunteers if empty
if (db.getVolunteers().length === 0) {
    console.log("Injecting Mock Volunteers into Database...");
    db.write({
        ...db.read(),
        volunteers: [
            { id: "v1", telegramId: "111", name: "Rahul (Medical)", skills: ["MEDICAL", "FIRST_AID"], latitude: 20.6037, longitude: 78.9620, isAvailable: true },
            { id: "v2", telegramId: "222", name: "Sara (Rescue)", skills: ["RESCUE", "BOAT"], latitude: 20.5900, longitude: 78.9700, isAvailable: true },
            { id: "v3", telegramId: "333", name: "Amit (Logistics)", skills: ["LOGISTICS", "FOOD"], latitude: 20.6100, longitude: 78.9500, isAvailable: true }
        ]
    });
}

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: '*',
    },
});

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Disaster Intelligence System Backend Running' });
});

// APIs for Dashboard
app.get('/api/reports', (req, res) => {
    res.json(db.getReports());
});

app.get('/api/volunteers', (req, res) => {
    res.json(db.getVolunteers());
});

app.post('/api/trigger-alert', (req, res) => {
    console.log(`[ALERT TRIGGERED]: ${req.body.alert} - Level: ${req.body.level}`);
    res.json({ success: true, message: 'Alert received and recorded' });
});

// Setup Telegram Bot
if (process.env.TELEGRAM_BOT_TOKEN) {
    setupBot(process.env.TELEGRAM_BOT_TOKEN);
} else {
    console.error("TELEGRAM_BOT_TOKEN is missing. Bot will not start.");
}

// Socket.io for Real-time Dashboard Updates
io.on('connection', (socket) => {
    console.log('Dashboard client connected:', socket.id);
    socket.emit('initial_data', { reports: db.getReports() });
    socket.on('disconnect', () => {
        console.log('Dashboard client disconnected:', socket.id);
    });

    socket.on('accept_case', async (data: { id: string, volId: string, volName: string, volPhone: string }) => {
        console.log(`Volunteer ${data.volName} accepted case ${data.id}`);
        // Update database
        db.updateReport(data.id, { status: 'ASSIGNED', assignedVolId: data.volId });

        // Broadcast new reports to all dashboards
        io.emit('new_report', db.getReports());

        // Notify citizen via Telegram bot
        const report = db.getReports().find(r => r.id === data.id);
        if (report && report.citizenId && telegramBot) {
            try {
                const message = `🚨 *Help is on the way!*\n\n` +
                    `Volunteer *${data.volName}* has accepted your request and is heading to your location.\n` +
                    `Phone: ${data.volPhone || 'Not available'}\n\n` +
                    `Please stay safe and keep your phone nearby.`;
                await telegramBot.telegram.sendMessage(report.citizenId, message, { parse_mode: 'Markdown' });
                console.log(`Sent Telegram notification to citizen ${report.citizenId}`);
            } catch (err) {
                console.error("Failed to notify citizen via Telegram:", err);
            }
        }
    });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

export { io };
