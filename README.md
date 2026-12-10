# SpirtCode

A glass-style Windows desktop editor for Python, JavaScript, HTML and CSS.

## Features
- Code editor with syntax highlighting and line numbers.
- Open and save source files.
- Run Python and JavaScript in a separate output window.
- Preview HTML and CSS in a separate window.
- Separate error popups with readable runtime output.
- Windows NSIS installer with desktop and Start Menu shortcuts.
- GitHub Actions workflow builds `SpirtCode-Setup.exe`.

## Requirements
- Windows 10/11 x64.
- Python 3 for running Python files.
- Node.js for running JavaScript files.

## Development
```bash
npm install
npm start
```

## Build
```bash
npm run dist
```

The installer is written to `dist/SpirtCode-Setup.exe`.
