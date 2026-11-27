import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { TranslocoModule } from '@jsverse/transloco';
import { BadgeComponent } from '../ui/badge.component';
import { IconComponent } from '../ui/icon-base.component';
import { isLate } from '../../core/data/query';
import type { Campaign, CampaignStatus, Plan, SubSource, SubStatus } from '../../core/data/types';

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray';

const CAMPAIGN_COLOR: Record<CampaignStatus, Color> = {
  rascunho: 'gray',
  agendada: 'warning',
  enviada: 'success',
};

const CAMPAIGN_ICON: Record<CampaignStatus, string> = {
  rascunho: 'edit',
  agendada: 'clock',
  enviada: 'check-circle',
};

/**
 * Estado da campanha. "Atrasada" não é um status gravado: é derivado de uma
 * campanha ainda agendada com data no passado.
 */
@Component({
  selector: 'app-campaign-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-container *transloco="let t">
      @if (late()) {
        <app-badge color="error" icon="alert-triangle">{{ t('campaignStatuses.atrasada') }}</app-badge>
      } @else {
        <app-badge [color]="color()" [icon]="icon()">{{ t('campaignStatuses.' + campaign.status) }}</app-badge>
      }
    </ng-container>
  `,
})
export class CampaignPillComponent {
  @Input({ required: true }) campaign!: Campaign;

  late(): boolean {
    return isLate(this.campaign);
  }

  color(): Color {
    return CAMPAIGN_COLOR[this.campaign.status];
  }

  icon(): string {
    return CAMPAIGN_ICON[this.campaign.status];
  }
}

const SUB_COLOR: Record<SubStatus, Color> = {
  ativo: 'success',
  cancelado: 'gray',
  rejeitado: 'error',
};

@Component({
  selector: 'app-sub-status-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-container *transloco="let t">
      <app-badge [color]="color()" [dot]="true">{{ t('subStatuses.' + status) }}</app-badge>
    </ng-container>
  `,
})
export class SubStatusPillComponent {
  @Input({ required: true }) status!: SubStatus;

  color(): Color {
    return SUB_COLOR[this.status];
  }
}

const PLAN_COLOR: Record<Plan, Color> = {
  gratis: 'gray',
  mensal: 'brand',
  anual: 'warning',
};

@Component({
  selector: 'app-plan-pill',
  standalone: true,
  imports: [TranslocoModule, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-container *transloco="let t">
      <app-badge [color]="color()" [icon]="plan === 'gratis' ? undefined : 'crown'">
        {{ t('plans.' + plan + '.name') }}
      </app-badge>
    </ng-container>
  `,
})
export class PlanPillComponent {
  @Input({ required: true }) plan!: Plan;

  color(): Color {
    return PLAN_COLOR[this.plan];
  }
}

const SOURCE_ICON: Record<SubSource, string> = {
  site: 'globe',
  importado: 'upload',
  indicacao: 'share',
  evento: 'calendar',
};

@Component({
  selector: 'app-source-pill',
  standalone: true,
  imports: [TranslocoModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <span class="inline-flex items-center gap-1.5 text-xs text-muted" *transloco="let t">
      <app-icon [name]="icon()" [size]="13" [class]="'text-gray-400'" />
      {{ t('sources.' + source) }}
    </span>
  `,
})
export class SourcePillComponent {
  @Input({ required: true }) source!: SubSource;

  icon(): string {
    return SOURCE_ICON[this.source];
  }
}
