
import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // Initialize with apiKey from process.env.API_KEY as per guidelines
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async getProductIdeas(wasteMaterial: string) {
    const prompt = `The user has waste material: ${wasteMaterial}. 
    Suggest 3 innovative, high-value upcycled product ideas they can create and sell in an eco-friendly stall. 
    For each idea:
    1. Give it a catchy Name.
    2. Describe the Product and why it is valuable.
    3. Identify the Target Market.
    4. Provide a very brief 3-step 'How it is made' summary.
    5. Provide a YouTube search link for a tutorial (e.g., [Watch Tutorial](https://www.youtube.com/results?search_query=how+to+make+...)).
    Keep the response inspiring, professional, and formatted for clear reading in Markdown.`;

    // Use gemini-3-flash-preview for basic text tasks
    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.8,
        topP: 0.95,
      },
    });

    // text is a property, not a method
    return response.text;
  }

  async generateProductPreview(prompt: string): Promise<string | null> {
    try {
      // Use gemini-2.5-flash-image for general image generation tasks
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { text: `High quality product photograph of an eco-friendly, upcycled product: ${prompt}. Professional lighting, white background, sustainable aesthetic.` }
          ]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });

      // Iterate through parts to find the image part
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error("Image generation failed", error);
      return null;
    }
  }
}

export const geminiService = new GeminiService();
