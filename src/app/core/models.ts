export interface MovieSummary {
  id: number;
  title: string;
  year: string;
  posterPath: string | null;
  backdropPath: string | null;
}

export interface MovieDetail extends MovieSummary {
  overview: string;
  tagline: string;
  runtime: number | null;
  genres: string[];
  directors: string[];
  cast: { name: string; character: string }[];
  recommendations: MovieSummary[];
}

export interface MoviePage {
  results: MovieSummary[];
  page: number;
  totalPages: number;
}

export type Bucket = 'loved' | 'fine' | 'disliked';

export interface RankedMovie extends MovieSummary {
  bucket: Bucket;
  rankedAt: string;
}

export interface ScoredMovie extends RankedMovie {
  rank: number;
  score: number;
}

/** Wraps an async value so templates can show loading / error / data states. */
export type Loadable<T> =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; data: T };
