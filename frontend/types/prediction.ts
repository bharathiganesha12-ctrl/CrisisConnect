export interface PredictionInput {
  mag?: number;
  depth?: number;
  latitude?: number;
  longitude?: number;
  rms?: number;
  gap?: number;
  [key: string]: number | string | undefined;
}

export interface PredictionMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface GraphItem {
  name: string;
  value: number;
  peak?: boolean;
}

export interface PredictionResult {
  _id?: string;
  severity?: string;
  input?: PredictionInput;
  resources?: Record<string, string[]>;
  probabilities?: Record<string, number>;
  metrics?: PredictionMetrics;
  graphData?: GraphItem[];
  graph_data?: GraphItem[];
  details?: { level?: string };
  created_at?: string;
}
