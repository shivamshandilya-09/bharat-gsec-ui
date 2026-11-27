
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  LatestYieldResponse,
  YieldComparisonResponse,
  YieldCurveResponse,
  DecisionAnalysisResponse
} from '../models/yield.model';

@Injectable({
  providedIn: 'root'
})
export class YieldService {

  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  // Fetches the latest available G-Sec yields.
  getLatestYields(): Observable<LatestYieldResponse> {
    return this.http.get<LatestYieldResponse>(
      `${this.apiUrl}/yields/latest`
    );
  }

  // Fetches yield movements for the selected period.
  getYieldComparison(
    period: string
  ): Observable<YieldComparisonResponse> {
    return this.http.get<YieldComparisonResponse>(
      `${this.apiUrl}/analytics/comparison`,
      { params: { period } }
    );
  }

  // Fetches yield curve data for the selected period.
  getYieldCurve(
    period: string
  ): Observable<YieldCurveResponse> {
    return this.http.get<YieldCurveResponse>(
      `${this.apiUrl}/analytics/curve`,
      { params: { period } }
    );
  }

  // Fetches market analysis for the selected period.
  getDecisionAnalysis(
    period: string
  ): Observable<DecisionAnalysisResponse> {
    return this.http.get<DecisionAnalysisResponse>(
      `${this.apiUrl}/analytics/decision`,
      { params: { period } }
    );
  }

  // Triggers CCIL data ingestion.
  ingestCcilYields(): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/yields/ingest`,
      {},
      { responseType: 'text' }
    );
  }
}
