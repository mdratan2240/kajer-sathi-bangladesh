# কর্ম ও কর্মীর জায়গা

আপনার কাজ, আমার দক্ষতা। আপনার কাজ, আমার দক্ষতা। বাংলাদেশের অনলাইন ও সরাসরি কাজের marketplace — Firebase ভিত্তিক installable PWA.

## বর্তমান কোডে থাকা সুবিধা

- Email/password নিবন্ধন ও লগইন
- কর্মী প্রোফাইল ও লগইন করা ব্যবহারকারীদের জন্য দক্ষতা/এলাকা অনুযায়ী কর্মী খোঁজা (প্রোফাইলে প্রকাশিত ফোন নম্বর দেখানো হয়; ইমেইল ডিরেক্টরিতে প্রকাশ করা হয় না)
- দৈনিক/চুক্তিভিত্তিক এবং কোম্পানি/বেসরকারি কাজের পোস্ট
- অনলাইন ও সরাসরি কাজের ধরন
- কাজের আবেদন, আবেদন পর্যালোচনা এবং নিয়োগ চিহ্নিত করা
- সরকারি চাকরির বিজ্ঞপ্তি কেবল trusted admin প্রকাশ করতে পারে; HTTPS মূল বিজ্ঞপ্তির লিংক আবশ্যক
- কোম্পানি/নিয়োগকর্তার পোস্টে সাধারণ ৳১০০ ও ফিচার্ড ৳৩০০ প্রস্তাবিত ফি
- ফি জমা/লেনদেনের রেফারেন্স অ্যাডমিনের ম্যানুয়াল যাচাইয়ের জন্য জমা
- অ্যাডমিন যাচাই করলে পোস্ট প্রকাশ, পেমেন্ট রেকর্ড ও রসিদ নম্বর তৈরি
- PWA manifest, service worker ও অ্যাপ আইকন

## Firebase setup ও deployment

1. Firebase Authentication-এ Email/Password চালু রাখুন।
2. Cloud Firestore database তৈরি ও চালু রাখুন।
3. Firebase Web App-এর config `firebase-config.js`-এ আছে; client config public হওয়া স্বাভাবিক, নিরাপত্তা Firestore Rules দিয়ে নিশ্চিত করতে হবে।
4. প্রথম অ্যাডমিন চালু করতে Firebase Authentication → Users থেকে নিজের নিবন্ধিত অ্যাকাউন্টের UID কপি করুন। GitHub → Actions → “Set marketplace administrator” → Run workflow-তে UID দিন এবং confirmation-এ `GRANT_ADMIN` লিখুন। এই workflow repository secret `FIREBASE_SERVICE_ACCOUNT_KAJER_SATHI_BANGLADESH` ব্যবহার করে শুধু নির্দিষ্ট UID-তে `admin: true` custom claim দেয়। এটি কেবল বিশ্বস্ত repository maintainer চালাবেন। Claim কার্যকর করতে অ্যাকাউন্ট থেকে sign out করে আবার sign in করতে হবে। Client-side থেকে admin claim দেওয়া যাবে না।
5. GitHub Actions-এর `FIREBASE_SERVICE_ACCOUNT_KAJER_SATHI_BANGLADESH` repository secret দিয়ে Firebase deploy workflow চলে।
6. প্রতিটি `main` push-এ JavaScript/config validation, Firestore security-rules emulator tests এবং Firebase Hosting/Firestore deployment চালু হয়। সফল CI-ও বাস্তব merchant payment, admin account, Android device বা Play Store approval-এর বিকল্প নয়।
7. Hosting ও Firestore rules/indexes deploy হওয়ার পর বাস্তব ব্যবহারকারীর অ্যাকাউন্ট দিয়ে login, job post, apply এবং admin payment review end-to-end পরীক্ষা করতে হবে।

## পরিচয় যাচাই: এখনো চালু নয়

NID বা জন্মনিবন্ধনের ছবি আপলোড, সরকারি ডাটাবেজে যাচাই, এবং পরিচয় অনুমোদন workflow এখনো বাস্তবে চালু করা হয়নি। Firebase Storage-এর permission/bucket ও billing-সংক্রান্ত বাধা থাকায় এই অংশটি বন্ধ রাখা হয়েছে। ব্যবহারকারীদের এখন কোনো NID/জন্মনিবন্ধনের ছবি বা নম্বর অ্যাপে জমা দিতে বলা যাবে না। পরিচয় যাচাই চালুর আগে নিরাপদ storage, সীমিত admin access, privacy/retention/deletion policy এবং security tests সম্পন্ন করতে হবে। ম্যানুয়াল পর্যালোচনা সরকারি পরিচয় যাচাইয়ের সমতুল্য নয়।

## পেমেন্ট ও রাজস্ব মডেল

- কর্মী/চাকরিপ্রার্থীর নিবন্ধন, প্রোফাইল ও আবেদন বিনামূল্যে রাখার সিদ্ধান্ত।
- ফি কেবল কোম্পানি/নিয়োগকর্তার কাছ থেকে নেওয়ার পরিকল্পনা।
- বর্তমান ৳১০০/৳৩০০ ফি কেবল draft; বাজার যাচাই করে কনফিগার করতে হবে।
- বর্তমান পেমেন্ট ব্যবস্থা শুধু লেনদেনের তথ্য সংগ্রহ ও অ্যাডমিনের ম্যানুয়াল যাচাই। কোনো bKash/Nagad merchant account, payment gateway বা স্বয়ংক্রিয় payment confirmation যুক্ত নেই।
- বাস্তব পেমেন্ট নেওয়ার আগে অনুমোদিত merchant account, refund/support terms, রসিদ এবং end-to-end payment/security test সম্পন্ন করতে হবে।
- মাসিক কোম্পানি প্যাকেজের subscription entitlement ও usage limit এখনো তৈরি হয়নি; তাই মাসিক প্যাকেজ বিক্রি করা যাবে না।

## Launch checklist

- [ ] Firebase Authentication ও Firestore production project-এ পরীক্ষা
- [ ] প্রথম অ্যাডমিন UID দিয়ে “Set marketplace administrator” workflow চালিয়ে custom claim সেট ও যাচাই
- [ ] Payment approval ও receipt transaction বাস্তব Firestore-এ পরীক্ষা
- [ ] Security rules emulator/পরীক্ষা দিয়ে যাচাই
- [ ] Android Chrome-এ PWA install ও offline shell পরীক্ষা
- [ ] Privacy policy, terms, support ও complaint process প্রকাশ
- [ ] Identity verification চালু করতে চাইলে আলাদা নিরাপদ ব্যবস্থা ও পরীক্ষা
- [ ] Play Store প্রকাশের আগে Android package/build এবং Play Console requirements সম্পন্ন

এটি এখনো production-ready বা Play Store-এ প্রকাশিত native Android app নয়। PWA-টি browser থেকে install করা যায় কি না, সেটি live deployment-এ পরীক্ষা করতে হবে।
