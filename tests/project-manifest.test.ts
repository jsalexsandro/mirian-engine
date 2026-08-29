import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  MANIFEST_VERSION,
  createManifest,
  parseManifest,
  slugify,
  validateProjectName,
  validateSlug,
} from '../editor/projects/manifest.ts'
import { buildProject } from '../editor/projects/templates.ts'

test('slugify normaliza acentos, espaços e caracteres especiais', () => {
  assert.equal(slugify('Meu Jogo!'), 'meu-jogo')
  assert.equal(slugify('  Café & KI  '), 'cafe-ki')
  assert.equal(slugify('$$$'), 'projeto')
  assert.equal(slugify('Açúcar   Doce_v2'), 'acucar-doce-v2')
})

test('validação de slug e nome', () => {
  assert.equal(validateSlug('meu-jogo'), null)
  assert.ok(validateSlug('Meu-Jogo'), 'maiúscula rejeitada')
  assert.ok(validateSlug('meu_jogo'), 'underscore rejeitado')
  assert.ok(validateSlug('a'.repeat(50)), 'limite de tamanho')
  assert.equal(validateProjectName('Meu jogo'), null)
  assert.ok(validateProjectName(''), 'nome vazio rejeitado')
  assert.ok(validateProjectName('a'.repeat(70)), 'nome longo rejeitado')
})

test('createManifest produz manifesto válido com round-trip', () => {
  const m = createManifest({ name: 'Meu Jogo', slug: 'meu-jogo', template: 'platformer' })
  assert.equal(m.version, MANIFEST_VERSION)
  assert.equal(m.slug, 'meu-jogo')
  assert.equal(m.entry, 'main.ts')
  const parsed = parseManifest(JSON.parse(JSON.stringify(m)))
  assert.deepEqual(parsed, m)
})

test('buildProject (platformer): árvore, assets no manifesto e JSON válido', () => {
  const { manifest, files } = buildProject({
    name: 'Meu Jogo',
    slug: 'meu-jogo',
    template: 'platformer',
  })
  const manifestFile = files.find((f) => f.path === 'project.mirian.json')
  assert.ok(manifestFile, 'tem manifesto')
  const roundtrip = parseManifest(JSON.parse(manifestFile!.content))
  assert.equal(roundtrip.name, 'Meu Jogo')
  assert.equal(roundtrip.slug, 'meu-jogo')
  assert.deepEqual(manifest.assets, [
    'sprites/hero.mirian.ts',
    'sprites/ground.mirian.ts',
    'maps/level.mirian.ts',
  ])
  assert.ok(files.some((f) => f.path === 'sprites/hero.mirian.ts'))
  assert.ok(files.some((f) => f.path === 'maps/level.mirian.ts'))
  assert.ok(files.some((f) => f.path === 'main.ts'))
})

test('buildProject (empty): só manifesto + boot', () => {
  const { manifest, files } = buildProject({ name: 'Vazio', slug: 'vazio', template: 'empty' })
  assert.equal(manifest.assets.length, 0)
  assert.equal(files.length, 2)
})

test('parseManifest rejeita manifestos inválidos com mensagem amigável', () => {
  assert.throws(() => parseManifest(null))
  assert.throws(() => parseManifest({ version: 2, name: 'X' }))
  assert.throws(() =>
    parseManifest({
      version: 1,
      name: 'X',
      slug: 'a b c',
      template: 'platformer',
      entry: 'main.ts',
    })
  )
  assert.throws(() =>
    parseManifest({ version: 1, name: 'X', slug: 'ok', template: 'turbo', entry: 'main.ts' })
  )
})