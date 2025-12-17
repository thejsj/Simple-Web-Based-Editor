import fc from "fast-check"
import { countGraphemesClusters } from "./string"

describe("String Property Tests", () => {
  describe("countGraphemesClusters", () => {
    it("should always return 1 for a single grapheme", () => {
      fc.assert(
        fc.property(
          fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
          (text) => {
            expect(countGraphemesClusters(text)).toEqual(1)
          },
        ),
      )
    })
  })
})
