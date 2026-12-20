# Security rollout

- Configure two independent random signing secrets of at least 32 characters in the service environment. Keep them out of Git and chat. Set DATA_STORE=firebase for hosted sessions and confirm the service account can write authSessions. Use a synthetic environment for verification.
- BOOTSTRAP_ADMIN defaults off. On a fresh empty account store, enable it only for the initial administrator and provide the email and a unique password of at least 16 characters. Disable it after first use. Confirm there is an active Super Admin before deploying to an existing environment.
- Existing tokens have no server-side session identifier, so expect users to sign in again after deployment. Test sign-in, refresh, logout, password reset and role changes before promoting.
- The ignored backend/data directory remains on the local machine. Removing it from the current index does not remove previous public commits. Coordinate repository access containment, rotation, backup, and any history rewrite with the repository owner.
- Review Firestore rule deployment and test application service-account access; checking this file into Git does not deploy the rules. Set a Firestore TTL policy as a follow-up for expired auth sessions.
