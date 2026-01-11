

export type SoundCategory = 'illegal_logging' | 'human_activity' | 'forest_nature' | 'ambient_forest_noise';

export interface RawDetectionLabel {
  label: string;
  score: number;
}

export interface ObservationData {
  threat_level: number;
  intervention_strategy: string;
  biodiversity_impact: string;
  raw_observation: string;
  is_rare_bird_sound: boolean;
  sound_category: SoundCategory;
  raw_detections?: RawDetectionLabel[]; // New field for raw debug detections
}

export interface Observation {
  id: string; // Firestore document ID
  timestamp: string;
  data: ObservationData;
  type: 'alert' | 'info' | 'critical';
  validated?: boolean;
  createdAt?: Date; // For Firestore timestamp, optional as it's added by Firebase
}

export interface LocationContext {
  name: string;
  lat: string;
  lon: string;
  videoUrl: string;
  primaryColor: string;
  density: number;
  temperature: string;
}

export const LOCATIONS: Record<string, LocationContext> = {
  amazon: {
    name: "Amazon Rainforest",
    lat: "3.4653° S",
    lon: "62.2159° W",
    videoUrl: "https://www.youtube.com/watch?v=n_0f_mU7I3Y",
    primaryColor: "#00FF41",
    density: 1.0,
    temperature: "26.4°C"
  },
  congo: {
    name: "Congo Basin",
    lat: "0.2285° S",
    lon: "15.8277° E",
    videoUrl: "https://www.youtube.com/watch?v=vV3mN-Y9Vmc",
    primaryColor: "#4ADE80",
    density: 0.8,
    temperature: "24.1°C"
  },
  taiga: {
    name: "Siberian Taiga",
    lat: "63.3312° N",
    lon: "105.3125° E",
    videoUrl: "https://www.youtube.com/watch?v=5_s3RK67SZY",
    primaryColor: "#60A5FA",
    density: 0.4,
    temperature: "-12.5°C"
  },
  loggingSite: {
    name: "Logging Site (Test)",
    lat: "45.0000° N",
    lon: "10.0000° E",
    videoUrl: "https://www.youtube.com/watch?v=F18JgM9x-Jg", // Chainsaw sounds
    primaryColor: "#EF4444", // Red for warning
    density: 0.2, // Low density due to logging
    temperature: "18.0°C"
  }
};