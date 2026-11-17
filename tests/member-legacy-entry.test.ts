import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

test('native missing-page events from old service-account links open the member home, while full builds keep their existing routes', async () => {
  const source = ts.transpileModule(readFileSync('src/app.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
  for (const memberEdition of [true, false]) {
    const calls: string[] = [], module = { exports: {} as any }
    let missing: () => void = () => { throw new Error('Missing-page handler was not registered') }
    const require = (name: string) => {
      if (name === '@tarojs/taro') return { __esModule: true, default: { reLaunch: async ({ url }: { url: string }) => { calls.push(url) } }, usePageNotFound: (handler: () => void) => { missing = handler } }
      if (name.endsWith('/client-edition')) return { memberEdition, memberHome: '/pages/member/index' }
      if (name.endsWith('.scss')) return {}
      throw new Error('Unexpected app fixture import: ' + name)
    }
    vm.runInNewContext(source, { module, exports: module.exports, require })
    assert.equal(module.exports.default({ children: 'page' }), 'page')
    missing(); await Promise.resolve()
    assert.deepEqual(calls, memberEdition ? ['/pages/member/index'] : [])
  }
})
