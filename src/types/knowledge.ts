export type PoiCategory =
  | 'all'
  | 'food'
  | 'beach'
  | 'culture'
  | 'cafe'
  | 'landscape'
  | 'stay'
  | 'experience'
  | 'heritage'
  | 'checkin';

export type FrameType =
  | 'Place'
  | 'Restaurant'
  | 'Cafe'
  | 'Beach'
  | 'Attraction'
  | 'CulturalSite'
  | 'Experience';

export interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  date: string;
  aspect: 'food' | 'price' | 'space' | 'service' | 'experience';
  comment: string;
  source: string;
}

export interface VideoSource {
  id: string;
  platform: 'youtube' | 'tiktok';
  title: string;
  channel: string;
  embedId?: string;
  externalUrl: string;
  thumbnailTheme: 'coastal' | 'food' | 'sunset' | 'culture' | 'cafe';
  dataStatus: 'verified' | 'demo';
}

export interface PlaceFrame {
  id: string;
  frameType: FrameType;
  parentFrame: 'Place' | null;
  name: string;
  graphNodeId: string;
  category: Exclude<PoiCategory, 'all'>;
  subcategory: string;
  region: string;
  latitude: number;
  longitude: number;
  address: string;
  openingHours: string;
  openHourNumeric: number | null;
  closeHourNumeric: number | null;
  priceMin: number | null;
  priceMax: number | null;
  expectedVisitDurationMinutes: number;
  rating: number | null;
  reviewCount: number | null;
  foodSpecialties: string[];
  recommendedTime: string;
  suitableFor: string[];
  tags: string[];
  accessibility: string;
  indoorOutdoor: 'indoor' | 'outdoor' | 'mixed';
  description: string;
  advantages: string[];
  disadvantages: string[];
  notes: string[];
  dataSource: string;
  dataStatus: 'verified' | 'demo' | 'unavailable';
  lastUpdated: string;
  reviewSource: string;
  reviews: ReviewItem[];
  videoSources: VideoSource[];
  googleMapsUrl: string;
  coverTheme:
    | 'eo-gio'
    | 'ky-co'
    | 'hon-kho'
    | 'ghenh-rang'
    | 'thap-doi'
    | 'pho-am-thuc'
    | 'hai-san'
    | 'cafe'
    | 'quang-truong'
    | 'lang-chai'
    | 'doi-cat'
    | 'cau-thi-nai';
}

export interface TravelCollection {
  id: string;
  title: string;
  description: string;
  icon: string;
  poiIds: string[];
  coverTheme: PlaceFrame['coverTheme'];
  durationLabel: string;
}

export interface RuleDefinition {
  id: string;
  name: string;
  type: 'hard' | 'soft';
  conditionText: string;
  actionText: string;
  priorityDelta: number;
}

export interface RuleEvaluation {
  ruleId: string;
  ruleName: string;
  type: 'hard' | 'soft';
  conditionText: string;
  inputValue: string;
  status: 'triggered' | 'not_met' | 'not_applicable';
  action: 'keep' | 'exclude' | 'boost' | 'warn' | 'info';
  targetPoiName?: string;
  detail: string;
  scoreDelta: number;
}

export interface ParsedIntent {
  rawQuery: string;
  budgetVnd: number | null;
  durationHours: number | null;
  wantsSeafood: boolean;
  wantsLocalFood: boolean;
  wantsSunset: boolean;
  wantsSunrise: boolean;
  wantsCulture: boolean;
  wantsCafe: boolean;
  wantsBeach: boolean;
  wantsLowTravel: boolean;
  wantsNearMe: boolean;
  wantsFullItinerary: boolean;
  targetHour: number | null;
  keywords: string[];
}

export interface ItineraryLeg {
  fromNodeId: string;
  toNodeId: string;
  fromName: string;
  toName: string;
  path: string[];
  edgeIds: string[];
  distanceMeters: number;
  durationSeconds: number;
  found: boolean;
}

export interface ItineraryResult {
  stops: PlaceFrame[];
  legs: ItineraryLeg[];
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  estimatedSpendMin: number;
  estimatedSpendMax: number;
  estimatedVisitMinutes: number;
  methodLabel: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode: 'local-rules' | 'live-api';
  intent?: ParsedIntent;
  firedRules?: RuleEvaluation[];
  recommendedPois?: { poi: PlaceFrame; score: number; reasons: string[] }[];
  itinerary?: ItineraryResult;
  missingDataWarning?: string | null;
}
