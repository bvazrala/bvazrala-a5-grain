# A5: Grain
## Authors
Names: Bala Kausik Vazrala

Emails: bvazrala@uci.edu

Note: the README template uses the word "app" to mean the "website" OR "mobile app" you build for this project.

Grain is a responsive Angular website for ranking the films you've watched. You never type a star rating. You give a gut reaction (loved it, it was fine, didn't like it), and then Grain asks "which did you like more?" between two films until it finds the new film's exact spot. Your 0–10 scores come from where each film lands. The idea is borrowed from the restaurant app Beli. The name comes from film grain, which the site shows as a faint, moving noise texture.

## Project Basics
1. What framework(s) did you use?

Angular 21 (standalone components, signals, Angular Router, HttpClient), written in TypeScript with plain CSS. It is a website, not an Ionic app. No UI component library is used, so every element is custom-styled. Movie data comes from the TMDB (The Movie Database) API. The Archivo variable font is installed from npm with `@fontsource-variable/archivo`.

2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.

You need Node.js 20.19 or newer.

1. Open a terminal in the repository's root folder (the one with `package.json`).
2. Run `npm install`.
3. Open `src/app/tmdb.config.ts` and check that it contains a TMDB API key. If it still says `PASTE_YOUR_TMDB_API_KEY_HERE`, get a free key at https://www.themoviedb.org/settings/api and paste it there.
4. Run `npm start` (or `ng serve`), then open http://localhost:4200.

To view it on a phone on the same Wi-Fi network, run `ng serve --host 0.0.0.0` and open `http://<your-computer's-IP>:4200` on the phone.

3. How long, in hours, did it take you to complete this assignment?

It took me 2-3 hours to work omn this assignment. 

4. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.

- TMDB API docs: https://developer.themoviedb.org/reference/intro/getting-started
- TMDB endpoints used: https://developer.themoviedb.org/reference/search-movie, https://developer.themoviedb.org/reference/trending-movies, https://developer.themoviedb.org/reference/movie-details, and https://developer.themoviedb.org/docs/append-to-response
- TMDB image URLs: https://developer.themoviedb.org/docs/image-basics
- Angular docs on signals, routing and HttpClient: https://angular.dev/guide/signals, https://angular.dev/guide/routing, https://angular.dev/guide/http
- Archivo font (Fontsource): https://fontsource.org/fonts/archivo
- WAI-ARIA live regions: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- Beli (https://beliapp.com), the restaurant-ranking app whose "pick between two" method inspired Grain

**AI disclosure.** I used Claude (Anthropic) as a coding assistant for this project. I used it to brainstorm app ideas (example query: "ideas for a Beli-style app for movies that fixes what Letterboxd gets wrong"). I also had it explain certain parts of the documentation for TMDB.

5. What classmates or other individuals did you consult as part of this assignment? What did you discuss?

No one; Not applicable. 

## Requirements
### Overall
6. How many assignment points do you believe you completed (replace the *'s with your numbers)?

11/10
- 1/1 Styling
- 1/1 Re-used Component
- 1/1 Multiple pages
- 2/2 Interactivity
- 3/3 Advanced feature
- 2/2 Use of design/ accessibility principle (1 base + 1 bonus)
- 1/2 Overall compelling submission (1 base + 1 bonus)

### Part 1: Styling
7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.

**Font:** Archivo, a variable font with a width axis. Headings use it narrowed to 62–68% width at weight 850–900, like the credit block on a film poster. Film titles use it at normal width and bold. Body text stays in the system font so paragraphs are easy to read.

**Colour scheme:** pure black (`#000`), like a theatre before the film starts, with white text. The only other colours are the three reactions, which run from sunset to dusk: loved is sunset orange `#ff8a3d`, fine is pale gold `#e8c27a`, and didn't like is dusk blue `#8fa6cc`. Each colour carries meaning. It appears on rank numbers, score rings, filter chips and the focus ring in the ranking flow.

**Other CSS:** a fixed full-screen layer of SVG `feTurbulence` noise, animated with `steps()`, gives the whole site a film-grain flicker. It ignores clicks (`pointer-events: none`) and stops under `prefers-reduced-motion`. Other styling includes rounded media corners (`border-radius: 14px`), pill-shaped buttons and inputs, CSS Grid layouts, and box-shadow rings that lift posters on hover and focus.

### Part 2: Basic features
In a couple of sentences each, describe your app's ...

8. re-usable components.

- **`MovieCard`** (`components/movie-card.ts`) shows a poster with the title and year, plus your score if you've ranked the film. It is reused for every trending film and search result on Discover, and for the "If you liked…" recommendations on each film page.
- **`ScoreBadge`** (`components/score-badge.ts`) is the circular score ring, coloured by reaction. It is reused in four places: My list rows, movie cards, the "Your take" panel on a film page (large size), and the result screen after ranking (large size).
- **`SiteHeader`** (`components/site-header.ts`) is the shared header on every page. It holds the wordmark, the navigation and a live count of ranked films.

9. pages.

- **My list** (`/`): your ranking, best first, with a rank number, poster, year and score for each film.
- **Discover** (`/discover`): trending films this week, plus title search. The search is kept in the URL (`?q=dune`), so the back button keeps your results.
- **Film page** (`/movie/:id`): backdrop, tagline, release year, runtime, director, genres, synopsis, cast, your score and rank, and TMDB's recommendations.
- **Rank** (`/rank/:id`): the head-to-head ranking flow, in three steps (reaction, comparisons, result).

10. interactive feature(s).

- **Head-to-head ranking.** Pick a reaction, then choose between the new film and films you've already ranked in that group. Each answer halves the remaining range (binary insertion), so 15 ranked films need at most 4 questions. There's also "Too close to call", which places the film just below the one it's being compared with, and "Change my reaction" to start the step over. Scores are recalculated from position every time the list changes.
- **Search** of TMDB's catalogue, which runs 350 ms after you stop typing, with "Show more films" to load more pages of results.
- **Filtering My list** by title text and by reaction, with chips that combine with the text filter.
- **Removing** a film, with an Undo option. You can also re-rank a film from its page.
- The list is saved to the browser's localStorage as JSON, so it is still there after a refresh.

### Part 3: Advanced feature
11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.

**Fetching data from a public API (TMDB).** Grain makes live, parameterized requests to The Movie Database API, which supports CORS. It uses three endpoints. `GET /trending/movie/week?page=N` fills Discover before you search. `GET /search/movie?query=…&page=N&include_adult=false` powers search and "Show more films". `GET /movie/{id}?append_to_response=credits,recommendations` gets a film's details, director and cast, and recommended films in a single request. `TmdbService` turns TMDB's raw JSON into the app's own small models (for example, it pulls the director out of the crew list and shortens release dates to years). It also turns failures into messages that say how to fix them: a missing key, a rejected key, an unknown film ID, or no connection. This matters for the user experience because a ranking app is only useful if you can find the exact film you watched. Without the API, Grain would be limited to a short hardcoded list. With it, you can search any film, and the posters, cast and recommendations make the "which did you like more?" choice quick to answer, because you recognize the poster before reading the title. The recommendations on each film page also give you the next film to rank.

### Part 4: Design & accessibility
12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.

I built for two principles: **accessibility** and **responsive design**.

**Accessibility (screen readers and keyboard-only users).** Grain's core interaction is choosing between two posters, which is very visual. A screen reader user who can't see the posters can't follow which two films are being compared, and a keyboard-only user would have to tab through a lot of controls for every question. I prioritized this because if the ranking flow fails for these users, the whole app fails for them. Here is what I built:
- The ranking flow works fully from the keyboard: keys 1, 2 and 3 pick a reaction, ← and → pick a film, and ↓ means "too close to call". The shortcuts are listed on screen (and hidden on touch devices).
- An `aria-live` region reads each question aloud ("Question 2: did you like Past Lives or Aftersun more?") and then the result ("Past Lives is number 2 on your list, with a score of 8.9").
- When the step changes, focus moves to the new heading, so a screen reader starts reading from the top of the new step.
- Score rings have `aria-label`s that spell out the full meaning ("Your score: 8.4 out of 10 (loved)"), so colour is never the only signal.
- Filter chips use `aria-pressed`, the nav uses `aria-current="page"`, every icon button has a label, and the number of films shown is announced as you filter.
- There's a skip link, a high-contrast focus ring on everything, and `prefers-reduced-motion` turns off the grain animation and the poster hover movement.

**Responsive design.** People often rank a film on their phone right after watching it, and browse or search on a laptop, so Grain had to work well at both sizes. Here is how it adapts:
- The poster grids use `repeat(auto-fill, minmax(…))`, giving two columns on a phone and five or more on a laptop.
- My list rows shrink the rank number and poster on small screens.
- On a film page, the "Your take" panel sits below the synopsis on phones and becomes a sticky sidebar from 900px up.
- In the ranking flow, the two posters stay side by side even at 390px, so the choice is always one tap.
- Heading sizes scale with `clamp()`.
- The demo shows the site at phone and laptop sizes in the browser dev tools.

