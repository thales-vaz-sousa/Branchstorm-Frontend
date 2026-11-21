import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { LinkStatus } from '@shared/models/link.model';
import { linkStatusLabel } from '@shared/utils/enum.util';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="status" [class.status--selected]="status() === 'Selected'"
      [class.status--discarded]="status() === 'Discarded'" [class.status--final]="status() === 'Final'">
      <span class="status__dot" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .status { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: var(--text-xs); font-weight: 500; white-space: nowrap; }
    .status__dot { width: 8px; height: 8px; border: 1px solid var(--muted); border-radius: 50%; }
    .status--selected .status__dot, .status--final .status__dot { border: 0; background: var(--accent); }
    .status--final .status__dot { box-shadow: 0 0 0 2px var(--surface), 0 0 0 3px var(--accent); }
    .status--discarded { color: var(--muted); }
    .status--discarded .status__dot { border: 0; background: var(--line); }
  `],
})
export class StatusBadgeComponent {
  private readonly i18n = inject(I18nService);
  readonly status = input.required<LinkStatus>();
  protected readonly label = computed(() => linkStatusLabel(this.status(), this.i18n.lang()));
}
