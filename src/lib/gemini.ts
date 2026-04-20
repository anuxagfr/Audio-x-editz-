import { GoogleGenAI } from "@google/genai";

// Initialization - Gemini API key is automatically provided in the environment
const ai = new GoogleGenAI({ 
  apiKey: (import.meta as any).env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY 
});

export const getLyrics = async (title: string, artist: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find the lyrics for the song "${title}" by "${artist}". Return ONLY the lyrics text. If you cannot find them, return "Lyrics not found."`,
    });
    
    return response.text || "Lyrics not found.";
  } catch (error) {
    console.error("Gemini Lyrics Error:", error);
    throw error;
  }
};

export const getArtistBio = async (name: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Write a short, engaging biography (2-3 paragraphs) for the music artist "${name}". Focus on their style, impact, and notable characteristics. If they are a niche YouTube creator, describe their contribution to the "slowed + reverb" or "audio edit" community. Return ONLY the biography text.`,
    });
    
    return response.text || "Biography not available.";
  } catch (error) {
    console.error("Gemini Bio Error:", error);
    throw error;
  }
};
