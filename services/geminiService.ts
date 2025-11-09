import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { DiscussionTopic } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const summarizeText = async (text: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Summarize this classroom experience in one concise sentence: "${text}"`,
    });
    return response.text?.trim() || "Could not generate summary.";
  } catch (error) {
    console.error("Error summarizing text:", error);
    return "Could not generate summary.";
  }
};

export const suggestTopics = async (text: string): Promise<DiscussionTopic[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Based on the following classroom experience, generate 3 thought-provoking discussion questions suitable for other students. For each question, provide a brief description of why it's a good topic. Here is the experience: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: "The discussion question.",
              },
              description: {
                type: Type.STRING,
                description: "A brief explanation of the topic's relevance.",
              },
            },
            required: ["question", "description"],
          },
        },
      },
    });
    
    const jsonStr = response.text?.trim();
    if (jsonStr) {
      try {
        return JSON.parse(jsonStr);
      } catch (e) {
        console.error("Error parsing JSON response from Gemini:", e);
        return [];
      }
    }
    return [];
  } catch (error) {
    console.error("Error suggesting topics:", error);
    return [];
  }
};

export const translateText = async (text: string, language: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Translate the following text to ${language}: "${text}"`,
    });
    return response.text?.trim() || `Could not translate to ${language}.`;
  } catch (error) {
    console.error("Error translating text:", error);
    return `Could not translate to ${language}.`;
  }
};

export const generateImageForPost = async (prompt: string): Promise<string | null> => {
    try {
        const fullPrompt = `An optimistic and colorful digital illustration representing a classroom experience. The scene should be positive and educational. The core idea is: "${prompt}". Minimalist style, vibrant colors.`;
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: fullPrompt,
            config: {
              numberOfImages: 1,
              aspectRatio: '16:9',
              outputMimeType: 'image/png'
            }
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/png;base64,${base64ImageBytes}`;
        }
        return null;
    } catch (error) {
        console.error("Error generating image:", error);
        return null;
    }
};

export const validateLocation = async (location: string): Promise<boolean> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Is "${location}" a real city and country, or a well-known place? Answer with only "YES" or "NO".`,
      config: {
        tools: [{googleMaps: {}}],
      },
    });

    const result = response.text?.trim().toUpperCase();
    return result === 'YES';
  } catch (error) {
    console.error("Error validating location:", error);
    return false;
  }
};

export const sendVerificationCode = async (): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Generate a random 6-digit verification code. Respond with only the 6 digits.',
      config: {
        maxOutputTokens: 10,
        temperature: 0.9,
      },
    });
    const textResponse = response.text?.trim();
    if (textResponse) {
      const code = textResponse.replace(/\D/g, '');
      if (code.length === 6) {
        return code;
      }
    }
    // Fallback if Gemini gives a weird response or no text
    return Math.floor(100000 + Math.random() * 900000).toString();
  } catch (error) {
    console.error("Error generating verification code:", error);
    // Fallback in case of API error
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
};