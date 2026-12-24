import { packager } from '@electron/packager'
import { flipFuses, FuseVersion, FuseV1Options as F } from '@electron/fuses'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'

// One version for everything: the one in app/package.json.
const { version } = JSON.parse(fs.readFileSync('app/package.json'))
const [out] = await packager({ dir: 'app', out: 'dist', overwrite: true, platform: 'win32', arch: 'x64', asar: true, electronVersion: JSON.parse(fs.readFileSync('node_modules/electron/package.json')).version, executableName: 'HubClubs', name: 'HubClubs', icon: 'app/icon.ico', appCopyright: 'HubClubs', win32metadata: { CompanyName: 'HubClubs', ProductName: 'HubClubs', FileDescription: 'HubClubs', InternalName: 'HubClubs', OriginalFilename: 'HubClubs.exe' } })
for (const f of fs.readdirSync(out + '/locales')) if (f !== 'en-US.pak') fs.rmSync(out + '/locales/' + f)
await flipFuses(out + '/HubClubs.exe', { version: FuseVersion.V1, [F.RunAsNode]: false, [F.EnableNodeOptionsEnvironmentVariable]: false, [F.EnableNodeCliInspectArguments]: false, [F.OnlyLoadAppFromAsar]: true, [F.EnableCookieEncryption]: true })
execFileSync('makensis', ['-V2', '-WX', `-DVERSION=${version}`, 'installer.nsi'], { stdio: 'inherit' })
console.log(`Made dist/HubClubs-Setup.exe ${version}`)
