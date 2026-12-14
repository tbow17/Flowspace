import { expect, it } from "vitest";
import { claudeDraft } from "./claude";

it("keeps diagram data inside a single prompt parameter", () => {
  const text = "🧭 A+B? #x &folder=/tmp\n%20";
  const url = new URL(claudeDraft("Code", text)!);
  expect([...url.searchParams]).toEqual([["q", text]]);
  expect(url.hash).toBe("");
});
it("never sends a partial prompt", () => {
  expect(claudeDraft("Chat", "a".repeat(12000))).toBeTruthy();
  expect(claudeDraft("Chat", "a".repeat(12001))).toBeNull();
});
