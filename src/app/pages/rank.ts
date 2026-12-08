import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { ScoreBadge } from '../components/score-badge';
import { Bucket, MovieSummary, RankedMovie } from '../core/models';
import { BUCKETS, BUCKET_ORDER, RankingService } from '../core/ranking.service';
import { TmdbService, posterUrl } from '../core/tmdb.service';

type Phase = 'bucket' | 'compare' | 'done';

/**
 * The head-to-head ranking flow.
 * 1. Pick a gut reaction (loved / fine / didn't like).
 * 2. Binary-insert the film into that bucket by answering "which did you like more?"
 *    Each answer halves the remaining range, so 15 films need at most 4 questions.
 * 3. Show where it landed and its score.
 */
@Component({
  selector: 'app-rank',
  imports: [RouterLink, ScoreBadge],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    <section class="page">
      <p class="visually-hidden" aria-live="assertive">{{ announcement() }}</p>

      @if (error(); as e) {
        <div class="notice" role="alert">{{ e }}</div>
      } @else if (!movie()) {
        <p class="muted">Loading film…</p>
      } @else {
        @let m = movie()!;

        @switch (phase()) {
          @case ('bucket') {
            <div class="intro">
              @if (poster(m); as src) { <img class="intro-poster" [src]="src" alt="" /> }
              <div>
                <h1 #heading tabindex="-1">How was {{ m.title }}?</h1>
                <p class="muted">Start with your gut reaction. Next, you'll compare it with films you've already ranked.</p>
                <div class="reactions">
                  @for (b of buckets; track b; let i = $index) {
                    <button type="button" class="reaction" [attr.data-bucket]="b" (click)="pickBucket(b)">
                      <span class="dot" aria-hidden="true"></span>
                      <span class="label">{{ labels[b].label }}</span>
                      <kbd class="key" aria-hidden="true">{{ i + 1 }}</kbd>
                    </button>
                  }
                </div>
                <a class="link back" [routerLink]="['/movie', m.id]">Cancel</a>
              </div>
            </div>
          }

          @case ('compare') {
            @let o = opponent()!;
            <h1 #heading tabindex="-1">Which did you like more?</h1>
            <p class="muted progress">Question {{ asked() + 1 }} of at most {{ maxQuestions() }}</p>

            <div class="duel" [attr.data-bucket]="bucket()">
              <button type="button" class="pick" (click)="choose(true)">
                @if (poster(m); as src) { <img [src]="src" alt="" /> } @else { <span class="no-poster"></span> }
                <span class="pick-title">{{ m.title }}</span>
                <span class="pick-year">{{ m.year }}</span>
              </button>
              <span class="or" aria-hidden="true">or</span>
              <button type="button" class="pick" (click)="choose(false)">
                @if (poster(o); as src) { <img [src]="src" alt="" /> } @else { <span class="no-poster"></span> }
                <span class="pick-title">{{ o.title }}</span>
                <span class="pick-year">{{ o.year }}</span>
              </button>
            </div>

            <div class="duel-actions">
              <button type="button" class="button ghost" (click)="tooClose()">Too close to call</button>
              <button type="button" class="link" (click)="restart()">Change my reaction</button>
            </div>
            <p class="keys muted">
              Keyboard: <kbd>←</kbd> {{ m.title }}, <kbd>→</kbd> {{ o.title }}, <kbd>↓</kbd> too close to call.
            </p>
          }

          @case ('done') {
            @if (result(); as r) {
              <div class="done">
                <app-score-badge [score]="r.score" [bucket]="r.bucket" size="large" />
                <h1 #heading tabindex="-1">{{ r.title }} is #{{ r.rank }} on your list</h1>
                <p class="muted">
                  @if (above() && below()) {
                    It sits between {{ above()!.title }} and {{ below()!.title }}.
                  } @else if (above()) {
                    It sits just below {{ above()!.title }}.
                  } @else if (below()) {
                    It sits just above {{ below()!.title }}.
                  } @else {
                    Your first ranked film. Rank a few more and the scores will spread out.
                  }
                </p>
                <div class="done-actions">
                  <a class="button" routerLink="/discover">Rank another film</a>
                  <a class="button ghost" routerLink="/">See my list</a>
                </div>
              </div>
            }
          }
        }
      }
    </section>
  `,
  styles: `
    h1:focus { outline: none; }
    .intro { display: grid; gap: 2rem; align-items: start; }
    .intro-poster { width: 9rem; aspect-ratio: 2 / 3; height: auto; object-fit: cover; border-radius: var(--radius-media); }
    .reactions { display: grid; gap: 0.75rem; margin: 2rem 0 1.5rem; max-width: 26rem; }
    .reaction {
      --c: var(--fine);
      display: flex; align-items: center; gap: 0.9rem; width: 100%;
      padding: 1.1rem 1.25rem; border-radius: 999px; border: 2px solid var(--line);
      background: transparent; color: var(--ink); cursor: pointer; text-align: left;
      font-family: var(--display); font-weight: 700; font-size: 1.15rem;
    }
    .reaction[data-bucket='loved'] { --c: var(--loved); }
    .reaction[data-bucket='disliked'] { --c: var(--disliked); }
    .reaction:hover { border-color: var(--c); }
    .reaction .dot { width: 0.85rem; height: 0.85rem; border-radius: 50%; background: var(--c); flex: none; }
    .reaction .label { flex: 1; }
    .back { display: inline-block; }

    .progress { margin: 0.4rem 0 2rem; }
    .duel { --c: var(--fine); display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 0.75rem; max-width: 38rem; }
    .duel[data-bucket='loved'] { --c: var(--loved); }
    .duel[data-bucket='disliked'] { --c: var(--disliked); }
    .pick {
      display: flex; flex-direction: column; gap: 0.35rem; padding: 0; border: none; background: none;
      color: inherit; text-align: left; cursor: pointer; border-radius: var(--radius-media); min-width: 0;
    }
    .pick img, .no-poster {
      width: 100%; aspect-ratio: 2 / 3; height: auto; object-fit: cover; display: block;
      border-radius: var(--radius-media); background: var(--surface);
      transition: transform 180ms ease, box-shadow 180ms ease;
    }
    .pick:hover img, .pick:focus-visible img { transform: translateY(-6px); box-shadow: 0 0 0 3px var(--c); }
    .pick:focus-visible { outline: none; }
    .pick-title { font-family: var(--display); font-weight: 700; font-size: 1.05rem; line-height: 1.2; color: var(--ink); margin-top: 0.5rem; }
    .pick-year { color: var(--muted); font-size: 0.9rem; }
    .or { font-family: var(--display); font-stretch: 62%; font-weight: 800; font-size: 1.5rem; color: var(--muted); padding-bottom: 3rem; }
    .duel-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; margin-top: 2rem; }
    .keys { margin-top: 1.5rem; font-size: 0.9rem; }

    .done { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; max-width: 38rem; }
    .done h1 { margin-top: 0.5rem; }
    .done-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 0.75rem; }

    @media (min-width: 720px) {
      .intro { grid-template-columns: 12rem 1fr; gap: 3rem; }
      .intro-poster { width: 100%; }
      .duel { gap: 2rem; }
      .or { font-size: 2.75rem; }
      .pick-title { font-size: 1.3rem; }
    }
    @media (hover: none) { .keys, .key { display: none; } }
    @media (prefers-reduced-motion: reduce) {
      .pick img, .no-poster { transition: none; }
      .pick:hover img, .pick:focus-visible img { transform: none; }
    }
  `,
})
export class Rank {
  private tmdb = inject(TmdbService);
  private ranking = inject(RankingService);
  private heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly buckets = BUCKET_ORDER;
  protected readonly labels = BUCKETS;

  protected readonly movie = signal<MovieSummary | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly phase = signal<Phase>('bucket');
  protected readonly bucket = signal<Bucket>('fine');
  protected readonly announcement = signal('');

  // Binary search state: the new film belongs somewhere in pool[lo..hi].
  private readonly pool = signal<RankedMovie[]>([]);
  private readonly lo = signal(0);
  private readonly hi = signal(0);
  protected readonly asked = signal(0);

  private readonly mid = computed(() => Math.floor((this.lo() + this.hi()) / 2));
  protected readonly opponent = computed(() => this.pool()[this.mid()] ?? null);
  protected readonly maxQuestions = computed(() => Math.ceil(Math.log2(this.pool().length + 1)));

  protected readonly result = computed(() => {
    const m = this.movie();
    return m && this.phase() === 'done' ? this.ranking.find(m.id) ?? null : null;
  });
  protected readonly above = computed(() => {
    const r = this.result();
    return r && r.rank > 1 ? this.ranking.scored()[r.rank - 2] : null;
  });
  protected readonly below = computed(() => {
    const r = this.result();
    return r ? this.ranking.scored()[r.rank] ?? null : null;
  });

  constructor() {
    const id$ = inject(ActivatedRoute).paramMap.pipe(map((p) => Number(p.get('id'))));
    id$
      .pipe(
        switchMap((id) => {
          this.reset();
          this.movie.set(this.ranking.find(id) ?? null); // show instantly if we already know it
          return this.tmdb.details(id);
        }),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (d) => this.movie.set(d),
        error: (err: Error) => {
          if (!this.movie()) this.error.set(err.message);
        },
      });

    // Move focus to the new heading whenever the step changes, so screen reader
    // and keyboard users always start reading from the top of the new step.
    effect(() => {
      this.phase();
      const el = this.heading()?.nativeElement;
      if (el) queueMicrotask(() => el.focus());
    });
  }

  protected poster(m: MovieSummary) {
    return posterUrl(m.posterPath, 'w500');
  }

  protected pickBucket(b: Bucket) {
    const m = this.movie();
    if (!m) return;
    this.bucket.set(b);
    const pool = this.ranking.bucket(b, m.id);
    if (pool.length === 0) return this.finish(0);
    this.pool.set(pool);
    this.lo.set(0);
    this.hi.set(pool.length);
    this.asked.set(0);
    this.phase.set('compare');
    this.announceQuestion();
  }

  /** newWins = true when the user prefers the film being ranked. */
  protected choose(newWins: boolean) {
    if (newWins) this.hi.set(this.mid());
    else this.lo.set(this.mid() + 1);
    this.asked.update((n) => n + 1);
    if (this.lo() >= this.hi()) this.finish(this.lo());
    else this.announceQuestion();
  }

  protected tooClose() {
    this.finish(this.mid() + 1);
  }

  protected restart() {
    this.phase.set('bucket');
    this.announcement.set('Choose your reaction again.');
  }

  protected onKey(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select')) return;

    if (this.phase() === 'bucket' && ['1', '2', '3'].includes(e.key)) {
      e.preventDefault();
      this.pickBucket(BUCKET_ORDER[Number(e.key) - 1]);
    } else if (this.phase() === 'compare') {
      const actions: Record<string, () => void> = {
        ArrowLeft: () => this.choose(true),
        ArrowRight: () => this.choose(false),
        ArrowDown: () => this.tooClose(),
      };
      if (actions[e.key]) {
        e.preventDefault();
        actions[e.key]();
      }
    }
  }

  private finish(position: number) {
    const m = this.movie();
    if (!m) return;
    this.ranking.insert(m, this.bucket(), position);
    this.phase.set('done');
    const r = this.ranking.find(m.id);
    if (r) this.announcement.set(`Done. ${r.title} is number ${r.rank} on your list, with a score of ${r.score.toFixed(1)}.`);
  }

  private announceQuestion() {
    const m = this.movie();
    const o = this.opponent();
    if (m && o) this.announcement.set(`Question ${this.asked() + 1}: did you like ${m.title} or ${o.title} more?`);
  }

  private reset() {
    this.phase.set('bucket');
    this.error.set(null);
    this.announcement.set('');
  }
}
