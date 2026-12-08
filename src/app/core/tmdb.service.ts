import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, startWith, throwError } from 'rxjs';
import { TMDB_API_KEY } from '../tmdb.config';
import { Loadable, MovieDetail, MoviePage, MovieSummary } from './models';

const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/';

export function posterUrl(path: string | null, size: 'w185' | 'w342' | 'w500' = 'w342'): string | null {
  return path ? `${IMG}${size}${path}` : null;
}

export function backdropUrl(path: string | null): string | null {
  return path ? `${IMG}w1280${path}` : null;
}

/** Turns any request into a Loadable stream so pages never have to hand-roll loading flags. */
export function toLoadable<T>(source: Observable<T>): Observable<Loadable<T>> {
  return source.pipe(
    map((data) => ({ state: 'ready', data }) as Loadable<T>),
    catchError((err: Error) => of({ state: 'error', message: err.message } as Loadable<T>)),
    startWith({ state: 'loading' } as Loadable<T>),
  );
}

@Injectable({ providedIn: 'root' })
export class TmdbService {
  private http = inject(HttpClient);

  readonly hasKey = !!TMDB_API_KEY && !TMDB_API_KEY.startsWith('PASTE_');

  /** GET /trending/movie/week */
  trending(page = 1): Observable<MoviePage> {
    return this.get<any>('/trending/movie/week', { page }).pipe(map(toPage));
  }

  /** GET /search/movie?query=…&page=… */
  search(query: string, page = 1): Observable<MoviePage> {
    return this.get<any>('/search/movie', { query, page, include_adult: false }).pipe(map(toPage));
  }

  /** GET /movie/{id}?append_to_response=credits,recommendations */
  details(id: number): Observable<MovieDetail> {
    return this.get<any>(`/movie/${id}`, { append_to_response: 'credits,recommendations' }).pipe(
      map((m) => ({
        ...toSummary(m),
        overview: m.overview ?? '',
        tagline: m.tagline ?? '',
        runtime: m.runtime || null,
        genres: (m.genres ?? []).map((g: any) => g.name),
        directors: (m.credits?.crew ?? [])
          .filter((c: any) => c.job === 'Director')
          .map((c: any) => c.name),
        cast: (m.credits?.cast ?? [])
          .slice(0, 8)
          .map((c: any) => ({ name: c.name, character: c.character })),
        recommendations: (m.recommendations?.results ?? []).slice(0, 10).map(toSummary),
      })),
    );
  }

  private get<T>(path: string, params: Record<string, string | number | boolean>): Observable<T> {
    if (!this.hasKey) {
      return throwError(
        () => new Error('Grain needs a TMDB API key. Add yours to src/app/tmdb.config.ts, then restart ng serve.'),
      );
    }
    const httpParams = new HttpParams({ fromObject: { api_key: TMDB_API_KEY, language: 'en-US', ...params } });
    return this.http.get<T>(BASE + path, { params: httpParams }).pipe(
      catchError((err: HttpErrorResponse) => {
        let message = 'Grain could not reach TMDB. Check your internet connection and try again.';
        if (err.status === 401) message = 'TMDB rejected the API key. Check the key in src/app/tmdb.config.ts.';
        if (err.status === 404) message = 'TMDB has no film with that ID.';
        return throwError(() => new Error(message));
      }),
    );
  }
}

function toSummary(m: any): MovieSummary {
  return {
    id: m.id,
    title: m.title ?? m.name ?? 'Untitled',
    year: (m.release_date ?? '').slice(0, 4),
    posterPath: m.poster_path ?? null,
    backdropPath: m.backdrop_path ?? null,
  };
}

function toPage(r: any): MoviePage {
  return {
    results: (r.results ?? []).map(toSummary),
    page: r.page ?? 1,
    totalPages: Math.min(r.total_pages ?? 1, 500),
  };
}
