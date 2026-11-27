import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoModule, TranslocoService } from '@jsverse/transloco';
import { ModalComponent } from '../ui/modal.component';
import { IconComponent } from '../ui/icon-base.component';
import {
  EMAIL_RE,
  NewsletterService,
  type ImportRow,
  type ImportSummary,
} from '../../core/services/newsletter.service';
import { UiService } from '../../core/services/ui.service';

/** Divide uma linha de CSV respeitando aspas duplas. */
function splitLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === delimiter && !quoted) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

interface Parsed {
  headers: string[];
  rows: string[][];
  fileName: string;
}

/** Lê o CSV no navegador e devolve cabeçalho + linhas. */
function parseCsv(text: string, fileName: string): Parsed {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [], fileName };
  const delimiter = (lines[0].match(/;/g) ?? []).length > (lines[0].match(/,/g) ?? []).length ? ';' : ',';
  const headers = splitLine(lines[0], delimiter);
  const rows = lines.slice(1).map((l) => splitLine(l, delimiter));
  return { headers, rows, fileName };
}

const NONE = '-1';

const SELECT_CLASS = 'focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body';

/**
 * Importação de CSV de verdade: o arquivo é lido com `FileReader`, as colunas
 * são mapeadas à mão e o resumo mostra o que entraria antes de confirmar.
 */
@Component({
  selector: 'app-import-csv-dialog',
  standalone: true,
  imports: [FormsModule, TranslocoModule, ModalComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal
      *transloco="let t"
      [open]="open"
      (closed)="handleClose()"
      [title]="t('import.title')"
      [subtitle]="t('import.subtitle')"
      size="lg"
      [hasFooter]="true"
    >
      @if (done(); as summary) {
        <div class="py-4 text-center">
          <span
            class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-50 text-success-600 dark:bg-success-500/15"
          >
            <app-icon name="check-circle" [size]="28" />
          </span>
          <h3 class="mt-4 text-lg font-semibold text-heading">{{ t('import.doneTitle') }}</h3>
          <p class="mt-1 text-sm text-muted">
            {{
              t('import.doneDesc', {
                imported: summary.imported,
                duplicated: summary.duplicated,
                invalid: summary.invalid,
              })
            }}
          </p>
        </div>
      } @else if (!parsed()) {
        <div>
          <label
            for="csv-file"
            class="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-themed px-6 py-10 text-center transition hover:border-brand-300 hover:bg-brand-50/40 dark:hover:bg-brand-500/5"
          >
            <span
              class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"
            >
              <app-icon name="upload" [size]="26" />
            </span>
            <span class="mt-4 text-sm font-medium text-heading">{{ t('import.pick') }}</span>
            <span class="mt-1 text-xs text-muted">{{ t('import.pickHint') }}</span>
          </label>
          <input
            id="csv-file"
            #fileInput
            type="file"
            accept=".csv,text/csv"
            class="sr-only"
            (change)="onFileChange($event)"
          />
          <div class="mt-4 rounded-lg border border-themed bg-gray-50/60 p-3 text-xs text-muted dark:bg-gray-900/40">
            <p class="font-medium text-body">{{ t('import.exampleTitle') }}</p>
            <pre class="mt-1 overflow-x-auto font-mono">{{ example }}</pre>
          </div>
        </div>
      } @else {
        @let file = parsed()!;
        <div class="space-y-5">
          <div class="flex items-center gap-2 rounded-lg border border-themed px-3 py-2">
            <app-icon name="file-text" [size]="16" class="text-muted" />
            <span class="min-w-0 flex-1 truncate text-sm text-body">{{ file.fileName }}</span>
            <span class="shrink-0 text-xs text-muted">{{ t('import.rows', { count: file.rows.length }) }}</span>
            <button
              type="button"
              (click)="reset()"
              class="shrink-0 text-xs font-medium text-brand-500 hover:text-brand-600"
            >
              {{ t('import.changeFile') }}
            </button>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">
                {{ t('import.mapEmail') }} <span class="text-error-500">*</span>
              </span>
              <select [ngModel]="emailCol()" (ngModelChange)="emailCol.set($event)" [class]="selectClass">
                <option [value]="none">{{ t('import.ignore') }}</option>
                @for (h of file.headers; track $index) {
                  <option [value]="$index">{{ h || t('import.column', { number: $index + 1 }) }}</option>
                }
              </select>
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('import.mapName') }} </span>
              <select [ngModel]="nameCol()" (ngModelChange)="nameCol.set($event)" [class]="selectClass">
                <option [value]="none">{{ t('import.ignore') }}</option>
                @for (h of file.headers; track $index) {
                  <option [value]="$index">{{ h || t('import.column', { number: $index + 1 }) }}</option>
                }
              </select>
            </label>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('import.mapTags') }} </span>
              <select [ngModel]="tagsCol()" (ngModelChange)="tagsCol.set($event)" [class]="selectClass">
                <option [value]="none">{{ t('import.ignore') }}</option>
                @for (h of file.headers; track $index) {
                  <option [value]="$index">{{ h || t('import.column', { number: $index + 1 }) }}</option>
                }
              </select>
            </label>
          </div>

          @if (emailCol() === none) {
            <p
              class="rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-700 dark:bg-warning-500/15 dark:text-warning-500"
            >
              {{ t('import.needEmail') }}
            </p>
          } @else {
            <div class="grid gap-3 sm:grid-cols-3">
              <div
                class="rounded-xl border border-success-200 bg-success-50/60 p-3 dark:border-success-500/30 dark:bg-success-500/10"
              >
                <p class="text-xs text-muted">{{ t('import.willImport') }}</p>
                <p class="mt-1 text-xl font-bold text-success-700 dark:text-success-500">{{ preview().valid }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('import.duplicated') }}</p>
                <p class="mt-1 text-xl font-bold text-heading">{{ preview().duplicated }}</p>
              </div>
              <div class="rounded-xl border border-themed p-3">
                <p class="text-xs text-muted">{{ t('import.invalid') }}</p>
                <p class="mt-1 text-xl font-bold text-heading">{{ preview().invalid }}</p>
              </div>
            </div>

            <div class="overflow-x-auto rounded-xl border border-themed">
              <table class="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr class="border-b border-themed">
                    <th class="px-4 py-2.5 font-medium text-muted">{{ t('subscribers.name') }}</th>
                    <th class="px-4 py-2.5 font-medium text-muted">{{ t('subscribers.email') }}</th>
                    <th class="px-4 py-2.5 font-medium text-muted">{{ t('subscribers.tags') }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of mapped().slice(0, 5); track $index) {
                    <tr class="border-b border-themed last:border-0">
                      <td class="px-4 py-2.5 text-body">{{ row.name || '—' }}</td>
                      <td class="px-4 py-2.5">
                        <span [class]="isValidEmail(row.email) ? 'text-body' : 'text-error-500'">
                          {{ row.email || '—' }}
                        </span>
                      </td>
                      <td class="px-4 py-2.5 text-muted">{{ row.tags.join(', ') || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            @if (mapped().length > 5) {
              <p class="text-xs text-muted">{{ t('import.andMore', { count: mapped().length - 5 }) }}</p>
            }
          }
        </div>
      }

      <div modalFooter class="flex items-center justify-end gap-2">
        @if (done()) {
          <button
            type="button"
            (click)="handleClose()"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {{ t('common.close') }}
          </button>
        } @else {
          <button
            type="button"
            (click)="handleClose()"
            class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            (click)="confirm()"
            [disabled]="preview().valid === 0"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-40"
          >
            {{ t('import.confirm', { count: preview().valid }) }}
          </button>
        }
      </div>
    </app-modal>
  `,
})
export class ImportCsvDialogComponent {
  private nl = inject(NewsletterService);
  private ui = inject(UiService);
  private transloco = inject(TranslocoService);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  protected none = NONE;
  protected selectClass = SELECT_CLASS;
  protected example = 'nome,email,tags\nAna Lima,ana@exemplo.com,produto|sp';

  readonly parsed = signal<Parsed | null>(null);
  readonly nameCol = signal(NONE);
  readonly emailCol = signal(NONE);
  readonly tagsCol = signal(NONE);
  readonly done = signal<ImportSummary | null>(null);

  readonly mapped = computed<ImportRow[]>(() => {
    const parsed = this.parsed();
    const emailCol = this.emailCol();
    if (!parsed || emailCol === NONE) return [];
    const nameCol = this.nameCol();
    const tagsCol = this.tagsCol();
    return parsed.rows.map((row) => ({
      name: nameCol === NONE ? '' : (row[Number(nameCol)] ?? ''),
      email: (row[Number(emailCol)] ?? '').toLowerCase(),
      tags:
        tagsCol === NONE
          ? []
          : (row[Number(tagsCol)] ?? '')
              .split(/[;|]/)
              .map((s) => s.trim())
              .filter(Boolean),
    }));
  });

  /** Resumo do que aconteceria — calculado antes de gravar qualquer coisa. */
  readonly preview = computed(() => {
    const existing = new Set(this.nl.subscribers().map((s) => s.email.toLowerCase()));
    const seen = new Set<string>();
    let valid = 0;
    let duplicated = 0;
    let invalid = 0;
    for (const row of this.mapped()) {
      if (!EMAIL_RE.test(row.email)) invalid++;
      else if (existing.has(row.email) || seen.has(row.email)) duplicated++;
      else {
        seen.add(row.email);
        valid++;
      }
    }
    return { valid, duplicated, invalid, total: this.mapped().length };
  });

  isValidEmail(email: string) {
    return EMAIL_RE.test(email);
  }

  reset() {
    this.parsed.set(null);
    this.nameCol.set(NONE);
    this.emailCol.set(NONE);
    this.tagsCol.set(NONE);
    this.done.set(null);
    if (this.fileInput) this.fileInput.nativeElement.value = '';
  }

  handleClose() {
    this.reset();
    this.closed.emit();
  }

  onFileChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.handleFile(file);
  }

  handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseCsv(String(reader.result ?? ''), file.name);
      if (result.headers.length === 0) {
        this.ui.notifyError(this.transloco.translate('import.emptyFile'));
        return;
      }
      this.parsed.set(result);
      // Adivinha o mapeamento pelo nome da coluna.
      const guess = (patterns: RegExp) => {
        const i = result.headers.findIndex((h) => patterns.test(h.toLowerCase()));
        return i >= 0 ? String(i) : NONE;
      };
      this.emailCol.set(guess(/e-?mail|correo/));
      this.nameCol.set(guess(/nome|name|nombre/));
      this.tagsCol.set(guess(/tag|etiqueta|grupo/));
    };
    reader.onerror = () => this.ui.notifyError(this.transloco.translate('import.readError'));
    reader.readAsText(file, 'utf-8');
  }

  confirm() {
    const summary = this.nl.importSubscribers(this.mapped());
    this.done.set(summary);
    this.ui.notifySuccess(this.transloco.translate('import.successToast', { count: summary.imported }));
  }
}
