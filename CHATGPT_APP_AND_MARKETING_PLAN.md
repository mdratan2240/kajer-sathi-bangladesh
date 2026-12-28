# কর্ম ও কর্মীর জায়গা — ChatGPT App ও Search Visibility পরিকল্পনা

সর্বশেষ পর্যালোচনার তারিখ: 2026-12-29

## বর্তমান অবস্থা
- Public web app: https://kajer-sathi-bangladesh.web.app/
- Firebase project: kajer-sathi-bangladesh
- Existing app is a Firebase-hosted browser PWA; the repository currently has no MCP server or Apps SDK integration.
- SEO foundation is deployed: canonical URL, Bengali description, Open Graph/Twitter metadata, robots.txt, and a homepage sitemap.
- GitHub Actions on the latest SEO commit passed: app validation, Firebase security-rules tests, and Firebase deployment.
- The current sitemap contains only the homepage. Individual job detail URLs do not yet exist.
- Do not expose worker phone numbers, email addresses, identity documents, application messages, or private account data through public search or ChatGPT tools.

## ChatGPT app: proposed first release
Start with read-only discovery tools:
1. search_published_jobs — search currently published public jobs by title, category, location, and work type.
2. get_job_details — return only public fields for one published job.
3. search_workers — return only explicitly public worker profile fields (name, skills, area, short bio); never return phone/email or identity information.
4. open_marketplace — provide the official app URL.

Do not enable job posting, applications, payment submission, admin moderation, identity verification, or any other write action in the first release. Add those only after authentication, consent, permission checks, audit logging, and security review.

## Hosting and security requirements
- MCP server must use a stable public HTTPS endpoint.
- Prefer a free hosting tier, but confirm current limits and avoid enabling billable services without the owner's approval.
- Use a dedicated least-privilege service identity for server-side Firestore reads. Never put service-account keys or private secrets in the public repository or browser code.
- Apply rate limiting, input validation, strict field allowlists, and safe error responses.
- Public MCP tools must query only published jobs and public worker profile fields.
- The existing Firestore rules restrict worker reads to signed-in users; server-side access must not bypass this privacy intent by exposing extra fields.
- Provide a privacy policy and support contact before public submission.
- Complete OpenAI developer identity verification and submit the app for review. Approval, listing, ranking, and exposure to all ChatGPT users are not guaranteed.

## Google Search: job discovery roadmap
1. Build a public, crawlable detail page for each published job. It must show the same complete job information represented in structured data and must not require login to read.
2. Add valid JobPosting JSON-LD only to individual open job pages, never to the homepage or job-list page.
3. Exclude expired, closed, rejected, and unpublished jobs from public pages and the sitemap; remove or update structured data when a job closes.
4. Generate an accurate sitemap of canonical published-job URLs and last-modified dates.
5. Validate with Google's Rich Results Test and Search Console URL Inspection before requesting indexing.
6. Do not promise Google job-result placement; structured data only makes eligible pages candidates.

## Marketing rollout
- Keep the brand consistent: “কর্ম ও কর্মীর জায়গা”; English: “Kormo O Kormir Jayga”; slogan: “আপনার কাজ, আমার দক্ষতা।”
- Repeat the core trust message: worker/job-seeker registration and applications are free.
- Publish separate Facebook/YouTube creatives for (a) workers, (b) job seekers, and (c) employers.
- Do not publish claims that identity verification, automatic payments, government-job verification, or ChatGPT directory listing are live until each is implemented and independently tested.
- Track visits, registrations, completed profiles, real job posts, applications, and fraud reports before spending on ads.

## Release gates
- No public MCP release until the server, privacy policy, field-level access controls, and abuse protections are tested.
- No Google JobPosting markup until public job-detail pages meet Google's policies.
- No paid ads or paid promotion without explicit owner approval and a defined budget.
