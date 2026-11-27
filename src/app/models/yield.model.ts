export interface YieldObservation {
  tenorBucket: string;
  securityName: string;
  couponRate: number;
  ytm: number;
}

export interface LatestYieldResponse {
  observationDate: string;
  dataSource: string;
  yields: YieldObservation[];
}


export interface YieldObservation {
  tenorBucket: string;
  securityName: string;
  couponRate: number;
  ytm: number;
}

export interface LatestYieldResponse {
  observationDate: string;
  dataSource: string;
  yields: YieldObservation[];
}

export interface YieldMovement {
  tenorBucket: string;
  latestSecurityName: string;
  comparisonSecurityName: string | null;
  latestYtm: number;
  previousYtm: number;
  changeBps: number;
  movement: 'INCREASED' | 'DECREASED' | 'UNCHANGED';
  securityChanged: boolean | null;
}

export interface YieldComparisonResponse {
  period: string;
  available: boolean;
  latestObservationDate: string;
  targetComparisonDate: string;
  actualComparisonDate: string | null;
  dataSource: string;
  estimated: boolean;
  message: string;
  movements: YieldMovement[];
}


export interface YieldCurvePoint {
  tenorBucket: string;
  latestYtm: number;
  comparisonYtm: number;
  changeBps: number;
  movement: 'INCREASED' | 'DECREASED' | 'UNCHANGED';
}

export interface YieldCurveResponse {
  period: string;
  available: boolean;
  latestObservationDate: string;
  targetComparisonDate: string;
  actualComparisonDate: string | null;
  dataSource: string;
  estimated: boolean;
  message: string;
  points: YieldCurvePoint[];
}


export interface DecisionAnalysisResponse {
  period: string;
  available: boolean;
  latestObservationDate: string;
  dataSource: string;
  estimated: boolean;
  overallTrend: string;
  curveShapeMovement: string;
  spreadChangeBps: number;
  summary: string;
  insights: string[];
}

