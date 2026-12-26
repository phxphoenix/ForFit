import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { exercises, users } from "@/db/schema";
import { seedSystemCatalog, SYSTEM_EXERCISES } from "@/db/seed";
import { NotFoundError } from "@/lib/api";
import {
  ExerciseFiltersSchema,
  isSafeVideoUrl,
} from "@/features/exercises/contracts";
import {
  findSwapAlternatives,
  listExercises,
} from "@/features/exercises/server/exercises-service";

describe("Exercise contracts, safety & domain service (S3)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  });

  afterAll(async () => {
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(exercises);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  describe("isSafeVideoUrl", () => {
    it("accepts strictly http:// and https:// URLs", () => {
      expect(isSafeVideoUrl("https://cdn.forfit.pl/videos/squat.mp4")).toBe(true);
      expect(isSafeVideoUrl("http://media.example.org/press.webm")).toBe(true);
      expect(isSafeVideoUrl("  https://example.com/clip.mp4  ")).toBe(true);
    });

    it("rejects javascript:, data:, vbscript:, relative paths, and empty values", () => {
      expect(isSafeVideoUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeVideoUrl("JAVASCRIPT:alert(document.cookie)")).toBe(false);
      expect(isSafeVideoUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
      expect(isSafeVideoUrl("vbscript:msgbox(1)")).toBe(false);
      expect(isSafeVideoUrl("/local/video.mp4")).toBe(false);
      expect(isSafeVideoUrl("")).toBe(false);
      expect(isSafeVideoUrl(null)).toBe(false);
      expect(isSafeVideoUrl(undefined)).toBe(false);
    });
  });

  describe("ExerciseFiltersSchema", () => {
    it("accepts valid muscle, equipment, and Polish query string", () => {
      const parsed = ExerciseFiltersSchema.safeParse({
        primaryMuscle: "CHEST",
        equipment: "MACHINE",
        q: "wyciskanie",
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects unknown muscle or equipment enum values", () => {
      expect(
        ExerciseFiltersSchema.safeParse({ primaryMuscle: "INVALID" }).success
      ).toBe(false);
      expect(
        ExerciseFiltersSchema.safeParse({ equipment: "LASER" }).success
      ).toBe(false);
    });
  });

  describe("listExercises", () => {
    it("lists all seeded system Polish exercises (>= 36)", async () => {
      const result = await listExercises(handle.db, {});
      expect(result.length).toBeGreaterThanOrEqual(36);
      expect(result.length).toBe(SYSTEM_EXERCISES.length);
    });

    it("filters accurately by primaryMuscle, equipment, and case-insensitive Polish text", async () => {
      const chestFree = await listExercises(handle.db, {
        primaryMuscle: "CHEST",
        equipment: "FREE_WEIGHT",
      });
      expect(chestFree.length).toBeGreaterThanOrEqual(2);
      expect(
        chestFree.every(
          (e) => e.primaryMuscle === "CHEST" && e.equipment === "FREE_WEIGHT"
        )
      ).toBe(true);

      // Polish diacritics case-insensitive matching ("ściąganie" -> "Ściąganie...")
      const polishSearch = await listExercises(handle.db, {
        q: "ściąganie",
      });
      expect(polishSearch.length).toBeGreaterThanOrEqual(3);
      expect(
        polishSearch.some((e) => e.namePl.includes("Ściąganie"))
      ).toBe(true);

      const upperSearch = await listExercises(handle.db, {
        q: "WŁASNYM", // no match check + uppercase Polish diacritics
      });
      expect(upperSearch).toEqual([]);

      const kettleOrBridge = await listExercises(handle.db, {
        q: "MOSTEK",
      });
      expect(kettleOrBridge.some((e) => e.slug === "mostek-biodrowy")).toBe(true);
    });

    it("isolates custom user exercises per userId and strips unsafe videoUrl from DTOs", async () => {
      const now = new Date().toISOString();
      await handle.db.insert(users).values([
        {
          id: "user-a",
          email: "a@forfit.pl",
          passwordHash: "scrypt$00$00",
          displayName: "User A",
          isDemo: false,
          createdAt: now,
        },
        {
          id: "user-b",
          email: "b@forfit.pl",
          passwordHash: "scrypt$00$00",
          displayName: "User B",
          isDemo: false,
          createdAt: now,
        },
      ]);

      await handle.db.insert(exercises).values([
        {
          id: "custom-a",
          slug: "custom-a",
          namePl: "Własne ćwiczenie A",
          movementPattern: "CORE",
          primaryMuscle: "CORE",
          equipment: "BODYWEIGHT",
          setType: "BODYWEIGHT",
          cuesPl: ["Spokojny oddech"],
          svgPoseKey: "plank",
          videoUrl: "javascript:alert(1)",
          isSystem: false,
          userId: "user-a",
        },
        {
          id: "custom-b",
          slug: "custom-b",
          namePl: "Własne ćwiczenie B",
          movementPattern: "CORE",
          primaryMuscle: "CORE",
          equipment: "BODYWEIGHT",
          setType: "BODYWEIGHT",
          cuesPl: ["Spokojny oddech"],
          svgPoseKey: "plank",
          videoUrl: "https://cdn.forfit.pl/safe.mp4",
          isSystem: false,
          userId: "user-b",
        },
      ]);

      const forA = await listExercises(handle.db, { q: "Własne" }, "user-a");
      expect(forA).toHaveLength(1);
      expect(forA[0]?.id).toBe("custom-a");
      expect(forA[0]?.videoUrl).toBeNull();

      const forB = await listExercises(handle.db, { q: "Własne" }, "user-b");
      expect(forB).toHaveLength(1);
      expect(forB[0]?.id).toBe("custom-b");
      expect(forB[0]?.videoUrl).toBe("https://cdn.forfit.pl/safe.mp4");
    });
  });

  describe("findSwapAlternatives", () => {
    it("matches exact movementPattern and primaryMuscle with strictly different equipment", async () => {
      const result = await findSwapAlternatives(
        handle.db,
        "ex-wyciskanie-maszyna-siedzac"
      );

      expect(result.sourceExercise.id).toBe("ex-wyciskanie-maszyna-siedzac");
      expect(result.alternatives.length).toBeGreaterThanOrEqual(3);

      for (const alt of result.alternatives) {
        expect(alt.movementPattern).toBe("HORIZONTAL_PUSH");
        expect(alt.primaryMuscle).toBe("CHEST");
        expect(alt.equipment).not.toBe("MACHINE");
      }

      const slugs = result.alternatives.map((a) => a.slug);
      expect(slugs).toContain("wyciskanie-hantli-lawka");
      expect(slugs).toContain("pompki-klasyczne");
      expect(slugs).not.toContain("rozpietki-maszyna-butterfly");
    });

    it("throws NotFoundError when exerciseId does not exist or belongs to another user", async () => {
      await expect(
        findSwapAlternatives(handle.db, "nie-istnieje")
      ).rejects.toThrow(NotFoundError);

      await handle.db.insert(users).values({
        id: "user-owner",
        email: "owner@forfit.pl",
        passwordHash: "scrypt$00$00",
        displayName: "Owner",
        isDemo: false,
        createdAt: new Date().toISOString(),
      });

      await handle.db.insert(exercises).values({
        id: "private-ex",
        slug: "private-ex",
        namePl: "Prywatne ćwiczenie",
        movementPattern: "CORE",
        primaryMuscle: "CORE",
        equipment: "BODYWEIGHT",
        setType: "BODYWEIGHT",
        cuesPl: ["Wskazówka"],
        svgPoseKey: "plank",
        videoUrl: null,
        isSystem: false,
        userId: "user-owner",
      });

      await expect(
        findSwapAlternatives(handle.db, "private-ex", "other-user")
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe("bilingual localization (pl/en) & custom exercise preservation", () => {
    it("localizes seeded system exercises, searches & sorts in English, and preserves custom user exercises verbatim", async () => {
      const now = new Date().toISOString();
      await handle.db.insert(users).values({
        id: "user-en",
        email: "en@forfit.pl",
        passwordHash: "scrypt$00$00",
        displayName: "Alex",
        isDemo: false,
        createdAt: now,
      });

      await handle.db.insert(exercises).values({
        id: "custom-en-user",
        slug: "custom-en-user",
        namePl: "Moje własne ćwiczenie",
        movementPattern: "CORE",
        primaryMuscle: "CORE",
        equipment: "BODYWEIGHT",
        setType: "BODYWEIGHT",
        cuesPl: ["Oddychaj spokojnie."],
        svgPoseKey: "plank",
        videoUrl: null,
        isSystem: false,
        userId: "user-en",
      });

      const allEn = await listExercises(handle.db, {}, "user-en", "en");
      expect(allEn.length).toBe(SYSTEM_EXERCISES.length + 1);

      // System exercise localized to English
      const chestPressEn = allEn.find(
        (e) => e.slug === "wyciskanie-maszyna-siedzac"
      );
      expect(chestPressEn?.namePl).toBe("Seated Chest Press Machine");
      expect(chestPressEn?.cuesPl[0]).toContain("shoulder blades");

      // Custom user exercise kept strictly verbatim
      const custom = allEn.find((e) => e.id === "custom-en-user");
      expect(custom?.namePl).toBe("Moje własne ćwiczenie");
      expect(custom?.cuesPl).toEqual(["Oddychaj spokojnie."]);

      // Search matches English localized name
      const searchEn = await listExercises(
        handle.db,
        { q: "seated chest" },
        "user-en",
        "en"
      );
      expect(searchEn.some((e) => e.slug === "wyciskanie-maszyna-siedzac")).toBe(
        true
      );

      // Sorted using English collation
      const sortedNames = allEn.map((e) => e.namePl);
      const expectedSorted = [...sortedNames].sort((a, b) =>
        a.localeCompare(b, "en-GB")
      );
      expect(sortedNames).toEqual(expectedSorted);

      // Quick swap alternatives localized to English
      const swapEn = await findSwapAlternatives(
        handle.db,
        "ex-wyciskanie-maszyna-siedzac",
        "user-en",
        "en"
      );
      expect(swapEn.sourceExercise.namePl).toBe("Seated Chest Press Machine");
      expect(
        swapEn.alternatives.some((a) => a.namePl === "Flat Dumbbell Bench Press")
      ).toBe(true);
    });

    it("throws localized NotFoundError message in English when locale is en", async () => {
      await expect(
        findSwapAlternatives(handle.db, "nie-istnieje", undefined, "en")
      ).rejects.toThrow("The selected exercise was not found.");
    });
  });
});
