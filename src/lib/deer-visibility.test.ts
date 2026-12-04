import { describe, expect, it } from "vitest";
import { tampilkanRusa } from "./deer-visibility";
describe("Nempo deer boundaries", () => {
  it("keeps deer in the main Nempo website", () => {
    expect(tampilkanRusa("/")).toBe(true);
    expect(tampilkanRusa("/portofolio")).toBe(true);
  });
  it("hides deer in the program list and all program pages", () => {
    expect(tampilkanRusa("/program")).toBe(false);
    expect(tampilkanRusa("/program/pasar-seni-garut")).toBe(false);
    expect(tampilkanRusa("/pasar-seni-garut-2026")).toBe(false);
  });
  it("hides deer throughout Raksa", () => {
    expect(tampilkanRusa("/raksa-bumi")).toBe(false);
    expect(tampilkanRusa("/raksa-bumi/jual-sampah")).toBe(false);
    expect(tampilkanRusa("/raksa-bumi/raksa-cai")).toBe(false);
  });
  it("hides deer throughout Garut Beans", () => {
    expect(tampilkanRusa("/garut-beans")).toBe(false);
    expect(tampilkanRusa("/garut-beans/menu?jenis=kopi")).toBe(false);
  });
  it("hides deer throughout GGS", () => {
    expect(tampilkanRusa("/ggs-hair-studio")).toBe(false);
    expect(tampilkanRusa("/ggs-hair-studio/booking#layanan")).toBe(false);
  });
});