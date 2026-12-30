# Exit Unknown
*Every door tells a different story.*

A browser escape room with seeded, procedurally assembled mysteries. **Phase 1** ships one theme (Masquerade), Beginner difficulty, solo, point-and-click.

## Run it
    npm install
    npm run dev      # local development
    npm test         # engine and solvability tests
    npm run build    # production build in dist/

## Deploy to GitHub Pages
1. Push to `main`.
2. In the repository, open Settings → Pages and set **Source** to **GitHub Actions**.
3. The workflow tests, builds and publishes. Asset paths are relative, so any repository name works.

Share a scenario with `?seed=ABCD1234`.

## Documentation
[Game design](GAME_DESIGN.md) · [Architecture](ARCHITECTURE.md) · [Roadmap](ROADMAP.md) · [Testing](TESTING.md) · [Firebase](FIREBASE.md) · [Assets](ASSETS.md) · [Changelog](CHANGELOG.md)
