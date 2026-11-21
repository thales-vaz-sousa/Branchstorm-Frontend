import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { ButtonDirective } from '@shared/ui/button/button.directive';
import { BannerComponent } from '@shared/ui/banner/banner.component';
import { CardComponent } from '@shared/ui/card/card.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { FieldComponent } from '@shared/ui/field/field.component';
import { IconComponent } from '@shared/ui/icon/icon.component';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { BrandLoaderComponent } from '@shared/ui/brand-loader/brand-loader.component';
import { SpinnerComponent } from '@shared/ui/spinner/spinner.component';
import { StatusBadgeComponent } from '@shared/ui/status-badge/status-badge.component';
import { ValidationBadgeComponent } from '@shared/ui/validation-badge/validation-badge.component';
import { TooltipDirective } from '@shared/ui/tooltip/tooltip.directive';
import { DialogService } from '@shared/ui/dialog/dialog.service';
import { DateTimePipe } from '@shared/pipes/date-time.pipe';
import { NotificationService } from '@core/ui/notification.service';
import { I18nService } from '@core/i18n/i18n.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TeamsStore } from '@features/teams/state/teams.store';
import { UserDirectoryStore } from '@features/users/state/user-directory.store';
import { IdeaListStore } from '@features/ideas/state/idea-list.store';
import { LinkFormDialogComponent } from '@features/ideas/ui/link-form-dialog/link-form-dialog.component';
import {
  TeamMemberRole,
  type TeamMember,
  type TeamMemberRoleName,
} from '@shared/models/team.model';
import type { CreateLinkRequest } from '@shared/models/link.model';
import { IdeaApi } from '@features/ideas/data-access/idea-api.service';
import { TEAM_ROLE_NAMES, roleDescription, roleLabel, teamRoleName } from '@shared/utils/enum.util';

@Component({
  selector: 'app-team-detail-page',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    ButtonDirective,
    BannerComponent,
    CardComponent,
    EmptyStateComponent,
    FieldComponent,
    IconComponent,
    PageHeaderComponent,
    BrandLoaderComponent,
    SpinnerComponent,
    StatusBadgeComponent,
    ValidationBadgeComponent,
    TooltipDirective,
    DateTimePipe,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './team-detail.page.html',
  styleUrl: './team-detail.page.scss',
})
export class TeamDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly teamsStore = inject(TeamsStore);
  private readonly usersStore = inject(UserDirectoryStore);
  private readonly ideasStore = inject(IdeaListStore);
  private readonly dialogs = inject(DialogService);
  private readonly ideaApi = inject(IdeaApi);
  private readonly i18n = inject(I18nService);
  private readonly notifications = inject(NotificationService);

  protected readonly team = this.teamsStore.currentTeamView;
  protected readonly loading = this.teamsStore.loading;
  protected readonly error = this.teamsStore.error;
  protected readonly users = this.usersStore.users;
  protected readonly usersByCode = this.usersStore.usersByCode;
  protected readonly problems = this.ideasStore.roots;
  protected readonly problemsLoading = this.ideasStore.loading;
  protected readonly problemsError = this.ideasStore.error;

  protected readonly code = signal('');
  protected readonly members = signal<readonly TeamMember[]>([]);
  protected readonly problemCounts = signal<
    ReadonlyMap<string, { solutions: number; finals: number }>
  >(new Map());
  protected readonly saving = signal(false);
  protected readonly creatingProblem = signal(false);
  protected readonly selectedUserCode = signal<string | null>(null);
  protected readonly selectedRole = signal<TeamMemberRole>(TeamMemberRole.Collaborator);

  /** Busca e filtros da tabela de problemas (coluna principal). */
  protected readonly problemQuery = signal('');
  protected readonly problemStatusFilter = signal<'all' | 'Open' | 'Selected'>('all');
  protected readonly problemAuthorFilter = signal('all');
  protected readonly problemSort = signal<'title' | 'updated' | 'solutions'>('updated');
  protected readonly problemAuthors = computed(() => {
    const codes = new Set(this.problems().map((problem) => problem.autorCode).filter((code): code is string => !!code));
    return [...codes].sort((a, b) => this.memberName(a).localeCompare(this.memberName(b)));
  });
  protected readonly filteredProblems = computed(() => {
    const query = this.problemQuery().trim().toLowerCase();
    const status = this.problemStatusFilter();
    const author = this.problemAuthorFilter();

    const filtered = this.problems().filter((problem) => {
      if (status !== 'all' && problem.status !== status) return false;
      if (author !== 'all' && problem.autorCode !== author) return false;
      if (!query) return true;

      const haystack = `${problem.title} ${problem.description ?? ''}`.toLowerCase();
      return haystack.includes(query);
    });

    return [...filtered].sort((a, b) => {
      if (this.problemSort() === 'title') return a.title.localeCompare(b.title);
      if (this.problemSort() === 'solutions') {
        return (this.problemCounts().get(b.code)?.solutions ?? 0) - (this.problemCounts().get(a.code)?.solutions ?? 0);
      }
      return b.creationDate.localeCompare(a.creationDate);
    });
  });
  protected readonly hasProblemFilters = computed(
    () =>
      this.problemQuery().trim().length > 0 ||
      this.problemStatusFilter() !== 'all' ||
      this.problemAuthorFilter() !== 'all',
  );

  /** Sessão de ajustes (nome + membros) no mobile (≤960px): abre pelo botão
      ⚙ ao lado do título; no desktop a coluna lateral continua no lugar. */
  protected readonly settingsOpen = signal(false);
  /** Rolar para baixo dentro da sessão → tela inteira (padrão do painel do
      nó). Só volta fechando/reabrindo. */
  protected readonly settingsExpanded = signal(false);

  protected openSettings(): void {
    this.settingsOpen.set(true);
  }

  protected closeSettings(): void {
    this.settingsOpen.set(false);
    this.settingsExpanded.set(false);
  }

  protected onSettingsScroll(event: Event): void {
    if (this.settingsExpanded()) {
      return;
    }

    const body = event.target as HTMLElement | null;

    if (body && body.scrollTop > 24) {
      this.settingsExpanded.set(true);
    }
  }

  protected readonly roleNames = TEAM_ROLE_NAMES;

  protected roleLabel(name: TeamMemberRoleName): string {
    return roleLabel(name, this.i18n.lang());
  }

  protected roleDescription(name: TeamMemberRoleName): string {
    return roleDescription(name, this.i18n.lang());
  }

  protected readonly nameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
  });

  private readonly nameValue = toSignal(this.nameControl.valueChanges, {
    initialValue: this.nameControl.value,
  });

  protected readonly availableUsers = computed(() => {
    const taken = new Set(this.members().map((member) => member.userCode));
    return this.users().filter((user) => !taken.has(user.code));
  });

  protected readonly dirty = computed(() => {
    const team = this.team();

    if (!team) {
      return false;
    }

    const currentMembers = this.members()
      .map((member) => `${member.userCode}:${member.role}`)
      .sort()
      .join('|');
    const originalMembers = team.members
      .map((member) => `${member.userCode}:${member.role}`)
      .sort()
      .join('|');

    return this.nameValue().trim() !== team.name || currentMembers !== originalMembers;
  });

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const code = params.get('teamCode');

      if (!code) {
        return;
      }

      this.code.set(code);
      void this.load(code);
    });

    void this.usersStore.loadAll();

    effect(() => {
      const team = this.team();

      if (!team) {
        return;
      }

      this.members.set(team.members.map(({ userCode, role }) => ({ userCode, role })));
      this.nameControl.setValue(team.name);
    });
  }

  protected async load(code: string): Promise<void> {
    await Promise.all([this.teamsStore.load(code), this.ideasStore.load(code)]);
    await this.loadProblemCounts();
  }

  /** Contagem de soluções e finais por problema (para o cartão, sem código interno). */
  private async loadProblemCounts(): Promise<void> {
    const roots = this.problems();

    if (roots.length === 0) {
      return;
    }

    const entries = await Promise.all(
      roots.map(async (root) => {
        try {
          const tree = await firstValueFrom(this.ideaApi.findTree(root.code));
          return [
            root.code,
            {
              solutions: tree.filter((item) => item.type === 'Solution').length,
              finals: tree.filter((item) => item.status === 'Final').length,
            },
          ] as const;
        } catch {
          return [root.code, { solutions: 0, finals: 0 }] as const;
        }
      }),
    );
    this.problemCounts.set(new Map(entries));
  }

  protected countsLabel(code: string): string {
    const counts = this.problemCounts().get(code);

    if (!counts) {
      return '';
    }

    return this.i18n.t('detail.problemCounts', {
      solutions: counts.solutions,
      finals: counts.finals,
    });
  }

  protected reloadProblems(): void {
    void this.ideasStore.load(this.code());
  }

  protected roleName(role: number): TeamMemberRoleName {
    return teamRoleName(role);
  }

  protected roleValue(role: TeamMemberRoleName): TeamMemberRole {
    switch (role) {
      case 'Admin':
        return TeamMemberRole.Admin;
      case 'Owner':
        return TeamMemberRole.Owner;
      case 'Evaluator':
        return TeamMemberRole.Evaluator;
      default:
        return TeamMemberRole.Collaborator;
    }
  }

  protected isOwner(role: number): boolean {
    return role === TeamMemberRole.Owner;
  }

  protected memberName(code: string | null): string {
    if (!code) {
      return this.i18n.t('canvas.authorFallback');
    }

    return this.usersByCode().get(code)?.name ?? this.i18n.t('canvas.memberFallback');
  }

  protected memberEmail(code: string): string {
    return this.usersByCode().get(code)?.email ?? '';
  }

  protected memberInitials(code: string): string {
    const name = this.memberName(code).trim();
    if (!name) {
      return '?';
    }

    const parts = name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.charAt(0) ?? '';
    const second =
      parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : (parts[0]?.charAt(1) ?? '');

    return (first + second).toUpperCase() || '?';
  }

  protected onUserSelected(code: string): void {
    this.selectedUserCode.set(code || null);
  }

  protected onRoleSelected(value: string): void {
    this.selectedRole.set(this.roleValue(value as TeamMemberRoleName));
  }

  protected setProblemQuery(value: string): void {
    this.problemQuery.set(value);
  }

  protected setProblemStatusFilter(filter: 'all' | 'Open' | 'Selected'): void {
    this.problemStatusFilter.set(filter);
  }

  protected setProblemAuthorFilter(value: string): void {
    this.problemAuthorFilter.set(value);
  }

  protected setProblemSort(value: 'title' | 'updated' | 'solutions'): void {
    this.problemSort.set(value);
  }

  protected clearProblemFilters(): void {
    this.problemQuery.set('');
    this.problemStatusFilter.set('all');
    this.problemAuthorFilter.set('all');
  }

  protected addMember(): void {
    const userCode = this.selectedUserCode();

    if (!userCode) {
      return;
    }

    if (this.members().some((member) => member.userCode === userCode)) {
      this.notifications.info(this.i18n.t('detail.alreadyMember'));
      return;
    }

    this.members.update((members) => [...members, { userCode, role: this.selectedRole() }]);
    this.selectedUserCode.set(null);
  }

  protected async removeMember(userCode: string): Promise<void> {
    if (this.members().length <= 1) {
      this.notifications.error(this.i18n.t('detail.needOneMember'));
      return;
    }

    const ok = await this.dialogs.confirm({
      title: this.i18n.t('detail.removeMemberTitle'),
      message: this.i18n.t('detail.removeMemberMessage', {
        name: this.memberName(userCode),
      }),
      confirmLabel: this.i18n.t('detail.removeMemberOk'),
    });

    if (!ok) {
      return;
    }

    this.members.update((members) => members.filter((member) => member.userCode !== userCode));
  }

  protected changeRole(userCode: string, role: TeamMemberRole): void {
    this.members.update((members) =>
      members.map((member) => (member.userCode === userCode ? { ...member, role } : member)),
    );
  }

  protected reset(): void {
    const team = this.team();

    if (!team) {
      return;
    }

    this.members.set(team.members.map(({ userCode, role }) => ({ userCode, role })));
    this.nameControl.setValue(team.name);
  }

  protected async save(): Promise<void> {
    if (this.nameControl.invalid || !this.dirty() || this.saving()) {
      this.nameControl.markAsTouched();
      return;
    }

    this.saving.set(true);

    try {
      await this.teamsStore.updateMembers(this.code(), {
        name: this.nameControl.value.trim(),
        members: this.members(),
      });
      this.notifications.success(this.i18n.t('detail.updated'));
    } catch {
      this.notifications.error(this.i18n.t('detail.updateFailed'));
    } finally {
      this.saving.set(false);
    }
  }

  protected async createProblem(): Promise<void> {
    const team = this.team();

    if (!team || this.creatingProblem()) {
      return;
    }

    const ref = this.dialogs.open<CreateLinkRequest, { mode: 'root'; teamCode: string }>(
      LinkFormDialogComponent,
      { data: { mode: 'root', teamCode: team.code } },
    );
    const request = await firstValueFrom(ref.closed);

    if (!request) {
      return;
    }

    this.creatingProblem.set(true);

    try {
      const created = await this.ideasStore.create(request);
      this.notifications.success(this.i18n.t('detail.problemCreated'));
      await this.router.navigate(['/ideias', created.code]);
    } catch {
      this.notifications.error(this.i18n.t('detail.problemCreateFailed'));
    } finally {
      this.creatingProblem.set(false);
    }
  }
}
