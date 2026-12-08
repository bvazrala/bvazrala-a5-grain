import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScoreBadge } from '../components/score-badge';
import { Bucket, RankedMovie } from '../core/models';
import { BUCKETS, BUCKET_ORDER, RankingService } from '../core/ranking.service';
import { posterUrl } from '../core/tmdb.service';

@Component({
  selector: 'app-my-list',
  imports: [RouterLink, ScoreBadge],
  template: `
    <section class="page">
      <h1>My list</h1>

      @if (ranking.count() === 0) {
        <div class="empty">
          <p>Nothing ranked yet. Pick a film you've watched, and Grain will ask you to compare it with the others you've seen. Your list builds itself from those choices.</p>
          <a class="button" routerLink="/discover">Find a film</a>
        </div>
      } @else {
        <p class="lede">{{ ranking.count() }} {{ ranking.count() === 1 ? 'film' : 'films' }}, ranked by you.</p>

        <div class="controls">
          <label class="filter">
            <span class="visually-hidden">Filter your list by title</span>
            <input type="search" placeholder="Filter by title" [value]="query()" (input)="query.set($any($event.target).value)" />
          </label>
          <div class="chips" role="group" aria-label="Show films by reaction">
            <button type="button" [attr.aria-pressed]="bucket() === 'all'" (click)="bucket.set('all')">All</button>
            @for (b of buckets; track b) {
              <button type="button" [attr.data-bucket]="b" [attr.aria-pressed]="bucket() === b" (click)="bucket.set(b)">
                <span class="dot" aria-hidden="true"></span>{{ labels[b].short }}
              </button>
            }
          </div>
        </div>

        <p class="visually-hidden" aria-live="polite">{{ visible().length }} of {{ ranking.count() }} films shown.</p>

        @if (undo(); as u) {
          <div class="undo" role="status">
            <span>Removed {{ u.movie.title }}.</span>
            <button type="button" class="link" (click)="restore()">Undo</button>
          </div>
        }

        @if (visible().length === 0) {
          <p class="empty-filter">No films match. Clear the filter to see your whole list.</p>
        }

        <ol class="rows">
          @for (m of visible(); track m.id) {
            <li class="row" [attr.data-bucket]="m.bucket">
              <span class="rank" aria-label="Rank {{ m.rank }}">{{ m.rank }}</span>
              <a class="film" [routerLink]="['/movie', m.id]">
                @if (thumb(m); as src) {
                  <img [src]="src" alt="" width="185" height="278" loading="lazy" />
                } @else {
                  <span class="thumb-empty" aria-hidden="true"></span>
                }
                <span class="text">
                  <span class="title">{{ m.title }}</span>
                  <span class="sub">{{ m.year }}</span>
                </span>
              </a>
              <app-score-badge [score]="m.score" [bucket]="m.bucket" />
              <button type="button" class="remove" (click)="remove(m)" [attr.aria-label]="'Remove ' + m.title + ' from your list'">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              </button>
            </li>
          }
        </ol>
      }
    </section>
  `,
  styles: `
    .lede { color: var(--muted); margin: 0.25rem 0 1.75rem; }
    .empty { max-width: 34rem; }
    .empty p { color: var(--text); font-size: 1.1rem; margin: 0.75rem 0 1.5rem; }

    .controls { display: flex; flex-wrap: wrap; gap: 0.75rem 1rem; align-items: center; margin-bottom: 1.5rem; }
    .filter { flex: 1 1 14rem; max-width: 22rem; }
    .filter input { width: 100%; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .chips button {
      --c: var(--muted);
      display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.5rem 0.9rem; border-radius: 999px; border: 1px solid var(--line);
      background: transparent; color: var(--text); font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer;
    }
    .chips button[data-bucket='loved'] { --c: var(--loved); }
    .chips button[data-bucket='fine'] { --c: var(--fine); }
    .chips button[data-bucket='disliked'] { --c: var(--disliked); }
    .chips button:hover { border-color: var(--muted); }
    .chips button[aria-pressed='true'] { background: var(--ink); color: var(--black); border-color: var(--ink); }
    .dot { width: 0.55rem; height: 0.55rem; border-radius: 50%; background: var(--c); }

    .undo { display: flex; gap: 0.75rem; align-items: center; padding: 0.75rem 1rem; margin-bottom: 1rem; border-radius: 10px; background: var(--surface); }
    .empty-filter { color: var(--muted); }

    .rows { list-style: none; margin: 0; padding: 0; }
    .row {
      --c: var(--fine);
      display: grid; grid-template-columns: 3.25rem 1fr auto auto; align-items: center; gap: 0.75rem;
      padding: 0.8rem 0; border-bottom: 1px solid var(--line);
    }
    .row[data-bucket='loved'] { --c: var(--loved); }
    .row[data-bucket='disliked'] { --c: var(--disliked); }
    .rank {
      font-family: var(--display); font-stretch: 62%; font-weight: 800; font-size: 2.4rem; line-height: 1;
      color: var(--c); text-align: right; font-variant-numeric: tabular-nums;
    }
    .film { display: flex; align-items: center; gap: 1rem; min-width: 0; color: inherit; text-decoration: none; border-radius: 8px; }
    .film img, .thumb-empty { width: 3.4rem; aspect-ratio: 2 / 3; height: auto; border-radius: 8px; object-fit: cover; background: var(--surface); flex: none; }
    .text { min-width: 0; }
    .title { display: block; font-family: var(--display); font-weight: 700; font-size: 1.1rem; color: var(--ink); line-height: 1.2; }
    .film:hover .title { text-decoration: underline; text-underline-offset: 3px; }
    .sub { color: var(--muted); font-size: 0.9rem; }
    .remove {
      display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%;
      border: none; background: transparent; color: var(--muted); cursor: pointer;
    }
    .remove:hover { color: var(--ink); background: var(--surface); }

    @media (min-width: 720px) {
      .row { grid-template-columns: 4.5rem 1fr auto auto; gap: 1.25rem; }
      .rank { font-size: 3.2rem; }
      .film img, .thumb-empty { width: 4rem; }
      .title { font-size: 1.25rem; }
    }
  `,
})
export class MyList {
  protected ranking = inject(RankingService);
  protected readonly buckets = BUCKET_ORDER;
  protected readonly labels = BUCKETS;

  protected readonly query = signal('');
  protected readonly bucket = signal<Bucket | 'all'>('all');
  protected readonly undo = signal<{ movie: RankedMovie; index: number } | null>(null);

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const b = this.bucket();
    return this.ranking
      .scored()
      .filter((m) => (b === 'all' || m.bucket === b) && (!q || m.title.toLowerCase().includes(q)));
  });

  protected thumb(m: RankedMovie) {
    return posterUrl(m.posterPath, 'w185');
  }

  protected remove(m: RankedMovie) {
    this.undo.set(this.ranking.remove(m.id));
  }

  protected restore() {
    const u = this.undo();
    if (u) this.ranking.restore(u.movie, u.index);
    this.undo.set(null);
  }
}
