# কাজের সাথী বাংলাদেশ

বাংলাদেশের অনলাইন ও সরাসরি কাজের marketplace — Firebase ভিত্তিক PWA foundation.

## Included
- Email/password registration and login
- Worker profiles, daily/contract work, company/private-sector job posting and applicant management
- Government job section with admin-only publishing and official circular source links
- Employer dashboard to review applicants and mark a candidate as hired
- Mandatory identity-document submission (NID or birth registration)
- Private Firebase Storage upload (maximum 5 MB; JPG, PNG, WEBP, PDF)
- Admin-only identity-document review and approve/reject workflow
- Marketplace actions are blocked until identity status is approved
- Firestore and Storage security rules for identity-document privacy
- Admin moderation UI using a trusted Firebase Auth custom claim

## Required Firebase setup (free Spark tier)
1. In Firebase Console, enable **Authentication > Email/Password**.
2. Create a **Cloud Firestore** database.
3. Register/confirm the Web app in Project settings and copy its config to `firebase-config.js`.
4. Enable **Firebase Storage** and ensure the project's default bucket is configured.
5. Confirm Firebase Authentication Email/Password is enabled, Firestore exists, and Storage is enabled with the bucket shown in `firebase-config.js`.
6. Give the trusted administrator the Firebase Auth custom claim `admin: true` using a trusted Admin SDK environment. Never grant admin from client-side JavaScript.
7. From a trusted computer with Node.js installed, run `npm install`, `npx firebase login`, then `npm run deploy`. This publishes Hosting, Firestore rules/indexes, and Storage rules to the project in `.firebaserc`.
8. Before collecting real identity documents, publish a privacy/retention policy, restrict admin access, and test document review and deletion. Do not collect real identity documents until these controls are in place.

## Job and recruitment safeguards
- Company/private employers can post vacancies with organization name, work mode, location, pay and application deadline.
- Applicants can apply and the job owner can review applications and mark a candidate as hired.
- Government vacancies must be published by a trusted admin and include an HTTPS official notice link. The app does not scrape or independently verify government vacancies; admins must confirm each notice against the issuing authority before publishing.

## Identity verification safeguards
- Identity files are private; only a signed-in trusted admin can read them.
- The user can submit their own document and read only their own verification status.
- Users cannot approve themselves or change their status.
- Only an approved account can create/update worker profiles, publish jobs, or apply.
- Rejected applications may be resubmitted.
- Never place identity images, document numbers, or public download URLs in public profiles.
- A manual admin review is not equivalent to checking a government database. Do not claim government-backed verification unless an authorized official verification service is integrated.
- Define and publish a retention/deletion policy and limit admin access before collecting real identity documents.

## Important
This repository branch is not a completed production deployment. Firebase configuration, Authentication/Firestore/Storage enablement, security-rule publication, admin claim assignment, and end-to-end security tests remain required before launch. No secrets or passwords belong in this repository.


## Employer-funded revenue model

- Worker and job-seeker registration, profiles, and applications remain free.
- Proposed employer prices: Standard vacancy BDT 100; Featured vacancy BDT 300; Company monthly plan BDT 1,000. These are draft prices and must be configurable before launch.
- The app now creates non-government employer vacancies as `pending_payment`; they are not publicly listed until an authorized admin verifies the submitted transaction reference.
- The admin panel can approve/reject a payment submission. Approval records a BDT payment receipt and publishes the associated vacancy; employers can view their payment history and receipt number.
- Government vacancy notices remain free and admin-published only, with an official HTTPS source.
- This is manual payment-reference review only: no gateway, merchant integration, payment collection, or automatic payment confirmation is connected. Do not instruct employers to pay until official payment instructions and refund/support terms are configured and tested. Before collecting money, configure a compliant Bangladesh merchant account and gateway, publish refund/support terms, and complete end-to-end payment and security tests.
- The monthly package requires subscription entitlements and usage limits to be implemented before it can be sold as a recurring subscription.
