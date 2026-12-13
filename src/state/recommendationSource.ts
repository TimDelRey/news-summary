import { parseRecommendationPicks, type RecommendationPick, type RecommendationRequest } from '../domain/recommendations';

export async function loadRecommendations(
  request: RecommendationRequest, signal: AbortSignal,
): Promise<RecommendationPick[] | undefined> {
  try {
    const response = await fetch('/api/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
    if (response.status !== 200) return;
    return parseRecommendationPicks(await response.json(), request.candidates.length);
  } catch {
    return;
  }
}
