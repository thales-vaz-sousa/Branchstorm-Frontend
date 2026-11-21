import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type PillTone = 'open' | 'selected' | 'discarded' | 'final' | 'neutral' | 'soft' | 'danger';

@Component({
  selector: 'app-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  host: {
    class: 'pill',
    '[class.pill--open]': 'tone() === "open"',
    '[class.pill--selected]': 'tone() === "selected"',
    '[class.pill--discarded]': 'tone() === "discarded"',
    '[class.pill--final]': 'tone() === "final"',
    '[class.pill--neutral]': 'tone() === "neutral"',
    '[class.pill--soft]': 'tone() === "soft"',
    '[class.pill--danger]': 'tone() === "danger"',
  },
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 20px;
        padding: 0 8px;
        border: 1px solid transparent;
        border-radius: var(--radius-badge);
        font-family: var(--font-sans);
        font-size: var(--text-xs);
        font-weight: 500;
        line-height: 1.2;
        white-space: nowrap;
      }

      :host(.pill--open) {
        border-color: var(--accent);
        color: var(--accent);
      }

      :host(.pill--selected) {
        background: var(--surface-2);
        color: var(--muted);
      }

      :host(.pill--discarded) {
        border-color: var(--line);
        /* Descartado = tracejado, como os cards descartados do canvas
           (tree-node--discarded). */
        border-style: dashed;
        color: var(--muted);
      }

      :host(.pill--final) {
        background: var(--accent-fill);
        color: var(--on-accent);
      }

      :host(.pill--neutral) {
        border-color: var(--line);
        color: var(--muted);
      }

      :host(.pill--soft) {
        background: var(--surface-2);
        color: var(--muted);
      }

      :host(.pill--danger) {
        border-color: var(--danger);
        color: var(--danger);
      }
    `,
  ],
})
export class PillComponent {
  readonly tone = input<PillTone>('neutral');
}
