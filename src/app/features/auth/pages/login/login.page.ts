import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonDirective } from '@shared/ui/button/button.directive';
import { FieldComponent } from '@shared/ui/field/field.component';
import { BannerComponent } from '@shared/ui/banner/banner.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { SpinnerComponent } from '@shared/ui/spinner/spinner.component';
import { SessionStore } from '@core/auth/session.store';
import { safeReturnUrl } from '@core/auth/return-url';
import { GoogleIdentityService } from '@core/auth/google-identity.service';
import { anyMockEnabled } from '@core/mock/mock-mode';
import { runtimeEnv, type RuntimeEnvId } from '@core/env/runtime-env';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { UserDirectoryStore } from '@features/users/state/user-directory.store';
import { environment } from '@env/environment';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    ButtonDirective,
    FieldComponent,
    BannerComponent,
    EmptyStateComponent,
    SpinnerComponent,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly users = inject(UserDirectoryStore);
  private readonly session = inject(SessionStore);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly google = inject(GoogleIdentityService);

  protected readonly environment = environment;
  protected readonly runtimeEnv = runtimeEnv;
  /** No ambiente de produção a identificação é pela conta Google; nos demais, pela lista. */
  protected readonly googleLogin = runtimeEnv.googleLogin();
  protected readonly googleBusy = signal(false);
  protected readonly googleError = signal<string | null>(null);
  private readonly googleButton = viewChild<ElementRef<HTMLElement>>('googleButton');
  protected readonly demoMode = anyMockEnabled();
  protected readonly loading = this.users.loading;
  protected readonly error = this.users.error;
  protected readonly usersList = this.users.users;
  protected readonly selectedCode = signal<string | null>(null);
  protected readonly userQuery = signal('');
  protected readonly showCreate = signal(false);
  protected readonly creating = signal(false);
  protected readonly createError = signal<string | null>(null);
  protected readonly entering = signal(false);
  protected readonly enterError = signal<string | null>(null);
  protected readonly comboboxOpen = signal(false);

  protected readonly selectedUser = computed(() => {
    const code = this.selectedCode();
    return this.usersList().find((user) => user.code === code) ?? null;
  });

  protected readonly filteredUsers = computed(() => {
    const query = this.userQuery().trim().toLowerCase();
    if (!query) return this.usersList();
    return this.usersList().filter((user) =>
      `${user.name} ${user.email}`.toLowerCase().includes(query),
    );
  });

  protected readonly createForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    effect(() => {
      document.title = `${this.i18n.t('login.enter')} · Branchstorm`;
    });

    if (this.googleLogin) {
      afterNextRender(() => void this.renderGoogleButton());
    } else {
      void this.loadUsers();
    }
  }

  protected async renderGoogleButton(): Promise<void> {
    const host = this.googleButton()?.nativeElement;
    if (!host) return;

    this.googleError.set(null);

    try {
      await this.google.renderButton(
        host,
        (credential) => void this.signInWithGoogle(credential),
        this.i18n.lang() === 'pt' ? 'pt-BR' : this.i18n.lang(),
      );
    } catch (error) {
      this.googleError.set(
        error instanceof Error ? error.message : this.i18n.t('login.google.loadError'),
      );
    }
  }

  private async signInWithGoogle(credential: string): Promise<void> {
    this.googleBusy.set(true);
    this.googleError.set(null);

    try {
      const session = await this.users.signInWithGoogle(credential);
      this.session.setSession(session);
      await this.goToReturnUrl();
    } catch (error) {
      this.googleError.set(
        error instanceof Error && error.message ? error.message : this.i18n.t('login.google.error'),
      );
    } finally {
      this.googleBusy.set(false);
    }
  }

  protected async loadUsers(): Promise<void> {
    await this.users.loadAll();

    if (!this.selectedCode()) {
      this.selectedCode.set(this.usersList()[0]?.code ?? null);
    }
  }

  /** Troca o ambiente antes de entrar; a página recarrega e lista os usuários do novo ambiente. */
  protected setEnvironment(id: string): void {
    if (id === runtimeEnv.selected()) return;
    runtimeEnv.select(id as RuntimeEnvId);
  }

  protected setUserQuery(value: string): void {
    this.userQuery.set(value);
    this.comboboxOpen.set(true);
  }

  protected toggleCombobox(): void {
    this.comboboxOpen.update((open) => !open);
  }

  protected closeCombobox(): void {
    this.comboboxOpen.set(false);
  }

  protected selectUser(code: string): void {
    this.selectedCode.set(code);
    this.comboboxOpen.set(false);
  }

  protected toggleCreate(): void {
    this.showCreate.update((open) => !open);
    this.createError.set(null);
  }

  protected async createUser(): Promise<void> {
    if (this.createForm.invalid || this.creating()) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.creating.set(true);
    this.createError.set(null);

    try {
      const user = await this.users.create(this.createForm.getRawValue());
      this.selectedCode.set(user.code);
      this.showCreate.set(false);
      this.createForm.reset();
    } catch (error) {
      this.createError.set(
        error instanceof Error ? error.message : this.i18n.t('login.createError'),
      );
    } finally {
      this.creating.set(false);
    }
  }

  protected async enter(): Promise<void> {
    const user = this.selectedUser();

    if (!user) {
      return;
    }

    if (runtimeEnv.useMocks()) {
      // Demonstração: tudo roda no navegador, sem back-end e sem token.
      this.session.setUser(user);
    } else {
      // API local: o back-end só emite token pela rota de desenvolvimento (Development).
      this.enterError.set(null);
      this.entering.set(true);
      try {
        this.session.setSession(await this.users.signInForDevelopment(user.code));
      } catch (error) {
        this.enterError.set(
          error instanceof Error && error.message ? error.message : this.i18n.t('login.enterError'),
        );
        return;
      } finally {
        this.entering.set(false);
      }
    }

    await this.goToReturnUrl();
  }

  private async goToReturnUrl(): Promise<void> {
    const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
    await this.router.navigateByUrl(returnUrl);
  }
}
