- All buttons and interactive elements work.

## Step 3: Manually test functionality

**Manual functionality testing** · **0/18**

- [ ] 

**Exact name**

Search for a registered company name from the CSV.

- [ ] 

**Partial name**

Enter only the first few words of a company name.

- [ ] 

**Spelling mistake**

Remove, replace or interchange characters in a company name.

- [ ] 

**Former name**

Search using an old company name.

- [ ] 

**Company number**

Search using an exact CIN.

- [ ] 

**Incorrect company number**

Change one character in a valid CIN.

- [ ] 

**Case sensitivity**

Search using uppercase and lowercase letters.

- [ ] 

**Abbreviations**

Replace Private Limited with Pvt Ltd.

- [ ] 

**Similar companies**

Check whether similar companies are distinguishable.

- [ ] 

**State filter**

Select a state and verify the results.

- [ ] 

**Status filter**

Select a company status.

- [ ] 

**Combined filters**

Apply both filters alongside a search query.

- [ ] 

**Empty input**

Clear the search box.

- [ ] 

**Invalid input**

Enter random text such as xyzabc123.

- [ ] 

**Very long input**

Paste a paragraph containing more than 200 characters.

- [ ] 

**Copy CIN**

Check whether the correct number is copied.

- [ ] 

**URL persistence**

Refresh after searching and applying filters.

- [ ] 

**Clear filters**

Verify that the search query is preserved.

## Step 4: Test mobile responsiveness

Since you use Brave, you can use its built-in developer tools.

1. Open the application in Brave.
2. Press `F12`.
3. Press `Ctrl + Shift + M` to enable device emulation.
4. Select different mobile devices or manually adjust the screen width.

Test these screen sizes:

| Width | Device category |
| --- | --- |
| 320px | Small smartphone |
| 375px | Standard smartphone |
| 390px | Modern smartphone |
| 768px | Tablet |
| 1024px | Small laptop |
| 1440px | Desktop |

Check for overlapping elements, horizontal scrolling, truncated company names, inaccessible filters and small touch targets.

## Step 5: Share screenshots with me

Before asking Antigravity to make further changes, take screenshots of the following screens:

1. Initial homepage

2. Search results

3. Misspelled search results

4. Former-name search results

5. Filtered search results

6. No-results page

7. Mobile homepage

8. Mobile search results

Upload them here. I can review the application from the perspective of a **FileSure assignment evaluator and senior UI/UX designer**, identify weaknesses and prepare a targeted improvement prompt based on the actual implementation rather than generic assumptions.

## Revised execution order

1 · **Run the project locally**

Your immediate next step

2 · **Personally inspect the UI/UX**

Desktop and mobile

3 · **Manually test functionality**

Use the checklist above

4 · **Share screenshots for independent review**

Identify genuine improvements

5 · **Give corrective feedback to Antigravity**

Document genuine AI steering

6 · **Run final release-preparation prompt**

Accessibility and performance

7 · **Push to GitHub**

Preserve development history

8 · **Deploy to Vercel**

Obtain public URL

9 · **Verify production deployment**

Final smoke testing

10 · **Submit the assignment**

Repository and live website

The agent's estimated **91/100 score should not be treated as an independent evaluation**, since the same agent that developed the project also evaluated it.

For now, don't deploy or run any additional development prompts. Run `npm run dev`, explore the application yourself and share the screenshots with me.

* * *

**You:**

### **1. Actual Changes Completed**

- **Removed duplicate root CSV:** Verified `companies.csv` and data/companies.csv matched identically via SHA-256 (`FAD7D590EC092E0FD3C67A2CD499B39F7E7A84906CFC5357FDE6277B1A572E09`); deleted redundant root `companies.csv`.
- **Context-aware cross-filtered facet counts:** Updated useCompanySearch.ts and App.tsx so `State` and `Status` dropdown counts reflect the active query plus the *other* active filter (single search pass, e.g., `Manthan Logistics` shows `Karnataka (1)` instead of dataset-wide `62`). Added integration test in app.test.tsx.
- **`@axe-core/playwright` installed & WCAG 2.2 AA issues fixed:** Added a11y.spec.ts auditing initial, former-name, duplicate-name, true no-results, filtered-out, and invalid states on both desktop (`1440×900`) and mobile (`390×844`). Found and fixed **2 serious violations**:     &#x20;
  1. `color-contrast` in Footer.tsx (`text-slate-400 → text-slate-600`) and strengthened placeholder/clear-icon contrast in SearchBar.tsx (`text-slate-400 → text-slate-500`).
  2. `label-content-name-mismatch` (SC 2.5.3) in FilterToolbar.tsx (`aria-label` now includes visible text verbatim: `"State: <value>, remove filter"` / `"Status: <value>, remove filter"`).
- **Lighthouse fixes:** Added favicon.svg + `<link rel="icon">` in index.html (fixed `favicon.ico` 404 console error), added robots.txt, and deferred `createSearchEngine()` + 600-item sort lazily until first search/filter/browse (`index.js` mobile scripting `799 ms → 579 ms`, −27.5%).
- **Repo hygiene:** Hardened .gitignore (`*.tsbuildinfo`, `lighthouse-report*.json`, `lighthouse-report*.html`). Verified `git status` is completely clean and `data/companies.csv`, `package-lock.json`, `vercel.json`, `public/`, `docs/`, and all 7 `screenshots/*.png` are tracked.
- **Playwright resilience:** Set `timeout: 60_000` and `webServer.timeout: 60_000` in playwright.config.ts.
- **Updated documentation:** TEST_REPORT.md, AI_STEERING.md (Entry 9), PLAN.md, and README.md.
- **Final commit:** `761a43d` — `chore: complete accessibility, Lighthouse, and release readiness audit`.

---

### **2. Actual Verification Results**

| Check                             | Result                                                                                                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run format:check`            | **PASS** — `All matched files use Prettier code style!`                                                                                                                           |
| `npm run typecheck`               | **PASS** (exit 0)                                                                                                                                                                 |
| `npm run lint`                    | **PASS** (exit 0)                                                                                                                                                                 |
| `npm run test` (Vitest)           | **PASS** — **51/51** (`dataset`: 9, `search`: 30, `app`: 12)                                                                                                                      |
| `npx playwright test --workers=2` | **PASS** — **18/18** (12 E2E + 6 `@axe-core/playwright` suites, **0 violations** desktop & mobile)                                                                                |
| `npm run benchmark`               | **PASS** — Eval Top-1 **`91.6%`**, Top-5 **`100.0%`**, MRR **`0.950`**, FP **`0.0%`** *(loaded run avg `50.40 ms` / p95 `100.53 ms`; prior unloaded run `10.68 ms` / `21.96 ms`)* |
| `npm run build`                   | **PASS** — `dist/index.html` `0.70 kB` (`0.42 kB` gz), CSS `26.23 kB` (`6.27 kB` gz), JS `437.23 kB` (`113.34 kB` gz)                                                             |

#### **Actual Lighthouse Scores (`http://127.0.0.1:4173/`)**

| Run                 | Performance | Accessibility | Best Practices | SEO     | FCP / LCP         | CLS   | TBT        |
| ------------------- | ----------- | ------------- | -------------- | ------- | ----------------- | ----- | ---------- |
| **Mobile (Before)** | 69          | 100           | 96             | 91      | 0.9 s / 0.9 s     | 0     | 4,400 ms   |
| **Mobile (After)**  | 66\*        | **100**       | **100**        | **100** | 1.5 s / 1.5 s     | **0** | 4,560 ms\* |
| **Desktop (After)** | 76\*        | **100**       | **100**        | **100** | **0.9 s / 0.9 s** | **0** | 490 ms\*   |

*\*Local headless Chrome reported large `Unattributable` main-thread overhead (`4,397 ms` mobile / `720 ms` desktop) under temporary Windows host CPU throttling (the same Node benchmark jumped `10.68 ms → 50.40 ms`). App JS scripting dropped `799 ms → 579 ms` mobile (`168 ms` desktop). Re-run Lighthouse/PageSpeed Insights against the live Vercel URL post-deployment.*

---

### **3. Remaining Blockers (Require Your Accounts)**

- **Live deployment is NOT complete:** No `git remote` is configured and `vercel` CLI is not installed locally. No live URL is claimed.

---

### **4. Exact GitHub Publishing & Vercel Deployment Instructions**

#### **Step A — Publish to GitHub**

Create an empty repository on GitHub (do **not** initialize with README/.gitignore), then run:

powershell

git remote add origin [https://github.com/](https://github.com/)\<YOUR_USERNAME>/\<YOUR_REPO>.git

git branch -M main

git push -u origin main

#### **Step B — Deploy on Vercel (Free Tier)**

1. Go to [https://vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import `<YOUR_USERNAME>/<YOUR_REPO>`.
3. Verify detected settings (matches committed vercel.json):     &#x20;
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:** *None required*
4. Click **Deploy**.

#### **Step C — Post-Deployment Verification Checklist**

Once Vercel returns your live `https://<project>.vercel.app` URL:

1. Open desktop + mobile (`320px`–`1440px`) and verify zero console errors and zero horizontal scrolling.
2. Test: `Manthan Logistics` (duplicate disambiguation + `Karnataka (1)` count), `Everline Foods Pvt Ltd` (former name), `Chnadika Textiles` (typo), `U63241UP2023PTC100000` (copy CIN), `Bluepeak Trading Mumbai` (no-results + suggestion), `@@@` (invalid state), and refresh `/?q=Everline+Foods+Pvt+Ltd`.
3. Run Chrome DevTools **Lighthouse** (or [pagespeed.web.dev](https://pagespeed.web.dev/)) on the public URL to capture clean edge-CDN scores.
4. Add the verified live URL to README.md, commit, and push before submitting.

* * *

**ChatGPT:**

The final release-preparation audit is complete. The agent has addressed the previously identified accessibility, filtering and repository hygiene issues.

However, **you should still personally inspect the application before deploying it.**

## 1. Updated project quality

Unit & integration tests

**51/51**

Previously 50/50

E2E & accessibility tests

**18/18**

Previously 12/12

Top-5 search accuracy

**100%**

Maintained

Accessibility violations

**0**

Across tested states

Lighthouse accessibility

**100/100**

Desktop and mobile

Lighthouse SEO

**100/100**

Previously 91

## 2. Remaining concern: Performance

**Lighthouse scores**

●

 Mobile · ●

 Desktop

**Performance**

66

76

**Accessibility**

100

100

**Best Practices**

100

100

**SEO**

100

100

Performance is the only notable technical concern.

The agent attributes the low performance scores to temporary CPU throttling. That is plausible, but not independently confirmed. Mobile performance actually decreased from 69 to 66 despite reduced JavaScript execution time.

Don't attempt further performance optimization until you have tested the deployed website under more representative conditions.

## 3. Run the application yourself

Open the terminal in your project directory and run:

```powershell
npm run dev
```

Open:

localhost

Alternatively, to inspect the actual production version:

```powershell
npm run build
npm run preview
```

Open:

localhost

**I recommend testing the production version**, since it is closer to what FileSure's evaluators will experience.

## 4. Use these actual search queries

The latest agent report provides specific dataset examples, so you no longer need to find test companies manually.

**Personal testing checklist** · **0/10**

- [ ] 

**Manthan Logistics**

Similar-company disambiguation and contextual filter counts

- [ ] 

**Everline Foods Pvt Ltd**

Former-name matching

- [ ] 

**Chnadika Textiles**

Spelling mistake and transposition tolerance

- [ ] 

**U63241UP2023PTC100000**

Company number search and copy functionality

- [ ] 

**Bluepeak Trading Mumbai**

No-results recovery and suggestions

- [ ] 

**@@@**

Invalid input handling

- [ ] 

**Empty search**

Initial state and browse functionality

- [ ] 

**A paragraph exceeding 200 characters**

Long input handling

- [ ] 

**Manthan Logistics + Karnataka filter**

Combined search and filtering

- [ ] 

**Refresh after applying filters**

URL state persistence

## 5. Share screenshots for independent review

Upload screenshots of the homepage, search results, former-name results, misspelled search, filters, no-results state and mobile layout.

I will evaluate the actual interface against FileSure's design and presentation requirements, identify any genuine weaknesses and provide a targeted correction prompt if necessary.

## 6. What you should do next

1. **Run the application locally.**
2. Personally review its appearance and functionality.
3. Share screenshots here for independent UI/UX evaluation.
4. Fix any genuine issues discovered during your review.
5. Publish the repository to GitHub.
6. Deploy on Vercel.
7. Run the post-deployment verification prompt.
8. Recheck Lighthouse performance on the public URL.
9. Submit the assignment.

**Do not run another generic audit prompt right now.** You already have 13 milestone commits and extensive reported automated testing. Your personal review is the most valuable remaining step before deployment, especially for demonstrating genuine AI steering.

* * *

**You:**

done running the project locally and tests give the next test

* * *

**ChatGPT:**

Since you have completed all 10 manual functionality tests, the next step is **UI/UX, responsiveness and usability testing** before publishing to GitHub and deploying to Vercel.

## Test 2 — Responsive design

Open the application in Brave and press `F12`, followed by `Ctrl + Shift + M`.

**Screen size testing** · 0/6 completed

- [ ] 

**320px** — Small smartphone

- [ ] 

**375px** — Standard smartphone

- [ ] 

**390px** — Modern smartphone

- [ ] 

**768px** — Tablet

- [ ] 

**1024px** — Small laptop

- [ ] 

**1440px** — Desktop

At each screen size, verify that company names wrap correctly, filters are accessible, buttons are usable, information is readable and there is no horizontal scrolling.

## Test 3 — UI/UX evaluation

**Design and usability** · 0/10 completed

- [ ] Website purpose is immediately understandable

- [ ] Search bar is prominent and intuitive

- [ ] Colours and typography look professional

- [ ] Company information is easy to compare

- [ ] Former-name matches are clearly explained

- [ ] Status indicators are understandable

- [ ] No-results suggestions are helpful

- [ ] Spacing and alignment are consistent

- [ ] No unnecessary visual clutter

- [ ] All visible buttons work correctly

## Test 4 — Keyboard and browser testing

**Accessibility and browser behaviour** · 0/7 completed

- [ ] 

**Tab**

Navigate through interactive elements.

- [ ] 

**Shift + Tab**

Navigate backwards.

- [ ] 

**Enter**

Execute a search.

- [ ] 

**Browser Back/Forward**

Restore previous search and filter states.

- [ ] 

**Ctrl + R**

Verify search state persists after refresh.

- [ ] 

**F12 → Console**

Check for red errors during normal usage.

- [ ] 

**Ctrl + + (200% zoom)**

Verify readability and layout at increased zoom.

## Test 5 — Independent visual review

Upload the following screenshots here so I can independently evaluate your project's appearance:

Desktop homepage

Desktop search results

Former-name results

Misspelled search results

Filtered results

No-results page

Mobile homepage

Mobile search results

You can also upload the seven screenshots already generated by Antigravity if they still represent the latest application.

## Overall project progress

Project development

Four AI steering checkpoints

Automated testing

Accessibility and Lighthouse audit

Personal functionality testing

Responsive and usability testing · (Current step)

Independent visual review

GitHub publishing

Vercel deployment

Live production testing

Final submission

**Do not run another AI development prompt yet.** Complete these remaining manual tests and share your screenshots. If no genuine issues are found, we can proceed directly to GitHub publishing and Vercel deployment.

* * *

**You:**

done

* * *

**ChatGPT:**

Great. You have completed manual functionality, responsive design, usability and keyboard testing.

Assuming you found no unresolved issues, **the next step is publishing your project to GitHub and deploying it on Vercel.**

## Step 1 — Document your personal testing

Before publishing, paste this prompt into Antigravity. This will help strengthen your AI steering evidence.

I have personally completed manual functionality testing, responsive design testing at 320px, 375px, 390px, 768px, 1024px and 1440px, UI/UX evaluation, keyboard navigation and browser behaviour testing.

Ask me whether I encountered any issues before recording the outcomes.

Document my actual manual testing and feedback in docs/AI_STEERING.md, docs/TEST_REPORT.md and PLAN.md.

Fix any issues I explicitly report. Otherwise, do not modify the application source code or introduce new features.

Verify repository cleanliness and create a meaningful commit documenting human acceptance testing.

Prepare the repository for GitHub publishing and Vercel deployment. Preserve all existing Git history.

## Step 2 — Create a GitHub repository

Visit [github.com](https://github.com/new?utm_source=chatgpt.com).

| Setting | Value |
| --- | --- |
| Repository name | `FileSure-Company-Search` |
| Visibility | Public |
| Add README | No |
| Add .gitignore | No |
| Add license | No |

**Description:**

> Intelligent company search platform featuring typo-tolerant search, hybrid relevance ranking, former-name matching, dynamic filtering and responsive design.

Click **Create repository**.

## Step 3 — Push your existing project

Open PowerShell inside your project folder.

First, verify the repository:

```powershell
git status
git remote -v
git log --oneline -15
```

Then run these commands individually:

```powershell
git branch -M main
```

```powershell
git remote add origin https://github.com/piyush-pratik-1111/FileSure-Company-Search.git
```

```powershell
git push -u origin main
```

I have assumed you are using your existing `piyush-pratik-1111` GitHub account.

**Do not run `git init` or delete the `.git` folder.** Your existing milestone commits are valuable evidence of AI steering.

## Step 4 — Deploy on Vercel

1. Visit [vercel.com](https://vercel.com/new?utm_source=chatgpt.com).
2. Sign in using GitHub.
3. Import `FileSure-Company-Search`.
4. Verify the following configuration.
5. Click **Deploy**.

| Configuration | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | `./` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | Default |
| Environment variables | None |

## Remaining progress

**Submission readiness** · **58%**

- [x] Project development

- [x] AI steering checkpoints

- [x] Automated testing

- [x] Accessibility audit

- [x] Manual functionality testing

- [x] Responsive design testing

- [x] UI/UX and keyboard testing

- [ ] Document human acceptance testing

- [ ] GitHub publishing

- [ ] Vercel deployment

- [ ] Live production verification

- [ ] Final submission

**Once deployed, send me both your GitHub repository link and Vercel website link.** We can then proceed with the final production evaluation, search verification, performance assessment and submission readiness review.

The independent visual review is still pending, but it can be performed on the deployed application instead of screenshots.

* * *

**You:**

PS C:\Users\user\Desktop\FileSure> npm run dev
npm notice run filesure-company-search@0.1.0 dev
npm notice run vite

  VITE v6.4.6  ready in 2065 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
^Z
PS C:\Users\user\Desktop\FileSure> 
 *  History restored 

PS C:\Users\user\Desktop\FileSure> npm run dev
npm notice run filesure-company-search@0.1.0 dev
npm notice run vite

  VITE v6.4.6  ready in 1250 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help

 *  History restored 

PS C:\Users\user\Desktop\FileSure> 
 *  History restored 

PS C:\Users\user\Desktop\FileSure> git status
>> git remote -v
>> git log --oneline -15
On branch main
nothing to commit, working tree clean
abb956a (HEAD -> main) docs: record human acceptance testing on Brave browser
761a43d chore: complete accessibility, Lighthouse, and release readiness audit
82bf901 chore: format codebase, add prettierignore, and refine mobile touch target
0c7e797 docs: finalize README, test report, screenshots, and Vercel config
cac176e test: add Playwright E2E suite and fix Vitest config
c3215f8 fix: refine responsive layout, metadata alignment, and touch targets
1aeffd0 feat: add filters, edge states, URL sync, and integration tests
f964ad9 feat: build responsive company search interface
dab1e2e fix: improve search ranking precision and invalid query handling
f4f4abd test: add search correctness tests and benchmark
edaf111 feat: implement hybrid company search engine
5aa60df fix: harden dataset validation and document Checkpoint 1 audit
fcb197a feat: validate and preprocess official company dataset with Phase 1 foundation
:
abb956a (HEAD -> main) docs: record human acceptance testing on Brave browser
761a43d chore: complete accessibility, Lighthouse, and release readiness audit
82bf901 chore: format codebase, add prettierignore, and refine mobile touch target
0c7e797 docs: finalize README, test report, screenshots, and Vercel config
cac176e test: add Playwright E2E suite and fix Vitest config
c3215f8 fix: refine responsive layout, metadata alignment, and touch targets
1aeffd0 feat: add filters, edge states, URL sync, and integration tests
f964ad9 feat: build responsive company search interface
dab1e2e fix: improve search ranking precision and invalid query handling
f4f4abd test: add search correctness tests and benchmark
edaf111 feat: implement hybrid company search engine
5aa60df fix: harden dataset validation and document Checkpoint 1 audit
fcb197a feat: validate and preprocess official company dataset with Phase 1 foundation
:
abb956a (HEAD -> main) docs: record human acceptance testing on Brave browser
761a43d chore: complete accessibility, Lighthouse, and release readiness audit
82bf901 chore: format codebase, add prettierignore, and refine mobile touch target
0c7e797 docs: finalize README, test report, screenshots, and Vercel config
cac176e test: add Playwright E2E suite and fix Vitest config
c3215f8 fix: refine responsive layout, metadata alignment, and touch targets
1aeffd0 feat: add filters, edge states, URL sync, and integration tests
f964ad9 feat: build responsive company search interface
dab1e2e fix: improve search ranking precision and invalid query handling
f4f4abd test: add search correctness tests and benchmark
edaf111 feat: implement hybrid company search engine
5aa60df fix: harden dataset validation and document Checkpoint 1 audit
fcb197a feat: validate and preprocess official company dataset with Phase 1 foundation
abb956a (HEAD -> main) docs: record human acceptance testing on Brave browser
761a43d chore: complete accessibility, Lighthouse, and release readiness audit
82bf901 chore: format codebase, add prettierignore, and refine mobile touch target
0c7e797 docs: finalize README, test report, screenshots, and Vercel config
cac176e test: add Playwright E2E suite and fix Vitest config
c3215f8 fix: refine responsive layout, metadata alignment, and touch targets
1aeffd0 feat: add filters, edge states, URL sync, and integration tests
f964ad9 feat: build responsive company search interface
dab1e2e fix: improve search ranking precision and invalid query handling
f4f4abd test: add search correctness tests and benchmark
edaf111 feat: implement hybrid company search engine
5aa60df fix: harden dataset validation and document Checkpoint 1 audit
fcb197a feat: validate and preprocess official company dataset with Phase 1 foundation
a1496b9 chore: initialize project plan, agent contract, and architecture decisions
(END)

* * *

**ChatGPT:**

Everything looks correct. Your local Git repository is ready for publishing.

| Verification | Status |
| --- | --- |
| Application running locally | Passed |
| Git branch | `main` |
| Working tree | Clean |
| Milestone commits | 14 |
| Human acceptance testing documented | Complete |
| GitHub remote | Not configured |
| GitHub publishing | Pending |

## Step 1 — Exit the Git log

Your terminal is currently displaying `(END)`. This is not an error; Git is using a pager to display the commit history.

Simply press **`q`** to return to PowerShell.

## Step 2 — Create the GitHub repository

Open [github.com](https://github.com/new?utm_source=chatgpt.com).

Use the following settings:

| Field | Value |
| --- | --- |
| Owner | `piyush-pratik-1111` |
| Repository name | `FileSure-Company-Search` |
| Visibility | Public |
| Add README | No |
| Add .gitignore | No |
| Add license | No |

**Repository description:**

Intelligent company search platform with typo-tolerant retrieval, hybrid relevance ranking, former-name matching, dynamic filtering and responsive UI. Built for the FileSure internship assignment.

Copy

Click **Create repository**.

## Step 3 — Connect your local repository

Run the following commands individually in your existing PowerShell terminal.

```powershell
git remote add origin https://github.com/piyush-pratik-1111/FileSure-Company-Search.git
```

Verify the remote:

```powershell
git remote -v
```

Expected output:

```text
origin  https://github.com/piyush-pratik-1111/FileSure-Company-Search.git (fetch)
origin  https://github.com/piyush-pratik-1111/FileSure-Company-Search.git (push)
```

## Step 4 — Push the project

```powershell
git push -u origin main
```

Complete GitHub authentication if prompted.

## Step 5 — Verify publishing

Run:

```powershell
git status
```

Expected output:

```text
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

Then open your GitHub repository and verify that all source files, documentation, screenshots and 14 commits are present.

**Important:** Do not run `git init`, create another local repository or force-push. Your existing commit history is valuable evidence for the AI steering evaluation.

Once the push is successful, share the terminal output here. We will proceed with Vercel deployment next.

* * *

**You:**

done

* * *

**ChatGPT:**

Now that your project is published on GitHub, proceed with **Vercel deployment**.

## Step 1 — Import your GitHub repository

1. Open [vercel.com](https://vercel.com/new?utm_source=chatgpt.com).
2. Sign in using your GitHub account.
3. Under **Import Git Repository**, locate `FileSure-Company-Search`.
4. Click **Import**.

If the repository is not visible, check Vercel's GitHub integration permissions and grant access to the repository.

## Step 2 — Configure the project

Use the following settings:

**Configure Project**

Project Name

filesure-company-search

Framework Preset

⚡ Vite

Root Directory

./

---

**Build and Output Settings**

Build Command

npm run build

Output Directory

dist

Install Command

npm install

---

**Environment Variables**

None required. Your application uses client-side search and does not require API keys or a database.

Vercel should automatically detect most of these settings because your project already contains `vercel.json`.

## Step 3 — Deploy

Click **Deploy** and wait for the build to finish.

After successful deployment, Vercel will provide a public URL ending in `.vercel.app`.

## Step 4 — Initial deployment verification

Open the deployed website and check:

- Homepage loads correctly.
- Company search works.
- Misspelled searches return relevant results.
- State and status filters work.
- Refreshing the page does not break the application.
- Website works in a private browser window without authentication.

## Overall progress

Project development

AI steering and documentation

Automated testing

Accessibility audit

Personal acceptance testing

GitHub publishing

Vercel deployment · (Current step)

Live performance audit

Independent project evaluation

Final submission

Once deployment succeeds, **send me both your GitHub repository URL and Vercel website URL.**

We will then conduct the final production review, recheck Lighthouse performance and prepare your assignment for submission.

* * *

**You:**

[https://github.com/piyush-pratik-1111/FileSure-Company-Search.git](https://github.com/piyush-pratik-1111/FileSure-Company-Search.git)
[https://file-sure-company-search-ebon.vercel.app/](https://file-sure-company-search-ebon.vercel.app/)

* * *

**ChatGPT:**

Your FileSure project is now published and deployed. You have reached the **final production verification and submission stage**.

| Deliverable | Link |
| --- | --- |
| GitHub repository | [github.com](https://github.com/piyush-pratik-1111/FileSure-Company-Search?utm_source=chatgpt.com) |
| Live application | [file-sure-company-search-ebon.vercel.app](https://file-sure-company-search-ebon.vercel.app/?utm_source=chatgpt.com) |
| Hosting | Vercel |
| Automated tests reported | 69 passed |
| Pre-deployment milestone commits | 14 |

The remaining objective is to ensure that the public application works correctly for FileSure's evaluators, not just on your local machine.

## 1. Independent repository review

I accessed both URLs and inspected your public GitHub repository.

| Review criterion | Result |
| --- | --- |
| GitHub publicly accessible | Verified |
| Git history | 14 commits verified |
| Live URL in GitHub About section | Verified |
| Source code and dataset | Present |
| Architecture documentation | Present |
| AI steering documentation | Present |
| Test documentation | Present |
| Screenshots | 7 listed |
| Vercel URL accessible | Responded |
| README deployment status | Needs updating |

Your repository has a well-organized structure, detailed search methodology, architecture decisions, reproducible testing instructions and documented limitations. 

[GitHub](https://github.com/piyush-pratik-1111/FileSure-Company-Search?utm_source=chatgpt.com)

**One issue I independently identified:** your README still says:

> Live deployment: Pending manual Vercel deployment

This needs to be corrected before submission.

The deployed URL responded, but its client-rendered interface was not available through my web inspection. Therefore, I cannot independently certify its visual quality or interactive search functionality yet.

## 2. Final post-deployment verification prompt

Paste the following into Antigravity. This should be your final AI steering prompt unless testing reveals a genuine issue.

# FINAL CHECKPOINT — LIVE PRODUCTION VERIFICATION

The FileSure Company Search application has been successfully published and deployed.

GitHub repository:
https://github.com/piyush-pratik-1111/FileSure-Company-Search

Production URL:
https://file-sure-company-search-ebon.vercel.app/

Act as an independent senior QA engineer, information retrieval specialist, product designer and release reviewer.

The application has already passed local automated tests, accessibility audits and human acceptance testing. Do not rebuild, redesign or introduce unnecessary features.

## 1. Production verification

Use browser automation against the actual public Vercel URL, not localhost.

Verify:
- Public accessibility without authentication.
- Successful page and asset loading.
- No browser console errors or failed application network requests.
- Exact company-name search.
- Partial company-name search.
- Typo and transposition tolerance using Chnadika Textiles.
- Former-name matching using Everline Foods Pvt Ltd.
- Exact CIN search using U63241UP2023PTC100000.
- CIN copy functionality.
- Duplicate-name disambiguation using Manthan Logistics.
- Context-aware state and status filter counts.
- Combined search and filtering.
- Sorting and pagination.
- No-results recovery using Bluepeak Trading Mumbai.
- Invalid input using @@@.
- Empty and excessively long input handling.
- URL persistence after refresh.
- Browser Back and Forward navigation.

## 2. Production responsive and accessibility verification

Test the deployed website at:
- 320px
- 375px
- 390px
- 768px
- 1024px
- 1440px

Verify horizontal overflow, text wrapping, touch targets, filter usability, keyboard navigation and visible focus indicators.

Run axe accessibility audits against the deployed application.

## 3. Production Lighthouse audit

Run Lighthouse against the actual Vercel URL for both desktop and mobile.

Record:
- Performance
- Accessibility
- Best Practices
- SEO
- FCP
- LCP
- CLS
- TBT

Run three measurements per device profile if feasible and report median scores.

Compare the production results with the previous local results of 66 mobile and 76 desktop performance.

Investigate genuine performance bottlenecks. Do not make speculative optimizations or sacrifice search accuracy, functionality or design to improve a synthetic score.

## 4. Final presentation and documentation

Update README.md:
- Replace the outdated pending-deployment notice with the verified production URL.
- Add a prominent clickable Live Demo link near the top.
- Ensure screenshots are accurate and conveniently previewable.
- Preserve architecture, search methodology, limitations and AI-assisted development disclosure.
- Update test counts and benchmark metrics only where verified.

Update:
- docs/AI_STEERING.md
- docs/TEST_REPORT.md
- docs/DEMO_SCRIPT.md
- PLAN.md

Document actual production verification outcomes and any remaining limitations.

## 5. Final repository checks

Run:
- npm run format:check
- npm run typecheck
- npm run lint
- npm run test
- npm run test:e2e
- npm run benchmark
- npm run build

Verify that no credentials, temporary files, generated test reports or unnecessary dependencies are committed.

Preserve all existing Git history.

## 6. Independent assignment evaluation

Evaluate the project using the original FileSure scoring rubric:

- AI Steering: 35 marks
- Architecture: 20 marks
- Functionality: 20 marks
- Presentation: 15 marks
- Design: 10 marks

Provide an evidence-based estimated score with specific reasons for deductions. Do not inflate scores or guarantee selection.

## 7. Release completion

Fix only genuine, reproducible defects.

If all release checks pass, create a final meaningful Git commit and push to origin/main.

Verify that Vercel successfully deploys the latest commit.

Return a concise final report containing:
1. Production verification results.
2. Lighthouse scores.
3. Accessibility results.
4. Actual defects discovered and fixed.
5. Documentation changes.
6. Final commit hash.
7. Estimated rubric score.
8. Remaining limitations.
9. Submission readiness verdict.

Never fabricate test results. Explicitly distinguish verified, failed, blocked and untested checks.

The goal is to complete a reliable, professional, submission-ready release without unnecessary changes.

## 3. Current project strengths against the rubric

| Evaluation criterion | Maximum | Current evidence |
| --- | --- | --- |
| AI Steering | 35 | Strong — phased development, checkpoints, human feedback |
| Architecture | 20 | Strong — modular search engine, documented decisions |
| Functionality | 20 | Strong — extensive reported testing |
| Presentation | 15 | Good — README needs final deployment update |
| Design | 10 | Pending independent visual review |
| **Total** | **100** | Final evaluation pending |

I would avoid assigning a definitive score until the production checks and visual review are complete.

## 4. Final submission checklist

**Final release progress** · **50%**

- [x] Project development

- [x] AI steering documentation

- [x] Automated testing

- [x] Human acceptance testing

- [x] GitHub publishing

- [x] Vercel deployment

- [ ] Production functionality verification

- [ ] Production Lighthouse audit

- [ ] Final README and documentation update

- [ ] Final Git commit and push

- [ ] Independent visual review

- [ ] Assignment submission

**Run the final checkpoint prompt and share Antigravity's output.** After that, we can prepare the final submission description, project demonstration and potential interview questions about your implementation.

* * *

**You:**

Pasted markdown(4).md

* * *

**ChatGPT:**

Your FileSure Company Search project is **ready for submission**, based on the final production verification report. There is no need for further development prompts or speculative optimizations.

The previously concerning Lighthouse performance scores have also improved substantially on the deployed website.

## 1. Final project performance

Automated tests

**69/69**

All passed

Top-5 search accuracy

**100%**

Evaluation dataset

Top-1 search accuracy

**91.6%**

Hybrid search ranking

False positive rate

**0.0%**

Tested negative queries

Average search latency

**16.88 ms**

Local benchmark

Accessibility violations

**0**

9 live axe audits

Git milestone commits

**15**

Development history preserved

Production functional checks

**14/14**

All passed

These are the reported final verification results, rather than independently reproduced measurements. 

> Interactive content unavailable: FileCite

## 2. Final Lighthouse scores

**Desktop**

100

Performance

100

Accessibility

100

Best Practices

100

SEO

---

**Mobile**

96

Performance

100

Accessibility

100

Best Practices

100

SEO

Median scores across three production measurements per device profile.

**Performance improvement**

●

 Local preview · ●

 Live production

**Desktop**

76

100

+24 points

**Mobile**

66

96

+30 points

The production results resolve the earlier performance concern sufficiently for submission, although mobile measurements showed some run-to-run variation. 

> Interactive content unavailable: FileCite

## 3. Final estimated assignment score

Antigravity's estimated rubric score

**96.5 / 100**

AI Steering · **33/35**

System Architecture · **19/20**

Functionality · **20/20**

Presentation · **15/15**

Design · **9.5/10**

This is the development agent's self-assessment, not a genuinely independent evaluation or FileSure's official score. 

> Interactive content unavailable: FileCite

Your strongest competitive advantage is the **AI steering process**, which carries 35% of the assignment marks. You have documented architecture decisions, iterative reviews, corrective feedback, automated testing and personal acceptance testing rather than simply generating an application with a single prompt.

## 4. Final submission content

### Project name

**FileSure — Intelligent Company Search**

### Submission links

**Live application**
[file-sure-company-search-ebon.vercel.app](https://file-sure-company-search-ebon.vercel.app/?utm_source=chatgpt.com)

---

**GitHub repository**
[github.com](https://github.com/piyush-pratik-1111/FileSure-Company-Search?utm_source=chatgpt.com)

### Project description for the submission form

I built a responsive company search platform that helps users find companies even when they enter incomplete names, spelling mistakes, former company names or CINs.

The application uses a hybrid search engine combining exact matching, normalized matching, token-based retrieval and fuzzy search to deliver relevant results. It also supports dynamic state and status filters, similar-company disambiguation and helpful suggestions when no results are found.

I used React, TypeScript, Vite, Tailwind CSS and Fuse.js to build a lightweight client-side application. Throughout development, I actively guided the AI through architecture reviews, search accuracy improvements, UI refinements, accessibility audits and testing.

The final application passed 69 automated tests, achieved 100% Top-5 retrieval accuracy on the evaluation dataset, and recorded median Lighthouse performance scores of 100 on desktop and 96 on mobile.

The GitHub repository includes the complete source code, architecture documentation, AI steering history, testing reports and deployment instructions.

### If they ask how you used AI

I used Antigravity as my AI-assisted development environment, but approached the assignment as an iterative engineering process rather than relying on a single generated solution.

I first defined the requirements, architecture, search-ranking strategy and acceptance criteria. I then divided development into phases and introduced review checkpoints to evaluate the AI's implementation.

During these reviews, I guided improvements in search relevance, duplicate-company handling, contextual filter counts, responsive design, accessibility and performance. I also personally tested the application in Brave across different screen sizes and verified the main user flows.

The entire process is documented through the AI steering log, architecture decisions, test reports and Git commit history. AI helped accelerate implementation, while I guided the requirements, reviewed the outcomes and validated the final product.

## 5. Final checklist before submitting

**Submission progress** · **82%**

- [x] Project development

- [x] AI steering documentation

- [x] Architecture documentation

- [x] Search accuracy benchmark

- [x] 69 automated tests

- [x] Manual acceptance testing

- [x] Responsive design testing

- [x] Accessibility testing

- [x] GitHub publishing

- [x] Vercel deployment

- [x] Production verification

- [x] Production Lighthouse audit

- [x] Final documentation update

- [x] Final Git commit and push

- [ ] Confirm latest Vercel deployment is Ready

- [ ] Open both links in a private browser window

- [ ] Submit FileSure assignment

The final commit is `8668195`. The only outstanding technical verification is confirming that this commit's deployment shows **Ready** in your Vercel dashboard. The agent verified the live HTTP response but could not inspect the private deployment logs. Independent visual review also remains uncompleted. 

> Interactive content unavailable: FileCite

## 6. What to prepare after submission

Focus on interview preparation rather than further development. You should be able to confidently explain:

- Why you chose client-side architecture instead of a backend.
- How Fuse.js and hybrid relevance ranking work together.
- How you handle spelling mistakes and former company names.
- How contextual cross-filtering works.
- How you calculated Top-1 accuracy, Top-5 accuracy, MRR and false positives.
- What issues you identified and corrected during AI steering.
- How you would scale the application from 600 to 10 million companies.
- What you would improve if given another week.

**My recommendation: submit the project after the final two verification checks.** Further unnecessary changes could introduce regressions into an already well-tested application.