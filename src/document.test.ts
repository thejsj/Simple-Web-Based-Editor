import { CURSOR_HTML, SuperDocument } from "./document"

describe("Document", () => {
  describe("appendChar", () => {
    it("Adds simple characthers", () => {
      const doc = new SuperDocument(null)
      expect(doc.toString()).toBe("")
      doc.appendChar("H")
      expect(doc.toString()).toBe("H")
      doc.appendChar("e")
      expect(doc.toString()).toBe("He")
      doc.appendChar("l")
      doc.appendChar("l")
      doc.appendChar("o")
      expect(doc.toString()).toBe("Hello")
    })

    it("Adds simple characthers at the beginning", () => {
      const doc = new SuperDocument(null)
      expect(doc.toString()).toBe("")
      doc.appendChar("H")
      doc.moveCursorToRunStart()
      doc.appendChar("e")
      expect(doc.toString()).toBe("eH")
      doc.moveCursorToRunStart()
      doc.appendChar("e")
      expect(doc.toString()).toBe("eeH")
      doc.moveCursorToRunStart()
      doc.appendChar("l")
      expect(doc.toString()).toBe("leeH")
    })

    it("Adds non-ascii chars", () => {
      const doc = new SuperDocument(null)
      expect(doc.toString()).toBe("")
      doc.appendChar("𐀀")
      expect(doc.toString()).toBe("𐀀")
    })

    it("html rendering", () => {
      const doc = new SuperDocument(null)
      expect(doc.toString()).toBe("")
      doc.appendChar("H")
      expect(doc.toHTMLString()).toBe(
        `<div class="run">H<span id=\"cursor\"></span></div>`,
      )
      doc.moveCursorToRunStart()
      expect(doc.toHTMLString()).toBe(
        `<div class="run"><span id=\"cursor\"></span>H</div>`,
      )
      doc.appendChar("e")
      expect(doc.toString()).toBe("eH")
      doc.moveCursorToRunStart()
      doc.appendChar("e")
      expect(doc.toString()).toBe("eeH")
      doc.moveCursorToRunStart()
      doc.appendChar("l")
      expect(doc.toString()).toBe("leeH")
      expect(doc.toHTMLString()).toBe(
        `<div class="run">l<span id=\"cursor\"></span>eeH</div>`,
      )
    })
  })

  describe("handleEnter", () => {
    it("simple", () => {
      const doc = new SuperDocument(null)
      expect(doc.toString()).toBe("")
      doc.appendChar("H")
      doc.appendChar("e")
      doc.appendChar(".")
      expect(doc.toString()).toBe("He.")
      doc.insertNewline()
      expect(doc.toString()).toBe("He.\n")
      doc.appendChar("H")
      doc.appendChar("e")
      doc.appendChar(".")
      expect(doc.toString()).toBe("He.\nHe.")
      doc.renderHTML()
      expect(doc.buffer.html).toBe(
        `<div class="run">He.</div><div class="run">He.<span id=\"cursor\"></span></div>`,
      )
    })
  })

  describe("deleteBackwards", () => {
    it("should delete char", () => {
      const doc = new SuperDocument("Hello")
      doc.moveCursorToRunEnd()
      expect(doc.toString()).toBe("Hello")
      doc.deleteBackwards()
      expect(doc.toString()).toBe("Hell")
      doc.deleteBackwards()
      expect(doc.toString()).toBe("Hel")
      doc.deleteBackwards()
      expect(doc.toString()).toBe("He")
      doc.deleteBackwards()
      expect(doc.toString()).toBe("H")
      doc.deleteBackwards()
      expect(doc.toString()).toBe("")
      doc.deleteBackwards()
      expect(doc.toString()).toBe("")
    })

    it("should do nothing if at 0,0", () => {
      const doc = new SuperDocument("Hello\nHello\nHello")
      expect(doc.toString()).toBe("Hello\nHello\nHello")
      doc.moveCursorToRunStart()
      doc.deleteBackwards()
      doc.deleteBackwards()
      expect(doc.toString()).toBe("Hello\nHello\nHello")
    })

    it("should delete across runs", () => {
      const doc = new SuperDocument("Hello\nHello\nHello")
      expect(doc.toString()).toBe("Hello\nHello\nHello")
      doc.moveCursorDown()
      doc.moveCursorDown()

      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello</div><div class="run">Hello</div><div class="run">${CURSOR_HTML}Hello</div>`,
      )
      doc.moveCursorRight()

      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello</div><div class="run">Hello</div><div class="run">H${CURSOR_HTML}ello</div>`,
      )

      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello</div><div class="run">Hello</div><div class="run">${CURSOR_HTML}ello</div>`,
      )

      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello</div><div class="run">Hello${CURSOR_HTML}ello</div>`,
      )
      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello</div><div class="run">Hell${CURSOR_HTML}ello</div>`,
      )

      doc.deleteBackwards()
      doc.deleteBackwards()
      doc.deleteBackwards()
      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello</div><div class="run">${CURSOR_HTML}ello</div>`,
      )

      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello${CURSOR_HTML}ello</div>`,
      )
      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hell${CURSOR_HTML}ello</div>`,
      )

      doc.deleteBackwards()
      doc.deleteBackwards()
      doc.deleteBackwards()
      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}ello</div>`,
      )

      doc.deleteBackwards()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}ello</div>`,
      )
    })

    it("should delete backwards even when the buffer is empty", () => {
      const doc = new SuperDocument(null)
      doc.deleteBackwards()
      expect(doc.toTestStringWithCursor()).toBe("*")
    })
  })

  describe("deleteForwards", () => {
    it("should delete char forward", () => {
      const doc = new SuperDocument("Hello")
      expect(doc.toString()).toBe("Hello")
      doc.deleteForwards()
      expect(doc.toString()).toBe("ello")
      doc.deleteForwards()
      expect(doc.toString()).toBe("llo")
      doc.deleteForwards()
      expect(doc.toString()).toBe("lo")
      doc.deleteForwards()
      expect(doc.toString()).toBe("o")
      doc.deleteForwards()
      expect(doc.toString()).toBe("")
      doc.deleteForwards()
      expect(doc.toString()).toBe("")
    })

    it("should do nothing if at last run and col", () => {
      const doc = new SuperDocument("Hello\nHello\nHello")
      expect(doc.toString()).toBe("Hello\nHello\nHello")
      doc.moveCursorDown()
      doc.moveCursorDown()
      doc.moveCursorToRunEnd()
      doc.moveCursorToRunEnd()
      doc.deleteForwards()
      doc.deleteForwards()
      expect(doc.toString()).toBe("Hello\nHello\nHello")
    })

    it("should delete across runs", () => {
      const doc = new SuperDocument("Hello\nHello\nHello")
      expect(doc.toString()).toBe("Hello\nHello\nHello")
      expect(doc.toTestStringWithCursor()).toBe("*Hello\nHello\nHello")

      doc.moveCursorRight()
      expect(doc.toTestStringWithCursor()).toBe("H*ello\nHello\nHello")
      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*llo\nHello\nHello")

      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*lo\nHello\nHello")
      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*o\nHello\nHello")

      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*\nHello\nHello")
      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*Hello\nHello")
      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*ello\nHello")

      doc.deleteForwards()
      doc.deleteForwards()
      doc.deleteForwards()
      doc.deleteForwards()
      expect(doc.toTestStringWithCursor()).toBe("H*\nHello")
    })
  })

  describe("Moving left and right", () => {
    it("Move to the left", () => {
      const doc = new SuperDocument("Hello")
      expect(doc.toString()).toBe("Hello")
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}Hello</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">H${CURSOR_HTML}ello</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">He${CURSOR_HTML}llo</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hel${CURSOR_HTML}lo</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hell${CURSOR_HTML}o</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello${CURSOR_HTML}</div>`,
      )
      doc.moveCursorRight()
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello${CURSOR_HTML}</div>`,
      )
    })

    it("Move to the right", () => {
      const doc = new SuperDocument("Hello")
      expect(doc.toString()).toBe("Hello")
      doc.moveCursorToRunEnd()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hello${CURSOR_HTML}</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hell${CURSOR_HTML}o</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">Hel${CURSOR_HTML}lo</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">He${CURSOR_HTML}llo</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">H${CURSOR_HTML}ello</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}Hello</div>`,
      )
      doc.moveCursorLeft()
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}Hello</div>`,
      )
    })

    it("Move to the right with new runs", () => {
      const doc = new SuperDocument("1\n2\n3")
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}1</div><div class="run">2</div><div class="run">3</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1${CURSOR_HTML}</div><div class="run">2</div><div class="run">3</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">${CURSOR_HTML}2</div><div class="run">3</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2${CURSOR_HTML}</div><div class="run">3</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2</div><div class="run">${CURSOR_HTML}3</div>`,
      )
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2</div><div class="run">3${CURSOR_HTML}</div>`,
      )
      doc.moveCursorRight()
      doc.moveCursorRight()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2</div><div class="run">3${CURSOR_HTML}</div>`,
      )
    })

    it("Move to the left with new runs", () => {
      const doc = new SuperDocument("")
      doc.appendChar("1")
      doc.insertNewline()
      doc.appendChar("2")
      doc.insertNewline()
      doc.appendChar("3")

      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2</div><div class="run">3${CURSOR_HTML}</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2</div><div class="run">${CURSOR_HTML}3</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">2${CURSOR_HTML}</div><div class="run">3</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1</div><div class="run">${CURSOR_HTML}2</div><div class="run">3</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">1${CURSOR_HTML}</div><div class="run">2</div><div class="run">3</div>`,
      )
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}1</div><div class="run">2</div><div class="run">3</div>`,
      )
      doc.moveCursorLeft()
      doc.moveCursorLeft()
      expect(doc.toHTMLString()).toBe(
        `<div class="run">${CURSOR_HTML}1</div><div class="run">2</div><div class="run">3</div>`,
      )
    })
  })

  describe("deleteRange", () => {
    it("should delete a simple char", () => {
      let doc = new SuperDocument("1234567890")
      doc.deleteRange(0, 0, 0, 1)
      expect(doc.toString()).toBe("234567890")

      doc = new SuperDocument("1234567890")
      doc.deleteRange(0, 0, 0, 2)
      expect(doc.toString()).toBe("34567890")

      doc = new SuperDocument("1234567890")
      doc.deleteRange(0, 9, 0, 10)
      expect(doc.toString()).toBe("123456789")

      doc = new SuperDocument("1234567890")
      doc.deleteRange(0, 8, 0, 10)
      expect(doc.toString()).toBe("12345678")
    })

    it("should throw an error with range errors", () => {
      const doc = new SuperDocument("1234567890")
      expect(() => {
        doc.deleteRange(0, 0, 0, 11)
      }).toThrowError(Error)

      expect(() => {
        doc.deleteRange(0, 0, 0, 12)
      }).toThrowError(Error)

      expect(() => {
        doc.deleteRange(0, 0, 1, 0)
      }).toThrowError(Error)
    })

    it("should delete selections across runs 11", () => {
      const doc = new SuperDocument("1234567890\n1234567890\n1234567890")
      doc.deleteRange(0, 5, 2, 5)
      expect(doc.toString()).toBe("1234567890")
    })

    it("should delete selections across runs (part 2)", () => {
      const doc = new SuperDocument("123\n456\n789")
      doc.deleteRange(1, 0, 1, 3)
      expect(doc.toString()).toBe("123\n789")
    })

    it("should correctly delete a range on a single line", () => {
      const doc = new SuperDocument(null)
      const text = " "
      Array.from(text).forEach((char) => doc.appendChar(char))

      doc.deleteRange(0, 0, 0, 0)

      const expected = text.slice(0, 0) + text.slice(0)

      expect(doc.toString()).toEqual(expected)
    })

    it("should correctly delete a range spanning multiple lines", () => {
      const lines = ["a2345678a", "b2345678b", "c2345678c", "d2345678d"]

      // Ensure start comes before end in document order
      const first = { line: 0, col: 0 }
      const last = { line: 2, col: 5 }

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
    })

    it("should correctly delete a range spanning multiple lines #2", () => {
      const lines = ["1234567890", "1234567890", "1234567890"]

      // Ensure start comes before end in document order
      const first = { line: 1, col: 0 }
      const last = { line: 2, col: 5 }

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
    })

    function getLinearIndex(lines: string[], line: number, col: number) {
      let index = 0
      for (let i = 0; i < line; i++) {
        index += lines[i].length + 1 // +1 for newline
      }
      return index + col
    }
  })

  describe("undo", () => {
    it("undo simple characthers", () => {
      const doc = new SuperDocument(null)
      expect(doc.toTestStringWithCursor()).toBe("*")
      doc.appendChar("H")
      doc.appendChar("e")
      doc.appendChar("l")
      doc.appendChar("l")
      doc.appendChar("o")
      expect(doc.toTestStringWithCursor()).toBe("Hello*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hell*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hel*")
      doc.appendChar("l")
      expect(doc.toTestStringWithCursor()).toBe("Hell*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hel*")
    })

    it("undo line breaks", () => {
      const doc = new SuperDocument(null)
      expect(doc.toTestStringWithCursor()).toBe("*")
      doc.appendChar("H")
      doc.appendChar("e")
      doc.appendChar("l")
      doc.appendChar("l")
      doc.appendChar("o")
      doc.insertNewline()
      doc.appendChar("o")
      expect(doc.toTestStringWithCursor()).toBe("Hello\no*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hello\n*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hello*")
    })

    it("should undo linebreak deletions correctly", () => {
      const doc = new SuperDocument(null)
      expect(doc.toTestStringWithCursor()).toBe("*")
      doc.insertNewline()
      expect(doc.toTestStringWithCursor()).toBe("\n*")
      doc.deleteBackwards()
      expect(doc.toTestStringWithCursor()).toBe("*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("\n*")
    })
  })

  describe("redo", () => {
    it("redo simple characthers", () => {
      const doc = new SuperDocument(null)
      doc.appendChar("H")
      doc.appendChar("e")
      doc.appendChar("l")
      doc.appendChar("l")
      doc.appendChar("o")
      expect(doc.cursorPos.col).toBe(5)
      expect(doc.toTestStringWithCursor()).toBe("Hello*")
      doc.undo()
      expect(doc.cursorPos.col).toBe(4)
      expect(doc.toTestStringWithCursor()).toBe("Hell*")
      doc.redo()
      expect(doc.toString()).toBe("Hello")
      expect(doc.cursorPos.col).toBe(5)
      expect(doc.toTestStringWithCursor()).toBe("Hello*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hell*")
      doc.redo()
      expect(doc.toTestStringWithCursor()).toBe("Hello*")
    })

    it("redo line breaks", () => {
      const doc = new SuperDocument(null)
      expect(doc.toTestStringWithCursor()).toBe("*")
      doc.appendChar("H")
      doc.appendChar("e")
      doc.appendChar("l")
      doc.appendChar("l")
      doc.appendChar("o")
      doc.appendChar("\n")
      doc.appendChar("o")
      expect(doc.toTestStringWithCursor()).toBe("Hello\no*")
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hello\n*")
      doc.redo()
      expect(doc.toTestStringWithCursor()).toBe("Hello\no*")
      doc.undo()
      doc.undo()
      doc.undo()
      expect(doc.toTestStringWithCursor()).toBe("Hell*")
      doc.redo()
      expect(doc.toTestStringWithCursor()).toBe("Hello*")
      doc.redo()
      expect(doc.toTestStringWithCursor()).toBe("Hello\n*")
      doc.redo()
      expect(doc.toTestStringWithCursor()).toBe("Hello\no*")
    })

    it("should maintain the correct cursor position throughout undos and redos", () => {
      const doc = new SuperDocument(null)
      doc.insertNewline()
      expect(doc.cursorPos.run).toBe(1)
      doc.undo()
      expect(doc.cursorPos.run).toBe(0)
      doc.redo()
      expect(doc.cursorPos.run).toBe(1)
      doc.undo()
      expect(doc.cursorPos.run).toBe(0)
      doc.moveCursorRight()
    })

    it("should correctly split up grapheme than take up more than 1 UTF8 byte", () => {
      const doc = new SuperDocument(null)
      doc.appendChar("𐀀")
      doc.appendChar(" ")
      doc.undo()
      doc.undo()
      expect(doc.toString()).toEqual("")
      doc.redo()
      expect(doc.toString()).toEqual("𐀀")
      doc.redo()
      expect(doc.toString()).toEqual("𐀀 ")
    })
  })
})
