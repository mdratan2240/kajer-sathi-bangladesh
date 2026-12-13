# কাজের সাথী বাংলাদেশ

বাংলাদেশের অনলাইন ও সরাসরি কাজের marketplace — Firebase ভিত্তিক PWA foundation.

## Included
- Email/password registration and login
- Worker profile create/update
- Job post and live published-job feed
- Job applications
- Owner/admin job moderation UI
- Firestore security rules using Firebase Auth ownership and admin custom claims

## Required Firebase setup (free Spark tier)
1. In Firebase Console, enable **Authentication > Email/Password**.
2. Create a **Cloud Firestore** database.
3. Register/confirm the Web app in Project settings and copy its config to `firebase-config.js`.
4. Publish `firestore.rules` in Firestore Rules.
5. Give the trusted administrator the Firebase Auth custom claim `admin: true` using a trusted Admin SDK environment. Never grant admin from client-side JavaScript.
6. Deploy this branch to static hosting after the above steps.

## Important
This repository branch is not a completed production deployment. Firebase project configuration, Authentication/Firestore enablement, security-rule publication, admin claim assignment, and end-to-end tests must be completed before public launch. No secrets or passwords belong in this repository.
