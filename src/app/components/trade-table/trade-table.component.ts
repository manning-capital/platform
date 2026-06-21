import { Component, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TradingService } from '../../services/trading.service';
import { ModelTrade } from '../../models/trade.model';

@Component({
  selector: 'app-trade-table',
  imports: [CommonModule, RouterLink],
  templateUrl: './trade-table.component.html',
  styleUrl: './trade-table.component.css',
})
export class TradeTableComponent {
  private tradingService = inject(TradingService);

  trades = input.required<ModelTrade[]>();
  showModel = input<boolean>(true);
  pageSize = input<number>(10);

  protected currentPage = signal<number>(1);

  protected totalPages = computed(() =>
    Math.max(1, Math.ceil(this.trades().length / this.pageSize()))
  );

  protected paginatedTrades = computed(() => {
    const all = this.trades();
    const page = this.currentPage();
    const size = this.pageSize();
    const start = (page - 1) * size;
    return all.slice(start, start + size);
  });

  protected getTradeTags(trade: ModelTrade): string[] {
    const models = this.tradingService.models$();
    const model = models.find((m) => m.id === trade.modelId);
    return this.tradingService.getTradeTags(trade, model);
  }

  protected getTradeDisplaySymbol(trade: ModelTrade): string {
    return this.tradingService.getTradeDisplaySymbol(trade);
  }

  protected getPrimaryPosition(trade: ModelTrade) {
    return this.tradingService.getPrimaryTrade(trade);
  }

  protected getModelName(modelId: string): string {
    const model = this.tradingService.models$().find((m) => m.id === modelId);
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

  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((p) => p + 1);
    }
  }

  protected previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((p) => p - 1);
    }
  }

  protected goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  protected get pageNumbers(): number[] {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push(-1);
      for (
        let i = Math.max(2, current - 1);
        i <= Math.min(total - 1, current + 1);
        i++
      ) {
        pages.push(i);
      }
      if (current < total - 2) pages.push(-1);
      pages.push(total);
    }

    return pages;
  }
}
