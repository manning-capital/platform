# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Manning Capital Trading Platform — an Angular 21 standalone component application for real-time quantitative trading model performance monitoring and live trade tracking. Currently uses mock data generated in `TradingService`.

## Commands

- `npm start` — Dev server at http://localhost:4200
- `npm run build` — Production build to `dist/platform/browser/`
- `npm test` — Run tests via Vitest
- `npm run watch` — Watch mode development build

## Architecture

### Framework & Patterns

- **Angular 21** with all **standalone components** (no NgModules)
- **Angular Signals** for reactive state (no NgRx). Components use `signal()`, `computed()`, and `effect()`.
- Dependency injection via `inject()` function (not constructor injection)
- **Vitest** for testing (not Jasmine/Karma)
- **Chart.js** + **ng2-charts** for data visualization

### Key Services

- **TradingService** (`src/app/services/trading.service.ts`): Central data service managing all models and trades via signals. Contains mock data generation, filtering, calculations, and live update simulation.
- **ThemeService** (`src/app/services/theme.service.ts`): Dark/light theme toggle persisted to localStorage, applied via `data-theme` attribute on document root using Angular effects.

### Data Models

All TypeScript interfaces are in `src/app/models/trade.model.ts`: `Trade`, `ModelTrade`, `Model`, `TimeSeriesPoint`, `SignalLevel`, `TradeChartData`, `StrategyCondition`, `TradeMetrics`, `DashboardStats`, `ModelParameters`, `MetricData`.

### Routing

Defined in `src/app/app.routes.ts`:
- `/dashboard` — Main dashboard (default redirect from `/`)
- `/models` — Model list view
- `/models/:id` — Model detail view (same component, route param driven)
- `/trades` — Live trades monitor with URL-based filter state (query params)
- `/about` — About/contact page

### Theming

CSS custom properties defined in `src/styles.css` with dark (default) and light variants. Custom 10-color palette with RGBA opacity variants. Theme switched via `data-theme` attribute. Intentionally avoids green in charts to prevent conflict with positive P&L indicators.

## Code Style

- **Prettier**: 100 char width, single quotes, Angular HTML parser for templates (config in `package.json`)
- **EditorConfig**: 2-space indentation, UTF-8, single quotes for `.ts` files
- **TypeScript**: Strict mode with `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, and strict Angular template checking
