import { describe, expect, test } from "bun:test";
import type { AgentSessionAggregate } from "@/agents/types.ts";
import { aggregateSessionsByProvider } from "./useSessionEnrichedProviders.ts";

describe("aggregateSessionsByProvider", () => {
  test("includes long-context requests in provider tokens and cost attribution", () => {
    const session: AgentSessionAggregate = {
      sessionId: "s1",
      agentId: "opencode",
      agentName: "OpenCode",
      startedAt: 0,
      lastActivityAt: 0,
      status: "idle",
      totals: { input: 400_000, output: 0 },
      requestCount: 2,
      streams: [
        {
          providerId: "anthropic",
          modelId: "claude-sonnet-4",
          tokens: { input: 0, output: 0 },
          longContextTokens: { input: 300_000, output: 0 },
          longContextRequestCount: 1,
          requestCount: 1,
        },
        {
          providerId: "openai",
          modelId: "gpt-4.1",
          tokens: { input: 100_000, output: 0 },
          requestCount: 1,
        },
      ],
      costInDay: 4,
      costInWeek: 4,
      costInMonth: 8,
    };

    const totals = aggregateSessionsByProvider([session]);

    expect(totals.get("anthropic")).toMatchObject({ input: 300_000, costToday: 3, costMonth: 6 });
    expect(totals.get("openai")).toMatchObject({ input: 100_000, costToday: 1, costMonth: 2 });
  });
});
