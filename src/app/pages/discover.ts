import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { MovieCard } from '../components/movie-card';
import { MovieSummary } from '../core/models';
import { TmdbService } from '../core/tmdb.service';

@Component({
  selector: 'app-discover',
  imports: [MovieCard],
  template: `
    <section class="page">
      <h1>Discover</h1>
      <form class="search" role="search" (submit)="$event.preventDefault(); submitNow(box.value)">
        <label for="q" class="visually-hidden">Search films by title</label>
        <input #box id="q" type="search" placeholder="Search for a film you've watched" autocomplete="off"
               [value]="query()" (input)="typed$.next(box.value)" />
      </form>

      <h2 class="heading">
        @if (query()) { Results for “{{ query() }}” } @else { Trending this week }
      </h2>

      <p class="visually-hidden" aria-live="polite">{{ announcement() }}</p>

      @if (error(); as e) {
        <div class="notice" role="alert">{{ e }}</div>
      } @else if (!loading() && results().length === 0) {
        <p class="muted">No films match “{{ query() }}”. Check the spelling, or try fewer words.</p>
      }

      <div class="grid">
        @for (m of results(); track m.id) {
          <app-movie-card [movie]="m" />
        }
      </div>

      @if (loading()) {
        <p class="muted loading">Loading films…</p>
      } @else if (page() < totalPages() && results().length > 0) {
        <div class="more"><button type="button" class="button ghost" (click)="loadMore()">Show more films</button></div>
      }
    </section>
  `,
  styles: `
    .search { margin: 1rem 0 2.25rem; max-width: 40rem; }
    .search input { width: 100%; font-size: 1.15rem; padding: 1rem 1.25rem; }
    .heading { margin-bottom: 1.25rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr)); gap: 1.75rem 1rem; }
    .more { display: flex; justify-content: center; margin-top: 2.5rem; }
    .loading { margin-top: 1.5rem; }
    @media (min-width: 720px) { .grid { grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 2.25rem 1.5rem; } }
  `,
})
export class Discover {
  private tmdb = inject(TmdbService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private request?: Subscription;

  protected readonly typed$ = new Subject<string>();
  protected readonly query = signal('');
  protected readonly results = signal<MovieSummary[]>([]);
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly announcement = signal('');

  constructor() {
    // Typing updates the URL (?q=…) after a short pause, so results survive the back button.
    this.typed$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.submitNow(q));

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const q = (params.get('q') ?? '').trim();
      this.query.set(q);
      this.results.set([]);
      this.fetch(1);
    });

    this.destroyRef.onDestroy(() => this.request?.unsubscribe());
  }

  protected submitNow(value: string) {
    const q = value.trim();
    if (q === this.query()) return;
    this.router.navigate([], { queryParams: { q: q || null }, replaceUrl: true });
  }

  protected loadMore() {
    this.fetch(this.page() + 1);
  }

  private fetch(page: number) {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    const q = this.query();
    const source = q ? this.tmdb.search(q, page) : this.tmdb.trending(page);
    this.request = source.subscribe({
      next: (res) => {
        // Trending pages can repeat a film; keep the first copy only.
        const seen = new Set(page === 1 ? [] : this.results().map((m) => m.id));
        const fresh = res.results.filter((m) => !seen.has(m.id) && seen.add(m.id));
        this.results.set(page === 1 ? fresh : [...this.results(), ...fresh]);
        this.page.set(res.page);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
        this.announcement.set(`${this.results().length} films shown.`);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }
}
