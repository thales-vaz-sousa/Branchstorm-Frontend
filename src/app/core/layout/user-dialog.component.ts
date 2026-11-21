import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DialogShellComponent } from '@shared/ui/dialog/dialog-shell.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { SessionStore } from '@core/auth/session.store';
import { ThemeService, type ThemePreference } from '@core/ui/theme.service';

@Component({
  selector: 'app-user-dialog',
  imports: [DialogShellComponent, IconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-dialog-shell [title]="session.user()?.name || ('shell.userMenu' | translate)" (closed)="close()">
      <div class="user-options">
        @for (option of options; track option.value) {
          <button
            class="user-option"
            type="button"
            [class.user-option--active]="theme.preference() === option.value"
            (click)="chooseTheme(option.value)">
            <span>{{ option.labelKey | translate }}</span>
            @if (theme.preference() === option.value) {
              <app-icon name="check" [size]="16" />
            }
          </button>
        }
        <button class="user-option user-option--danger" type="button" (click)="logout()">
          <span>{{ 'user.logout' | translate }}</span>
        </button>
      </div>
    </app-dialog-shell>
  `,
  styles: [`
    .user-options { display: flex; flex-direction: column; }
    .user-option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 48px;
      padding: var(--space-2) var(--space-1);
      border: 0;
      border-bottom: 1px solid var(--line);
      background: transparent;
      color: var(--ink);
      font-size: var(--text-md);
      text-align: left;
    }
    .user-option:last-child { border-bottom: 0; }
    .user-option--active { color: var(--muted); font-weight: 600; }
    .user-option--danger { color: var(--danger); }
  `],
})
export class UserDialogComponent {
  protected readonly session = inject(SessionStore);
  protected readonly theme = inject(ThemeService);
  private readonly ref = inject(DialogRef);

  protected readonly options: readonly { value: ThemePreference; labelKey: string }[] = [
    { value: 'light', labelKey: 'theme.light' },
    { value: 'dark', labelKey: 'theme.dark' },
    { value: 'system', labelKey: 'theme.system' },
  ];

  protected chooseTheme(preference: ThemePreference): void {
    this.theme.set(preference);
  }

  protected close(): void {
    this.ref.close();
  }

  protected logout(): void {
    this.ref.close({ logout: true });
  }
}
