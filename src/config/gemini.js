import { GoogleGenAI } from "@google/genai";

const apiKey = "AIzaSyAIGngWkMOmOqupy5v-Dt9E0stEXpsNwQ0";
const ai = new GoogleGenAI({ apiKey });

async function runChat(prompt) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
    });
    
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export default runChat;