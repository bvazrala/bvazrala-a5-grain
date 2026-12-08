import { Injectable, computed, effect, signal } from '@angular/core';
import { Bucket, MovieSummary, RankedMovie, ScoredMovie } from './models';

const STORAGE_KEY = 'grain.list.v1';

export const BUCKET_ORDER: Bucket[] = ['loved', 'fine', 'disliked'];

/** Each bucket owns a slice of the 0–10 scale. Scores come from position, never from typing a number. */
export const BUCKETS: Record<Bucket, { label: string; short: string; min: number; max: number }> = {
  loved: { label: 'I loved it', short: 'Loved', min: 6.8, max: 10 },
  fine: { label: 'It was fine', short: 'Fine', min: 3.4, max: 6.7 },
  disliked: { label: "I didn't like it", short: "Didn't like", min: 0, max: 3.3 },
};

/**
 * The user's ranked list, best film first.
 * Films are always grouped by bucket (loved, then fine, then disliked),
 * and the order inside each bucket comes from head-to-head comparisons.
 */
@Injectable({ providedIn: 'root' })
export class RankingService {
  private readonly items = signal<RankedMovie[]>(this.load());

  readonly scored = computed<ScoredMovie[]>(() => {
    const list = this.items();
    return list.map((m, i) => {
      const bucketItems = list.filter((x) => x.bucket === m.bucket);
      const pos = bucketItems.indexOf(m);
      const { min, max } = BUCKETS[m.bucket];
      const raw = bucketItems.length === 1 ? max : max - (pos * (max - min)) / (bucketItems.length - 1);
      return { ...m, rank: i + 1, score: Math.round(raw * 10) / 10 };
    });
  });

  readonly count = computed(() => this.items().length);

  constructor() {
    // Every change to the list is written straight back to the browser.
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
      } catch {
        /* storage full or blocked: the list still works for this visit */
      }
    });
  }

  find(id: number): ScoredMovie | undefined {
    return this.scored().find((m) => m.id === id);
  }

  /** Films in a bucket, best first, optionally leaving one film out (used when re-ranking). */
  bucket(bucket: Bucket, excludeId?: number): RankedMovie[] {
    return this.items().filter((m) => m.bucket === bucket && m.id !== excludeId);
  }

  /** Places a film at `position` inside its bucket. Replaces any earlier ranking of the same film. */
  insert(movie: MovieSummary, bucket: Bucket, position: number): void {
    const entry: RankedMovie = {
      id: movie.id,
      title: movie.title,
      year: movie.year,
      posterPath: movie.posterPath,
      backdropPath: movie.backdropPath,
      bucket,
      rankedAt: new Date().toISOString(),
    };
    const rest = this.items().filter((m) => m.id !== movie.id);
    const groups = BUCKET_ORDER.map((b) => rest.filter((m) => m.bucket === b));
    groups[BUCKET_ORDER.indexOf(bucket)].splice(position, 0, entry);
    this.items.set(groups.flat());
  }

  /** Removes a film and returns what is needed to undo it. */
  remove(id: number): { movie: RankedMovie; index: number } | null {
    const list = this.items();
    const index = list.findIndex((m) => m.id === id);
    if (index === -1) return null;
    this.items.set(list.filter((m) => m.id !== id));
    return { movie: list[index], index };
  }

  restore(movie: RankedMovie, index: number): void {
    const list = [...this.items()];
    list.splice(index, 0, movie);
    this.items.set(list);
  }

  private load(): RankedMovie[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}
