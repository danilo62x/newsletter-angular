import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { IconComponent } from '../ui/icon-base.component';
import { UiService, type PreviewDevice } from '../../core/services/ui.service';

/** Larguras reais: 600px é o padrão de e-mail; 375px é um celular comum. */
const WIDTH: Record<PreviewDevice, number> = { desktop: 600, mobile: 375 };

/**
 * Prévia do e-mail em largura real, com a linha de assunto por cima — o mesmo
 * corpo em blocos que a página pública da edição renderiza.
 */
@Component({
  selector: 'app-device-preview',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="ui.setPreviewDevice('desktop')"
            [attr.aria-pressed]="ui.previewDevice() === 'desktop'"
            [class]="tabClass('desktop')"
          >
            <app-icon name="monitor" [size]="14" />
            {{ t('editor.preview.desktop') }}
          </button>
          <button
            type="button"
            (click)="ui.setPreviewDevice('mobile')"
            [attr.aria-pressed]="ui.previewDevice() === 'mobile'"
            [class]="tabClass('mobile')"
          >
            <app-icon name="smartphone" [size]="14" />
            {{ t('editor.preview.mobile') }}
          </button>
        </div>
        <span class="text-xs text-muted">{{ t('editor.preview.width', { width: width() }) }}</span>
      </div>

      <!-- Largura real: o quadro nunca encolhe — quem rola é este contêiner. -->
      <div class="overflow-x-auto pb-1">
        <div
          class="surface-card mx-auto overflow-hidden rounded-2xl border shadow-theme-md"
          [style.width.px]="width()"
          [style.min-width.px]="width()"
        >
          <div class="border-b border-themed px-4 py-3">
            <p class="truncate text-xs text-muted">
              {{ senderName || t('editor.preview.sender') }}
              @if (senderEmail) {
                <span class="text-gray-400">&lt;{{ senderEmail }}&gt;</span>
              }
            </p>
            <p class="mt-1 truncate text-sm font-semibold text-heading">
              {{ subject || t('editor.preview.noSubject') }}
            </p>
            @if (preheader) {
              <p class="mt-0.5 truncate text-xs text-muted">{{ preheader }}</p>
            }
          </div>
          <div class="px-5 py-6"><ng-content /></div>
          <div class="border-t border-themed px-5 py-4 text-center text-[11px] text-muted">
            {{ t('editor.preview.footer') }}
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DevicePreviewComponent {
  ui = inject(UiService);

  @Input() subject?: string;
  @Input() preheader?: string;
  @Input() senderName?: string;
  @Input() senderEmail?: string;

  width() {
    return WIDTH[this.ui.previewDevice()];
  }

  tabClass(value: PreviewDevice) {
    return (
      'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ' +
      (this.ui.previewDevice() === value
        ? 'bg-brand-500 text-white'
        : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800')
    );
  }
}
