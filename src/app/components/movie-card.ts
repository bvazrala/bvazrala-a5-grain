import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MovieSummary } from '../core/models';
import { RankingService } from '../core/ranking.service';
import { posterUrl } from '../core/tmdb.service';
import { ScoreBadge } from './score-badge';

/** Poster + title tile. Re-used for search results, trending films and recommendations. */
@Component({
  selector: 'app-movie-card',
  imports: [RouterLink, ScoreBadge],
  template: `
    <a class="card" [routerLink]="['/movie', movie().id]">
      <div class="poster">
        @if (poster(); as src) {
          <img [src]="src" alt="" loading="lazy" width="342" height="513" />
        } @else {
          <span class="no-poster" aria-hidden="true">{{ movie().title }}</span>
        }
      </div>
      <div class="meta">
        <div class="text">
          <span class="title">{{ movie().title }}</span>
          @if (movie().year) {
            <span class="year">{{ movie().year }}</span>
          }
        </div>
        @if (ranked(); as r) {
          <app-score-badge [score]="r.score" [bucket]="r.bucket" />
        }
      </div>
    </a>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .card { display: block; color: inherit; text-decoration: none; border-radius: var(--radius-media); }
    .poster {
      aspect-ratio: 2 / 3;
      border-radius: var(--radius-media);
      overflow: hidden;
      background: var(--surface);
      outline: 1px solid var(--line);
      outline-offset: -1px;
    }
    img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 300ms ease; }
    .card:hover img { transform: scale(1.03); }
    .no-poster {
      display: flex; align-items: flex-end; height: 100%; padding: 0.9rem;
      font-family: var(--display); font-stretch: 70%; font-weight: 800; font-size: 1.4rem; line-height: 1;
      color: var(--muted);
    }
    .meta { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; padding-top: 0.65rem; }
    .text { min-width: 0; }
    .title {
      display: block; font-family: var(--display); font-weight: 700; font-size: 1rem; line-height: 1.2; color: var(--ink);
      overflow-wrap: anywhere;
    }
    .year { display: block; color: var(--muted); font-size: 0.85rem; margin-top: 0.15rem; }
    @media (prefers-reduced-motion: reduce) { img { transition: none; } .card:hover img { transform: none; } }
  `,
})
export class MovieCard {
  private ranking = inject(RankingService);
  readonly movie = input.required<MovieSummary>();
  protected readonly poster = computed(() => posterUrl(this.movie().posterPath));
  protected readonly ranked = computed(() => this.ranking.find(this.movie().id));
}
