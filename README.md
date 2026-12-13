# Study Notes

A blue-and-white student notes website starter using Firebase Authentication and Cloud Firestore.

## Included now
- Email/password registration and login
- Home and Library tabs
- Add Subject two-step form
- Class, book and syllabus fields
- Browser-side text extraction for PDF, DOCX, TXT and image files (requires internet for the helper libraries)
- Per-user Firestore note storage
- Text-file download for saved notes
- Basic PWA files

## Firebase setup already reflected in `firebase.js`
This project uses the Firebase web app configuration shown in your Firebase console. Firebase web configuration is not a server secret. Keep Firestore rules enabled and restrict authorized domains in Firebase Authentication.

## Important: AI is not connected yet
The website deliberately does not contain a Gemini API key. The Generate Notes button will explain that the secure backend is not configured until you:
1. Deploy `backend/worker.js` as a Cloudflare Worker (or another trusted backend).
2. Add a Worker secret named `GEMINI_API_KEY`.
3. Set Worker variable `ALLOWED_ORIGIN` to the exact GitHub Pages origin, for example `https://YOUR-USERNAME.github.io`.
4. Add proper Firebase ID-token verification on the backend using Firebase Admin SDK before allowing public use.
5. Put the deployed Worker URL into `API_ENDPOINT` in `app.js`.

Do not publish a Gemini key in this repository. The example Worker only checks that an Authorization header exists; it explicitly needs Firebase token verification before production use.

## Firestore rules
The rules configured in Firebase should allow:
- `users/{uid}` only to that signed-in user
- `users/{uid}/subjects/{subjectId}` only to that user
- `users/{uid}/notes/{noteId}` only to that user

The current starter saves notes at `users/{uid}/notes/{noteId}`. If you add subject documents, use the same user-only access rule for `users/{uid}/subjects/{subjectId}`.

## Run locally
Because this uses JavaScript modules, don't open `index.html` by double-clicking it. Use a local web server (for example VS Code Live Server), or publish it to GitHub Pages.

## Current limitations
- Generated notes require a deployed, secure AI backend and an available AI API quota.
- Notes download as `.txt` in this starter; PDF export can be added next.
- Files are read in the browser; they are not uploaded to Firebase Storage.
- Firestore free quotas and AI provider free quotas apply. Unlimited AI generation cannot be promised on free tiers.
