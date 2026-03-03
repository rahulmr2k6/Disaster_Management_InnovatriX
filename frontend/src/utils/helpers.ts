export const getSeverityClass = (sev: string) => {
    switch (sev) {
        case 'CRITICAL': return 'sc-critical';
        case 'HIGH': return 'sc-high';
        case 'MEDIUM': return 'sc-assigned'; // Usually blue or similar
        default: return 'sc-pending';
    }
};

export const getStatusClass = (status: string) => {
    switch (status) {
        case 'ASSIGNED': return 'sc-assigned';
        case 'RESOLVED': return 'sc-resolved';
        default: return 'sc-pending';
    }
};

export const getCategoryTheme = (issue: string) => {
    const i = issue.toLowerCase();
    if (i.includes('flood') || i.includes('water')) return { emoji: '🌊', css: 'flood-cat', color: '#2563EB', label: 'FLOOD' };
    if (i.includes('medical') || i.includes('health') || i.includes('injury')) return { emoji: '🏥', css: 'medical-cat', color: '#DC2626', label: 'MEDICAL' };
    if (i.includes('collapse') || i.includes('earthquake')) return { emoji: '🏚', css: 'collapse-cat', color: '#D97706', label: 'COLLAPSE' };
    if (i.includes('road') || i.includes('traffic') || i.includes('accident')) return { emoji: '🛣', css: 'road-cat', color: '#7C3AED', label: 'ROAD' };
    if (i.includes('food')) return { emoji: '🍛', css: 'food-cat', color: '#16A34A', label: 'FOOD' };
    if (i.includes('power') || i.includes('electricity')) return { emoji: '⚡', css: 'power-cat', color: '#CA8A04', label: 'POWER' };
    if (i.includes('fire')) return { emoji: '🔥', css: 'collapse-cat', color: '#D97706', label: 'FIRE' };
    if (i.includes('missing')) return { emoji: '👶', css: 'missing-cat', color: '#9333EA', label: 'MISSING' };
    return { emoji: '🚨', css: 'flood-cat', color: '#2563EB', label: 'ALERT' };
};
