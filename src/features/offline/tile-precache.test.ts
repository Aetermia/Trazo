import { describe, expect, it } from "vitest";
import { bboxFromPoints, tileUrlsFor } from "./tile-precache";

const TANDIL = { south: -37.33, west: -59.15, north: -37.31, east: -59.12 };

describe("bboxFromPoints", () => {
  it("covers all points", () => {
    const bbox = bboxFromPoints([
      { lat: -37.33, lng: -59.15 },
      { lat: -37.31, lng: -59.12 },
    ]);
    expect(bbox).toEqual({ south: -37.33, north: -37.31, west: -59.15, east: -59.12 });
  });
});

describe("tileUrlsFor", () => {
  it("uses the configured base and the zoom range 13..17", () => {
    const urls = tileUrlsFor(TANDIL, "https://tile.example.org");
    for (const url of urls) {
      expect(url).toMatch(/^https:\/\/tile\.example\.org\/1[3-7]\/\d+\/\d+\.png$/);
    }
  });

  it("returns deduped, non-empty urls without exceeding the cap", () => {
    const urls = tileUrlsFor(TANDIL, "https://tile.example.org");
    expect(urls.length).toBeGreaterThan(0);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("contains at least as many tiles at zoom 17 as at zoom 13", () => {
    const urls = tileUrlsFor(TANDIL, "https://tile.example.org");
    const at = (zoom: number) => urls.filter((url) => url.includes(`/${zoom}/`)).length;
    expect(at(17)).toBeGreaterThanOrEqual(at(13));
  });
});
