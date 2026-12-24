# HubClubs for Windows

A Windows launcher for a privately hosted HubClubs community server, a place to chat, call and share clips with your people. HubClubs is for adults, 18 and older. Called BudHub until version 2.0.

The app doesn't come with a server. The first time it opens, you paste the invite link you were sent, and it opens that server from then on. It's a window around the server's website, and adds:

- a title bar and an icon by the clock, so calls and messages reach you with the window closed
- a picker for the screen or window you want to share in a call, with sound if you like
- notifications that bring the window back when you select them
- starting with Windows, if you turn that on

The server and its website are run privately and are not part of this project.

## Install

Download `HubClubs-Setup.exe` from the Releases page and open it. It installs for your own Windows account and doesn't need administrator rights. The installer isn't signed yet, so Windows shows a warning. See the [code signing policy](CODE_SIGNING.md).

To remove it, open Windows Settings, go to Apps, and uninstall HubClubs.

You can also use HubClubs without this app: open your invite link in Chrome or Edge and choose Install in the address bar.

## Code signing policy

Releases are built by GitHub from this code and are not signed yet. We are applying to the SignPath Foundation for free code signing. Who approves releases and how is in the [code signing policy](CODE_SIGNING.md).

## Build it yourself

You need Node.js 22 and NSIS 3 (`makensis`).

```
npm ci
npm run check
npm run build
```

The installer ends up in `dist`. GitHub builds the same thing from this code on every change, see [build.yml](.github/workflows/build.yml).

## Privacy

See [PRIVACY.md](PRIVACY.md) for what the app keeps on your computer and where it connects.

## License

The code is under the [MIT license](LICENSE). The Anybody font is under the [SIL Open Font License](licenses/Anybody-OFL.txt). The HubClubs name and logo show where the app comes from, so please give your own version another name and logo.
