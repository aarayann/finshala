import { describe, it, expect } from "vitest";
import { FEATURES, featureByPath, onboardingFor } from "@/lib/features";

describe("feature registry", () => {
  it("defines the four product features with unique routes", () => {
    expect(FEATURES.map((f) => f.id)).toEqual(["fire", "health", "tax", "ai-shala"]);
    expect(new Set(FEATURES.map((f) => f.path)).size).toBe(FEATURES.length);
  });

  it("only resolves known feature routes for ?next= (no open redirect)", () => {
    expect(featureByPath("/tax-wizard")?.id).toBe("tax");
    expect(featureByPath("https://evil.example")).toBeUndefined();
    expect(featureByPath("//evil.example")).toBeUndefined();
    expect(featureByPath(null)).toBeUndefined();
  });

  it("builds the onboarding URL that returns to the chosen feature", () => {
    const health = FEATURES.find((f) => f.id === "health")!;
    expect(onboardingFor(health)).toBe("/fire-onboarding?next=%2Fmoney-health");
  });
});

describe("resolveNext", () => {
  it("returns allowed routes with their labels and falls back otherwise", async () => {
    const { resolveNext } = await import("@/lib/features");
    expect(resolveNext("/account")).toEqual({ path: "/account", label: "your account" });
    expect(resolveNext("/money-health").label).toBe("Money Health Score");
    expect(resolveNext("https://evil.example").path).toBe("/fire-dashboard");
  });
});

describe("safeNext (post-login redirect allowlist)", () => {
  it("allows our private routes and keeps their query", async () => {
    const { safeNext } = await import("@/lib/features");
    expect(safeNext("/money-health")).toBe("/money-health");
    expect(safeNext("/fire-onboarding?next=%2Ftax-wizard")).toBe("/fire-onboarding?next=%2Ftax-wizard");
  });
  it("rejects external, protocol-relative and unknown targets", async () => {
    const { safeNext } = await import("@/lib/features");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("/admin")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
  });
});
