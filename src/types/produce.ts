export type ProduceCategory = 'vegetable' | 'fruit' | 'aromatic';

export type ToneMode = 'mixed' | 'english';

export interface ProduceVariety {
  name: string;
  visualTraits: string;
  bestFor: string;
  tasteProfile: string;
}

export interface RipenessStage {
  stage: string;
  look: string;
  useNote: string;
}

export interface SensoryGuide {
  visualChecks: string[];
  touchChecks: string[];
  smellOrSoundChecks: string[];
  ripenessStages: RipenessStage[];
  redFlags: string[];
  adulterationAlert?: string;
  storageTip: string;
}

export interface ProduceItem {
  id: string;
  slug: string;
  category: ProduceCategory;
  popularRank: number;
  nameEn: string;
  nameRomanUrdu: string;
  nameUrdu: string;
  aliases: string[];
  imageUrl?: string;
  illustrationKey: string;
  accentHex: string;
  peakMonths: number[];
  culinaryUses: string[];
  quickChecklistLine: string;
  beopariQuoteMixed: string;
  beopariQuoteEnglish: string;
  varieties: ProduceVariety[];
  sensoryGuide: SensoryGuide;
}

export type MatchStatus = 'confirmed' | 'different_produce' | 'uncertain' | 'not_produce';

export interface DetectedCircle {
  centerX: number;
  centerY: number;
  radiusPct: number;
  reason?: string;
}

export interface InspectionResult {
  matchStatus: MatchStatus;
  detectedProduceName: string;
  matchedProduceId: string;
  varietyHint: string;
  confidence: number;
  visualQualityBadge: 'looks_fresh' | 'check_closely' | 'visible_damage' | 'unclear';
  visualObservations: string[];
  ripenessEstimate: string;
  cannotVerifyByCamera: string[];
  actionableTouchPrompt: string;
  beopariLine: string;
  detectedCircles?: DetectedCircle[];
  detectedCircle?: DetectedCircle;
}

export interface DeviceWorkspace {
  deviceId: string;
  savedProduceIds: string[];
  checklistIds: string[];
  checkedIds: string[];
  preferredTone: ToneMode;
}

export interface ScanRecord {
  scanId: string;
  deviceId: string;
  selectedProduceId: string;
  detectedProduceName: string;
  varietyHint: string;
  matchStatus: MatchStatus;
  confidence: number;
  visualSummary: string;
  ripenessStage: string;
  beopariLine: string;
  feedback: 'none' | 'accurate' | 'inaccurate';
  createdAtMs: number;
}

export type TipSensoryCategory = 'visual' | 'touch' | 'smell_sound' | 'adulteration' | 'culinary';

export interface CommunityTip {
  tipId: string;
  produceId: string;
  sensoryCategory: TipSensoryCategory;
  tipRomanUrdu: string;
  tipEnglish: string;
  reason: string;
  city: string;
  authorAlias: string;
  verificationTier: 'curated_ustad' | 'community_submitted';
  helpfulCount: number;
  reportCount: number;
  createdAtMs: number;
}
