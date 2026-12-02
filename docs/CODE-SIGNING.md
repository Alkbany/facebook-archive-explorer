# Windows code signing and Smart App Control

## What the current build does

The application is built with Electron and packaged by electron-builder as a per-user NSIS installer. The Windows build includes the main application executable, Electron runtime DLLs, helper binaries, an installer, and an uninstaller.

No trusted Windows signing certificate is configured for this repository. The latest verified installer was produced by [Windows installer run 46989555265](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265) on 3 December 2026. The workflow passed TypeScript, 462 tests across 75 files, PowerShell release-script validation, NSIS packaging, packaged-output verification, and hosted install/launch/uninstall smoke tests. Authenticode signing was skipped because no trusted certificate was available.

- Installer: `Facebook Archive Explorer Setup 0.2.0.exe`
- Installer SHA-256: `900063a70378e6c5f603f2873ab6da43a388e6f5373a60c0f480e66875735139`
- [Test artifact 15662398907](https://github.com/Alkbany/facebook-archive-explorer/actions/runs/46989555265/artifacts/15662398907) — expires 16 December 2026.
- Uploaded artifact SHA-256 digest: `bd7c054ae52db0e41861cddb264fe55e87ca47e864f3ccc0dd94423f27423ace`.

This is an unsigned personal-use test installer. Smart App Control may block an unsigned app that Microsoft does not yet recognise. A successful CI build does not mean Windows will trust the installer on every device.

## Personal-use builds

A paid certificate is not required to build this application or test it on a device where Smart App Control is not enforcing. Main-branch CI uploads an unsigned Windows test installer. The hosted workflow verifies install, application launch, and uninstall, but this does not replace checking installation and upgrade behavior on the owner's own Windows device.

Smart App Control does not offer a per-application allow-list for an unknown unsigned program. For personal testing, the Windows-supported local option is to turn Smart App Control off in Windows Security while testing this application. Keep Microsoft Defender Antivirus enabled. Turning Smart App Control off is a local device choice, not a workaround to recommend to other users or a substitute for signing.

Microsoft references:
- [Smart App Control overview](https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/overview)
- [Smart App Control for Windows](https://learn.microsoft.com/en-us/windows/security/application-security/application-control/smart-app-control)

## Release version policy

- `v0.1.0-beta.1`, `v0.1.0-beta.2`, and later `v0.x.y-beta.n` tags are early-access pre-releases. They can be published unsigned and are clearly marked as pre-releases on GitHub.
- `0.2.0` is the current package version; it is not a published stable release.
- `v1.0.0` is the first stable product release. It will be published only after the release-readiness checklist in the roadmap has been completed. The release pipeline will sign and verify binaries when a trusted certificate is configured; without one, it can still publish an explicitly labelled unsigned build for the owner's personal use.
- Later releases follow Semantic Versioning: patch releases for compatible fixes, minor releases for backward-compatible features, and major releases for breaking changes.

When a certificate is configured, electron-builder signs the main executable, installer, uninstaller, and additional binary extensions listed in package.json under `build.win.signExts`. The PowerShell verification step checks every packaged `.exe`, `.dll`, `.node`, `.sys`, and `.ocx` binary for a valid Authenticode signature with the Code Signing EKU before the installer is attached to the release.

## Configure a trusted certificate

For signed redistribution, obtain a code-signing certificate from a provider trusted by the Microsoft Trusted Root Program, then configure these repository Actions secrets:

- `WIN_CSC_LINK`: the PFX/P12 certificate file as a one-line Base64 value, or an HTTPS link accessible to the runner.
- `WIN_CSC_KEY_PASSWORD`: the certificate's private-key password.

Never commit certificate files, private keys, passwords, or Base64 certificate material to Git. Do not paste them into issues, pull requests, chat, or build logs.

A valid signature is the trusted-certificate path used by Smart App Control when Microsoft cannot otherwise recognise an application. It does not guarantee immediate SmartScreen reputation or remove all first-run warnings. Do not use a self-signed certificate as a public-distribution workaround.
