import { assertArrIsNotEmpty } from "./assert"
import type { CursorPosition } from "./cursor"

export const CURSOR_HTML = '<span id="cursor"></span>'

export class DocumentBuffer {
  // Move to buffer
  html: string
  runs: string[][]
  segmenter: Intl.Segmenter

  constructor(currentRuns: string | null) {
    /**
     * When the editor starts, we are neither composing nor selecting.
     */
    this.html = ""

    if (typeof currentRuns === "string") {
      this.runs = (currentRuns || "").split("\n").map((run) => run.split(""))
    } else {
      this.runs = currentRuns || [[]]
    }

    this.segmenter = new Intl.Segmenter()
  }

  toString() {
    let str = ""
    for (let i = 0; i < this.runs.length; i++) {
      str += this.runs[i].join("")
      if (i !== this.runs.length - 1) {
        str += "\n"
      }
    }
    return str
  }

  toHTMLString(cursorPos: CursorPosition, compositionDraftBuffer: string[]) {
    this.renderHTML(cursorPos, compositionDraftBuffer)
    return this.html
  }

  toTestStringWithCursor(
    cursorPos: CursorPosition,
    compositionDraftBuffer: string[],
  ) {
    let str = ""
    for (let i = 0; i < this.runs.length; i++) {
      let runToRender = this.runs[i]

      // if (runToRender.includes("*")) {
      // throw new Error(
      // 'String has a literal "*" char in it. This is not supported since cursors are represented with this char',
      // );
      // }

      if (i === cursorPos.run) {
        runToRender = ([] as string[])
          .concat(runToRender)
          .concat(compositionDraftBuffer)
        runToRender.splice(cursorPos.col, 0, "*")
      }

      str += runToRender.join("")
      if (i !== this.runs.length - 1) {
        str += "\n"
      }
    }
    return str
  }

  // TODO: Remove from here. HTML should always be rendered.
  // NOTE: Don't love we have the cursor index here, but we'll fix that later
  renderHTML(cursorPos: CursorPosition, compositionDraftBuffer: string[]) {
    this.html = ""
    for (let i = 0; i < this.runs.length; i++) {
      let runToRender = this.runs[i]

      if (i === cursorPos.run) {
        runToRender = ([] as string[])
          .concat(runToRender)
          .concat(compositionDraftBuffer)
        runToRender.splice(cursorPos.col, 0, CURSOR_HTML)
      }
      // Render the current text and the composing buffer.
      this.html += '<div class="run">'
      this.html += runToRender.join("")
      this.html += "</div>"
    }
  }

  runSplice(
    runIndex: number,
    start: number,
    deleteCount: number,
    newText?: string,
  ) {
    let prevText: string[]
    if (newText) {
      const newTextAsChars: string[] = [...this.segmenter.segment(newText)].map(
        (x) => x.segment,
      )
      assertArrIsNotEmpty(newTextAsChars)
      prevText = this.runs[runIndex].splice(
        start,
        deleteCount,
        ...newTextAsChars,
      )
    } else {
      prevText = this.runs[runIndex].splice(start, deleteCount)
    }
    return prevText
  }

  splice(start: number, deleteCount: number, newText?: string[]) {
    let prevText: string[][]
    // .splice differentiates between not passing a value at all and `undefined`.
    // For `undefined`, it will actually insert a value into the array with a
    // value of `undefined`, which we never want.
    if (newText) {
      prevText = this.runs.splice(start, deleteCount, newText)
    } else {
      prevText = this.runs.splice(start, deleteCount)
    }
    return prevText
  }
}
