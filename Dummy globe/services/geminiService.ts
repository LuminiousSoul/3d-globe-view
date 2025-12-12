import { GoogleGenAI, FunctionDeclaration, Type } from "@google/genai";
import { GlobePoint } from "../types";

// Define the function tool for the model
const flyToLocationTool: FunctionDeclaration = {
  name: 'flyToLocation',
  parameters: {
    type: Type.OBJECT,
    description: 'Move the globe camera to a specific location on Earth based on the user request.',
    properties: {
      lat: {
        type: Type.NUMBER,
        description: 'Latitude of the location.',
      },
      lng: {
        type: Type.NUMBER,
        description: 'Longitude of the location.',
      },
      locationName: {
        type: Type.STRING,
        description: 'The standard name of the location.',
      },
      description: {
        type: Type.STRING,
        description: 'A brief 1-sentence interesting fact about this location related to the user query.',
      },
    },
    required: ['lat', 'lng', 'locationName'],
  },
};

export class GeminiService {
  private ai: GoogleGenAI;
  private modelId = "gemini-2.5-flash";

  constructor() {
    const apiKey = process.env.API_KEY || '';
    if (!apiKey) {
      console.warn("API_KEY is missing. Gemini features will not work.");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async processQuery(query: string): Promise<{ text: string, destination?: GlobePoint }> {
    if (!process.env.API_KEY) {
      return { text: "Please configure your API Key to use the AI Assistant." };
    }

    try {
      const response = await this.ai.models.generateContent({
        model: this.modelId,
        contents: query,
        config: {
          systemInstruction: "You are an expert GIS assistant. Help the user explore the globe. Be concise. If the user asks to go somewhere or asks about a place, use the 'flyToLocation' tool.",
          tools: [{ functionDeclarations: [flyToLocationTool] }],
        }
      });

      const candidates = response.candidates;
      if (!candidates || candidates.length === 0) {
        return { text: "I couldn't process that request." };
      }

      const content = candidates[0].content;
      const parts = content.parts;
      
      let destination: GlobePoint | undefined;
      let textResponse = "";

      // Check for function calls
      const functionCalls = parts.filter(p => p.functionCall);
      if (functionCalls.length > 0) {
        const call = functionCalls[0].functionCall;
        if (call && call.name === 'flyToLocation') {
          const args = call.args as any;
          destination = {
            lat: args.lat,
            lng: args.lng,
            label: args.locationName,
            description: args.description
          };
          textResponse = args.description || `Flying to ${args.locationName}...`;
        }
      } 
      
      // If there is also text content or if no function call was made
      const textParts = parts.filter(p => p.text);
      if (textParts.length > 0) {
        textResponse = textParts.map(p => p.text).join(' ');
      }

      return { text: textResponse, destination };

    } catch (error) {
      console.error("Gemini API Error:", error);
      return { text: "Sorry, I encountered an error connecting to the AI." };
    }
  }
}
