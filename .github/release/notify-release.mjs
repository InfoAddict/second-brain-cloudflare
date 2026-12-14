#!/usr/bin/env node

const EMAIL_API = "https://api.cloudflare.com/client/v4";
export const EMAIL_TIMEOUT_MS = 15_000;
const STATUSES = new Set(["applied", "blocked", "failed", "test"]);

function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function optional(env, name) {
  return env[name]?.trim() || "";
}

function releaseUrl(sourceTag) {
  return sourceTag
    ? `https://github.com/rahilp/second-brain-cloudflare/releases/tag/${encodeURIComponent(sourceTag)}`
    : "";
}

function runUrl(repository, runId) {
  if (!repository || !runId) return "";
  return `https://github.com/${repository}/actions/runs/${encodeURIComponent(runId)}`;
}

export function notificationDetails({ status, sourceTag, repository, runId }) {
  if (!STATUSES.has(status)) throw new Error("RELEASE_STATUS must be applied, blocked, failed, or test");
  if (sourceTag && !/^installer-v\d+\.\d+\.\d+$/.test(sourceTag)) {
    throw new Error("SOURCE_TAG must be a stable installer release tag");
  }

  const label = sourceTag || "the detected upstream release";
  const copy = {
    applied: {
      subject: `Second Brain updated to ${label}`,
      summary: `Second Brain has been deployed from ${label}.`,
    },
    blocked: {
      subject: `Second Brain update needs review: ${label}`,
      summary: `The update for ${label} stopped before deployment. The existing live Worker remains in place.`,
    },
    failed: {
      subject: `Second Brain update failed: ${label}`,
      summary: `The update for ${label} did not complete. Check the workflow before assuming the live Worker changed.`,
    },
    test: {
      subject: "Second Brain release notification test",
      summary: `This is a release-notification test for ${label}. No release action is implied.`,
    },
  }[status];

  const links = [copy.summary];
  const taggedRelease = releaseUrl(sourceTag);
  if (taggedRelease) links.push(`Release notes: ${taggedRelease}`);
  const actionRun = runUrl(repository, runId);
  if (actionRun) links.push(`Workflow: ${actionRun}`);
  return { subject: copy.subject, text: links.join("\n\n") };
}

/** @param {{env?: Record<string, string | undefined>, fetchImpl?: typeof fetch, log?: (message: string) => void}} [options] */
export async function notifyRelease({ env = process.env, fetchImpl = fetch, log = console.log } = {}) {
  const accountId = required(env, "CLOUDFLARE_ACCOUNT_ID");
  const apiToken = required(env, "EMAIL_API_TOKEN");
  const from = required(env, "RELEASE_FROM");
  const to = required(env, "RELEASE_TO");
  const status = required(env, "RELEASE_STATUS");
  const sourceTag = optional(env, "SOURCE_TAG");
  const { subject, text } = notificationDetails({
    status,
    sourceTag,
    repository: optional(env, "GITHUB_REPOSITORY"),
    runId: optional(env, "GITHUB_RUN_ID"),
  });

  let response;
  try {
    response = await fetchImpl(`${EMAIL_API}/accounts/${encodeURIComponent(accountId)}/email/sending/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ to, from, subject, text }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new Error("Cloudflare Email Service release notification timed out");
    }
    throw new Error("Cloudflare Email Service release notification request failed");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true) {
    throw new Error(`Cloudflare Email Service rejected the release notification (HTTP ${response.status})`);
  }
  const delivered = Array.isArray(body.result?.delivered) && body.result.delivered.includes(to);
  const queued = Array.isArray(body.result?.queued) && body.result.queued.includes(to);
  if (!delivered && !queued) {
    throw new Error("Cloudflare Email Service did not accept the configured recipient");
  }
  const delivery = delivered ? "delivered" : "queued";
  log(`Release notification ${delivery} for ${sourceTag || "release detection failure"}.`);
  return { delivery };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await notifyRelease();
}
