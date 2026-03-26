import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface DailyPhrase {
  phrase: string;
  meaning: string;
  example: string;
  pronunciation: string;
}

export async function getDailyPhrases(): Promise<DailyPhrase[]> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "Generate 2 common English phrases for daily learning. Include meaning, a realistic example, and a simple pronunciation guide.",
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            phrase: { type: Type.STRING },
            meaning: { type: Type.STRING },
            example: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
          },
          required: ["phrase", "meaning", "example", "pronunciation"],
        },
      },
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse daily phrases", e);
    return [];
  }
}
