import { Telegraf, Markup } from 'telegraf';
import { db } from './db';
import { analyzeWithGemini } from './gemini';

// Simple in-memory session manager for the bot
const userSessions = new Map<string, { step: string; issueType?: string; description?: string; severity?: string; geminiAnalysis?: string; latitude?: number; longitude?: number }>();

export let telegramBot: Telegraf | null = null;

export default function setupBot(token: string) {
    telegramBot = new Telegraf(token);
    const bot = telegramBot;

    const emergencyOptions = [
        ['🚨 Trapped in flood', '🏥 Medical emergency'],
        ['🏚 House collapse', '🛣 Road blocked'],
        ['💧 Drinking water shortage', '🍲 Food shortage'],
        ['⚡ Power outage', '👶 Missing person'],
        ['🏕 Camp overcrowding', '🌊 Rising water level']
    ];

    bot.start((ctx) => {
        userSessions.set(ctx.from.id.toString(), { step: 'AWAITING_ISSUE' });
        ctx.reply(
            '🚨 *Disaster Intelligence System*\n\nPlease select the type of emergency so we can prioritize help:',
            {
                parse_mode: 'Markdown',
                ...Markup.keyboard(emergencyOptions).oneTime().resize()
            }
        );
    });

    bot.on('text', async (ctx) => {
        const chatId = ctx.from.id.toString();
        const text = ctx.message.text || '';
        const session = userSessions.get(chatId) || { step: 'AWAITING_ISSUE' };

        if (text === '/start') return; // Handled by start command

        if (session.step === 'AWAITING_ISSUE') {
            const validIssues = emergencyOptions.flat();
            if (validIssues.includes(text)) {
                session.issueType = text;
                session.step = 'AWAITING_DESCRIPTION';
                userSessions.set(chatId, session);

                if (text === '👶 Missing person') {
                    ctx.reply(`You reported: *${text}*.\n\nPlease type the details of the missing person (e.g., Name, Age, Clothing, Last seen location, Key identifiers):`, {
                        parse_mode: 'Markdown',
                        ...Markup.removeKeyboard()
                    });
                } else {
                    const descriptionOptions = [
                        ['Water is chest high', 'Need immediate medical help'],
                        ['Building collapsed', 'Road completely blocked'],
                        ['Need drinking water', 'Power lines down, dangerous'],
                        ['Minor flooding outside', 'Road slightly damaged']
                    ];

                    ctx.reply(`You reported: *${text}*.\n\nPlease select a description of the situation or type your own:`, {
                        parse_mode: 'Markdown',
                        ...Markup.keyboard(descriptionOptions).oneTime().resize()
                    });
                }
            } else {
                ctx.reply("Please select a valid emergency type from the menu or type /start to restart.");
            }
        } else if (session.step === 'AWAITING_DESCRIPTION') {
            session.description = text;
            ctx.reply(`Analyzing your situation... 🕒`, { parse_mode: 'Markdown' });

            try {
                const aiResult = await analyzeWithGemini(session.issueType!, session.description);

                if (aiResult.severity === 'LOW') {
                    ctx.reply(`*Analysis Result: LOW RISK*\n\n${aiResult.explanation}\n\nSince this is classified as a low-risk situation, it can be handled locally with caution. Please stay safe, and let us know if the situation worsens by typing /start.`, {
                        parse_mode: 'Markdown',
                        ...Markup.removeKeyboard()
                    });
                    userSessions.delete(chatId);
                } else {
                    session.severity = aiResult.severity;
                    session.geminiAnalysis = aiResult.explanation;
                    session.step = 'AWAITING_LOCATION';
                    userSessions.set(chatId, session);

                    ctx.reply(`*Analysis Result: ${aiResult.severity} RISK*\n\n${aiResult.explanation}\n\nWe need to dispatch help/materials. Please share your live location 📍:`, {
                        parse_mode: 'Markdown',
                        ...Markup.keyboard([Markup.button.locationRequest('📍 Share Location')]).oneTime().resize()
                    });
                }
            } catch (error) {
                console.error("Gemini Error:", error);
                ctx.reply("An error occurred while analyzing. Please share your location to proceed.", {
                    ...Markup.keyboard([Markup.button.locationRequest('📍 Share Location')]).oneTime().resize()
                });
                session.severity = 'MEDIUM';
                session.geminiAnalysis = 'Fallback due to analysis failure.';
                session.step = 'AWAITING_LOCATION';
                userSessions.set(chatId, session);
            }
        }
    });

    bot.on('location', async (ctx) => {
        const chatId = ctx.from.id.toString();
        const session = userSessions.get(chatId);

        if (session && session.step === 'AWAITING_LOCATION') {
            session.latitude = ctx.message.location.latitude;
            session.longitude = ctx.message.location.longitude;

            // Create pending report
            const newReport = db.addReport({
                citizenId: chatId,
                issueType: session.issueType!,
                latitude: session.latitude,
                longitude: session.longitude,
                description: session.description || '',
                severity: (session.severity as any) || 'MEDIUM',
                status: 'PENDING',
                geminiAnalysis: session.geminiAnalysis || ''
            });

            ctx.reply(`Thank you. Your location has been received and the report is submitted.\nStatus: 🕒 *Pending Volunteer/Material Assignment*`, {
                parse_mode: 'Markdown',
                ...Markup.removeKeyboard()
            });

            userSessions.delete(chatId);

            // Trigger Volunteer Matching
            const { processVolunteerAssignment } = require('./volunteer');
            await processVolunteerAssignment(newReport.id, session.geminiAnalysis || '');

            // Re-fetch report after assignment process
            const { io } = require('./index');
            io.emit('new_report', db.getReports());
        }
    });

    bot.launch();
    console.log("Telegram Bot started successfully.");

    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
}
