

import { GoogleGenAI, Chat, Type } from "@google/genai";
import { ObservationData, LocationContext, SoundCategory, RawDetectionLabel } from "../types.ts";

export async function generateRangerObservation(
  locationName: string, 
  history: ObservationData[] = []
): Promise<ObservationData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const historyText = history.length > 0 
      ? `Recent Session Memory: ${history.map(h => h.raw_observation).join(" -> ")}`
      : "No previous session memory.";

    const systemInstruction = `You are EcoEcho's Ranger AI, specializing in detecting and classifying forest sounds with high accuracy.

SOUND CATEGORIES (choose only one):
1. 'illegal_logging': Chainsaws, heavy machinery, falling trees, or any industrial equipment used for tree cutting
2. 'human_activity': Axes, human voices, footsteps, vehicles, or other human-made sounds
3. 'forest_nature': Bird calls, animal sounds, wind, rain, or other natural forest sounds
4. 'ambient_forest_noise': Unclear or low-confidence detections that don't fit other categories

DETECTION RULES:
- For logging detection, listen for rhythmic mechanical sounds, falling trees, or engine noises
- For human activity, listen for axes, human voices, or movement
- For forest nature, focus on bird calls and natural sounds
- If confidence is below 70% for any category, use 'ambient_forest_noise'
- For illegal_logging, also estimate the distance and direction if possible
- For human_activity, note the type of activity if identifiable

OUTPUT:
- Provide the top 3 sound detections with confidence scores (0-1)
- Categorize the primary sound based on the highest confidence score above 70%
- If no score is above 70%, use 'ambient_forest_noise'
- Set is_rare_bird_sound only for confirmed rare bird species
- Output must be valid JSON`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `${historyText}\nLocation: ${locationName}. Analyze the acoustic data and classify the dominant sound. Pay special attention to logging activity and human presence.`,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            threat_level: { 
              type: Type.INTEGER, 
              description: "Threat score from 0 to 100 based on sound category and confidence" 
            },
            intervention_strategy: { 
              type: Type.STRING, 
              description: "Recommended action based on the detected threat level and sound category" 
            },
            biodiversity_impact: { 
              type: Type.STRING, 
              description: "Concise impact assessment of the detected sound on local biodiversity" 
            },
            raw_observation: { 
              type: Type.STRING, 
              description: "Detailed technical description of the detected sound" 
            },
            is_rare_bird_sound: { 
              type: Type.BOOLEAN, 
              description: "Set to true only if a rare or endangered bird species is confidently identified" 
            },
            sound_category: { 
              type: Type.STRING, 
              enum: ['illegal_logging', 'human_activity', 'forest_nature', 'ambient_forest_noise'],
              description: "Primary classification of the detected sound"
            },
            raw_detections: { // New property for raw debug feed
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        label: { type: Type.STRING, description: "Raw detected sound label (e.g., 'Chainsaw', 'Bird Chirp', 'Wind')" },
                        score: { type: Type.NUMBER, description: "Confidence score for the label (0-1)" }
                    },
                    required: ["label", "score"]
                },
                description: "Top 3 raw sound labels detected by acoustic sensors with confidence scores, ordered by score descending."
            }
          },
          required: ["threat_level", "intervention_strategy", "biodiversity_impact", "raw_observation", "is_rare_bird_sound", "sound_category"] // raw_detections is now optional
        },
        temperature: 0.7, // Adjusted for more focused output
      },
    });

    const text = response.text || "{}";
    const parsedData = JSON.parse(text);

    // Process and validate raw detections
    if (parsedData.raw_detections && Array.isArray(parsedData.raw_detections)) {
      // Sort by score descending and take top 3
      parsedData.raw_detections.sort((a: RawDetectionLabel, b: RawDetectionLabel) => b.score - a.score);
      parsedData.raw_detections = parsedData.raw_detections.slice(0, 3);
      
      // If top detection has confidence < 70%, override category to ambient_forest_noise
      if (parsedData.raw_detections.length > 0 && parsedData.raw_detections[0].score < 0.7) {
        parsedData.sound_category = 'ambient_forest_noise';
        parsedData.threat_level = Math.min(parsedData.threat_level, 30);
        parsedData.intervention_strategy = 'Monitoring ambient forest noise';
      }
      
      // Special handling for potential false positives
      if (parsedData.sound_category === 'forest_nature' && 
          parsedData.raw_detections.some(d => 
            d.label.toLowerCase().includes('chainsaw') || 
            d.label.toLowerCase().includes('engine') ||
            d.label.toLowerCase().includes('saw')
          )) {
        // If we detect potential logging sounds but classified as nature, increase threat level
        parsedData.threat_level = Math.max(parsedData.threat_level, 60);
        parsedData.intervention_strategy = 'Potential logging activity detected - increasing monitoring';
      }
    } else {
      parsedData.raw_detections = [];
    }

    return parsedData;

  } catch (error) {
    console.error("Gemini observation error:", error);
    // Return a default observation with a 'nature' category as a fallback, 
    // ensuring it adheres to the new allowed categories and includes default raw_detections.
    return {
      threat_level: 0,
      intervention_strategy: "Uplink Stabilizing",
      biodiversity_impact: "The silence of the void beckons as connection fades.",
      raw_observation: "NEURAL_LINK_LATENCY",
      is_rare_bird_sound: false,
      sound_category: 'nature',
      raw_detections: [ // Default raw detections on error
        { label: 'ERROR', score: 0.0 },
        { label: 'CONNECTION_LOSS', score: 0.0 },
        { label: 'NO_SIGNAL', score: 0.0 }
      ]
    };
  }
}


export async function askAiRangerChat(
  chatSession: Chat,
  userMessage: string,
  context: { 
    location: LocationContext;
    observations: ObservationData[];
    ecoCredits: number;
    globalHealthIndex: number;
  }
): Promise<string> {
  const { location, observations, ecoCredits, globalHealthIndex } = context;

  const currentStatus = `
    Current Location: ${location.name} (Lat: ${location.lat}, Lon: ${location.lon})
    Temperature: ${location.temperature}
    Global Health Index: ${globalHealthIndex.toFixed(1)}%
    Eco Credits: ${ecoCredits}
    Recent Observations:
    ${observations.slice(0, 5).map(obs => `  - [${obs.sound_category.toUpperCase()}] Threat: ${obs.threat_level}%, Raw: "${obs.raw_observation}", Impact: "${obs.biodiversity_impact}"`).join('\n')}
  `;

  const prompt = `You are EcoEcho's AI Ranger Chatbot, designed to explain the current status of the forest monitoring system and environmental conditions. 
  Respond concisely and helpfully, based on the provided system context and recent observations. Do not invent information beyond what is provided or can be inferred.

  System Context:
  ${currentStatus}

  My Query: "${userMessage}"`;

  try {
    const response = await chatSession.sendMessage({ message: prompt });
    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("AI Ranger Chat error:", error);
    return "Error communicating with the AI Ranger Chatbot. Please try again.";
  }
}