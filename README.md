## Music Voice Studio (Indian Song Production)

A mobile-friendly and desktop-friendly web app with white, clean UI for voice creation, text-to-speech, and Indian song production workflows.

## Key features

- Sign in / Login flow (local demo auth and session).
- Human voice profile setup:
  - custom voice sample upload,
  - Indian language selection,
  - browser voice engine selection,
  - pitch/rate/volume controls.
- Google-style clean white UI with touch-friendly tabs.
- Studio AI production workflow:
  - Indian song knowledge guidance (style, taal, scale hint, instruments),
  - style + mood + era + tempo controls,
  - remix level control,
  - automatic beat preview generation,
  - instrument pack selection,
  - auto lyric generation,
  - sing mode using human voice + beat preview.
- Download results:
  - lyrics `.txt`,
  - full project result `.json`.

## Technical note

The app uses browser `speechSynthesis` and Web Audio APIs. Neural voice cloning and studio-grade music generation are simulated client-side and depend on browser capabilities.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Lint

```bash
npm run lint
```
