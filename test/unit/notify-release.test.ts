import { describe, expect, it, vi } from "vitest";
import { EMAIL_TIMEOUT_MS, notificationDetails, notifyRelease } from "../../.github/release/notify-release.mjs";

const env = {
  CLOUDFLARE_ACCOUNT_ID: "account-id",
  EMAIL_API_TOKEN: "email-token",
  RELEASE_FROM: "releases@example.test",
  RELEASE_TO: "owner@example.test",
  RELEASE_STATUS: "applied",
  SOURCE_TAG: "installer-v4.2.1",
  GITHUB_REPOSITORY: "InfoAddict/second-brain-cloudflare",
  GITHUB_RUN_ID: "12345",
};

describe("release notifications", () => {
  it("links the exact release and workflow run", () => {
    const notice = notificationDetails({ status: "applied", sourceTag: env.SOURCE_TAG, repository: env.GITHUB_REPOSITORY, runId: env.GITHUB_RUN_ID });
    expect(notice.subject).toContain(env.SOURCE_TAG);
    expect(notice.text).toContain(`/releases/tag/${env.SOURCE_TAG}`);
    expect(notice.text).toContain(`/actions/runs/${env.GITHUB_RUN_ID}`);
  });

  it("describes a blocked or failed release without claiming the Worker changed", () => {
    for (const status of ["blocked", "failed"] as const) {
      const notice = notificationDetails({ status, sourceTag: env.SOURCE_TAG, repository: "", runId: "" });
      expect(notice.text).toMatch(/before deployment|before assuming/i);
    }
  });

  it("handles an unidentified release without inventing a release link", () => {
    const notice = notificationDetails({ status: "failed", sourceTag: "", repository: env.GITHUB_REPOSITORY, runId: env.GITHUB_RUN_ID });
    expect(notice.text).not.toContain("/releases/tag/");
    expect(notice.text).toContain("/actions/runs/");
  });

  it("posts a bounded authenticated request and reports delivery without logging secrets or addresses", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true, result: { delivered: [env.RELEASE_TO], queued: [] } }) });
    const log = vi.fn();
    await expect(notifyRelease({ env, fetchImpl, log })).resolves.toEqual({ delivery: "delivered" });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.cloudflare.com/client/v4/accounts/account-id/email/sending/send",
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer email-token" }), signal: expect.any(AbortSignal) }),
    );
    const request = fetchImpl.mock.calls[0][1];
    expect(JSON.parse(request.body)).toEqual(expect.objectContaining({ to: env.RELEASE_TO, from: env.RELEASE_FROM }));
    expect(log.mock.calls.flat().join(" ")).not.toContain(env.EMAIL_API_TOKEN);
    expect(log.mock.calls.flat().join(" ")).not.toContain(env.RELEASE_TO);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("delivered"));
    expect(EMAIL_TIMEOUT_MS).toBe(15_000);
  });

  it("reports queued delivery without including the recipient", async () => {
    const log = vi.fn();
    await expect(notifyRelease({
      env,
      log,
      fetchImpl: vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true, result: { delivered: [], queued: [env.RELEASE_TO] } }) }),
    })).resolves.toEqual({ delivery: "queued" });
    expect(log.mock.calls.flat().join(" ")).toContain("queued");
    expect(log.mock.calls.flat().join(" ")).not.toContain(env.RELEASE_TO);
  });

  it("fails closed for missing configuration, unsupported status, error statuses and unaccepted recipients", async () => {
    await expect(notifyRelease({ env: { ...env, EMAIL_API_TOKEN: "" }, fetchImpl: vi.fn() })).rejects.toThrow("EMAIL_API_TOKEN");
    expect(() => notificationDetails({ status: "other", sourceTag: "", repository: "", runId: "" })).toThrow("RELEASE_STATUS");
    for (const status of [400, 403, 500]) {
      await expect(notifyRelease({
        env,
        fetchImpl: vi.fn().mockResolvedValue({ ok: false, status, json: async () => ({ success: false, errors: [{ message: "private" }] }) }),
      })).rejects.toThrow(`HTTP ${status}`);
    }
    await expect(notifyRelease({
      env,
      fetchImpl: vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true, result: { delivered: ["somebody-else@example.test"], queued: [] } }) }),
    })).rejects.toThrow("configured recipient");
  });

  it("does not expose network failures or untrusted response text", async () => {
    await expect(notifyRelease({ env, fetchImpl: vi.fn().mockRejectedValue(new Error("private token")) })).rejects.toThrow("request failed");
    await expect(notifyRelease({
      env,
      fetchImpl: vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new Error("private response"); } }),
    })).rejects.toThrow("HTTP 200");
  });
});
