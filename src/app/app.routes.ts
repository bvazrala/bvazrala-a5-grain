import { Routes } from '@angular/router';
import { Discover } from './pages/discover';
import { MovieDetail } from './pages/movie-detail';
import { MyList } from './pages/my-list';
import { Rank } from './pages/rank';

export const routes: Routes = [
  { path: '', component: MyList, title: 'My list | Grain' },
  { path: 'discover', component: Discover, title: 'Discover | Grain' },
  { path: 'movie/:id', component: MovieDetail, title: 'Film | Grain' },
  { path: 'rank/:id', component: Rank, title: 'Rank a film | Grain' },
  { path: '**', redirectTo: '' },
];
