import { Component, computed, inject, signal, effect, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, Params, NavigationEnd } from '@angular/router';
import { filter, takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';
import { TradingService } from '../../services/trading.service';
import { ModelTrade } from '../../models/trade.model';
import { TradeTableComponent } from '../trade-table/trade-table.component';

@Component({
  selector: 'app-live-trades',
  imports: [CommonModule, FormsModule, TradeTableComponent],
  templateUrl: './live-trades.component.html',
  styleUrl: './live-trades.component.css',
})
export class LiveTradesComponent implements OnInit, OnDestroy {
  private tradingService = inject(TradingService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  protected allTrades = this.tradingService.trades$;
  protected models = this.tradingService.models$;

  private isInitializing = signal<boolean>(true);
  private destroy$ = new Subject<void>();

  // Filter state
  protected filterStatus = signal<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  protected filterTags = signal<string[]>([]);
  protected filterModel = signal<string>('ALL');
  protected searchTerm = signal<string>('');

  protected availableTags = ['LONG', 'SHORT', 'COMPOUND', 'PAPER'];

  private getDefaultStartDate(): Date {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  protected startDate = signal<Date>(this.getDefaultStartDate());
  protected endDate = signal<Date>(new Date());

  private getTradeTags(trade: ModelTrade): string[] {
    const model = this.models().find((m) => m.id === trade.modelId);
    return this.tradingService.getTradeTags(trade, model);
  }

  protected filteredTrades = computed(() => {
    let trades = this.allTrades();

    const start = this.startDate();
    const end = new Date(this.endDate());
    end.setHours(23, 59, 59, 999);
    trades = trades.filter((t) => t.timestamp >= start && t.timestamp <= end);

    if (this.filterStatus() !== 'ALL') {
      trades = trades.filter((t) => t.status === this.filterStatus());
    }

    const selectedTags = this.filterTags();
    if (selectedTags.length > 0) {
      trades = trades.filter((t) => {
        const tradeTags = this.getTradeTags(t);
        return selectedTags.every((tag) => tradeTags.includes(tag));
      });
    }

    if (this.filterModel() !== 'ALL') {
      trades = trades.filter((t) => t.modelId === this.filterModel());
    }

    if (this.searchTerm().trim()) {
      const term = this.searchTerm().toLowerCase();
      trades = trades.filter((t) =>
        t.trades.some(
          (p) =>
            p.fromAsset.toLowerCase().includes(term) ||
            p.toAsset.toLowerCase().includes(term) ||
            `${p.fromAsset}/${p.toAsset}`.toLowerCase().includes(term)
        )
      );
    }

    return trades;
  });

  private isSyncingFromUrl = false;

  constructor() {
    effect(() => {
      if (this.isInitializing() || this.isSyncingFromUrl) return;

      this.syncFiltersToUrl({
        status: this.filterStatus(),
        tags: this.filterTags(),
        model: this.filterModel(),
        search: this.searchTerm(),
        startDate: this.startDate(),
        endDate: this.endDate(),
      });
    });
  }

  ngOnInit(): void {
    const initialParams = this.route.snapshot.queryParams;
    this.isSyncingFromUrl = true;
    this.syncUrlToFilters(initialParams);
    this.isSyncingFromUrl = false;

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const currentParams = this.route.snapshot.queryParams;
      if (JSON.stringify(currentParams) !== JSON.stringify(params)) {
        this.isSyncingFromUrl = true;
        this.syncUrlToFilters(params);
        this.isSyncingFromUrl = false;
      }
    });

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        const params = this.route.snapshot.queryParams;
        this.isSyncingFromUrl = true;
        this.syncUrlToFilters(params);
        this.isSyncingFromUrl = false;
      });

    setTimeout(() => {
      this.isInitializing.set(false);
    }, 100);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Filter methods
  protected onFilterStatusChange(status: 'ALL' | 'OPEN' | 'CLOSED'): void {
    this.filterStatus.set(status);
  }

  protected addTag(tag: string): void {
    const currentTags = this.filterTags();
    if (!currentTags.includes(tag) && this.availableTags.includes(tag)) {
      this.filterTags.set([...currentTags, tag]);
    }
  }

  protected removeTag(tag: string): void {
    this.filterTags.set(this.filterTags().filter((t) => t !== tag));
  }

  protected onFilterModelChange(modelId: string): void {
    this.filterModel.set(modelId);
  }

  protected onSearchChange(term: string): void {
    this.searchTerm.set(term);
  }

  protected onStartDateChange(dateStr: string): void {
    const date = new Date(dateStr);
    date.setHours(0, 0, 0, 0);
    this.startDate.set(date);
  }

  protected onEndDateChange(dateStr: string): void {
    const date = new Date(dateStr);
    date.setHours(23, 59, 59, 999);
    this.endDate.set(date);
  }

  protected clearFilters(): void {
    this.filterStatus.set('ALL');
    this.filterTags.set([]);
    this.filterModel.set('ALL');
    this.searchTerm.set('');
    this.startDate.set(this.getDefaultStartDate());
    this.endDate.set(new Date());
  }

  protected formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // URL State Management
  private syncFiltersToUrl(params: {
    status?: string;
    tags?: string[];
    model?: string;
    search?: string;
    startDate?: Date;
    endDate?: Date;
  }): void {
    const queryParams: Params = {};

    if (params.status && params.status !== 'ALL') {
      queryParams['status'] = params.status;
    }
    if (params.tags && params.tags.length > 0) {
      queryParams['tags'] = params.tags.join(',');
    }
    if (params.model && params.model !== 'ALL') {
      queryParams['model'] = params.model;
    }
    if (params.search && params.search.trim()) {
      queryParams['search'] = params.search;
    }
    if (params.startDate) {
      const defaultStart = this.getDefaultStartDate();
      if (params.startDate.getTime() !== defaultStart.getTime()) {
        queryParams['startDate'] = params.startDate.toISOString().split('T')[0];
      }
    }
    if (params.endDate) {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (params.endDate.getTime() !== today.getTime()) {
        queryParams['endDate'] = params.endDate.toISOString().split('T')[0];
      }
    }

    const currentParams = this.route.snapshot.queryParams;
    const normalizeParams = (p: Params): Params => {
      const normalized: Params = {};
      Object.keys(p).forEach((key) => {
        if (p[key] !== undefined && p[key] !== null && p[key] !== '') {
          normalized[key] = p[key];
        }
      });
      return normalized;
    };

    const currentNormalized = normalizeParams(currentParams);
    const newNormalized = normalizeParams(queryParams);

    if (JSON.stringify(currentNormalized) !== JSON.stringify(newNormalized)) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: newNormalized,
        queryParamsHandling: 'replace',
        replaceUrl: true,
      });
    }
  }

  private syncUrlToFilters(params: Params): void {
    this.filterStatus.set(
      (params['status'] as 'ALL' | 'OPEN' | 'CLOSED') || 'ALL'
    );
    this.filterTags.set(
      params['tags'] ? (params['tags'] as string).split(',').filter((t) => t) : []
    );
    this.filterModel.set(params['model'] || 'ALL');
    this.searchTerm.set(params['search'] || '');

    if (params['startDate']) {
      const date = new Date(params['startDate']);
      date.setHours(0, 0, 0, 0);
      this.startDate.set(date);
    } else {
      this.startDate.set(this.getDefaultStartDate());
    }

    if (params['endDate']) {
      const date = new Date(params['endDate']);
      date.setHours(23, 59, 59, 999);
      this.endDate.set(date);
    } else {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      this.endDate.set(today);
    }
  }
}
