export function el<K extends keyof HTMLElementTagNameMap>(
  selector: K,
  root: ParentNode = document
): HTMLElementTagNameMap[K] | null {
  return root.querySelector<K>(selector)
}

export function els(selector: string, root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector))
}

export function clear(node: Node): void {
  while (node.firstChild) node.removeChild(node.firstChild)
}

export function mount(root: Node, node: Node): void {
  clear(root)
  root.appendChild(node)
}