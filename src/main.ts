/**
 * Requirements:
 * 1. Input a, b, c
 * 2. Delete a, b, c
 * 3. Input í, ó, ú
 * 4. Input 否 饭
 * 5. Select
 */

import { SuperDocument } from "./document"
import { Logger } from "./logger"

class Config {
  showUnhandledKeyEvents: boolean
  showUnhandledInputEvents: boolean

  constructor() {
    this.showUnhandledKeyEvents = false
    this.showUnhandledInputEvents = false
  }

  toggleUnhandledKeyEvents() {
    this.showUnhandledKeyEvents = !this.showUnhandledKeyEvents
    console.log("showUnhandledKeyEvents", this.showUnhandledKeyEvents)
  }

  toggleUnhandledInputEvents() {
    this.showUnhandledInputEvents = !this.showUnhandledInputEvents
    console.log("showUnhandledInputEvents", this.showUnhandledInputEvents)
  }
}

function getElementIndex(element: HTMLElement) {
  if (!element.parentNode) {
    throw new Error("no element found")
  }
  return Array.from(element.parentNode.children).indexOf(element)
}

// function debounce(func: any, delay: number) {
// let timeout;
// return function() {
// const context = this;
// const args = arguments;
// clearTimeout(timeout);
// timeout = setTimeout(() => func.apply(context, args), delay);
// };
// }

function getSelectionRange(selection: any) {
  // TODO: This function is not working correctly because it doesn't take into account
  // the cursor HTML being present here.
  const anchorParentIndex = getElementIndex(selection.anchorNode.parentNode)

  if (selection.anchorNode !== selection.focusNode) {
    const focusParentIndex = getElementIndex(selection.focusNode.parentNode)

    if (anchorParentIndex > focusParentIndex) {
      return [
        focusParentIndex,
        selection.focusOffset,
        anchorParentIndex,
        selection.anchorOffset,
      ]
    }
    return [
      anchorParentIndex,
      selection.anchorOffset,
      focusParentIndex,
      selection.focusOffset,
    ]
  }

  const startCol = Math.min(selection.anchorOffset, selection.focusOffset)
  const endCol = Math.max(selection.anchorOffset, selection.focusOffset)
  return [anchorParentIndex, startCol, anchorParentIndex, endCol]
}

function initDOMEventBinding(
  inputEl: HTMLInputElement,
  textRenderingEl: HTMLElement,
  documentContainerEL: HTMLElement,
) {
  const config = new Config()

  const currentRuns = JSON.parse(
    localStorage.getItem("currentRuns") || "false",
  ) || [["H", "e", "l"]]
  const doc = new SuperDocument(currentRuns)

  if (window) {
    // window.config = config;
    // window.inputEl = inputEl;
    // window.textRenderingEl = textRenderingEl;
    // window.currentRuns = currentRuns;
    ;(window as any).doc = doc
  }

  function renderText() {
    textRenderingEl.innerHTML = doc.toHTMLString()

    if (!doc.composing) {
      inputEl.focus()
      inputEl.value = ""
      localStorage.setItem("currentRuns", JSON.stringify(doc.buffer.runs))
    }
  }

  /**
   * Render the initial text and focus on the inputEl.
   *
   * We focus on the inputEl element in order to get composition events, which
   * you can't get on a div or similar DOM element.
   */
  renderText()

  /**
   * All we really care about for the composition events is setting
   * our state machine. We only care about when the composition
   * ended, so we can process the final inputEl event.
   */
  inputEl.addEventListener("compositionstart", () => {
    doc.composing = true
  })
  inputEl.addEventListener("compositionend", (event) => {
    doc.composing = false
    doc.compositionDraftBuffer = []
    doc.appendChar(event.data)
    renderText()
  })

  /**
   * On a `mouseup` event, we know we're (possibly) done selecting text
   * so we check to see if there's a selection and set the state accordingly.
   */
  documentContainerEL.addEventListener("mouseup", (event) => {
    event.stopPropagation()
    const selection = window.getSelection()
    if (!selection) {
      return
    }
    if (selection.toString().length > 0) {
      doc.isSelecting = true
    } else {
      inputEl.focus()
    }
    return false
  })

  inputEl.addEventListener("input", (e: Event) => {
    const event: any = e // TODO: Fix types
    if (doc.composing) {
      // Add text that is currently part of the composition draft here.
      // This is usually text that will be composed together into a UTf-16 character.
      // We want to show this to the user as feedback for what they're currently
      // composing, but once the composition ends, we'll clear the composition draft buffer
      // and append the composed text to the current text.
      doc.compositionDraftBuffer.push(event.data)
      renderText()
      return
    }

    if (event.data) {
      doc.appendChar(event.data)
      renderText()
      return
    }

    if (config.showUnhandledInputEvents) {
      Logger.warn("Unhandled inputEl input", event)
    }
  })

  inputEl.addEventListener("keydown", (event) => {
    if (event.key === "Backspace") {
      doc.deleteBackwards()
      renderText()
      return
    }

    if (event.key === "Delete") {
      doc.deleteForwards()
      renderText()
      return
    }

    if (event.key === "Enter") {
      doc.insertNewline()
      renderText()
      return
    }

    if (event.key === "ArrowUp") {
      if (event.metaKey) {
        doc.moveCursorToBufferStart()
      } else {
        doc.moveCursorDown()
      }
      renderText()
      return
    }

    if (event.key === "ArrowDown") {
      if (event.metaKey) {
        doc.moveCursorToBufferEnd()
      } else {
        doc.moveCursorDown()
      }
      renderText()
      return
    }

    if (event.key === "ArrowLeft") {
      if (event.metaKey) {
        doc.moveCursorToRunStart()
      } else {
        doc.moveCursorLeft()
      }
      renderText()
      return
    }

    if (event.key === "ArrowRight") {
      if (event.metaKey) {
        doc.moveCursorToRunEnd()
      } else {
        doc.moveCursorRight()
      }
      renderText()
      return
    }

    if (event.metaKey && event.key === "z") {
      if (event.shiftKey) {
        doc.redo()
      } else {
        doc.undo()
      }
      renderText()
      inputEl.focus()
      return
    }

    if (event.metaKey && event.key === "a") {
      const range = document.createRange()
      range.selectNodeContents(documentContainerEL) // This selects all content inside the element
      const selection = window.getSelection()
      if (!selection) {
        return null
      }
      selection.removeAllRanges()
      selection.addRange(range)
      doc.isSelecting = true
      return
    }

    if (config.showUnhandledKeyEvents) {
      Logger.warn("Unhandled inputEl input", event)
    }
  })

  // When the input is focused/blurred, add a class to the body to style the document.
  // in order to display the cursor correctly.
  inputEl.addEventListener("focus", () => {
    document?.body.classList.add("documentFocused")
  })
  inputEl.addEventListener("blur", () => {
    document?.body.classList.remove("documentFocused")
  })

  /**
   * When we press a key on the text rendering element and we have a current selection
   * we'll need to redirect the handling of the selection back to the inputEl.
   */
  document?.addEventListener("keydown", (event) => {
    if (doc.isSelecting) {
      // Ignore the keydown event if the meta key is pressed.
      // Let the OS handle it.
      if (event.metaKey) {
        Logger.info("Ignoring metaKey event", event)
        return
      }

      // Stop the selection
      doc.isSelecting = false
      const [startRun, startCol, endRun, endCol] = getSelectionRange(
        window.getSelection(),
      )

      if (["Backspace", "Delete"].includes(event.key)) {
        doc.deleteRange(startRun, startCol, endRun, endCol)
        renderText()
        inputEl.focus()
        return
      }

      if (event.key.length === 1) {
        doc.deleteRange(startRun, startCol, endRun, endCol)
        doc.appendChar(event.key)
        renderText()
        inputEl.focus()
        return
      }

      /**
       * The following functions are incomplete.
       *
       * Rather than using the index of the columns, they should use X coordinates
       * of the selection start, which is how clicking on the text should also work.
       */
      if (event.key === "ArrowUp") {
        doc.moveCursorToColumnIndex(startCol)
        doc.moveCursorToNextRun()
        renderText()
        return
      }

      if (event.key === "ArrowDown") {
        doc.moveCursorToColumnIndex(endCol)
        doc.moveCursorToNextRun()
        renderText()
        return
      }

      if (event.key === "ArrowLeft") {
        doc.moveCursorToColumnIndex(startCol)
        renderText()
        return
      }

      if (event.key === "ArrowRight") {
        doc.moveCursorToColumnIndex(endCol)
        renderText()
        return
      }

      Logger.info("Unhandled key", event)
      return
    }
  })
}

globalThis?.document?.addEventListener(
  "DOMContentLoaded",
  () => {
    const inputEl = globalThis.document.getElementById("input")
    const documentContainerEL =
      globalThis.document.getElementById("document-container")
    const textRenderingEl = globalThis.document.getElementById("text")
    if (!inputEl) {
      throw new Error("No input element found")
    }
    if (!textRenderingEl) {
      throw new Error("No text rendering element found")
    }
    if (!documentContainerEL) {
      throw new Error("No document container element found")
    }
    initDOMEventBinding(
      inputEl as HTMLInputElement,
      textRenderingEl,
      documentContainerEL,
    )
  },
  false,
)
