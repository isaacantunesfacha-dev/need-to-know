/**
 * Operational health and anti-rubber-stamping telemetry for the Approval Harness.
 *
 * Technical integrity (hash binding, TTL, no service-user approvals, live edit check)
 * stops machines and tampering, but cannot by itself stop a fatigued human from
 * approving every item blindly. This module measures review duration and approval
 * skew so teams can detect alert fatigue and either tighten deterministic pre-filters
 * or raise review friction before rubber-stamping becomes routine.
 */
import type { ApprovalRequest } from "./harness.ts";

export const DEFAULT_FAST_REVIEW_MS = 2_000;
export const DEFAULT_MIN_SAMPLE_FOR_WARNING = 3;

export type RubberStampRisk = "low" | "warning" | "high";

export interface ApprovalHealthOptions {
  /** Approvals decided faster than this threshold count as fast reviews. Default: 2000ms. */
  readonly fastReviewThresholdMs?: number;
  /** Minimum decided approvals before elevating rubber-stamp risk. Default: 3. */
  readonly minSampleSize?: number;
  /** Reference clock for counting expired pending proposals. Default: Date.now(). */
  readonly nowMs?: number;
}

export interface ApprovalHealthReport {
  readonly totalRequests: number;
  readonly pendingCount: number;
  readonly expiredPendingCount: number;
  readonly decidedCount: number;
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly approvalRate: number | null;
  readonly medianReviewMs: number | null;
  readonly fastApprovalCount: number;
  readonly fastApprovalRate: number | null;
  readonly rubberStampRisk: RubberStampRisk;
  readonly signals: readonly string[];
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

export function evaluateApprovalHealth(
  requests: readonly ApprovalRequest[],
  options: ApprovalHealthOptions = {},
): ApprovalHealthReport {
  const fastThreshold = options.fastReviewThresholdMs ?? DEFAULT_FAST_REVIEW_MS;
  const minSample = options.minSampleSize ?? DEFAULT_MIN_SAMPLE_FOR_WARNING;
  const nowMs = options.nowMs ?? Date.now();

  let pendingCount = 0;
  let expiredPendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  let fastApprovalCount = 0;
  const reviewDurations: number[] = [];

  for (const req of requests) {
    if (req.status === "pending") {
      pendingCount += 1;
      if (nowMs >= req.expiresAt) expiredPendingCount += 1;
      continue;
    }
    const isApproved = req.status === "approved" || req.status === "executing" || req.status === "executed" || req.status === "failed";
    const isRejected = req.status === "rejected";
    if (!isApproved && !isRejected) continue;

    if (isApproved) approvedCount += 1;
    if (isRejected) rejectedCount += 1;

    const duration =
      typeof req.reviewDurationMs === "number"
        ? req.reviewDurationMs
        : typeof req.decidedAt === "number"
          ? Math.max(0, req.decidedAt - req.createdAt)
          : null;

    if (duration !== null) {
      reviewDurations.push(duration);
      if (isApproved && duration < fastThreshold) {
        fastApprovalCount += 1;
      }
    }
  }

  const decidedCount = approvedCount + rejectedCount;
  const approvalRate = decidedCount > 0 ? Number((approvedCount / decidedCount).toFixed(4)) : null;
  const fastApprovalRate = approvedCount > 0 ? Number((fastApprovalCount / approvedCount).toFixed(4)) : null;
  const medianReviewMs = median(reviewDurations);

  const signals: string[] = [];
  if (expiredPendingCount > 0) {
    signals.push(`expired_pending:${expiredPendingCount}`);
  }
  if (fastApprovalCount > 0) {
    signals.push(`fast_approvals_under_${fastThreshold}ms:${fastApprovalCount}`);
  }
  if (decidedCount >= minSample && approvalRate !== null && approvalRate >= 0.95) {
    signals.push("near_100pct_approval_rate");
  }

  let rubberStampRisk: RubberStampRisk = "low";
  if (
    approvedCount >= minSample &&
    approvalRate !== null &&
    approvalRate >= 0.95 &&
    fastApprovalRate !== null &&
    fastApprovalRate >= 0.5
  ) {
    rubberStampRisk = "high";
  } else if (
    (approvedCount >= minSample && fastApprovalRate !== null && fastApprovalRate >= 0.3) ||
    (decidedCount >= minSample && approvalRate !== null && approvalRate >= 0.95 && medianReviewMs !== null && medianReviewMs < fastThreshold * 2)
  ) {
    rubberStampRisk = "warning";
  }

  return {
    totalRequests: requests.length,
    pendingCount,
    expiredPendingCount,
    decidedCount,
    approvedCount,
    rejectedCount,
    approvalRate,
    medianReviewMs,
    fastApprovalCount,
    fastApprovalRate,
    rubberStampRisk,
    signals,
  };
}
