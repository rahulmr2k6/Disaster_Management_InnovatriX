import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeWithGemini(issueType: string, description: string) {
    const prompt = `
    You are an emergency response AI triage assistant. Analyze the following disaster report:
    Issue Type: ${issueType}
    Description: ${description}

    Classify the severity into one of: CRITICAL, HIGH, MEDIUM, LOW.
    
    IMPORTANT RULES: 
    1. The "Description" is the TRUE indicator of severity. Even if the "Issue Type" sounds scary (e.g. "Rising water level" or "Medical"), if the "Description" explicitly states it's minor, slight, or manageable (e.g., "Minor flooding outside", "Small cut"), YOU MUST CLASSIFY IT AS LOW.
    2. Missing persons are ALWAYS HIGH or CRITICAL.
    3. If the user says "Minor flooding outside", it is strictly LOW risk.
    
    Guidelines:
    - CRITICAL: Life-threatening emergencies, serious injuries, trapped individuals, collapsed buildings.
    - HIGH: Missing persons, rapid flooding with people in danger, live power lines down, severe shortages of food/water.
    - MEDIUM: Moderate shortages, road blockages without immediate life threat, property damage without injuries.
    - LOW: Minor issues, manageable standing water, inconveniences that don't pose immediate danger.

    If the severity is LOW, provide practical advice/instructions to help the user handle the situation safely.
    If MEDIUM/HIGH/CRITICAL, provide a short 1-2 sentence explanation of the reasoning and the required resource type.

    Respond ONLY in valid JSON format exactly like this, with no extra text or markdown:
    {
      "severity": "CRITICAL",
      "explanation": "Report involves chest-high water and trapped individuals. Immediate boat deployment needed."
    }
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.1
            }
        });

        const text = response.text || "{}";
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const result = JSON.parse(cleanText);

        // Ensure proper classification
        const validSeverities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
        if (!validSeverities.includes(result.severity)) {
            result.severity = 'MEDIUM'; // fallback if AI hallucinated
        }
        return result;
    } catch (error) {
        console.error("Gemini AI generation failed:", error);
        return {
            severity: "MEDIUM",
            explanation: "Failed to analyze via Gemini AI. Fallback to MEDIUM priority."
        };
    }
}
