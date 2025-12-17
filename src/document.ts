import {
  assert,
  assertArrIsNotEmpty,
  assertArrOf1GrapehemeStrs,
  assertArrOfArrOf1GrapehemeStrs,
  assertStrHasExactly1Graphemes,
  assertTruthy,
} from "./assert"
import { DocumentBuffer } from "./buffer"
import { CursorPosition } from "./cursor"
import { Logger } from "./logger"
import { splitIntoGraphemes } from "./string"
import { UndoRedoStack } from "./undoRedoStack"

export const CURSOR_HTML = '<span id="cursor"></span>'

export class SuperDocument {
  composing: boolean
  isSelecting: boolean
  undoRedoStack: UndoRedoStack
  cursorPos: CursorPosition
  buffer: DocumentBuffer
  compositionDraftBuffer: string[]

  constructor(currentRuns: string | null) {
    this.buffer = new DocumentBuffer(currentRuns)
    this.composing = false
    this.isSelecting = false
    this.undoRedoStack = new UndoRedoStack()
    this.cursorPos = CursorPosition.init()
    this.compositionDraftBuffer = []
  }

  toString() {
    return this.buffer.toString()
  }

  toHTMLString() {
    return this.buffer.toHTMLString(this.cursorPos, this.compositionDraftBuffer)
  }

  toTestStringWithCursor() {
    return this.buffer.toTestStringWithCursor(
      this.cursorPos,
      this.compositionDraftBuffer,
    )
  }

  // TODO: Remove from here. HTML should always be rendered.
  renderHTML() {
    this.buffer.renderHTML(this.cursorPos, this.compositionDraftBuffer)
  }

  appendChar(text: string) {
    assertStrHasExactly1Graphemes(text)
    if (text === "\n") {
      this.insertNewline()
      return
    }

    this.asCommit(() => {
      this.runSplice(this.cursorPos.run, this.cursorPos.col, 0, text)
    })
    this.cursorPos.col += 1
  }

  private asCommit(callback: () => void) {
    this.beginCommit(this.cursorPos)
    callback()
    this.endCommit()
  }

  private beginCommit(cursorPos: CursorPosition) {
    this.undoRedoStack.beginCommit(cursorPos)
  }

  private endCommit() {
    this.undoRedoStack.endCommit()
  }

  private runSplice(
    runIndex: number,
    start: number,
    deleteCount: number,
    newText?: string,
  ) {
    const prevText = this.buffer.runSplice(
      runIndex,
      start,
      deleteCount,
      newText,
    )
    this.undoRedoStack.executeInCommit({
      type: "single_run",
      runIndex,
      start,
      deleteCount,
      prevText,
      newText: (newText && splitIntoGraphemes(newText)) || null,
    })
    return prevText
  }

  private splice(start: number, deleteCount: number, newText?: string[]) {
    const prevText = this.buffer.splice(start, deleteCount, newText)
    this.undoRedoStack.executeInCommit({
      type: "multi_run",
      start,
      deleteCount,
      prevText,
      newText: newText ? [newText] : [],
    })
    return prevText
  }

  undo() {
    const commit = this.undoRedoStack.popUndoCommit(this.cursorPos)
    if (!commit || commit.actions.length === 0) {
      Logger.warn("No actions in the undo stack")
      return
    }
    assertArrIsNotEmpty(commit.actions)
    for (const action of commit.actions) {
      if (action.type === "multi_run") {
        if (action.prevText.length > 0) {
          const replacement = action.prevText
          assertArrOfArrOf1GrapehemeStrs(replacement)
          this.buffer.runs.splice(
            action.start,
            action.newText?.length || 0,
            ...replacement,
          )
        } else {
          this.buffer.runs.splice(action.start, action.newText?.length || 0)
        }
      } else {
        const replacement = action.prevText
        assertArrOf1GrapehemeStrs(replacement)
        this.buffer.runs[action.runIndex].splice(
          action.start,
          action.newText?.length || 0,
          ...action.prevText,
        )
      }
    }

    this.cursorPos = commit.cursorPos.clone()
  }

  redo() {
    const commit = this.undoRedoStack.popRedoCommit(this.cursorPos)
    if (!commit || commit.actions.length === 0) {
      Logger.warn("No actions in the redo stack")
      return
    }
    assertArrIsNotEmpty(commit.actions)
    for (const action of commit.actions.reverse()) {
      if (action.type === "multi_run") {
        if (action.newText) {
          const replacement = action.newText
          assertArrOfArrOf1GrapehemeStrs(replacement)
          this.buffer.runs.splice(
            action.start,
            action.prevText?.length || 0,
            ...replacement,
          )
        } else {
          this.buffer.runs.splice(action.start, action.prevText?.length || 0)
        }
      } else {
        const replacement = action.newText
        if (replacement) {
          assertArrOf1GrapehemeStrs(replacement)
          this.buffer.runs[action.runIndex].splice(
            action.start,
            action.prevText?.length || 0,
            ...replacement,
          )
        } else {
          this.buffer.runs[action.runIndex].splice(
            action.start,
            action.prevText?.length || 0,
          )
        }
      }
    }

    this.cursorPos = commit.cursorPos.clone()
  }

  deleteBackwards() {
    if (this.cursorPos.col === 0) {
      if (this.cursorPos.run === 0) {
        Logger.info("Cursor already at first column of first run")
        return
      }

      // Move items over to the new run
      const runToAppendToIndex = this.cursorPos.run - 1
      const runToAppendTo = this.buffer.runs[runToAppendToIndex]
      const oldLength = runToAppendTo.length
      this.asCommit(() => {
        const removedRun = this.splice(this.cursorPos.run, 1)
        assert(() => Array.isArray(removedRun))
        if (removedRun.length > 0) {
          this.runSplice(
            runToAppendToIndex,
            runToAppendTo.length,
            0,
            removedRun[0].join(""),
          )
        } else {
          this.runSplice(runToAppendToIndex, runToAppendTo.length, 0)
        }
      })

      // Move the cursor to the end of the previous run
      this.cursorPos.run -= 1
      this.cursorPos.col = oldLength
      return
    }

    this.asCommit(() => {
      this.runSplice(this.cursorPos.run, this.cursorPos.col - 1, 1)
    })
    this.cursorPos.col -= 1
  }

  deleteForwards() {
    if (this.cursorPos.col === this.getCurrentRun().length) {
      if (this.cursorPos.run === this.buffer.runs.length - 1) {
        Logger.info("Cursor already at last column of last run")
        return
      }

      // Move items over to the new run
      this.asCommit(() => {
        // TODO: Handle multiple runs
        const removedRun = this.splice(this.cursorPos.run + 1, 1)
        const runToAppendToIndex = this.cursorPos.run
        const runToAppendTo = this.buffer.runs[runToAppendToIndex]
        const stringToAdd = removedRun[0].join("")
        this.runSplice(runToAppendToIndex, runToAppendTo.length, 0, stringToAdd)
      })
      return
    }

    this.asCommit(() => {
      this.runSplice(this.cursorPos.run, this.cursorPos.col, 1)
    })
  }

  deleteRange(
    startRun: number,
    startCol: number,
    endRun: number,
    endCol: number,
  ) {
    assert(
      () => startRun <= endRun,
      "startRun must be less or equal than endRun",
    )
    assert(
      () => startRun <= this.buffer.runs.length,
      "startRun must be less or equal the number of runs",
    )
    assert(
      () => endRun <= this.buffer.runs.length,
      "endRun must be less or equal the number of runs",
    )
    if (startRun === endRun) {
      assert(
        () => startCol <= endCol,
        "startCol must be less or equal than endCol",
      )
    }
    assert(
      () => startCol <= this.buffer.runs[startRun].length,
      "startCol must be less than run length",
    )
    assert(
      () => endCol <= this.buffer.runs[endRun].length,
      "endCol must be less than run length",
    )

    this.asCommit(() => {
      // Single Line Delete
      if (startRun === endRun) {
        const run = this.buffer.runs[startRun]
        assertTruthy(run)

        if (startCol === 0 && endCol === run.length) {
          // Delete the entire run
          this.splice(startRun, 1) // Include endRun
          this.cursorPos.run = startRun - 1
          this.moveCursorToRunEnd()
          return
        }

        this.runSplice(startRun, startCol, endCol - startCol, "")
        this.cursorPos.run = startRun
        this.cursorPos.col = startCol
        return
      }

      // Multi Line Run
      const runToRemoveFrom = this.buffer.runs[startRun]
      assertTruthy(runToRemoveFrom)
      const stringToAdd: string = this.buffer.runs[endRun]
        .slice(endCol)
        .join("")

      this.runSplice(
        startRun,
        startCol,
        runToRemoveFrom.length - startCol,
        stringToAdd,
      )
      this.splice(startRun + 1, endRun - startRun) // Include endRun
    })

    this.cursorPos.run = startRun
    this.cursorPos.col = startCol
  }

  insertNewline() {
    const currentRun = this.getCurrentRun()
    this.asCommit(() => {
      const runToBeAppended = this.runSplice(
        this.cursorPos.run,
        this.cursorPos.col,
        currentRun.length - this.cursorPos.col,
      )
      this.splice(this.cursorPos.run + 1, 0, runToBeAppended)
    })

    this.cursorPos.run += 1
    this.cursorPos.col = 0
  }

  moveCursorLeft() {
    if (this.cursorPos.col === 0) {
      if (this.cursorPos.run === 0) {
        Logger.info("Cursor already at first column of first run")
        return
      }
      this.cursorPos.run -= 1
      this.moveCursorToRunEnd()
      return
    }
    this.cursorPos.col = Math.max(0, this.cursorPos.col - 1)
  }

  moveCursorRight() {
    if (this.cursorPos.col === this.getCurrentRun().length) {
      if (this.cursorPos.run === this.buffer.runs.length - 1) {
        Logger.info("Cursor already at last column of last run")
        return
      }
      this.cursorPos.run += 1
      this.moveCursorToRunStart()
      return
    }

    this.cursorPos.col = Math.min(
      this.getCurrentRun().length,
      this.cursorPos.col + 1,
    )
  }

  // TODO: Implement _effective_ vs _desired_ col index
  moveCursorUp() {
    this.moveCursorToPreviousRun()
    this.cursorPos.col = Math.min(
      this.getCurrentRun().length,
      this.cursorPos.col,
    )
  }

  moveCursorDown() {
    this.moveCursorToNextRun()
    this.cursorPos.col = Math.min(
      this.getCurrentRun().length,
      this.cursorPos.col,
    )
  }

  moveCursorToBeginningOfPreviousRun() {
    this.moveCursorToPreviousRun()
    this.moveCursorToRunStart()
  }

  moveCursorToBeginningOfNextRun() {
    this.moveCursorToNextRun()
    this.moveCursorToRunStart()
  }

  moveCursorToColumnIndex(index: number) {
    this.cursorPos.col = Math.max(
      0,
      Math.min(this.getCurrentRun().length, index),
    )
  }

  moveCursorToPreviousRun() {
    if (this.cursorPos.run === 0) {
      Logger.info("Cursor already at first run")
      return
    }
    this.cursorPos.run -= 1
  }

  moveCursorToNextRun() {
    if (this.cursorPos.run === this.buffer.runs.length - 1) {
      Logger.info("Cursor already at last run")
      return
    }
    this.cursorPos.run += 1
  }

  moveCursorToRunStart() {
    this.cursorPos.col = 0
  }

  moveCursorToRunEnd() {
    this.cursorPos.col = this.getCurrentRun().length
  }

  moveCursorToFirstRun() {
    this.cursorPos.run = 0
  }

  moveCursorToLastRun() {
    this.cursorPos.run = this.buffer.runs.length - 1
  }

  moveCursorToBufferStart() {
    this.moveCursorToFirstRun()
    this.moveCursorToRunStart()
  }

  moveCursorToBufferEnd() {
    this.moveCursorToLastRun()
    this.moveCursorToRunEnd()
  }

  getCurrentRun(): string[] {
    const run = this.buffer.runs[this.cursorPos.run]
    assertTruthy(run)
    return run
  }

  assertCursorPositionIsValid() {
    // NOTE: cursorPos.run cannot be 0, but cursorCol can be, since every document requires at least having 1 line,
    // but that line can be empty
    assert(
      () =>
        0 <= this.cursorPos.run && this.cursorPos.run < this.buffer.runs.length,
      "run index out of bounds",
    )
    assert(
      () =>
        0 <= this.cursorPos.col &&
        this.cursorPos.col <= this.buffer.runs[this.cursorPos.run].length,
      "column index out of bounds",
    )
  }
}
