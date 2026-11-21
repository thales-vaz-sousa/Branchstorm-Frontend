import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { LinkValidationName } from '@shared/models/link.model';
import { linkValidationLabel } from '@shared/utils/enum.util';
import { I18nService } from '@core/i18n/i18n.service';

@Component({
  selector: 'app-validation-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="validation" [class.validation--validated]="validation() === 'Validated'"
      [class.validation--refuted]="validation() === 'Refuted'">
      <span class="validation__dot" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .validation { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: var(--text-xs); font-weight: 500; white-space: nowrap; }
    .validation__dot { width: 8px; height: 8px; border: 1px solid var(--line); border-radius: 50%; }
    .validation--validated .validation__dot { border: 0; background: var(--ink); }
    .validation--refuted { color: var(--danger); }
    .validation--refuted .validation__dot { border: 0; background: var(--danger); }
  `],
})
export class ValidationBadgeComponent {
  private readonly i18n = inject(I18nService);

  readonly validation = input.required<LinkValidationName>();
  protected readonly label = computed(() =>
    linkValidationLabel(this.validation(), this.i18n.lang()),
  );
}
