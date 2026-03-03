import { db, Report, Volunteer } from './db';
import { io } from './index';

// Helper to calculate distance
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export async function processVolunteerAssignment(reportId: string, geminiAnalysis: string) {
    const report = db.getReports().find(r => r.id === reportId);
    if (!report || !report.latitude || !report.longitude) return;

    // Detect required skills from Gemini analysis
    const requiredSkills: string[] = [];
    const analysisLower = geminiAnalysis.toLowerCase();
    if (analysisLower.includes('medical') || analysisLower.includes('injury')) requiredSkills.push('MEDICAL');
    if (analysisLower.includes('boat') || analysisLower.includes('water')) requiredSkills.push('RESCUE');
    if (analysisLower.includes('food') || analysisLower.includes('water shortage')) requiredSkills.push('LOGISTICS');

    // Default to general rescue if no specific skill detected
    if (requiredSkills.length === 0) requiredSkills.push('RESCUE');

    let volunteers = db.getVolunteers().filter(v => v.isAvailable && v.latitude && v.longitude);

    // Skill Matching
    let eligibleVolunteers = volunteers.filter(v =>
        requiredSkills.some(skill => v.skills.map(s => s.toUpperCase()).includes(skill))
    );

    // If no exact match, fallback to any available volunteer
    if (eligibleVolunteers.length === 0) {
        eligibleVolunteers = volunteers;
    }

    if (eligibleVolunteers.length === 0) {
        console.log(`[SYSTEM] No volunteers available for report ${report.id}. Escalating to Official Dashboard alert.`);
        // Emit critical unassigned alert to dashboard
        io.emit('system_alert', { message: `CRITICAL: No volunteers available to respond to case ${report.id}` });
        return;
    }

    // Distance-Based Matching (find closest)
    let closestVolunteer: Volunteer | null = null;
    let minDistance = Infinity;

    eligibleVolunteers.forEach(v => {
        const dist = getDistanceFromLatLonInKm(report.latitude!, report.longitude!, v.latitude!, v.longitude!);
        if (dist < minDistance) {
            minDistance = dist;
            closestVolunteer = v;
        }
    });

    if (closestVolunteer) {
        // Step 1: Assign initially
        db.updateReport(report.id, {
            assignedVolId: (closestVolunteer as Volunteer).id,
            status: 'PENDING' // Waiting for acknowledgment
        });

        db.updateVolunteer((closestVolunteer as Volunteer).id, { isAvailable: false });

        // Step 2: Trigger Simulated SMS
        console.log(`\n================================`);
        console.log(`[SIMULATED SMS to Volunteer: ${(closestVolunteer as Volunteer).name}]`);
        console.log(`🚨 CRITICAL Emergency Case: ${report.issueType}.`);
        console.log(`📍 ${minDistance.toFixed(1)} km away from you.`);
        console.log(`Notes: ${geminiAnalysis}`);
        console.log(`Reply "YES" to accept assignment.`);
        console.log(`================================\n`);

        io.emit('new_report', db.getReports());

        // Phase 5C: Start Acknowledgement Timer (60 seconds)
        setTimeout(() => {
            const currentReport = db.getReports().find(r => r.id === report.id);
            if (currentReport && currentReport.status === 'PENDING' && currentReport.assignedVolId === (closestVolunteer as Volunteer).id) {
                console.log(`[SYSTEM] Volunteer ${(closestVolunteer as Volunteer).name} did not acknowledge in time. Reassigning...`);
                // Time out: make volunteer available again and remove assignment
                db.updateVolunteer((closestVolunteer as Volunteer).id, { isAvailable: true });
                db.updateReport(report.id, { assignedVolId: undefined });

                // Alert Officials
                io.emit('system_alert', { message: `ESCALATION: Case ${report.id} auto-escalated to Officials due to volunteer timeout.` });
                io.emit('new_report', db.getReports());
            }
        }, 60000); // 60 seconds
    }
}
