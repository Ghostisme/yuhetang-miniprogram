import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const platform = process.argv[2] || 'weapp'
if (!['weapp', 'h5'].includes(platform)) throw new Error('Use weapp or h5.')
const env = { ...process.env, NODE_ENV: 'production', TARO_ENV: platform, TARO_APP_EDITION: 'member', TARO_APP_DEV_LOGIN: 'false', TARO_APP_OUTPUT_ROOT: `dist/member-${platform}` }
function run(script, args = []) {
  const result = spawnSync(process.execPath, [resolve(root, script), ...args], { cwd: root, env, stdio: 'inherit', windowsHide: true })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status || 1)
}
run('node_modules/@tarojs/cli/bin/taro', ['build', '--type', platform])
if (platform === 'weapp') {
  run('tools/check-weapp-build.mjs')
  run('tools/check-member-build.mjs')
  run('tools/check-wxss-native.mjs', ['--required'])
}
