import { ApplicantInput, PredictionResponse } from '../types/prediction';

export async function submitPrediction(
  applicant: ApplicantInput,
  signal?: AbortSignal
): Promise<PredictionResponse> {
  const response = await fetch('/predict', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(applicant),
    signal,
  });

  if (!response.ok) {
    let errorDetail = 'Prediction request failed';
    try {
      const errJson = await response.json();
      if (errJson.detail) {
        if (Array.isArray(errJson.detail)) {
          // Pydantic validation error array
          errorDetail = errJson.detail
            .map((err: any) => `${err.loc?.slice(-1)[0] || 'field'}: ${err.msg}`)
            .join(' | ');
        } else {
          errorDetail = String(errJson.detail);
        }
      }
    } catch {
      errorDetail = `Server returned HTTP ${response.status} (${response.statusText})`;
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const predictCreditRisk = submitPrediction;
