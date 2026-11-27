import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { LatestYieldResponse } from '../models/yield.model';

@Injectable({
  providedIn: 'root'
})
export class YieldService {

  private readonly apiUrl = 'http://localhost:8080/api/yields';

  constructor(private http: HttpClient) {}

  // Fetches the latest available G-Sec yields.
  getLatestYields(): Observable<LatestYieldResponse> {
    return this.http.get<LatestYieldResponse>(`${this.apiUrl}/latest`);
  }
}