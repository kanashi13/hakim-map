export type CampusCategory =
  | 'faculty'
  | 'admin'
  | 'culture'
  | 'dormitory'
  | 'welfare'
  | 'sports'
  | 'research'
  | 'landmark';

export type BuildingArchetype =
  | 'gate'
  | 'east-gate'
  | 'admin-tower'
  | 'mosque'
  | 'mahdiyeh'
  | 'library'
  | 'engineering-dumbbell'
  | 'petroleum-cross'
  | 'sciences-combo'
  | 'humanities-court'
  | 'new-tech'
  | 'workshops'
  | 'sports-arena'
  | 'pool'
  | 'auditorium'
  | 'dining-octagon'
  | 'dining-hall'
  | 'dorm-cluster'
  | 'dorm-rows'
  | 'dorm-bahar'
  | 'clinic'
  | 'bank'
  | 'bakery'
  | 'guesthouse'
  | 'cafeteria'
  | 'plaza-fountain'
  | 'sports-complex-fields'
  | 'greenhouse'
  | 'forest-park'
  | 'office-bar';

export type AppView = '3d' | 'map' | 'directory' | 'weather';

export type WeatherOverride = 'live' | 'clear' | 'cloudy' | 'rain' | 'dust' | 'snow';

export interface CampusLocation {
  id: string;
  name: string;
  englishName: string;
  shortLabel: string;
  category: CampusCategory;
  archetype: BuildingArchetype;
  zone: string;
  description: string;
  departments: string[];
  floors: number;
  areaSqm: number;
  hours: string;
  accessNote: string;
  lat: number;
  lng: number;
  /** 3D scene world coordinates matching the official HSU map (X: East, Z: South) */
  pos3d: { x: number; z: number; rotation?: number };
  footprint: { w: number; d: number; h: number };
  accentColor: string;
  roofColor: string;
  wallTone: 'travertine' | 'brick' | 'modern-white' | 'slate-glass' | 'terracotta';
  /** Closest road graph node ID for shortest-path routing */
  routeNodeId: string;
  photoUrl?: string;
  photoCaption?: string;
  featured?: boolean;
}

export interface RouteNode {
  id: string;
  x: number;
  z: number;
  lat: number;
  lng: number;
  label?: string;
}

export interface RouteEdge {
  from: string;
  to: string;
}

export interface ComputedRoute {
  fromId: string;
  toId: string;
  nodes: RouteNode[];
  distanceMeters: number;
  walkMinutes: number;
  stepsCount: number;
  instructions: string[];
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface WeatherCurrent {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
  pressure: number;
  cloudCover: number;
  precipitation: number;
  uvIndex: number;
  visibility: number;
  weatherCode: number;
  isDay: boolean;
  time: string;
}

export interface WeatherHourly {
  time: string;
  hourLabel: string;
  temperature: number;
  precipitationProbability: number;
  windSpeed: number;
  weatherCode: number;
  cloudCover: number;
}

export interface WeatherDaily {
  date: string;
  dayName: string;
  tempMax: number;
  tempMin: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  weatherCode: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
}

export interface AirQualityData {
  europeanAqi: number;
  usAqi: number;
  pm25: number;
  pm10: number;
  dust: number;
  nitrogenDioxide: number;
  ozone: number;
  time: string;
}

export interface CampusWeatherBundle {
  current: WeatherCurrent;
  hourly: WeatherHourly[];
  daily: WeatherDaily[];
  airQuality: AirQualityData | null;
  fetchedAt: string;
  source: 'open-meteo' | 'fallback';
}

export interface SolarPosition {
  altitudeDeg: number;
  azimuthDeg: number;
  isDaylight: boolean;
  sunX: number;
  sunY: number;
  sunZ: number;
}
