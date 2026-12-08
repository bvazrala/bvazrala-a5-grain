import { Component, computed, input } from '@angular/core';
import { Bucket } from '../core/models';
import { BUCKETS } from '../core/ranking.service';

/** Circular score marker. Re-used on the list, movie cards, the film page and the ranking result. */
@Component({
  selector: 'app-score-badge',
  template: `<span class="badge" [class.large]="size() === 'large'" [attr.data-bucket]="bucket()" role="img" [attr.aria-label]="label()">{{ score().toFixed(1) }}</span>`,
  styles: `
    :host { display: inline-flex; flex: none; }
    .badge {
      --c: var(--fine);
      display: grid;
      place-items: center;
      width: 2.6rem;
      aspect-ratio: 1;
      border-radius: 50%;
      border: 2px solid var(--c);
      color: var(--c);
      font-family: var(--display);
      font-stretch: 85%;
      font-weight: 700;
      font-size: 0.88rem;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
      background: var(--black);
    }
    .badge[data-bucket='loved'] { --c: var(--loved); }
    .badge[data-bucket='disliked'] { --c: var(--disliked); }
    .large { width: 5.5rem; border-width: 3px; font-size: 2rem; }
  `,
})
export class ScoreBadge {
  readonly score = input.required<number>();
  readonly bucket = input.required<Bucket>();
  readonly size = input<'small' | 'large'>('small');

  protected readonly label = computed(
    () => `Your score: ${this.score().toFixed(1)} out of 10 (${BUCKETS[this.bucket()].short.toLowerCase()})`,
  );
}
