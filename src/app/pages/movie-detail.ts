import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { MovieCard } from '../components/movie-card';
import { ScoreBadge } from '../components/score-badge';
import { Loadable, MovieDetail as Detail } from '../core/models';
import { BUCKETS, RankingService } from '../core/ranking.service';
import { TmdbService, backdropUrl, posterUrl, toLoadable } from '../core/tmdb.service';

@Component({
  selector: 'app-movie-detail',
  imports: [RouterLink, MovieCard, ScoreBadge],
  template: `
    <section class="page">
      @switch (movie().state) {
        @case ('loading') {
          <p class="muted">Loading film…</p>
        }
        @case ('error') {
          <div class="notice" role="alert">{{ errorMessage() }}</div>
        }
        @case ('ready') {
          @if (detail(); as m) {
            <div class="hero">
              @if (backdrop(); as src) {
                <img class="backdrop" [src]="src" alt="" width="1280" height="720" />
              } @else if (poster(); as src) {
                <img class="backdrop" [src]="src" alt="" />
              }
            </div>

            <div class="layout">
              <div class="main">
                <h1>{{ m.title }}</h1>
                @if (m.tagline) { <p class="tagline">{{ m.tagline }}</p> }

                <dl class="facts">
                  @if (m.year) { <div><dt>Released</dt><dd>{{ m.year }}</dd></div> }
                  @if (m.runtime) { <div><dt>Runtime</dt><dd>{{ runtime(m.runtime) }}</dd></div> }
                  @if (m.directors.length) { <div><dt>Directed by</dt><dd>{{ m.directors.join(', ') }}</dd></div> }
                  @if (m.genres.length) { <div><dt>Genre</dt><dd>{{ m.genres.join(', ') }}</dd></div> }
                </dl>

                @if (m.overview) { <p class="overview">{{ m.overview }}</p> }

                @if (m.cast.length) {
                  <h2>Cast</h2>
                  <ul class="cast">
                    @for (c of m.cast; track c.name) {
                      <li><span class="name">{{ c.name }}</span> @if (c.character) { <span class="muted">as {{ c.character }}</span> }</li>
                    }
                  </ul>
                }
              </div>

              <aside class="panel" aria-labelledby="your-take">
                <h2 id="your-take">Your take</h2>
                @if (ranked(); as r) {
                  <div class="ranked">
                    <app-score-badge [score]="r.score" [bucket]="r.bucket" size="large" />
                    <p>#{{ r.rank }} of {{ ranking.count() }} on your list. You said {{ bucketLabel(r.bucket) }}.</p>
                  </div>
                  <a class="button" [routerLink]="['/rank', m.id]">Rank it again</a>
                  <button type="button" class="button ghost" (click)="ranking.remove(m.id)">Remove from my list</button>
                } @else {
                  <p class="muted">Seen it? Compare it with films you've already ranked to place it on your list.</p>
                  <a class="button" [routerLink]="['/rank', m.id]">Rank this film</a>
                }
              </aside>
            </div>

            @if (m.recommendations.length) {
              <h2 class="more-title">If you liked {{ m.title }}</h2>
              <div class="grid">
                @for (r of m.recommendations; track r.id) {
                  <app-movie-card [movie]="r" />
                }
              </div>
            }
          }
        }
      }
    </section>
  `,
  styles: `
    .hero { margin-bottom: 2rem; }
    .backdrop { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; max-height: 34rem; object-fit: cover; border-radius: var(--radius-media); background: var(--surface); }
    .layout { display: grid; gap: 2.5rem; }
    h1 { font-size: clamp(2.6rem, 8vw, 5rem); }
    .tagline { color: var(--muted); font-size: 1.1rem; margin: 0.5rem 0 0; }
    .facts { display: flex; flex-wrap: wrap; gap: 1rem 2.25rem; margin: 1.75rem 0; }
    .facts dt { color: var(--muted); font-size: 0.85rem; }
    .facts dd { margin: 0.2rem 0 0; color: var(--ink); font-weight: 600; }
    .overview { max-width: 38rem; font-size: 1.1rem; line-height: 1.65; }
    .cast { list-style: none; padding: 0; margin: 0.75rem 0 0; display: grid; gap: 0.45rem; }
    .cast li { display: flex; flex-wrap: wrap; gap: 0 0.4rem; }
    .name { color: var(--ink); font-weight: 600; }
    .panel { display: flex; flex-direction: column; gap: 0.75rem; align-self: start; padding: 1.5rem; border-radius: var(--radius-media); background: var(--surface); }
    .panel h2 { margin: 0; }
    .ranked { display: flex; align-items: center; gap: 1rem; }
    .ranked p { margin: 0; }
    .more-title { margin: 4rem 0 1.25rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr)); gap: 1.75rem 1rem; }
    @media (min-width: 900px) {
      .layout { grid-template-columns: 1fr 20rem; gap: 4rem; }
      .panel { position: sticky; top: 1.5rem; }
      .grid { grid-template-columns: repeat(5, 1fr); gap: 2.25rem 1.5rem; }
    }
  `,
})
export class MovieDetail {
  private tmdb = inject(TmdbService);
  protected ranking = inject(RankingService);

  protected readonly movie = toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      map((p) => Number(p.get('id'))),
      switchMap((id) => toLoadable(this.tmdb.details(id))),
    ),
    { initialValue: { state: 'loading' } as Loadable<Detail> },
  );

  protected readonly detail = computed(() => {
    const m = this.movie();
    return m.state === 'ready' ? m.data : null;
  });
  protected readonly errorMessage = computed(() => {
    const m = this.movie();
    return m.state === 'error' ? m.message : '';
  });
  protected readonly ranked = computed(() => {
    const d = this.detail();
    return d ? this.ranking.find(d.id) : undefined;
  });
  protected readonly backdrop = computed(() => backdropUrl(this.detail()?.backdropPath ?? null));
  protected readonly poster = computed(() => posterUrl(this.detail()?.posterPath ?? null, 'w500'));

  protected runtime(min: number) {
    const h = Math.floor(min / 60);
    return h ? `${h}h ${min % 60}m` : `${min}m`;
  }

  protected bucketLabel(b: keyof typeof BUCKETS) {
    return `“${BUCKETS[b].label.toLowerCase().replace(/^i /, 'I ')}”`;
  }
}
