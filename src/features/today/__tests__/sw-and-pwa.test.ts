import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import nextConfig from "../../../../next.config";

describe("PWA Manifest, Security Headers & Service Worker Security (S10)", () => {
  it("provides Polish standalone manifest with Eucalyptus theme and 192/512/180 icons", () => {
    const data = manifest();
    expect(data.name).toBe("ForFit — Spokojny rytm ruchu");
    expect(data.short_name).toBe("ForFit");
    expect(data.start_url).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.background_color).toBe("#F7F6F2");
    expect(data.theme_color).toBe("#4A7C6F");
    expect(data.lang).toBe("pl");

    const sizes = (data.icons ?? []).map((i) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(sizes).toContain("180x180");
  });

  it("configures security headers and no-cache headers for /sw.js in next.config.ts", async () => {
    expect(typeof nextConfig.headers).toBe("function");
    const rules = await nextConfig.headers!();

    const globalRule = rules.find((r) => r.source === "/(.*)");
    expect(globalRule).toBeDefined();
    const globalHeaderMap = new Map(
      globalRule!.headers.map((h) => [h.key.toLowerCase(), h.value])
    );
    expect(globalHeaderMap.get("x-content-type-options")).toBe("nosniff");
    expect(globalHeaderMap.get("referrer-policy")).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(globalHeaderMap.get("x-frame-options")).toBe("DENY");
    expect(globalHeaderMap.get("permissions-policy")).toContain("camera=()");

    const swRule = rules.find((r) => r.source === "/sw.js");
    expect(swRule).toBeDefined();
    const swHeaderMap = new Map(
      swRule!.headers.map((h) => [h.key.toLowerCase(), h.value])
    );
    expect(swHeaderMap.get("cache-control")).toBe(
      "no-cache, no-store, must-revalidate"
    );
    expect(swHeaderMap.get("content-type")).toBe(
      "application/javascript; charset=utf-8"
    );
  });

  it("public/sw.js validates notificationclick origins, shows Polish notifications, and never caches /api or HTML", async () => {
    const swPath = path.resolve(process.cwd(), "public/sw.js");
    const swCode = fs.readFileSync(swPath, "utf8");

    expect(swCode).not.toContain("caches.open");
    expect(swCode).not.toContain("cache.put");

    const listeners = new Map<string, (event: unknown) => void>();
    const skipWaiting = vi.fn().mockResolvedValue(undefined);
    const claim = vi.fn().mockResolvedValue(undefined);
    const showNotification = vi.fn().mockResolvedValue(undefined);
    const openWindow = vi.fn().mockResolvedValue(null);
    const matchAll = vi.fn().mockResolvedValue([]);

    const swSelf = {
      location: { origin: "https://forfit.example" },
      skipWaiting,
      clients: { claim, matchAll, openWindow },
      registration: { showNotification },
      addEventListener: (type: string, fn: (event: unknown) => void) => {
        listeners.set(type, fn);
      },
    };

    const ctx = vm.createContext({
      self: swSelf,
      URL,
    });
    vm.runInContext(swCode, ctx);

    // Must never register a fetch handler that could cache /api/** or HTML
    expect(listeners.has("fetch")).toBe(false);
    expect(listeners.has("install")).toBe(true);
    expect(listeners.has("activate")).toBe(true);
    expect(listeners.has("push")).toBe(true);
    expect(listeners.has("notificationclick")).toBe(true);

    // install & activate
    listeners.get("install")!({});
    expect(skipWaiting).toHaveBeenCalledTimes(1);

    const activatePromises: Promise<unknown>[] = [];
    listeners.get("activate")!({
      waitUntil: (p: Promise<unknown>) => activatePromises.push(p),
    });
    await Promise.all(activatePromises);
    expect(claim).toHaveBeenCalledTimes(1);

    // push sanitization (rejects evil cross-origin URL)
    const pushPromises: Promise<unknown>[] = [];
    listeners.get("push")!({
      data: {
        json: () => ({
          title: "ForFit test",
          body: "Czas na lekki ruch",
          url: "https://evil.attacker/phish",
        }),
      },
      waitUntil: (p: Promise<unknown>) => pushPromises.push(p),
    });
    await Promise.all(pushPromises);
    expect(showNotification).toHaveBeenCalledWith(
      "ForFit test",
      expect.objectContaining({
        body: "Czas na lekki ruch",
        data: { url: "https://forfit.example/" },
      })
    );

    // notificationclick same-origin allowed
    const clickSamePromises: Promise<unknown>[] = [];
    const closeMock = vi.fn();
    listeners.get("notificationclick")!({
      notification: { close: closeMock, data: { url: "/trening" } },
      waitUntil: (p: Promise<unknown>) => clickSamePromises.push(p),
    });
    await Promise.all(clickSamePromises);
    expect(closeMock).toHaveBeenCalledTimes(1);
    expect(openWindow).toHaveBeenCalledWith("https://forfit.example/trening");

    // notificationclick blocks cross-origin / protocol-relative / javascript: URLs
    for (const unsafeUrl of [
      "https://evil.example/steal",
      "//evil.example/steal",
      "javascript:alert(1)",
    ]) {
      openWindow.mockClear();
      const clickPromises: Promise<unknown>[] = [];
      listeners.get("notificationclick")!({
        notification: { close: vi.fn(), data: { url: unsafeUrl } },
        waitUntil: (p: Promise<unknown>) => clickPromises.push(p),
      });
      await Promise.all(clickPromises);
      expect(openWindow).toHaveBeenCalledWith("https://forfit.example/");
    }
  });
});
