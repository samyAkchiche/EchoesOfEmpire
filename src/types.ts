// Shared by the export script (Node) and the React app (Vite).
// In the web app, copy this file or add a path alias to it.

export type Period = {
  territory: string;
  isoCode: string;
  power: string;
  startYear: number;
  endYear: number | null;
};

export type PowerCount = {
  year: number;
  power: string;
  territories: number;
};

export type SourceRef = {
  author: string;
  title: string;
  url: string | null;
};

export type CasualtyEstimate = {
  low: number | null;
  high: number | null;
  methodNotes: string | null;
  source: SourceRef;
};

export type EventType =
  | 'war'
  | 'famine'
  | 'forced_labor'
  | 'massacre'
  | 'slave_trade'
  | 'epidemic'
  | 'other';

export type EventWithEstimates = {
  id: number;
  name: string;
  type: EventType;
  territory: string | null;
  power: string | null;
  startYear: number | null;
  endYear: number | null;
  description: string | null;
  estimates: CasualtyEstimate[];
};
