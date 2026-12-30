# Firebase (Phase 5, not used yet)
The game currently needs no Firebase project and ships no keys.

When multiplayer starts:
1. Create a project in the Firebase console and add a Web app.
2. Authentication → Sign-in method → enable **Anonymous**.
3. Create a Realtime Database in **locked mode**.
4. Authentication → Settings → Authorized domains → add `<username>.github.io`.
5. Put the web config in the app. It identifies the project and is not a secret; access is controlled by database rules. Never commit service account files.

Database rules will be written and tested in the emulator together with the multiplayer data model.
