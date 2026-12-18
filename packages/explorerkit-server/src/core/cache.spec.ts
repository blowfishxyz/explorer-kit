import { EventEmitter } from "events";
import { createClient } from "redis";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createCache } from "@/core/cache";

vi.mock("redis", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/core/config", () => ({
  config: {
    REDIS_URL: "redis://localhost:6379",
  },
}));

describe("createCache", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("configures pingInterval and handles Redis error events without throwing", async () => {
    const mockRedisClient = Object.assign(new EventEmitter(), {
      connect: vi.fn().mockResolvedValue(undefined),
      disconnect: vi.fn().mockResolvedValue(undefined),
      mGet: vi.fn().mockResolvedValue([]),
      set: vi.fn().mockResolvedValue("OK"),
    });
    vi.mocked(createClient).mockReturnValue(mockRedisClient as unknown as ReturnType<typeof createClient>);
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await createCache();

    expect(createClient).toHaveBeenCalledWith({
      url: "redis://localhost:6379",
      pingInterval: 60_000,
    });
    expect(mockRedisClient.connect).toHaveBeenCalledTimes(1);

    const error = new Error("Socket closed unexpectedly");
    expect(() => mockRedisClient.emit("error", error)).not.toThrow();
    expect(consoleErrorSpy).toHaveBeenCalledWith("Redis client error", error);
  });
});
