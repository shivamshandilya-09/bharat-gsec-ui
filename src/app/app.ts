
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { DecimalPipe } from '@angular/common';

import { BaseChartDirective } from 'ng2-charts';
import {
  Chart,
  ChartData,
  ChartOptions,
  registerables
} from 'chart.js';

import { YieldService } from './services/yield';

import {
  LatestYieldResponse,
  YieldObservation,
  YieldComparisonResponse,
  YieldMovement,
  YieldCurveResponse,
  DecisionAnalysisResponse
} from './models/yield.model';

Chart.register(...registerables);

type CurvePeriod = 'ONE_WEEK' | 'ONE_MONTH' | 'SIX_MONTHS';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DecimalPipe, BaseChartDirective],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  // Latest yield and historical comparison data.
  latestResponse: LatestYieldResponse | null = null;
  comparisonResponse: YieldComparisonResponse | null = null;

  loading = true;
  comparisonLoading = false;

  errorMessage = '';
  comparisonError = '';

  // CCIL ingestion status.
  isIngesting = false;
  ingestionMessage = '';
  ingestionStatus: 'success' | 'error' | '' = '';

  selectedPeriod = 'ONE_MONTH';

  // Tracks the currently open information popover.
  activeInfo: string | null = null;

  aboutModalOpen = false;
  private readonly aboutSessionKey = 'bharatGsecAboutSeen';


  readonly periods = [
    { label: '1 Week', value: 'ONE_WEEK' },
    { label: '1 Month', value: 'ONE_MONTH' },
    { label: '6 Months', value: 'SIX_MONTHS' }
  ];

  // Yield curve data for all three comparison periods.
  curveResponses: Record<CurvePeriod, YieldCurveResponse | null> = {
    ONE_WEEK: null,
    ONE_MONTH: null,
    SIX_MONTHS: null
  };

  curveLoading = true;
  curveError = '';

  readonly curvePeriods: {
    key: CurvePeriod;
    label: string;
  }[] = [
      { key: 'ONE_WEEK', label: 'Today vs 1 Week Ago' },
      { key: 'ONE_MONTH', label: 'Today vs 1 Month Ago' },
      { key: 'SIX_MONTHS', label: 'Today vs 6 Months Ago' }
    ];

  // Decision Engine responses for each curve.
  decisionResponses: Record<CurvePeriod, DecisionAnalysisResponse | null> = {
    ONE_WEEK: null,
    ONE_MONTH: null,
    SIX_MONTHS: null
  };

  decisionLoading: Record<CurvePeriod, boolean> = {
    ONE_WEEK: false,
    ONE_MONTH: false,
    SIX_MONTHS: false
  };

  decisionErrors: Record<CurvePeriod, string> = {
    ONE_WEEK: '',
    ONE_MONTH: '',
    SIX_MONTHS: ''
  };

  expandedAnalysis: Record<CurvePeriod, boolean> = {
    ONE_WEEK: false,
    ONE_MONTH: false,
    SIX_MONTHS: false
  };

  private readonly tenorOrder = [
    '1Y-2Y',
    '4Y-5Y',
    '9Y-10Y',
    '13Y-15Y'
  ];

  // Shared chart configuration.
  readonly chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom'
      },
      tooltip: {
        callbacks: {
          label: (context) =>
            `${context.dataset.label}: ${Number(context.parsed.y).toFixed(2)}%`
        }
      }
    },
    scales: {
      y: {
        title: {
          display: true,
          text: 'Yield (YTM %)'
        },
        ticks: {
          callback: (value) => `${value}%`
        }
      },
      x: {
        title: {
          display: true,
          text: 'Tenor Bucket'
        }
      }
    }
  };

  constructor(
    private yieldService: YieldService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.aboutModalOpen =
      typeof window !== 'undefined' &&
      sessionStorage.getItem(this.aboutSessionKey) !== 'true';
    this.loadLatestYields();
    this.loadComparison();
    this.loadYieldCurves();
  }

  // About section
  openAboutModal(): void {
    this.aboutModalOpen = true;
  }

  closeAboutModal(): void {
    this.aboutModalOpen = false;

    if (typeof window !== 'undefined') {
      sessionStorage.setItem(this.aboutSessionKey, 'true');
    }
  }

  // Opens one information popover at a time.
  toggleInfo(key: string): void {
  this.activeInfo = this.activeInfo === key ? null : key;
}

  // Triggers CCIL data ingestion manually.
  ingestCcilData(): void {
    if (this.isIngesting) {
      return;
    }

    this.isIngesting = true;
    this.ingestionMessage = '';
    this.ingestionStatus = '';

    this.yieldService.ingestCcilYields().subscribe({
      next: (response) => {
        this.isIngesting = false;
        this.ingestionStatus = 'success';
        this.ingestionMessage =
          'CCIL data ingestion completed successfully.';

        console.log('CCIL ingestion response:', response);

        // Refresh dashboard data after successful ingestion.
        this.loadLatestYields();
        this.loadComparison();
        this.loadYieldCurves();

        // Refresh previously opened market analysis.
        const periods: CurvePeriod[] = [
          'ONE_WEEK',
          'ONE_MONTH',
          'SIX_MONTHS'
        ];

        periods.forEach((period) => {
          if (this.expandedAnalysis[period]) {
            this.decisionResponses[period] = null;
            this.loadDecisionAnalysis(period);
          }
        });

        this.cdr.markForCheck();
      },

      error: (error) => {
        console.error('CCIL ingestion error:', error);

        this.isIngesting = false;
        this.ingestionStatus = 'error';
        this.ingestionMessage =
          'Unable to fetch CCIL data. Please try again.';

        this.cdr.markForCheck();
      }
    });
  }

  // Fetches and sorts the latest yield observations.
  loadLatestYields(): void {
    this.loading = true;
    this.errorMessage = '';

    this.yieldService.getLatestYields().subscribe({
      next: (response) => {
        response.yields.sort(
          (a: YieldObservation, b: YieldObservation) =>
            this.tenorOrder.indexOf(a.tenorBucket) -
            this.tenorOrder.indexOf(b.tenorBucket)
        );

        this.latestResponse = response;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Yield API error:', error);

        this.errorMessage =
          'Unable to fetch yield data. Please check the backend connection.';

        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  // Fetches yield comparison for the selected period.
  loadComparison(): void {
    this.comparisonLoading = true;
    this.comparisonError = '';

    this.yieldService.getYieldComparison(this.selectedPeriod).subscribe({
      next: (response) => {
        response.movements.sort(
          (a: YieldMovement, b: YieldMovement) =>
            this.tenorOrder.indexOf(a.tenorBucket) -
            this.tenorOrder.indexOf(b.tenorBucket)
        );

        this.comparisonResponse = response;
        this.comparisonLoading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Comparison API error:', error);

        this.comparisonError =
          'Unable to fetch historical comparison.';

        this.comparisonLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  // Reloads comparison when the selected period changes.
  onPeriodChange(period: string): void {
    this.selectedPeriod = period;
    this.loadComparison();
  }

  // Fetches all three yield curve comparisons.
  loadYieldCurves(): void {
    this.curveLoading = true;
    this.curveError = '';

    const periods: CurvePeriod[] = [
      'ONE_WEEK',
      'ONE_MONTH',
      'SIX_MONTHS'
    ];

    let completedRequests = 0;

    periods.forEach((period) => {
      this.yieldService.getYieldCurve(period).subscribe({
        next: (response) => {
          response.points.sort(
            (a, b) =>
              this.tenorOrder.indexOf(a.tenorBucket) -
              this.tenorOrder.indexOf(b.tenorBucket)
          );

          this.curveResponses = {
            ...this.curveResponses,
            [period]: response
          };

          completedRequests++;

          if (completedRequests === periods.length) {
            this.curveLoading = false;
          }

          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error(`${period} curve API error:`, error);

          this.curveError =
            'One or more yield curves could not be loaded.';

          completedRequests++;

          if (completedRequests === periods.length) {
            this.curveLoading = false;
          }

          this.cdr.markForCheck();
        }
      });
    });
  }

  // Prepares the latest and historical yield datasets.
  getCurveChartData(period: CurvePeriod): ChartData<'line'> {
    const response = this.curveResponses[period];

    if (!response) {
      return { labels: [], datasets: [] };
    }

    return {
      labels: response.points.map(point => point.tenorBucket),
      datasets: [
        {
          label: 'Today',
          data: response.points.map(point => point.latestYtm),
          borderColor: '#2563EB',
          backgroundColor: '#2563EB',
          pointBackgroundColor: '#2563EB',
          pointRadius: 5,
          borderWidth: 3,
          tension: 0.25
        },
        {
          label: this.getHistoricalLabel(period),
          data: response.points.map(point => point.comparisonYtm),
          borderColor: '#F59E0B',
          backgroundColor: '#F59E0B',
          pointBackgroundColor: '#F59E0B',
          pointRadius: 5,
          borderWidth: 2,
          borderDash: [6, 4],
          tension: 0.25
        }
      ]
    };
  }

  // Returns the historical period label.
  getHistoricalLabel(period: string): string {
    const labels: Record<string, string> = {
      ONE_WEEK: '1 Week Ago',
      ONE_MONTH: '1 Month Ago',
      SIX_MONTHS: '6 Months Ago'
    };

    return labels[period] ?? 'Historical';
  }

  // Expands analysis and fetches it when first opened.
  toggleMarketAnalysis(period: CurvePeriod): void {
    this.expandedAnalysis[period] = !this.expandedAnalysis[period];

    if (
      this.expandedAnalysis[period] &&
      !this.decisionResponses[period] &&
      !this.decisionLoading[period]
    ) {
      this.loadDecisionAnalysis(period);
    }
  }

  // Fetches analysis for the selected yield curve.
  loadDecisionAnalysis(period: CurvePeriod): void {
    this.decisionLoading[period] = true;
    this.decisionErrors[period] = '';

    this.yieldService.getDecisionAnalysis(period).subscribe({
      next: (response) => {
        this.decisionResponses[period] = response;
        this.decisionLoading[period] = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error(`${period} decision analysis error:`, error);

        this.decisionErrors[period] =
          'Unable to load market analysis. Please try again.';

        this.decisionLoading[period] = false;
        this.cdr.markForCheck();
      }
    });
  }

  // Retries analysis after an API failure.
  retryMarketAnalysis(period: CurvePeriod): void {
    this.decisionResponses[period] = null;
    this.loadDecisionAnalysis(period);
  }

  // Returns a CSS class based on the overall yield trend.
  getTrendClass(trend: string): string {
    if (trend === 'INCREASED') {
      return 'movement-increased';
    }

    if (trend === 'DECREASED') {
      return 'movement-decreased';
    }

    return 'movement-unchanged';
  }

  // Returns a CSS class based on yield movement.
  getMovementClass(movement: string): string {
    if (movement === 'INCREASED') {
      return 'movement-increased';
    }

    if (movement === 'DECREASED') {
      return 'movement-decreased';
    }

    return 'movement-unchanged';
  }

  // Formats basis-point movement with its sign.
  formatBps(value: number): string {
    return `${value > 0 ? '+' : ''}${value.toFixed(2)} bps`;
  }
}
