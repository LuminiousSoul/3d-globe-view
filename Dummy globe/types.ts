export enum MapLayer {
  SATELLITE = 'SATELLITE',
  NIGHT_LIGHTS = 'NIGHT_LIGHTS',
  TOPOGRAPHY = 'TOPOGRAPHY',
  OSM_LIGHT = 'OSM_LIGHT'
}

export interface GlobePoint {
  lat: number;
  lng: number;
  altitude?: number;
  label?: string;
  description?: string;
}

export interface GestureState {
  isPinching: boolean;
  pinchDistance: number;
  handPosition: { x: number; y: number }; // Normalized 0-1
  detected: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
