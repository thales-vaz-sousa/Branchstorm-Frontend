import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ApiClient } from '@core/api/api-client';
import type { CreateFeedbackRequest, FeedbackResult } from '@shared/models/feedback.model';

interface ApiFeedback extends Omit<FeedbackResult, 'test'> {
  readonly text: string;
}

/** O gateway usa `text`; o UI continua usando `test`. */
function normalizeFeedback(feedback: ApiFeedback): FeedbackResult {
  const { text, ...rest } = feedback;
  return { ...rest, test: text };
}

@Injectable({ providedIn: 'root' })
export class FeedbackApi {
  private readonly api = inject(ApiClient);

  list(linkCode: string): Observable<FeedbackResult[]> {
    // O serviço de Feedback filtra por `linkCodes` (lote); `GET /{linkCode}` devolve um só item.
    return this.api
      .get<ApiFeedback[]>('/api/feedbacks', { linkCodes: [linkCode] })
      .pipe(map((feedbacks) => (feedbacks ?? []).map(normalizeFeedback)));
  }

  create(request: CreateFeedbackRequest): Observable<FeedbackResult> {
    const { test, ...rest } = request;
    return this.api
      .post<ApiFeedback>('/api/feedbacks', { ...rest, text: test })
      .pipe(map(normalizeFeedback));
  }
}
