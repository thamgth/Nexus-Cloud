import * as d3 from 'd3';

export type Language = 'en' | 'fr';
export type ViewType = 'my' | 'ai';
export type DisplayMode = 'grid' | '3d';
export type Category = 'AI' | 'Robotics' | 'Engineering' | 'Quantum' | 'Medicine' | 'General';

export interface User {
  username: string;
}

export interface Connection {
  targetId: number;
  reason: string;
}

export interface Resource {
  id: number;
  title: string;
  url: string;
  description: string;
  category: Category;
  connections: Connection[];
  fromAI?: boolean;
  source?: string;
  publishedDate?: string;
  relevance?: number;
  summary?: string;
  translations?: {
    [key in Language]?: {
      title: string;
      description: string;
      summary: string;
    }
  };
}

// Fix: Explicitly add properties from d3.SimulationNodeDatum to resolve type errors.
// These properties are used by the d3 force simulation.
export interface D3Node extends Resource, d3.SimulationNodeDatum {
  id: number;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  source: number | D3Node;
  target: number | D3Node;
  reason: string;
}

export interface GeminiConnectionResponse {
  from: number;
  to: number;
  reason: string;
}

export interface GeminiResourceResponse {
  title: string;
  url: string;
  description: string;
  category: 'AI' | 'Robotics' | 'Engineering' | 'Quantum' | 'Medicine';
  source: string;
  publishedDate: string; // Format: YYYY/MM/DD
  relevance: number; // A score from 0 to 100
}

export interface GeminiTranslationResponse {
    id: number;
    title: string;
    description: string;
    summary: string;
}