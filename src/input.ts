// Keyboard state. Keys are KeyboardEvent.code values ('KeyW', 'Space', ...).
export class Input {
  private held = new Set<string>()
  private pressed = new Set<string>()

  constructor() {
    addEventListener('keydown', (e) => {
      if (!e.repeat) this.pressed.add(e.code)
      this.held.add(e.code)
    })
    addEventListener('keyup', (e) => this.held.delete(e.code))
    addEventListener('blur', () => this.held.clear())
  }

  down(code: string) {
    return this.held.has(code)
  }

  // True once per key press.
  consume(code: string) {
    return this.pressed.delete(code)
  }
}
