import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { TradingService } from '../../services/trading.service';
import { ModelTrade } from '../../models/trade.model';
import { TradeMetricsComponent } from '../trade-metrics/trade-metrics.component';

@Component({
  selector: 'app-trade-detail',
  imports: [CommonModule, RouterLink, TradeMetricsComponent],
  templateUrl: './trade-detail.component.html',
  styleUrl: './trade-detail.component.css',
})
export class TradeDetailComponent {
  private tradingService = inject(TradingService);
  private route = inject(ActivatedRoute);

  private tradeId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('tradeId') || ''))
  );

  protected allTrades = this.tradingService.trades$;
  protected models = this.tradingService.models$;

  protected trade = computed(() => {
    const id = this.tradeId();
    if (!id) return null;
    return this.allTrades().find((t) => t.id === id) || null;
  });

  protected tradeMetrics = computed(() => {
    const trade = this.trade();
    if (!trade) return null;
    return this.tradingService.getTradeMetrics(trade.id);
  });

  protected modelParameters = computed(() => {
    const trade = this.trade();
    if (!trade) return null;
    return this.tradingService.getModelParameters(trade.id);
  });

  protected getTradeTags(trade: ModelTrade): string[] {
    const model = this.models().find((m) => m.id === trade.modelId);
    return this.tradingService.getTradeTags(trade, model);
  }

  protected getTradeDisplaySymbol(trade: ModelTrade): string {
    return this.tradingService.getTradeDisplaySymbol(trade);
  }

  protected getTotalPositionValue(trade: ModelTrade): number {
    return trade.trades.reduce((sum, p) => sum + p.currentPrice * p.quantity, 0);
  }

  protected getTotalCostBasis(trade: ModelTrade): number {
    return trade.trades.reduce((sum, p) => sum + p.entryPrice * p.quantity, 0);
  }

  protected getModelName(modelId: string): string {
    const model = this.models().find((m) => m.id === modelId);
    return model?.name || 'Unknown';
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  }

  protected formatPercent(value: number): string {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  }

  protected formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  protected typeof = (val: unknown) => typeof val;
}
