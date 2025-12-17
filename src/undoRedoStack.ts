import { assertNotNull, assertNull } from "./assert"
import type { CursorPosition } from "./cursor"
import { Logger } from "./logger"

interface SingleRunUndoRedoCommitAction {
  type: "single_run"
  runIndex: number
  start: number
  deleteCount: number
  prevText: string[]
  newText: string[] | null
}

interface MultiRunUndoRedoCommitAction {
  type: "multi_run"
  start: number
  deleteCount: number
  prevText: string[][]
  newText: string[][] | null
}

export type UndoRedoCommitAction =
  | MultiRunUndoRedoCommitAction
  | SingleRunUndoRedoCommitAction

interface UndoRedoCommit {
  cursorPos: CursorPosition // TODO: Create interface for cursor position
  actions: UndoRedoCommitAction[]
}

export class UndoRedoStack {
  undoStack: UndoRedoCommit[]
  redoStack: UndoRedoCommit[]

  inProgressCommit: UndoRedoCommit | null

  constructor() {
    this.undoStack = []
    this.redoStack = []
    this.inProgressCommit = null
  }

  execute(action: UndoRedoCommit) {
    if (this.inProgressCommit !== null) {
      throw new Error("Currently in commit")
    }
    this.undoStack.push(action)
    if (this.redoStack.length > 0) {
      this.redoStack = []
    }
  }

  /**
   * Popping from the undo stack will automatically add the mirror action
   * back to the redo stack.
   *
   * Actions popped off the undo stack should be applied directly to the buffer
   */
  popUndoCommit(cursorPos: CursorPosition) {
    assertNull(this.inProgressCommit)

    const commit = this.undoStack.pop()
    if (!commit) {
      Logger.info("No action in the undo stack")
      return
    }
    this.redoStack.push({
      cursorPos: cursorPos.clone(),
      actions: commit.actions, // TODO: Reverse the actions
    })
    return commit
  }

  /**
   * Popping from the redo stack will automatically add the mirror action
   * back to the undo stack.
   *
   * Actions popped off the redo stack should be applied directly to the buffer
   */
  popRedoCommit(cursorPos: CursorPosition) {
    assertNull(this.inProgressCommit)

    const commit = this.redoStack.pop()
    if (!commit) {
      Logger.info("No action in the redo stack")
      return
    }
    this.undoStack.push({
      cursorPos: cursorPos.clone(),
      actions: commit.actions, // TODO: Reverse the actions
    })
    return commit
  }

  beginCommit(cursorPos: CursorPosition) {
    assertNull(this.inProgressCommit)
    // cursorPos needs to be cloned
    this.inProgressCommit = { cursorPos: cursorPos.clone(), actions: [] }
  }

  endCommit() {
    const commit = assertNotNull<UndoRedoCommit | null>(this.inProgressCommit)

    this.undoStack.push(commit)
    this.inProgressCommit = null
    if (this.redoStack.length > 0) {
      this.redoStack = []
    }
  }

  executeInCommit(action: UndoRedoCommitAction) {
    const commit = assertNotNull<UndoRedoCommit | null>(this.inProgressCommit)
    commit.actions.push(action)
  }
}
