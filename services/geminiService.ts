import { GoogleGenAI, Type } from "@google/genai";
import { Bookmark } from "../types";

export const enrichBookmarkData = async (url: string): Promise<{ title: string; description: string; tags: string[] }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Analyze this URL: ${url}. 
  Provide a concise title, a creative 2-sentence description summarizing the content, and 3-5 relevant tags.
  Return strictly valid JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["title", "description", "tags"],
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No text response from AI");

    // Clean up Markdown code blocks if present
    const cleanJson = text.replace(/```json|```/g, '').trim();
    
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Error enriching bookmark:", error);
    // Fallback if AI fails
    return {
      title: url,
      description: "Could not retrieve details automatically.",
      tags: ["link"],
    };
  }
};

export const generateBookmarkVisual = async (title: string, description: string): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  // Using gemini-2.5-flash-image (Nano Banana) for bookmark card visual
  const prompt = `Create a visually stunning, abstract, or symbolic digital art piece that represents this website. 
  Title: "${title}". Description: "${description}".
  Style: Modern, sleek, vibrant, minimalist gradient or 3D render.
  Do not include text in the image.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: prompt,
      // Note: responseMimeType is not supported for this model
    });

    // Iterate to find the image part
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Error generating visual:", error);
    return null;
  }
};

export const semanticSearch = async (query: string, bookmarks: Bookmark[]): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Create a lightweight context of the bookmarks
  const context = bookmarks.map(b => ({
    id: b.id,
    title: b.title,
    description: b.description,
    url: b.url,
    tags: b.tags.join(", ")
  }));

  const prompt = `You are a search engine. 
  User Query: "${query}"
  
  Here is the list of available bookmarks:
  ${JSON.stringify(context)}
  
  Identify which bookmarks are relevant to the query based on their meaning, tags, and description.
  Return a JSON object containing an array of 'matchedIds'. Order them by relevance.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchedIds: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const text = response.text || "{}";
    const cleanJson = text.replace(/```json|```/g, '').trim();
    const result = JSON.parse(cleanJson);
    return result.matchedIds || [];
  } catch (error) {
    console.error("Search failed", error);
    return [];
  }
};