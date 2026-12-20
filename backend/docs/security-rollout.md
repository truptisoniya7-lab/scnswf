# Security rollout

- Configure two independent random signing secrets of at least 32 characters in the service environment. Keep them out of Git and chat. Set DATA_STORE=firebase for hosted sessions and confirm the service account can write authSessions. Use a synthetic environment for verification.
- BOOTSTRAP_ADMIN defaults off. On a fresh empty account store, enable it only for the initial administrator and provide the email and a unique password of at least 16 characters. Disable it after first use. Confirm there is an active Super Admin before deploying to an existing environment.
- Existing tokens have no server-side session identifier, so expect users to sign in again after deployment. Test sign-in, refresh, logout, password reset and role changes before promoting.
- The ignored backend/data directory remains on the local machine. Removing it from the current index does not remove previous public commits. Coordinate repository access containment, rotation, backup, and any history rewrite with the repository owner.
- Review Firestore rule deployment and test application service-account access; checking this file into Git does not deploy the rules. Set a Firestore TTL policy as a follow-up for expired auth sessions.

## Hosted staging

Use the separate `render-staging.yaml` Blueprint on `release/scnswf-security-hardening`. Its two resources are new staging-only services. Connect Firestore project `scnswf-stage-261220` using its own service account, never a production credential. Render generates independent staging JWT secrets. Do not enable paid plans, real payment keys, or email credentials. After establishing the synthetic admin, turn off `BOOTSTRAP_ADMIN` on the staging backend. Vercel Git previews are disabled for this branch so staging traffic cannot use the production API.

Do not merge or deploy this branch to production until hosted staging is verified. Before declaring staging healthy, verify at least one synthetic account can sign in, refresh, and log out; confirm session creation and revocation in the staging Firestore database. An HTTP 200 on the health endpoint alone does not establish Firestore connectivity.
