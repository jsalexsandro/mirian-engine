import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { DialogBox } from '../src/core/ui/dialog-box.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'

function makeBox() {
  return new DialogBox({ charsPerSec: 100 })
}

test('filas de linhas com typewriter avança até terminar', () => {
  const box = makeBox()
  let ended = 0
  box.onEnd = () => ended++

  box.start([
    { text: 'ola' },
    { text: 'tchau' },
  ])
  assert.ok(box.active, 'ativa ao começar')
  assert.equal(box.currentPhase, 'typing')
  assert.equal(box.isTyping, true)

  box.tick(0.01)
  assert.equal((box.visibleLines[0] ?? '').length, 1, 'typewriter revela 1 char')

  box.advance()
  assert.equal(box.isTyping, false, 'advance revela tudo enquanto digita')
  assert.equal(box.currentPhase, 'waiting')
  assert.equal(box.canAdvance, true)

  box.advance()
  assert.equal(box.lineIndex, 1, 'avance troca de linha')
  assert.equal(box.currentPhase, 'typing')

  box.advance()
  assert.equal(box.currentPhase, 'waiting')
  box.advance()
  assert.equal(box.active, false, 'última linha fecha o diálogo')
  assert.equal(ended, 1, 'onEnd dispara no fim natural')
})

test('escolhas mudam de fase e confirmam por índice', () => {
  const box = makeBox()
  box.start([
    {
      text: 'escolha',
      choices: [{ label: 'A' }, { label: 'B', next: 1 }],
    },
    { text: 'fim' },
  ])

  box.advance()
  assert.equal(box.currentPhase, 'choice', 'revelado -> espera escolha')
  assert.equal(box.choiceCursor, 0)

  box.moveChoice(1)
  assert.equal(box.choiceCursor, 1, 'move para baixo')
  box.moveChoice(1)
  assert.equal(box.choiceCursor, 0, 'cursor cíclico')
  box.moveChoice(-1)
  assert.equal(box.choiceCursor, 1, 'move para cima wrapa')

  assert.equal(box.choose(-1), false, 'índice inválido não confirma')
  assert.equal(box.choose(0), true, 'escolha A (sem next) termina')
  assert.equal(box.active, false)
})

test('escolha com next pula para a linha destino', () => {
  const box = makeBox()
  box.start([
    {
      text: 'inicio',
      choices: [{ label: 'Ir para 2', next: 2 }],
    },
    { text: 'pulado' },
    { text: 'destino' },
  ])
  box.advance()
  box.choose(0)
  assert.equal(box.lineIndex, 2, 'saltou a linha do meio')
  assert.equal(box.fullLine, 'destino')
})

test('texto longo quebra em linhas que cabem na caixa', () => {
  const box = new DialogBox({ width: 120, padding: 10 })
  box.start([{ text: 'palavraenormeque nao cabe palavras pequenas' }])
  box.advance()
  const visible = box.visibleLines
  assert.ok(visible.length >= 2, `quebrou em ${visible.length} linhas`)
  for (const line of visible) {
    assert.ok(line.length <= 9, `linha "${line}" respeita o limite de 9 chars`)
  }
})

test('prompt de continuar pisca a cada meio segundo', () => {
  const box = makeBox()
  box.start([{ text: 'oi' }])
  box.advance()
  assert.equal(box.promptShown, true, 'inicia visível')
  box.tick(0.5)
  assert.equal(box.promptShown, false, 'some após 0.5s')
  box.tick(0.5)
  assert.equal(box.promptShown, true, 'volta após 1s')
})

test('close cancela sem disparar onEnd', () => {
  const box = makeBox()
  let ended = 0
  box.onEnd = () => ended++
  box.start([{ text: 'oi' }])
  box.close()
  assert.equal(box.active, false)
  assert.equal(ended, 0, 'cancelamento não é fim natural')
})

test('start vazio não ativa', () => {
  const box = makeBox()
  box.start([])
  assert.equal(box.active, false)
})

test('render emite o box, o texto e o título', () => {
  const box = makeBox()
  const renderer = new HeadlessRenderer()
  box.start([{ speaker: 'NPC', text: 'oi' }])
  box.advance()
  box.render(renderer)
  assert.ok(renderer.ops.some((op) => op.startsWith('fillRect')), 'fundo')
  assert.ok(renderer.ops.some((op) => op.startsWith('strokeRect')), 'borda')
  assert.ok(renderer.ops.some((op) => op.includes('"NPC"')), 'speaker')
  assert.ok(renderer.ops.some((op) => op.includes('"oi"')), 'texto')

  renderer.ops.length = 0
  box.tick(10)
  // revelado por completo não muda o texto; o prompt de 'waiting' aparece
  box.render(renderer)
  assert.equal(box.currentPhase, 'waiting')
  assert.ok(renderer.ops.some((op) => op.includes('"▼"')), 'prompt')
})