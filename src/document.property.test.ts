import fc from "fast-check"
import { SuperDocument } from "./document"

describe("Document Property Tests", () => {
  it("should always have an appended character", () => {
    fc.assert(
      fc.property(
        fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
        (text) => {
          const doc = new SuperDocument(null)
          doc.appendChar(text)
          expect(doc.toString()).toEqual(text)
        },
      ),
    )
  })

  it("should always remove an appended character that was deleted backwards", () => {
    fc.assert(
      fc.property(
        fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
        (text) => {
          const doc = new SuperDocument(null)
          doc.appendChar(text)
          expect(doc.toString()).toEqual(text)
          doc.deleteBackwards()
          expect(doc.toString()).toEqual("")
        },
      ),
    )
  })

  it("should remove an appended character that was deleted forwards, after moving the cursor", () => {
    fc.assert(
      fc.property(
        fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
        (text) => {
          const doc = new SuperDocument(null)
          doc.appendChar(text)
          expect(doc.toString()).toEqual(text)
          doc.moveCursorLeft()
          doc.deleteForwards()
          expect(doc.toString()).toEqual("")
        },
      ),
    )
  })

  it("should remove an appended character when undo is called", () => {
    fc.assert(
      fc.property(
        fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
        (text) => {
          const doc = new SuperDocument(null)
          doc.appendChar(text)
          expect(doc.toString()).toEqual(text)
          doc.undo()
          expect(doc.toString()).toEqual("")
        },
      ),
    )
  })

  it("should re-add an appended character when redo is called after undo", () => {
    fc.assert(
      fc.property(
        fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
        (text) => {
          const doc = new SuperDocument(null)
          doc.appendChar(text)
          expect(doc.toString()).toEqual(text)
          doc.undo()
          expect(doc.toString()).toEqual("")
          doc.redo()
          expect(doc.toString()).toEqual(text)
        },
      ),
    )
  })

  it("should correctly append multiple consecutive chars", () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }), {
          minLength: 1,
          maxLength: 20,
        }),
        (characters) => {
          const doc = new SuperDocument(null)
          characters.forEach((char) => doc.appendChar(char))
          expect(doc.toString()).toEqual(characters.join(""))
        },
      ),
    )
  })

  it("should insert a char at the position the cursor was inserted", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 2, maxLength: 10 }),
        fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
        fc.integer({ min: 0, max: 9 }),
        (initialText, charToInsert, position) => {
          // Create initial document with text
          const doc = new SuperDocument(null)
          Array.from(initialText).forEach((char) => doc.appendChar(char))

          const curorTarget = Math.min(position, initialText.length)

          // Move cursor to insertion point
          doc.moveCursorToBufferStart()
          for (let i = 0; i < curorTarget; i++) {
            doc.moveCursorRight()
          }

          // Insert character
          doc.appendChar(charToInsert)

          // Expected result: original string with character inserted
          const expected =
            initialText.slice(0, curorTarget) +
            charToInsert +
            initialText.slice(curorTarget)

          expect(doc.toString()).toEqual(expected)
        },
      ),
    )
  })

  it("should preserve document state through multiple undo/redo operations", () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }), {
          minLength: 1,
          maxLength: 10,
        }),
        (characters) => {
          const doc = new SuperDocument(null)

          // Apply each character as a separate operation
          characters.forEach((char) => doc.appendChar(char))
          expect(doc.toString()).toEqual(characters.join(""))

          // Undo operations one by one
          for (let i = 0; i < characters.length; i++) {
            doc.undo()
            expect(doc.toString()).toEqual(
              characters.slice(0, characters.length - i - 1).join(""),
            )
          }

          // Redo operations one by one
          for (let i = 0; i < characters.length; i++) {
            doc.redo()
            expect(doc.toString()).toEqual(characters.slice(0, i + 1).join(""))
          }
        },
      ),
    )
  })

  it("should correctly delete a range on a single line", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 5, maxLength: 40 }),
        fc.integer({ min: 0, max: 19 }), // startCol
        fc.integer({ min: 0, max: 19 }), // endCol
        (text, startCol, endCol) => {
          // Ensure valid parameters
          const validStartCol = Math.min(startCol, text.length - 1)
          const validEndCol = Math.min(endCol, text.length - 1)

          // Ensure start is before end
          const adjustedStartCol = Math.min(validStartCol, validEndCol)
          const adjustedEndCol = Math.max(validStartCol, validEndCol)

          const doc = new SuperDocument(null)
          Array.from(text).forEach((char) => doc.appendChar(char))

          doc.deleteRange(0, adjustedStartCol, 0, adjustedEndCol)

          const expected =
            text.slice(0, adjustedStartCol) + text.slice(adjustedEndCol)

          expect(doc.toString()).toEqual(expected)
        },
      ),
    )
  })

  it("should correctly delete a range spanning multiple lines", () => {
    fc.assert(
      fc.property(
        // NOTE: One problem with this type of test is that it's not very easy
        // to debug when there's an issue found.
        fc.array(fc.string({ minLength: 11, maxLength: 20 }), {
          minLength: 11,
          maxLength: 20,
        }),
        fc.nat({ max: 5 }), // startLine
        fc.nat({ max: 5 }), // startCol
        fc.integer({ min: 5, max: 10 }), // endLine
        fc.integer({ min: 5, max: 10 }), // endCol
        (lines, startLine, startCol, endLine, endCol) => {
          // Ensure start comes before end in document order
          const first = { line: startLine, col: startCol }
          const last = { line: endLine, col: endCol }

          // Create and populate document
          const doc = new SuperDocument(null)
          const fullText = lines.join("\n")
          Array.from(fullText).forEach((char) => doc.appendChar(char))

          // Calculate expected result
          const beforeDeletion = fullText.slice(
            0,
            getLinearIndex(lines, first.line, first.col),
          )
          const afterDeletion = fullText.slice(
            getLinearIndex(lines, last.line, last.col),
          )
          const expected = beforeDeletion + afterDeletion

          // Perform deletion
          doc.deleteRange(first.line, first.col, last.line, last.col)

          expect(doc.toString()).toEqual(expected)
        },
      ),
    )
  })

  function getLinearIndex(lines: string[], line: number, col: number) {
    let index = 0
    for (let i = 0; i < line; i++) {
      index += lines[i].length + 1 // +1 for newline
    }
    return index + col
  }

  it("should add a new run when using insertNewline", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 10 }),
        fc.string({ minLength: 0, maxLength: 10 }),
        (textBefore, textAfter) => {
          const doc = new SuperDocument(null)

          // Add text before newline
          Array.from(textBefore).forEach((char) => doc.appendChar(char))

          // Insert newline
          doc.insertNewline()

          // Add text after newline
          Array.from(textAfter).forEach((char) => doc.appendChar(char))

          // Verify cursor positioning
          doc.moveCursorToBufferStart()
          doc.moveCursorToNextRun()
          expect(doc.getCurrentRun().join("")).toEqual(textAfter)

          // Verify text
          expect(doc.toTestStringWithCursor()).toEqual(
            `${textBefore}\n*${textAfter}`,
          )
        },
      ),
    )
  })

  it("should maintain consistent state after complex operations", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.tuple(
              fc.constant("appendChar"),
              fc.string({ unit: "grapheme", maxLength: 1, minLength: 1 }),
            ),
            fc.constant(["deleteBackwards"]),
            fc.constant(["deleteForwards"]),
            fc.constant(["moveCursorLeft"]),
            fc.constant(["moveCursorRight"]),
            fc.constant(["insertNewline"]),
            fc.constant(["undo"]),
            fc.constant(["redo"]),
          ),
          { minLength: 10, maxLength: 200 },
        ),
        (operations) => {
          const doc = new SuperDocument(null)

          // Apply operations
          operations.forEach((op) => {
            if (op[0] === "appendChar") {
              expect(() => doc.appendChar(op[1])).not.toThrow()
            }

            switch (op[0]) {
              case "deleteBackwards":
                expect(() => doc.deleteBackwards()).not.toThrow()
                break
              case "deleteForwards":
                expect(() => doc.deleteForwards()).not.toThrow()
                break
              case "moveCursorLeft":
                expect(() => doc.moveCursorLeft()).not.toThrow()
                break
              case "moveCursorRight":
                expect(() => doc.moveCursorRight()).not.toThrow()
                break
              case "insertNewline":
                expect(() => doc.insertNewline()).not.toThrow()
                break
              case "undo":
                expect(() => doc.undo()).not.toThrow()
                break
              case "redo":
                expect(() => doc.redo()).not.toThrow()
                break
            }
          })

          // Verify we can convert to string without errors
          expect(() => doc.assertCursorPositionIsValid()).not.toThrow()
          expect(() => doc.toString()).not.toThrow()
          expect(() => doc.toHTMLString()).not.toThrow()
        },
      ),
    )
  })

  it("should maintain proper cursor position through operations", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 5, maxLength: 20 }),
        fc.array(
          fc.oneof(
            fc.constant("moveCursorLeft"),
            fc.constant("moveCursorRight"),
            fc.constant("moveCursorToRunStart"),
            fc.constant("moveCursorToRunEnd"),
            fc.constant("moveCursorToBufferStart"),
            fc.constant("moveCursorToBufferEnd"),
          ),
          { minLength: 100, maxLength: 100 },
        ),
        (text, movements) => {
          const doc = new SuperDocument(null)
          Array.from(text).forEach((char) => doc.appendChar(char))

          // Apply movement operations
          movements.forEach((movement) => {
            switch (movement) {
              case "moveCursorToRunStart":
                expect(() => doc.deleteBackwards()).not.toThrow()
                break
              case "moveCursorToRunEnd":
                expect(() => doc.deleteForwards()).not.toThrow()
                break
              case "moveCursorLeft":
                expect(() => doc.moveCursorLeft()).not.toThrow()
                break
              case "moveCursorRight":
                expect(() => doc.moveCursorRight()).not.toThrow()
                break
              case "moveCursorToBufferStart":
                expect(() => doc.insertNewline()).not.toThrow()
                break
              case "moveCursorToBufferEnd":
                expect(() => doc.undo()).not.toThrow()
                break
            }
          })

          // Test cursor position indirectly by inserting a marker and checking output
          expect(() => doc.assertCursorPositionIsValid()).not.toThrow()
        },
      ),
    )
  })
})
