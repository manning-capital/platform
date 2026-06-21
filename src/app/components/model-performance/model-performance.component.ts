import { Component, computed, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { TradingService } from '../../services/trading.service';
import { Subject, takeUntil } from 'rxjs';
import { TradeTableComponent } from '../trade-table/trade-table.component';

@Component({
  selector: 'app-model-performance',
  imports: [CommonModule, RouterModule, TradeTableComponent],
  templateUrl: './model-performance.component.html',
  styleUrl: './model-performance.component.css'
})
export class ModelPerformanceComponent implements OnInit, OnDestroy {
  private tradingService = inject(TradingService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  
  protected models = this.tradingService.models$;
  protected selectedModelId = signal<string>('');
  
  protected viewMode = computed(() => 
    this.selectedModelId() ? 'detail' : 'list'
  );
  
  protected selectedModel = computed(() => 
    this.tradingService.getModelById(this.selectedModelId())
  );
  protected allModelTrades = computed(() =>
    this.tradingService.getTradesByModel(this.selectedModelId())
  );

  ngOnInit(): void {
    // Read model ID from route params
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const modelId = params['id'] || '';
        this.selectedModelId.set(modelId);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  protected selectModel(modelId: string): void {
    this.router.navigate(['/models', modelId]);
  }

  protected backToList(): void {
    this.router.navigate(['/models']);
  }

  protected formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value);
  }

  protected formatPercent(value: number): string {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  }

  protected getWinLossRatio(model: any): string {
    const ratio = model.avgWin / Math.abs(model.avgLoss);
    return ratio.toFixed(2);
  }

  protected getExpectancy(model: any): number {
    const winRate = model.winRate / 100;
    const lossRate = 1 - winRate;
    return (winRate * model.avgWin) - (lossRate * Math.abs(model.avgLoss));
  }

  protected getProfitFactor(model: any): number {
    const winAmount = model.avgWin * (model.winRate / 100);
    const lossAmount = Math.abs(model.avgLoss) * (1 - model.winRate / 100);
    return winAmount / lossAmount;
  }

  protected getViewAllTradesLink(): string[] {
    return ['/trades'];
  }

  protected getViewAllTradesQueryParams(): { [key: string]: string } {
    return {
      model: this.selectedModelId()
    };
  }
}

