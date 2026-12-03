import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, finalize, of, take } from 'rxjs';
import {
  AppAlert,
  AppButton,
  AppEmptyState,
  AppLoading,
  AppModal,
} from '../../../../shared/components';
import { AppInput } from '../../../../shared/components/input/app-input';
import { GenerarCuotasAdeudadasRequest } from '../../../../core/interfaces/admin-cuota.interface';
import { AdminMember } from '../../../../core/interfaces/admin-socio.interface';
import {
  OwedCuotasResultView,
  checkOwedPeriodRange,
} from '../../../../core/mappers/owed-cuotas';
import { currentAdminPeriod } from '../../../../core/mappers/admin-cuota.mapper';
import { MemberService } from '../../../../core/services/member.service';
import { formatPeriodLabel } from '../../../../shared/utils';
import { socioMatchesQuery } from './socio-search';

type OwedStep = 'form' | 'confirm' | 'result';

@Component({
  selector: 'app-add-owed-fees-modal',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AppModal,
    AppButton,
    AppInput,
    AppAlert,
    AppLoading,
    AppEmptyState,
  ],
  templateUrl: './add-owed-fees-modal.html',
  styleUrl: './add-owed-fees-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddOwedFeesModal {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly memberService = inject(MemberService);

  readonly open = input(false);
  readonly submitting = input(false);
  readonly errorMessage = input('');
  readonly result = input<OwedCuotasResultView | null>(null);

  readonly close = output<void>();
  readonly confirm = output<GenerarCuotasAdeudadasRequest>();

  readonly step = signal<OwedStep>('form');
  readonly sociosLoading = signal(false);
  readonly sociosError = signal('');
  readonly desdeError = signal('');
  readonly hastaError = signal('');
  readonly formError = signal('');
  readonly socioError = signal('');
  readonly monthCount = signal(0);
  readonly query = signal('');
  readonly listOpen = signal(false);
  readonly activeIndex = signal(-1);
  private readonly socios = signal<AdminMember[]>([]);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('socioSearch');
  readonly listId = 'owed-socio-list';

  readonly currentPeriod = currentAdminPeriod();
  private wasOpen = false;

  readonly form = this.fb.nonNullable.group({
    socioId: ['', Validators.required],
    desde: ['', Validators.required],
    hasta: ['', Validators.required],
  });

  readonly activeSocios = computed(() =>
    this.socios().filter((socio) => socio.membershipStatus === 'ACTIVO'),
  );

  readonly filteredSocios = computed(() =>
    this.activeSocios().filter((socio) => socioMatchesQuery(socio, this.query())),
  );

  readonly activeOptionId = computed(() => {
    const index = this.activeIndex();
    return index >= 0 ? `${this.listId}-opt-${index}` : null;
  });

  readonly reviewSocioLabel = signal('');
  readonly reviewDesdeLabel = signal('');
  readonly reviewHastaLabel = signal('');

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const result = this.result();
      if (isOpen && !this.wasOpen) {
        this.reset();
        this.loadSocios();
      }
      this.wasOpen = isOpen;
      if (isOpen && result) {
        this.step.set('result');
      }
    });
  }

  protected onClose(): void {
    if (this.submitting()) {
      return;
    }
    this.close.emit();
  }

  private selectedSocio(): AdminMember | null {
    const id = this.form.controls.socioId.value;
    return this.socios().find((socio) => socio.id === id) ?? null;
  }

  protected review(): void {
    if (this.submitting()) {
      return;
    }
    this.form.markAllAsTouched();
    const socio = this.selectedSocio();
    const range = checkOwedPeriodRange(
      this.form.controls.desde.value,
      this.form.controls.hasta.value,
      this.currentPeriod,
    );
    this.desdeError.set(range.desdeError);
    this.hastaError.set(range.hastaError);
    this.monthCount.set(range.monthCount);

    if (!this.form.controls.socioId.value || !socio) {
      this.socioError.set('Elegí un socio de la lista.');
      this.formError.set('');
      return;
    }
    if (socio.membershipStatus !== 'ACTIVO') {
      this.socioError.set('Solo se pueden generar cuotas para una membresía activa.');
      this.formError.set('');
      return;
    }
    this.socioError.set('');
    this.formError.set(range.formError);
    if (range.desdeError || range.hastaError || range.formError) {
      return;
    }
    this.reviewSocioLabel.set(`${socio.memberCode} · ${socio.fullName}`);
    this.reviewDesdeLabel.set(formatPeriodLabel(this.form.controls.desde.value));
    this.reviewHastaLabel.set(formatPeriodLabel(this.form.controls.hasta.value));
    this.step.set('confirm');
  }

  protected backToForm(): void {
    if (this.submitting()) {
      return;
    }
    this.step.set('form');
  }

  protected submit(): void {
    if (this.submitting() || this.step() !== 'confirm') {
      return;
    }
    const socio = this.selectedSocio();
    const desde = this.form.controls.desde.value.trim();
    const hasta = this.form.controls.hasta.value.trim();
    const range = checkOwedPeriodRange(desde, hasta, this.currentPeriod);
    if (!socio || socio.membershipStatus !== 'ACTIVO' || range.formError || range.desdeError) {
      this.step.set('form');
      return;
    }
    this.confirm.emit({ socioId: socio.id, desde, hasta });
  }

  private reset(): void {
    this.step.set('form');
    this.form.reset({ socioId: '', desde: '', hasta: '' });
    this.desdeError.set('');
    this.hastaError.set('');
    this.formError.set('');
    this.socioError.set('');
    this.monthCount.set(0);
    this.sociosError.set('');
    this.query.set('');
    this.listOpen.set(false);
    this.activeIndex.set(-1);
  }

  protected socioLabel(socio: AdminMember): string {
    return `${socio.memberCode} · ${socio.fullName}`;
  }

  protected onQueryInput(value: string): void {
    this.query.set(value);
    this.listOpen.set(true);
    const selected = this.selectedSocio();
    if (!selected || value !== this.socioLabel(selected)) {
      this.form.controls.socioId.setValue('');
    }
    this.socioError.set('');
    this.activeIndex.set(this.filteredSocios().length > 0 ? 0 : -1);
  }

  protected onSearchFocus(event: FocusEvent): void {
    this.listOpen.set(true);
    this.activeIndex.set(this.filteredSocios().length > 0 ? 0 : -1);
    if (this.selectedSocio()) {
      (event.target as HTMLInputElement).select();
    }
  }

  protected onSearchBlur(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    const root = (event.currentTarget as HTMLElement).closest('.socio-search');
    if (next && root?.contains(next)) {
      return;
    }
    this.listOpen.set(false);
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    const results = this.filteredSocios();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.listOpen.set(true);
      this.moveActive(1, results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.listOpen.set(true);
      this.moveActive(-1, results.length);
      return;
    }
    if (event.key === 'Escape' && this.listOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.listOpen.set(false);
      return;
    }
    if (event.key === 'Enter' && this.listOpen()) {
      const socio = results[this.activeIndex()];
      if (socio) {
        event.preventDefault();
        event.stopPropagation();
        this.selectSocio(socio);
      }
    }
  }

  protected selectSocio(socio: AdminMember): void {
    if (socio.membershipStatus !== 'ACTIVO') {
      return;
    }
    this.form.controls.socioId.setValue(socio.id);
    this.query.set(this.socioLabel(socio));
    this.socioError.set('');
    this.listOpen.set(false);
    this.activeIndex.set(-1);
  }

  protected clearSearch(): void {
    this.query.set('');
    this.form.controls.socioId.setValue('');
    this.socioError.set('');
    this.listOpen.set(true);
    this.activeIndex.set(this.filteredSocios().length > 0 ? 0 : -1);
    this.searchInput()?.nativeElement.focus();
  }

  protected keepFocus(event: Event): void {
    event.preventDefault();
  }

  private moveActive(step: number, count: number): void {
    if (count === 0) {
      this.activeIndex.set(-1);
      return;
    }
    const current = this.activeIndex();
    const next = current < 0 ? 0 : (current + step + count) % count;
    this.activeIndex.set(next);
    queueMicrotask(() => {
      document.getElementById(`${this.listId}-opt-${next}`)?.scrollIntoView({ block: 'nearest' });
    });
  }

  private loadSocios(): void {
    this.sociosLoading.set(true);
    this.memberService
      .getAdminSocios()
      .pipe(
        take(1),
        finalize(() => this.sociosLoading.set(false)),
        catchError(() => {
          this.sociosError.set('No se pudieron cargar los socios.');
          this.socios.set([]);
          return of([]);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((socios) => {
        if (!this.open()) {
          return;
        }
        this.socios.set(socios);
      });
  }
}
