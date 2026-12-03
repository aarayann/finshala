// Health score: the Python engine first, the in-browser engine if the API is unreachable.
// Shared by the Money Health dashboard and report downloads so both always agree.
import { apiUrl, withAuth } from '@/lib/api';
import type { HealthScoreResult } from '@/services/health-score-engine';

export async function computeHealthScore(profile: unknown): Promise<{ result: HealthScoreResult; source: 'server' | 'local' }> {
  try {
    const resp = await fetch(apiUrl('/api/calculate-health-score'), await withAuth({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    }));
    if (!resp.ok) throw new Error(`API ${resp.status}`);
    return { result: await resp.json(), source: 'server' };
  } catch (err) {
    console.warn('Health score API unavailable, using local engine', err);
    const { HealthScoreEngine } = await import('@/services/health-score-engine');
    return { result: new HealthScoreEngine(profile as never).calculate(), source: 'local' };
  }
}
