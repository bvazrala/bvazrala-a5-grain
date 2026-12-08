import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { RankingService } from '../core/ranking.service';

/** Shared header shown on every page. */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="bar">
      <a class="wordmark" routerLink="/">Grain</a>
      <nav aria-label="Main">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">
          My list <span class="count">{{ ranking.count() }}</span>
        </a>
        <a routerLink="/discover" routerLinkActive="active" ariaCurrentWhenActive="page">Discover</a>
      </nav>
    </header>
  `,
  styles: `
    .bar {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      max-width: var(--page); margin: 0 auto; padding: 1.1rem var(--gutter);
    }
    .wordmark {
      font-family: var(--display); font-stretch: 62%; font-weight: 900; font-size: 2.1rem; line-height: 1;
      letter-spacing: -0.01em; color: var(--ink); text-decoration: none;
    }
    nav { display: flex; gap: 0.35rem; }
    nav a {
      display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.55rem 0.95rem; border-radius: 999px;
      color: var(--muted); text-decoration: none; font-weight: 600; font-size: 0.95rem;
    }
    nav a:hover { color: var(--ink); }
    nav a.active { background: var(--ink); color: var(--black); }
    .count { font-variant-numeric: tabular-nums; opacity: 0.7; }
  `,
})
export class SiteHeader {
  protected ranking = inject(RankingService);
}
