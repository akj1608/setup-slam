export interface AnalysisScores {
  overall: number
  lighting: number
  organization: number
  aesthetics: number
  balance: number
}

export interface AnalysisMetrics {
  brightness: number
  saturation: number
  warmth: number
  clutter: number
}

export interface SetupAnalysis {
  scores: AnalysisScores
  metrics: AnalysisMetrics
  tags: string[]
  insights: string[]
  summary?: string
  vibe?: string
  detectedItems?: string[]
  dominantColors?: string[]
  dimensions?: { width: number; height: number }
  source?: string
  aiProvider?: string
  aiModel?: string
}

export interface Product {
  id: string
  name: string
  category: string
  price: number
  retailer: string
  link: string
  description: string
  reason?: string
  priority?: number
}

export interface SuggestionResult {
  suggestions: Product[]
  totalCost: number
  projectedScore: number
  improvement: number
}
