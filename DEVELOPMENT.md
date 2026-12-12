# Development — v0.7 camera motion beta

This branch adds an experimental local background-motion estimator to the v0.6 app. It is not a trained court-line recognition model and does not identify players automatically.

## Run
Serve the repository root over HTTP (for example, `python3 -m http.server 8000` on a development computer). Open `index.html` via the local server. Both `index.html` and `camera-motion.js` must be deployed together. No Python is required on a phone using the hosted page.

## Test the motion module
Run `node --test tests/camera-motion.test.cjs`. Tests use generated texture and point correspondences, not personal data. They cover translation, affine consensus with outliers, invalid frames, polygon clipping, moving boxes and matrix inversion.

## Manual regression
1. Import a locally held video; verify play/pause, recovery, stat logging, undo and CSV export.
2. Pause on active play, capture a setup frame, mark the playable court and save the outline.
3. Enable camera compensation. Start tracking (half speed and full-frame detection first). Watch Motion agreement and the exact scanned frame. The court outline should follow small and moderate pans; boxes are not proof of identity.
4. Check that low-confidence alignment temporarily suspends the court filter. If the reference is lost, pause and mark a new court outline. Seeking, file changes and recovery invalidate motion references.
5. Turn compensation off to use the original fixed-region behavior.
6. Check uniform sampling, manual track assignment and optional OCR/ball controls. They remain experimental.

## Privacy and constraints
All video analysis takes place locally in the browser. The motion module has no network calls. The existing detector and optional OCR download model assets from configured CDNs. Do not commit video, extracted frames, roster names, stats, or screenshots. The ignore file is a guardrail, not access control. Public branches are public. Only reviewed, non-personal code and synthetic tests belong in this repository.

The estimator uses distributed image patches, robust affine consensus, and a conservative reliability gate. It cannot recover an outline after long discontinuities or infer unseen court boundaries. Perspective changes, moving crowds, rapid camera pans, low texture and model processing stalls can interrupt alignment. Retained IDs are candidates, not verified player identities.
