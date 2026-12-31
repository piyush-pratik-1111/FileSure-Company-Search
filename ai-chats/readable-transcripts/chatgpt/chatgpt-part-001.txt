**You:**

i have got an assignment from a company to make project for internship selection.

analyze the below task description and give me a prompt to make that project using tools like codex or antigravity in 2 days

## The task: build a company search

People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:

- Find companies by name, old name or company number, even with a spelling mistake
- Show enough to tell two similar companies apart
- Filter by state and status
- Make it clear when nothing matches, and what to try next

[**Download the company list (CSV)**](https://careers.filesure.in/public/data/companies.csv)



Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).



**How we assess the project.** AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

- How clear and pleasant it is to use, the first time, with no instructions
- Layout, typography, spacing and colour
- How it looks and works on a phone as well as on a laptop
- What it shows when the input is empty, wrong, or very long

* * *

**ChatGPT:**

# FileSure Internship Assignment — Project Strategy & Master Prompt

This assignment is not just about building a search bar. FileSure is evaluating your ability to **steer AI coding agents, make architectural decisions, solve real-world search problems and deliver a production-quality product.**

Since you have only two days, I recommend building a lightweight, high-quality application rather than overengineering it with a backend, database or unnecessary AI integrations.

You should aim to make the application look like an actual company discovery tool that FileSure could integrate into its website.

## 1. Understanding the evaluation criteria

**AI Steering** · **35/100**

**System Architecture** · **20/100**

**Functionality** · **20/100**

**Presentation** · **15/100**

**Design** · **10/100**

The most important observation is that **AI steering and system architecture together account for 55% of the total score.**

Simply generating a visually attractive website using Antigravity will not be enough. You should demonstrate:

- Structured instructions and effective AI agent supervision.
- Documented architectural decisions and their trade-offs.
- Intelligent search ranking and typo tolerance.
- Automated testing and evidence of validation.
- Meaningful Git commits showing development progression.
- Professional UI/UX with attention to edge cases.

## 2. Recommended technology stack

Considering your existing experience with React, Vite and JavaScript-based projects, this stack should allow you to complete the assignment comfortably within two days.

| Technology | Purpose |
| --- | --- |
| React | Frontend development |
| TypeScript | Type safety and maintainability |
| Vite | Build tool |
| Tailwind CSS | Responsive UI and styling |
| Fuse.js | Fuzzy search and typo tolerance |
| Papa Parse | CSV parsing |
| Lucide React | Professional icons |
| Vitest | Unit and integration testing |
| Playwright | Browser and end-to-end testing |
| GitHub | Version control and AI steering evidence |
| Vercel | Free deployment |

**Estimated infrastructure cost: ₹0**, using free hosting and open-source libraries.

You do not need an LLM API, Firebase, authentication, a backend server or a database for a static dataset of approximately 600 companies.

## 3. Proposed system architecture

FileSure Company CSV

Original dataset

Data processing layer

Parse · Validate · Normalize

Search index

Current names · Old names · IDs

Search engine

Exact · Partial · Fuzzy

Filter engine

State · Company status

Ranked search results

Relevance · Match explanation

Responsive React interface

Search · Results · Details · Empty states

Client-side architecture — no server or database required.

The dataset should be downloaded and processed locally, eliminating runtime dependency on FileSure's CSV server. The search index should be initialized once and reused throughout the session.

This architecture provides fast responses, low deployment complexity, no API charges and a clear separation between data processing, search logic and presentation.

## 4. UI/UX design direction

I checked [filesure.in](https://www.filesure.in/?utm_source=chatgpt.com). Its primary product focuses on Indian company information, business intelligence and compliance records. Its search supports company names and registration identifiers. Your design should therefore prioritize trust, clarity and efficient information retrieval rather than flashy animations. 

[FileSure](https://www.filesure.in/?utm_source=chatgpt.com)

FileSure

Company directory

Find the right company.

Search by registered name, former name or company number.

meridian

Search

All states   ▾

All statuses   ▾

Clear filters

3 companies found

Sort: Relevance ▾

Meridian Technologies Private Limited

EXAMPLE-001 · Karnataka

Active

Meridian Solutions Private Limited

EXAMPLE-002 · Maharashtra

Active

Meridian Industries Limited

EXAMPLE-003 · Gujarat

Inactive

Proposed desktop wireframe using illustrative company records, not the actual CSV data.

### Design system

| Element | Recommendation |
| --- | --- |
| Primary colour | Deep teal or navy |
| Background | Soft off-white |
| Typography | Inter |
| Cards | Subtle borders and minimal shadows |
| Status indicators | Semantic colours with text labels |
| Desktop | Spacious, structured search results |
| Mobile | Stacked cards and accessible filters |
| Animations | Minimal and purposeful |

Avoid the generic AI-generated website appearance: excessive gradients, glassmorphism, oversized headings, unnecessary dashboards and decorative elements.

## 5. Features that will make your submission stand out

| Feature | Priority |
| --- | --- |
| Exact company name search | Essential |
| Former company name search | Essential |
| Company number search | Essential |
| Spelling mistake tolerance | Essential |
| State and status filters | Essential |
| Intelligent relevance ranking | Essential |
| Responsive mobile interface | Essential |
| Empty and invalid input handling | Essential |
| Private Limited / Pvt Ltd normalization | High |
| Matched keyword highlighting | High |
| Former-name match explanation | High |
| Did-you-mean suggestions | High |
| Copy company number | High |
| Shareable search URL | High |
| Company details panel | High |
| Keyboard accessibility | High |
| Search quality benchmark | High |
| Recent searches | Optional |

### Intelligent search behaviour

The search should handle situations like these:

| Registered name (illustrative) | User searches |
| --- | --- |
| Meridian Technologies Private Limited | meridian |
| Meridian Technologies Private Limited | meridan technologes |
| Meridian Technologies Private Limited | MERIDIAN TECHNOLOGIES |
| Meridian Technologies Private Limited | meridian tech |
| Meridian Technologies Private Limited | meridian technologies pvt ltd |
| Meridian Technologies Private Limited | Former registered name |
| Meridian Technologies Private Limited | Registration number with a typo |

A particularly useful feature is **explainable search**. When a result is returned because of its former company name, explicitly show that former name and why the company appeared.

This is valuable for lawyers and CAs who need to establish the correct identity of a business.

---

# 6. Master prompt for Codex or Antigravity

Copy the entire prompt below into your coding agent. It is designed to complete the project in one coordinated workflow while maintaining quality and minimizing unnecessary token consumption.

I could access FileSure's website but could not retrieve the CSV through my browsing tool. Therefore, the prompt explicitly instructs the coding agent to inspect the actual dataset before making schema or implementation decisions.

# ROLE

Act as a senior full-stack software engineer, information retrieval engineer, UI/UX designer, QA engineer and technical architect.

Build a complete, production-quality company search application for the FileSure internship selection assignment within a strict two-day development window.

You are responsible for planning, implementation, testing, debugging, documentation, performance optimization and deployment preparation.

Do not stop after generating a plan. Execute the plan and deliver a fully functional application.

# 1. PROJECT CONTEXT

FileSure is a business intelligence and company information platform serving Chartered Accountants, lawyers and business owners.

Official website:
https://www.filesure.in/

Assignment:

People rarely type a company's name the way it is registered. Build a search page over approximately 600 fictional companies that finds the correct company anyway.

The application must:

- Find companies by current registered name, former name or company number, including spelling mistakes.
- Display sufficient information to distinguish similar companies.
- Filter by state and company status.
- Clearly communicate when no results match and suggest useful next steps.
- Work professionally on desktop and mobile devices.
- Handle empty, incorrect, unusual and excessively long input.
- Be deployable on a free hosting platform.

Evaluation criteria:

- AI steering: 35 points
- System architecture: 20 points
- Functionality: 20 points
- Presentation: 15 points
- Design: 10 points

Optimize the implementation against all five criteria, prioritizing reliability, search quality and documented engineering decisions.

# 2. EXECUTION RULES

- Complete the project within two days.
- Use a minimal, maintainable architecture.
- Do not introduce paid services or API dependencies.
- Do not add authentication, databases, backend servers or LLM integrations unless an actual requirement makes them necessary.
- Do not fabricate company information.
- Do not hardcode search results or optimize only for a few demonstration queries.
- Do not sacrifice required functionality to improve visual appearance.
- Do not leave placeholder buttons, incomplete features, TODO implementations or fake loading states.
- Do not modify unrelated files.
- Use the latest compatible stable package versions and commit the lockfile.
- Prefer reusable components and pure functions.
- Ask for clarification only when a genuine blocker prevents progress.
- Make reasonable engineering decisions independently and document them.
- Never claim that tests passed, screenshots were reviewed or deployment succeeded unless verified.
- Do not fabricate human feedback or AI steering history.
- Stop and request user authorization when credentials or account access are required.

# 3. TECHNOLOGY STACK

Use:

- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- Fuse.js for fuzzy text matching
- Papa Parse for CSV parsing
- Lucide React for icons
- Vitest
- React Testing Library
- Playwright for end-to-end tests
- ESLint and Prettier
- Git and GitHub
- Vercel for deployment

Keep dependencies minimal.

Use a client-side search architecture because the dataset contains only approximately 600 records.

No runtime external API should be required.

# 4. DATASET ACQUISITION AND ANALYSIS

Download the official assignment dataset from:

https://careers.filesure.in/public/data/companies.csv

First inspect the actual CSV before designing the data model.

Determine:

- Exact column names
- Total record count
- Company identifier format
- Current company name format
- Former company name format and delimiters
- Available states and statuses
- Missing values
- Duplicate identifiers
- Duplicate and similar company names
- Additional fields useful for distinguishing companies
- Encoding and formatting inconsistencies

Preserve the original CSV without altering its contents.

Store it in an appropriate data directory.

If downloading fails, ask me to provide the original CSV. Never silently substitute fabricated data.

Create a deterministic preprocessing script that:

- Parses CSV correctly, including quoted values and embedded commas.
- Handles UTF-8 BOM, whitespace and missing optional fields.
- Validates records against the observed schema.
- Preserves identifiers as strings, including leading zeros.
- Preserves all legitimate company records.
- Handles duplicate identifiers explicitly without silently discarding distinct companies.
- Extracts former names according to the actual dataset format.
- Produces an optimized JSON dataset.
- Reports validation issues and record counts.

Use the generated JSON for runtime search.

Create DATASET.md documenting the actual schema, record count, data quality findings and preprocessing decisions.

# 5. SYSTEM ARCHITECTURE

Implement a modular architecture with the following logical layers:

1. Raw dataset
2. Data ingestion and validation
3. Normalization
4. Search indexing
5. Candidate retrieval
6. Relevance ranking
7. State and status filtering
8. Search result presentation

Suggested repository structure:

    data/
        companies.csv
    scripts/
        prepare-data.ts
        benchmark-search.ts
    src/
        components/
            layout/
            search/
            company/
            filters/
            feedback/
            ui/
        features/
            company-search/
        lib/
            search/
                normalize.ts
                index.ts
                rank.ts
                similarity.ts
                suggestions.ts
                filters.ts
        hooks/
        types/
        data/
        styles/
        App.tsx
        main.tsx
    tests/
        unit/
        integration/
        e2e/
        fixtures/
    docs/
        ARCHITECTURE.md
        DATASET.md
        AI_STEERING.md
        DECISIONS.md
        SEARCH_QUALITY.md
        TEST_REPORT.md
    AGENTS.md
    PLAN.md
    README.md

Adapt this structure if justified, but maintain separation between search logic, data processing and UI.

The search engine must be independently testable without rendering React components.

Initialize search indexes once rather than recreating them on every keystroke.

# 6. SEARCH ENGINE REQUIREMENTS

Implement a hybrid search engine combining deterministic matching and fuzzy retrieval.

Do not rely exclusively on the default Fuse.js ranking.

## 6.1 Normalization

Implement robust normalization for:

- Case differences
- Leading and trailing spaces
- Repeated whitespace
- Unicode normalization
- Punctuation differences
- Common company suffix abbreviations
- Private Limited versus Pvt Ltd
- Limited versus Ltd
- Other legal suffix variants supported by the dataset

Preserve original company names for display.

Maintain both full normalized names and suffix-reduced search representations.

Do not remove meaningful words or collapse distinct legal entities into one company.

## 6.2 Supported matching

Support:

- Exact company number
- Exact registered company name
- Exact former company name
- Prefix matching
- Partial name matching
- Multi-token matching
- Reordered name tokens
- Common legal suffix abbreviations
- Missing characters
- Extra characters
- Substituted characters
- Adjacent character transpositions
- Typographical errors in former names
- Typographical errors in company numbers

Use Fuse.js for fuzzy candidate retrieval and a lightweight edit-distance algorithm where useful.

For company numbers:

- Detect identifier-like queries using the actual dataset format.
- Normalize case and harmless separators where appropriate.
- Prioritize exact identifier matches above all approximate matches.
- Support conservative typo tolerance.
- Clearly distinguish approximate identifier matches from exact matches.
- Avoid returning unrelated company numbers merely because they share common prefixes.

## 6.3 Relevance ranking

Implement deterministic relevance ranking using the following conceptual priority:

1. Exact company number
2. Exact current company name
3. Exact former company name
4. Normalized exact name
5. Strong prefix or token match
6. Strong partial match
7. High-confidence fuzzy match
8. Lower-confidence relevant fuzzy match

Tune ranking using actual dataset characteristics.

Use:

- Field importance
- Query coverage
- Edit distance
- Token similarity
- Prefix relevance
- Query length
- Match specificity

Ensure exact former-name matches can outrank weak current-name matches.

Do not boost Active companies above more relevant results simply because of their status.

Deduplicate matches by record identity, not company name.

Use deterministic tie-breaking.

Apply filters before any final result truncation so relevant filtered results are never lost.

For very short queries, use stricter matching to avoid irrelevant results.

Reject low-confidence fuzzy matches.

Do not display fabricated confidence percentages.

## 6.4 Match explanations

Each search result should retain metadata describing:

- Matched field
- Match type
- Matched former name, if applicable
- Relevant matched text

Display understandable explanations when useful:

- Former name match
- Similar name
- Exact company number
- Similar company number

Highlight matching text safely without injecting raw HTML.

# 7. SEARCH EXPERIENCE

Implement instant search with a lightweight debounce if beneficial.

Target approximately 100–150 milliseconds debounce, but ensure the Search button and Enter key execute immediately.

Include:

- Clearly labelled search input
- Search icon
- Search button
- Clear input button
- Useful placeholder text
- Example queries derived from the real dataset
- Keyboard-friendly navigation
- Accurate result count
- Relevance sorting
- Alphabetical sorting

Search state should be synchronized with URL query parameters:

- q
- state
- status
- sort

Support browser back/forward navigation and shareable search links.

Ensure copied URLs restore the corresponding search and filters.

Do not require users to sign in.

# 8. FILTERING

Implement:

- State filter
- Company status filter
- Clear all filters
- Active filter indicators
- Accurate filtered result counts

Derive all available filter values from the actual dataset.

Do not hardcode state or status options.

Filters must work independently and in combination with:

- Current-name searches
- Former-name searches
- Company-number searches
- Fuzzy searches
- Empty search input

Ensure clearing filters preserves the search query.

Ensure clearing the search query does not unexpectedly reset selected filters.

# 9. COMPANY RESULT PRESENTATION

Each result must clearly distinguish similar companies.

Show available fields such as:

- Full registered company name
- Company number or CIN, depending on actual schema
- State
- Company status
- Former name when available and relevant
- Incorporation date, company type, city or registered address only if present in the CSV

Do not invent missing fields.

Use consistent visual hierarchy.

Make the registered name the primary visual element.

Display the company number in a readable format.

Include a functional copy-company-number action with accessible feedback.

Implement an accessible company details panel or expandable result card showing additional available information.

If the dataset contains only a few fields, avoid a redundant details panel and instead display the available fields directly.

Use text-labelled status indicators with accessible semantic colours.

Do not imply fictional records are verified government records.

# 10. EMPTY, INVALID AND EDGE STATES

Treat edge states as first-class functionality.

## Initial empty input

Display a welcoming search experience with:

- Clear explanation of supported search methods
- Real example queries from the dataset
- A Browse all companies action
- Available company count

If filters are selected with no query, display matching companies.

## No results

Display:

- A clear no-results heading
- The user's query
- Useful recovery suggestions
- A clear filters action when filters are restricting results
- A shorter-name search suggestion when appropriate
- A spelling suggestion only when supported by credible matches

Never show random companies as if they match.

Distinguish between:

- No matching company in the dataset
- Matching companies excluded by filters

## Other edge cases

Handle:

- Whitespace-only input
- Single-character input
- Numbers-only input
- Special characters
- Unicode characters
- Extremely long queries
- Pasted text
- Repeated punctuation
- Missing optional company fields
- Empty dataset
- Data loading failure

Use a documented maximum query length, such as 200 characters.

Handle over-limit input visibly and gracefully, including pasted text and URL parameters.

Prevent crashes, layout overflow and excessive computation.

# 11. UI/UX DESIGN

Inspect FileSure's public website for its actual design language if accessible.

Use it as inspiration without falsely representing the application as an official production FileSure service.

Build a polished enterprise-grade search experience appropriate for CAs, lawyers and business owners.

Design principles:

- Trustworthy
- Minimal
- Information-focused
- Professional
- Calm
- Accessible
- Mobile-first

Use:

- A restrained brand-compatible colour palette
- Clean typography such as Inter with system-font fallback
- Consistent spacing
- Subtle borders
- Minimal shadows
- Clear hierarchy
- Readable metadata
- Strong contrast
- Appropriate iconography

Avoid:

- Excessive gradients
- Glassmorphism
- Decorative dashboards
- Huge marketing sections
- Unnecessary animations
- Fake statistics
- Fake verification badges
- Non-functional navigation links
- Generic AI-generated landing-page styling

The search interface should be immediately usable without instructions.

## Desktop layout

Create:

- Minimal header
- Company search heading
- Search input
- Filter toolbar
- Result count and sorting
- Structured result list
- Pagination or accessible load-more controls
- Small informational footer

## Mobile layout

Ensure:

- Search input fits the screen
- Filters are accessible
- Company cards stack naturally
- Long names wrap correctly
- Company identifiers do not cause overflow
- Touch targets are appropriately sized
- No horizontal scrolling at 320px width
- Important information remains visible

Test at:

- 320px
- 375px
- 390px
- 768px
- 1024px
- 1440px

# 12. ACCESSIBILITY

Follow WCAG 2.2 AA principles where practical.

Implement:

- Semantic HTML
- Accessible input labels
- Keyboard navigation
- Visible focus states
- Logical tab order
- Screen-reader-friendly result announcements
- Accessible status messages
- Sufficient colour contrast
- Reduced-motion support
- Accessible dialogs if used
- Escape-key dismissal and focus restoration

Do not rely on colour alone to communicate company status.

Run automated accessibility checks and manually inspect key keyboard flows where possible.

# 13. PERFORMANCE AND SECURITY

Target:

- Fast initial load
- Responsive typing
- Search computation below 50ms on a representative development machine
- Lighthouse performance and accessibility scores of 90 or above where achievable
- No unnecessary network requests
- No console errors
- No horizontal overflow

These are targets, not results to claim without measurement.

Use:

- Memoized derived state where beneficial
- Reusable search indexes
- Efficient filtering
- Lightweight dependencies
- Pagination or progressive result rendering

Render company data as text.

Do not use dangerouslySetInnerHTML for user-controlled content.

Do not collect personal information or transmit search queries to external services.

Do not include credentials or secrets in the repository.

# 14. TESTING STRATEGY

Write meaningful automated tests.

## Unit tests

Test:

- CSV parsing
- Data validation
- Normalization
- Company suffix normalization
- Exact name search
- Exact former-name search
- Exact company-number search
- Partial search
- Prefix search
- Typo tolerance
- Transposition handling
- Former-name typo tolerance
- Identifier typo tolerance
- Relevance ranking
- Duplicate-name handling
- State filtering
- Status filtering
- Combined filtering
- Empty input
- Long input
- Special characters
- Irrelevant queries
- Deterministic ranking

## Integration tests

Test:

- Search input updates results
- Enter and Search button work
- Filters update results correctly
- Result counts are accurate
- Clear actions work
- Former-name explanations appear
- No-results recovery works
- Sorting works
- URL parameters restore state
- Company details and copy actions work

## End-to-end tests

Use Playwright to verify:

- Desktop search workflow
- Mobile search workflow
- Exact search
- Misspelled search
- Former-name search
- Company-number search
- Combined filters
- Empty input
- No-results state
- Very long input
- Keyboard navigation
- Shareable URLs
- Production build functionality

Use the actual dataset to derive realistic test cases.

Do not modify application logic to pass only specific test fixtures.

# 15. SEARCH QUALITY BENCHMARK

Build a reproducible search benchmark using the real dataset.

Include:

- Exact registered-name queries
- Exact former-name queries
- Exact company-number queries
- Generated one-character typos
- Character transpositions
- Partial company names
- Abbreviated legal suffixes
- Similar company names
- Unrelated negative queries

Generate expected record identities from the source dataset.

Account for legitimate ambiguous queries with multiple valid results.

Measure:

- Top-1 accuracy for unambiguous queries
- Top-5 retrieval accuracy
- Mean Reciprocal Rank
- False-positive rate for negative queries
- Average and p95 search latency

Aim for:

- 100% exact identifier retrieval for valid unique identifiers
- 100% exact-name retrieval within the correct tied results
- At least 95% Top-5 retrieval for realistic single-character name typos, where achievable

Use separate tuning and evaluation query sets to reduce overfitting.

Document the actual benchmark methodology, measured results, limitations and examples of failure cases.

Do not invent benchmark numbers.

# 16. AI STEERING DOCUMENTATION

AI steering represents 35% of the assignment score.

Create AGENTS.md containing:

- Project objective
- Architecture constraints
- Coding conventions
- Testing requirements
- Search correctness rules
- Completion criteria

Create PLAN.md with phased tasks and acceptance criteria.

Create docs/AI_STEERING.md documenting the actual development process:

- Initial user instructions
- Prompts actually used
- Decisions proposed by the AI
- Actual human decisions and feedback
- Problems discovered during implementation
- Corrective instructions actually received
- Test failures and fixes
- Architecture trade-offs
- Final verification evidence

Clearly distinguish between AI-generated decisions and human-reviewed decisions.

Do not fabricate conversations, approvals, manual testing or steering history.

Leave clearly marked sections for genuine human review where necessary.

Maintain docs/DECISIONS.md with concise architecture decision records explaining:

- Why client-side search was selected
- Why a database was unnecessary
- Why hybrid matching was selected
- How ranking was designed
- How fuzzy thresholds were selected
- How data integrity was preserved
- How accessibility and performance were addressed

Use meaningful Git commits corresponding to actual completed milestones.

Do not squash the entire development process into one initial commit.

# 17. DOCUMENTATION AND PRESENTATION

Create a professional README.md containing:

- Project name
- Project overview
- Problem statement
- Live deployment link, once verified
- Desktop and mobile screenshots, once captured
- Core features
- Technology stack
- Architecture diagram using Mermaid
- Search algorithm explanation
- Dataset information
- Installation instructions
- Development commands
- Test commands
- Benchmark commands
- Production build instructions
- Deployment instructions
- Design decisions
- Known limitations
- AI-assisted development disclosure

Include a short demonstration script suitable for a two-minute project walkthrough.

Capture genuine screenshots of:

- Initial search page
- Exact search
- Misspelled search
- Former-name match
- Filtered results
- No-results state
- Mobile layout

Only include screenshots actually captured from the running application.

# 18. DEPLOYMENT

Prepare the application for free Vercel hosting.

Requirements:

- Production build succeeds
- Static assets load correctly
- Search works after deployment
- No environment secrets required
- URL query parameters work after refresh
- No runtime dependency on the original CSV URL
- README includes accurate deployment instructions

If authenticated deployment tooling is available and authorized, deploy the application and verify the public URL.

Otherwise, provide exact manual deployment steps.

Do not invent a deployment URL.

# 19. EXECUTION PHASES

Phase 0 — Dataset inspection and planning

- Inspect repository
- Download and analyze CSV
- Create project plan
- Define data model
- Document architecture decisions

Phase 1 — Foundation

- Initialize React, TypeScript and Vite
- Configure styling and testing
- Implement data preprocessing
- Validate dataset integrity

Phase 2 — Search engine

- Implement normalization
- Implement indexing
- Implement exact, partial and fuzzy retrieval
- Implement ranking and match metadata
- Write unit tests
- Run initial benchmark

Phase 3 — User interface

- Implement responsive design
- Build search interface
- Build result cards
- Implement filters and sorting
- Implement company details and copy actions
- Implement URL state synchronization

Phase 4 — Edge cases and accessibility

- Implement empty states
- Implement no-results recovery
- Handle invalid and long queries
- Improve keyboard accessibility
- Test responsive layouts

Phase 5 — Quality assurance

- Run all tests
- Run search benchmarks
- Inspect real browser screenshots
- Fix discovered issues
- Run production build
- Measure performance where tooling permits

Phase 6 — Documentation and deployment

- Complete README
- Complete architecture documentation
- Complete actual AI steering log
- Capture screenshots
- Prepare or perform deployment
- Verify final application

Execute phases sequentially without waiting for unnecessary approvals.

At the end of each phase, record:

- Completed work
- Files changed
- Tests executed
- Actual results
- Decisions made
- Remaining risks

# 20. TIME AND TOKEN OPTIMIZATION

The deadline is two days.

Prioritize in this order:

P0: All assignment requirements, data integrity, search correctness and deployment.

P1: Professional responsive design, edge cases, accessibility, testing, documentation and AI steering evidence.

P2: Optional enhancements only after P0 and P1 are complete.

Do not spend time on unnecessary features.

Avoid repeatedly reading unchanged files.

Avoid generating multiple competing implementations.

Make focused edits rather than rewriting working code.

Keep terminal output concise unless debugging.

Reuse test fixtures and search utilities.

If a tool is unavailable, use an appropriate alternative and document the limitation.

Do not silently skip required validation.

# 21. DEFINITION OF DONE

The project is complete only when:

- The official CSV has been processed correctly.
- All valid company records are searchable.
- Current names, former names and company numbers are supported.
- Typo tolerance works for all required search fields.
- Similar companies can be distinguished.
- State and status filters work together.
- Empty, wrong and very long input are handled gracefully.
- Desktop and mobile layouts work.
- Search ranking is tested and benchmarked.
- Required buttons and controls are functional.
- Accessibility checks have been performed.
- TypeScript compilation succeeds.
- Lint checks succeed.
- Automated tests pass.
- Production build succeeds.
- Documentation is complete.
- AI steering evidence is truthful.
- Deployment is completed or exact remaining manual steps are provided.

# 22. FINAL DELIVERY

At completion, provide a concise final report containing:

1. Implemented features
2. Architecture summary
3. Actual dataset statistics
4. Actual test results
5. Actual search benchmark results
6. Accessibility and performance findings
7. Screenshots captured
8. Git commit summary
9. Verified deployment URL or deployment instructions
10. Known limitations
11. Remaining actions requiring human intervention

Begin by inspecting the workspace and acquiring the official CSV.

Then create the plan and immediately proceed with implementation.

Deliver a reliable, polished and explainable company search product, not merely a visually attractive prototype.

---

## 7. Two-day execution roadmap

**Day 1 — Core development** · 8 hours

Dataset analysis and architecture · 1 hr

Project setup and data processing · 1 hr

Search engine, ranking and unit tests · 3 hrs

Responsive UI and filters · 2.5 hrs

Human review and Git commits · 30 min

---

**Day 2 — Quality and delivery** · 8 hours

Edge cases and accessibility · 1.5 hrs

Search benchmark and automated testing · 2 hrs

Browser testing and design refinement · 1.5 hrs

Documentation and screenshots · 1 hr

Deployment and production verification · 1 hr

Final review and submission buffer · 1 hr

## 8. Follow-up steering prompts

Since AI steering carries the highest weight, I would not recommend pasting the master prompt and submitting whatever the agent produces without intervention.

Use these follow-up prompts at the relevant checkpoints to demonstrate genuine supervision.

**Prompt 1 — Architecture review** · Copy

Act as a senior software architect. Audit the current implementation against the original assignment. Identify unnecessary complexity, incorrect assumptions, data integrity issues, ranking weaknesses and architectural risks. Fix justified issues without removing required functionality. Document the actual findings and decisions.

---

**Prompt 2 — Search quality review** · Copy

Act as an information retrieval specialist. Evaluate the search engine against the actual dataset using unseen exact, ambiguous, misspelled, former-name and company-number queries. Identify false positives, false negatives and ranking failures. Improve the general ranking algorithm, not individual test cases. Rerun benchmarks and document measured before-and-after results.

---

**Prompt 3 — UI/UX review** · Copy

Act as a senior product designer at FileSure. Open the running application in a real browser and inspect desktop and mobile screenshots. Evaluate typography, spacing, hierarchy, accessibility, first-time usability and all edge states. Fix actual visual and interaction issues. Avoid unnecessary redesigns and preserve working functionality.

---

**Prompt 4 — Final submission audit** · Copy

Act as an independent FileSure internship assignment evaluator. Audit the project against AI steering (35), system architecture (20), functionality (20), presentation (15) and design (10). Provide an evidence-based estimated score, identify remaining weaknesses, fix actionable issues, rerun validation and verify deployment. Do not fabricate results or award unsupported points.

## 9. Final submission checklist

**Submission readiness** · **0%**

0 of 15 completed

- [ ] Official dataset downloaded and validated

- [ ] Current-name, former-name and company-number search working

- [ ] Spelling mistake tolerance verified

- [ ] Similar companies clearly distinguishable

- [ ] Combined state and status filters working

- [ ] Empty, invalid and long inputs tested

- [ ] Mobile and desktop layouts verified

- [ ] Search benchmark executed

- [ ] Automated tests passing

- [ ] AI steering process documented truthfully

- [ ] Professional README with screenshots

- [ ] Meaningful Git commit history

- [ ] Public deployment URL verified

- [ ] Repository accessible to evaluators

- [ ] Two-minute demonstration prepared

## 10. Which coding tool should you use?

| Capability | Codex | Antigravity |
| --- | --- | --- |
| Search algorithm implementation | Excellent | Excellent |
| Architecture and refactoring | Excellent | Strong |
| Automated testing | Excellent | Strong |
| Visual UI refinement | Strong | Strong |
| Browser-based validation | Depends on setup | Useful with browser tooling |
| Multi-step execution | Excellent | Excellent |

Given your previous experience using Antigravity for project development and your limited time and credits, I recommend using **one primary coding agent** rather than repeatedly switching between tools and consuming tokens on repository analysis.

Use Antigravity for the complete development workflow if you are comfortable with it, and Codex for an independent final code review if you have sufficient usage available.

### Your immediate next steps

Create a new project folder on your desktop, open it in your coding agent, download the [careers.filesure.in](https://careers.filesure.in/public/data/companies.csv?utm_source=chatgpt.com), and paste the master prompt.

The most important differentiator in this assignment will not be how many features you build. It will be **how reliably your application finds the correct company despite imperfect input, and how convincingly you demonstrate the engineering process behind it.**

* * *

**You:**

when to use follow up prompts

* * *

**ChatGPT:**

Use the **master prompt first**, then use the four follow-up prompts at specific development checkpoints. Do not paste all five prompts together, as that would defeat the purpose of AI steering.

## When to use each prompt

1 · **Master Prompt**

Day 1 — Beginning

Paste it into Codex or Antigravity in your new project workspace. Allow the agent to begin implementation.

2 · **Follow-up 1 — Architecture Review**

Day 1 — After Phase 1

Use when dataset analysis, project structure, preprocessing and architecture are ready. This prevents architectural mistakes from affecting subsequent development.

3 · **Follow-up 2 — Search Quality Review**

Day 1 — After Phase 2

Use when the search engine is implemented and initial unit tests and benchmarks have been executed. Verify ranking, typo tolerance and former-name matching.

4 · **Follow-up 3 — UI/UX Review**

Day 2 — After Phase 4

Use when the frontend, filters, responsive layouts and edge states are implemented. Open the application yourself and provide feedback before running this prompt.

5 · **Follow-up 4 — Final Submission Audit**

Day 2 — After Phase 6

Use when development, testing, documentation and deployment are complete. This is your final quality check before submission.

## Important modification to the master prompt

The original master prompt instructs the agent to execute all phases continuously. To allow meaningful AI steering, replace that instruction with the following before submitting it.

# HUMAN REVIEW CHECKPOINTS

Execute the project autonomously, but pause at the following checkpoints for human review:

- Checkpoint 1: After Phase 1 — Dataset processing and architecture.
- Checkpoint 2: After Phase 2 — Search engine implementation.
- Checkpoint 3: After Phase 4 — UI, responsiveness and edge cases.
- Checkpoint 4: After Phase 6 — Final testing, documentation and deployment.

At each checkpoint, provide:

1. Completed tasks.
2. Files created or modified.
3. Architectural and implementation decisions.
4. Actual test results.
5. Identified issues and limitations.
6. Git commit summary.
7. Next planned actions.

Wait for my review and follow-up instructions before proceeding to the next checkpoint.

After receiving feedback, implement the required corrections, document the actual steering interaction in docs/AI_STEERING.md, and continue to the next checkpoint.

Do not repeat completed work or reanalyze unchanged files unnecessarily. Optimize token consumption without compromising functionality or quality.

## Exact execution sequence

| Step | Action | When |
| --- | --- | --- |
| 1 | Modified master prompt | Day 1, morning |
| 2 | Architecture review prompt | Day 1, morning |
| 3 | Search quality review prompt | Day 1, afternoon |
| 4 | Manually test the application | Day 1, evening |
| 5 | UI/UX review prompt | Day 2, morning |
| 6 | Complete testing and deployment | Day 2, afternoon |
| 7 | Final submission audit prompt | Day 2, evening |
| 8 | Submit project | Day 2, evening |

## How to maximize your AI steering score

Since AI steering accounts for **35 out of 100 marks**, provide your own observations alongside the follow-up prompts.

For example, if you actually encounter these problems during testing, provide feedback like:

- "The exact company number match is appearing below fuzzy matches. Fix the ranking priority."
- "Searching with a former company name works, but users cannot understand why the result appeared. Display the matched former name."
- "The company cards overflow on a 375px mobile screen. Fix the layout without hiding important information."
- "The search returns too many irrelevant companies for short queries. Improve the fuzzy matching threshold."

Ask the agent to document the problem, your feedback, its solution and the verified result in `AI_STEERING.md`.

**Use the same agent conversation throughout development where possible.** This preserves context, reduces token consumption and avoids unnecessary repository analysis.

Your objective is to demonstrate that you can direct, evaluate and improve AI-generated software—not simply that you can write a large initial prompt.

* * *

**You:**

give me the entire modified prompt

* * *

**ChatGPT:**

Below is the **complete modified master prompt**, ready to paste into Codex or Antigravity.

It retains the original functionality, architecture, search quality, design and testing requirements while introducing four mandatory human-review checkpoints. It also includes token optimization instructions so you can complete the project within two days without unnecessarily consuming your AI credits.

# FILESURE COMPANY SEARCH — MASTER DEVELOPMENT PROMPT

## 1. ROLE AND OBJECTIVE

Act as a senior full-stack software engineer, information retrieval specialist, UI/UX designer, QA engineer and technical architect.

Build a complete, production-quality company search application for the FileSure internship selection assignment within a strict two-day development window.

You are responsible for:

- Project planning
- System architecture
- Dataset analysis
- Search engine implementation
- Frontend development
- Responsive UI/UX design
- Automated testing
- Debugging and optimization
- Technical documentation
- Deployment

Deliver a reliable, polished and explainable company search product, not merely a visually attractive prototype.

Execute the project phase by phase, following the mandatory human-review checkpoints defined in this prompt.

Do not stop after generating a plan. Begin implementation immediately after planning.

---

## 2. ORIGINAL COMPANY ASSIGNMENT

### The task: Build a company search

People rarely type a company's name the way it is registered. Build a search page over our list of 600 made-up companies that finds the right one anyway.

The application should:

- Find companies by name, old name or company number, even with a spelling mistake.
- Show enough information to tell two similar companies apart.
- Filter by state and status.
- Make it clear when nothing matches and what to try next.

Official dataset:

https://careers.filesure.in/public/data/companies.csv

Deploy the application online using a free hosting platform such as GitHub Pages, Vercel or Netlify.

### Evaluation criteria

| Category | Marks |
|---|---:|
| AI steering | 35 |
| System architecture | 20 |
| Functionality | 20 |
| Presentation | 15 |
| Design | 10 |
| Total | 100 |

The company uses automated checks and AI to assess submissions and rank qualified projects for interview slots.

Design the application as if it were going live on filesure.in tomorrow, serving Chartered Accountants, lawyers and business owners.

The application will also be evaluated on:

- First-time usability without instructions.
- Layout, typography, spacing and colour.
- Desktop and mobile experience.
- Behaviour when input is empty, incorrect or excessively long.

Optimize the project against every evaluation criterion.

---

## 3. DEVELOPMENT RULES AND CONSTRAINTS

Follow these rules throughout development:

- Complete the project within two days.
- Prioritize functionality, correctness and reliability.
- Maintain production-quality code.
- Use a minimal, maintainable architecture.
- Avoid unnecessary engineering complexity.
- Do not introduce paid services or APIs.
- Do not add authentication, databases, backend servers or LLM integrations unless an actual requirement makes them necessary.
- Do not fabricate company information.
- Do not hardcode search results.
- Do not optimize the search algorithm only for demonstration queries.
- Do not leave placeholder buttons, incomplete features or fake loading states.
- Do not sacrifice required functionality for visual appearance.
- Do not modify unrelated files.
- Use compatible stable package versions.
- Commit the dependency lockfile.
- Prefer reusable components and pure functions.
- Make reasonable engineering decisions independently and document them.
- Ask questions only when genuine blockers prevent progress.
- Never fabricate test results, performance measurements, screenshots or deployment URLs.
- Never fabricate human feedback or AI steering history.
- Never expose credentials or secrets.
- Request user authorization when account access or credentials are required.

If the workspace already contains files, inspect them before making changes. Preserve existing valid work.

---

## 4. TECHNOLOGY STACK

Use the following stack:

### Frontend

- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- Lucide React

### Search and data processing

- Fuse.js
- Papa Parse
- Custom normalization and relevance-ranking utilities
- Lightweight edit-distance algorithm where necessary

### Testing and quality assurance

- Vitest
- React Testing Library
- Playwright
- ESLint
- Prettier
- Automated accessibility checks where practical

### Version control and deployment

- Git
- GitHub
- Vercel

Keep dependencies minimal.

Use a client-side architecture because the dataset contains approximately 600 companies.

The deployed application must not depend on any external runtime API.

Do not introduce Redux, Next.js, Firebase, MongoDB, PostgreSQL, Express.js or other unnecessary technologies.

---

## 5. DATASET ACQUISITION AND ANALYSIS

Download the official CSV dataset:

https://careers.filesure.in/public/data/companies.csv

Before implementing the search engine, inspect the actual dataset.

Determine:

- Exact column names
- Actual number of records
- Company identifier format
- Registered company name format
- Former company name format
- Former-name delimiters, if multiple names are present
- Available states
- Available company statuses
- Missing values
- Duplicate identifiers
- Duplicate company names
- Similar company names
- Additional fields useful for distinguishing companies
- Encoding and formatting inconsistencies

Do not assume the CSV schema.

Preserve the original CSV without altering its contents.

Store the original dataset in:

    data/companies.csv

If the download fails, request the original CSV from the user.

Never silently substitute fabricated data.

### Data preprocessing

Create a deterministic preprocessing script that:

- Parses quoted CSV values correctly.
- Handles embedded commas.
- Handles UTF-8 BOM.
- Trims unnecessary whitespace.
- Handles missing optional fields.
- Validates records against the observed schema.
- Preserves company identifiers as strings.
- Preserves leading zeros.
- Preserves all legitimate company records.
- Handles duplicate identifiers explicitly.
- Does not silently discard distinct companies.
- Extracts former names according to the actual dataset format.
- Produces an optimized JSON dataset.
- Reports validation issues and record counts.

Use the generated JSON for runtime search.

Ensure preprocessing can be reproduced using an npm command.

Create:

    docs/DATASET.md

Document:

- Actual dataset schema
- Actual record count
- Data quality findings
- Missing-value handling
- Duplicate handling
- Normalization decisions
- Data integrity verification

Do not invent fields that are absent from the original dataset.

---

## 6. SYSTEM ARCHITECTURE

Implement a modular client-side architecture with the following logical layers:

1. Raw dataset
2. Data ingestion and validation
3. Data normalization
4. Search indexing
5. Candidate retrieval
6. Relevance ranking
7. State and status filtering
8. Search result presentation

The search engine must be independent of React components and independently testable.

Initialize the search index once and reuse it throughout the application lifecycle.

Avoid recreating search indexes on every keystroke.

### Suggested repository structure

    filesure-company-search/
    ├── data/
    │   └── companies.csv
    ├── scripts/
    │   ├── prepare-data.ts
    │   └── benchmark-search.ts
    ├── src/
    │   ├── components/
    │   │   ├── layout/
    │   │   ├── search/
    │   │   ├── company/
    │   │   ├── filters/
    │   │   ├── feedback/
    │   │   └── ui/
    │   ├── features/
    │   │   └── company-search/
    │   ├── lib/
    │   │   └── search/
    │   │       ├── normalize.ts
    │   │       ├── index.ts
    │   │       ├── rank.ts
    │   │       ├── similarity.ts
    │   │       ├── suggestions.ts
    │   │       └── filters.ts
    │   ├── hooks/
    │   ├── types/
    │   ├── data/
    │   ├── styles/
    │   ├── App.tsx
    │   └── main.tsx
    ├── tests/
    │   ├── unit/
    │   ├── integration/
    │   ├── e2e/
    │   └── fixtures/
    ├── docs/
    │   ├── ARCHITECTURE.md
    │   ├── DATASET.md
    │   ├── AI_STEERING.md
    │   ├── DECISIONS.md
    │   ├── SEARCH_QUALITY.md
    │   └── TEST_REPORT.md
    ├── screenshots/
    ├── AGENTS.md
    ├── PLAN.md
    ├── README.md
    ├── package.json
    └── .gitignore

Adapt this structure if justified.

Do not create unnecessary abstraction layers or empty directories solely to match this example.

Maintain clear separation between:

- Data processing
- Business logic
- Search algorithms
- Application state
- UI components
- Tests

Document the architecture using a Mermaid diagram.

---

## 7. INTELLIGENT SEARCH ENGINE

The search engine is the central functionality of this project.

Implement a hybrid search system combining deterministic matching and fuzzy retrieval.

Do not rely exclusively on default Fuse.js ranking.

### 7.1 Search normalization

Implement robust normalization for:

- Case differences
- Leading and trailing spaces
- Repeated whitespace
- Unicode normalization
- Punctuation differences
- Common legal company suffix abbreviations

Support equivalences such as:

- Private Limited and Pvt Ltd
- Private Ltd and Pvt. Ltd.
- Limited and Ltd
- Other relevant legal suffix variants supported by the actual dataset

Maintain:

- Original company name
- Full normalized company name
- Suffix-normalized representation
- Suffix-reduced search representation

Preserve original values for display.

Do not remove meaningful company-name words.

Do not collapse distinct legal entities into a single company.

### 7.2 Supported search types

Support:

- Exact company number
- Exact registered company name
- Exact former company name
- Prefix matching
- Partial name matching
- Multi-token matching
- Reordered name tokens
- Common legal suffix abbreviations
- Missing characters
- Extra characters
- Substituted characters
- Adjacent character transpositions
- Typographical errors in current names
- Typographical errors in former names
- Typographical errors in company numbers

Use Fuse.js for fuzzy candidate retrieval.

Use lightweight edit-distance techniques, including transposition-aware matching where useful.

Ensure search quality generalizes across the dataset.

### 7.3 Company number search

Inspect the actual company identifier format before implementing identifier matching.

Implement:

- Exact identifier matching
- Case-insensitive matching where appropriate
- Harmless separator normalization
- Conservative typo tolerance
- Identifier-like query detection
- Partial identifier matching where useful and unambiguous

Exact company number matches must receive the highest relevance priority.

Do not return unrelated identifiers merely because they share common prefixes.

Use stricter fuzzy matching for company numbers than for company names.

Clearly distinguish exact identifier matches from approximate identifier matches.

Never automatically substitute an approximate company number as though it were the correct legal identifier.

### 7.4 Relevance ranking

Implement deterministic ranking using the following conceptual priority:

1. Exact company number
2. Exact registered company name
3. Exact former company name
4. Normalized exact name
5. Strong prefix or token match
6. Strong partial match
7. High-confidence fuzzy match
8. Lower-confidence relevant fuzzy match

Use a combination of:

- Field importance
- Query coverage
- Edit distance
- Token similarity
- Prefix relevance
- Match specificity
- Query length

Tune ranking using actual dataset characteristics.

Ensure:

- Exact former-name matches outrank weak current-name matches.
- Exact identifier matches outrank fuzzy matches.
- Highly relevant companies are not hidden by weak matches.
- Active companies are not automatically ranked above more relevant inactive companies.
- Short queries use stricter matching.
- Irrelevant fuzzy matches are rejected.
- Ranking is deterministic.
- Tie-breaking is consistent.
- Results are deduplicated by record identity, not company name.
- Filters are applied before final pagination or result truncation.

Do not display fabricated confidence percentages.

Document the ranking methodology and threshold-selection process.

### 7.5 Explainable search

Each search result should retain metadata describing:

- Matched field
- Match type
- Matched former name, if applicable
- Relevant matched text

Display meaningful explanations when appropriate:

- Former name match
- Similar name
- Exact company number
- Similar company number

When a company appears because of its former name, display that former name clearly.

Implement safe keyword highlighting without injecting raw HTML.

For fuzzy matches, highlight only text that can be mapped reliably to the original company name.

---

## 8. SEARCH EXPERIENCE

Implement an intuitive search interface.

Include:

- Clearly labelled search input
- Search icon
- Search button
- Clear input button
- Useful placeholder text
- Real example queries derived from the dataset
- Accurate result count
- Relevance sorting
- Alphabetical sorting
- Keyboard-friendly interactions

Implement instant search with a lightweight debounce if beneficial.

Target approximately 100–150 milliseconds debounce.

The Search button and Enter key should execute immediately.

Ensure the input remains responsive during rapid typing.

### URL state synchronization

Synchronize search state using URL query parameters:

- q
- state
- status
- sort

Support:

- Shareable search URLs
- Page refresh
- Browser back and forward navigation
- Restoring search queries and filters from URLs

Avoid creating unnecessary browser history entries for every keystroke.

Do not require users to sign in.

---

## 9. FILTERING SYSTEM

Implement:

- State filter
- Company status filter
- Clear all filters
- Active filter indicators
- Accurate filtered result counts

Derive filter options dynamically from the actual dataset.

Do not hardcode state or status values.

Filters must work independently and together with:

- Registered-name searches
- Former-name searches
- Company-number searches
- Fuzzy searches
- Empty search input

Ensure:

- Clearing filters preserves the search query.
- Clearing the search query preserves selected filters.
- Filters apply before pagination.
- Result counts represent actual matching records.
- Invalid filter values in URLs are handled gracefully.

If filters are selected without a search query, display the matching companies.

---

## 10. COMPANY RESULT PRESENTATION

Each result must provide enough information to distinguish similar companies.

Display available fields such as:

- Full registered company name
- Company number or CIN, according to the actual schema
- State
- Company status
- Former company name when available and relevant
- Incorporation date, company type, city or registered address only if present in the dataset

Do not invent missing fields.

Make the registered company name the primary visual element.

Display company numbers in a readable format.

Use clear visual hierarchy and consistent alignment.

Implement:

- Functional copy-company-number action
- Accessible copy feedback
- Company details panel or expandable card if additional fields justify it
- Text-labelled status indicators
- Safe highlighting of matched terms

If the dataset contains only a few fields, display them directly instead of creating a redundant details panel.

Handle missing optional values gracefully.

Do not imply fictional company records are verified government records.

---

## 11. EMPTY, INVALID AND EDGE STATES

Treat edge cases as first-class product functionality.

### 11.1 Initial empty input

Display:

- A welcoming search interface
- A concise explanation of supported search methods
- Real example queries from the dataset
- Available company count
- Browse all companies action

Do not show a blank or broken screen.

If filters are selected without a query, display matching companies.

### 11.2 No results

Display:

- Clear no-results heading
- The user's query
- Useful recovery suggestions
- Clear filters action when relevant
- Shorter-name search suggestion when appropriate
- Spelling suggestions only when supported by credible candidates

Distinguish between:

- No matching company exists in the dataset.
- Matching companies exist but are excluded by filters.

Do not show random companies as though they match.

### 11.3 Did-you-mean suggestions

Generate suggestions from the actual dataset.

Suggestions should be:

- Relevant
- Conservative
- Clickable
- Clearly presented as suggestions

Avoid misleading suggestions for completely unrelated queries.

Do not automatically change the user's search input without consent.

### 11.4 Additional edge cases

Handle:

- Whitespace-only input
- Single-character input
- Numbers-only input
- Special characters
- Unicode characters
- Extremely long queries
- Pasted text
- Repeated punctuation
- Missing optional company fields
- Empty dataset
- Data loading failure
- Invalid URL parameters

Use a documented maximum query length, such as 200 characters.

Handle over-limit input visibly and gracefully, including pasted text and URL parameters.

Prevent:

- Application crashes
- Layout overflow
- Excessive computation
- Misleading search results
- Broken filters

---

## 12. UI/UX DESIGN REQUIREMENTS

Inspect FileSure's official website:

https://www.filesure.in/

If accessible, analyze its actual:

- Colour palette
- Typography
- Spacing
- Visual hierarchy
- Search experience
- Product positioning

Use its design language as inspiration without falsely presenting the application as an official FileSure production service.

Design for:

- Chartered Accountants
- Lawyers
- Business owners
- Compliance professionals

The application should feel trustworthy, professional, efficient and pleasant to use.

### Design principles

- Minimal
- Professional
- Accessible
- Information-focused
- Mobile-first
- Consistent
- Calm
- Trustworthy

### Visual design

Use:

- Restrained brand-compatible colours
- Deep navy or teal if consistent with observed branding
- Soft neutral backgrounds
- Clean typography such as Inter with system-font fallback
- Consistent spacing
- Subtle borders
- Minimal shadows
- Clear hierarchy
- Readable metadata
- Appropriate icons
- Consistent interaction states
- Strong colour contrast

Avoid:

- Excessive gradients
- Glassmorphism
- Neon colours
- Decorative dashboards
- Oversized marketing sections
- Unnecessary animations
- Fake statistics
- Fake verification badges
- Non-functional navigation links
- Generic AI-generated landing-page appearance

The application must be immediately usable without instructions.

### Desktop layout

Create:

- Minimal header
- Company search heading
- Concise supporting text
- Prominent search input
- State and status filter toolbar
- Result count
- Sorting control
- Structured result list
- Pagination or accessible load-more controls
- Small informational footer

Prioritize the search interface over decorative branding.

### Mobile layout

Ensure:

- Search input fits the screen.
- Filters are easily accessible.
- Company cards stack naturally.
- Long company names wrap correctly.
- Company numbers do not cause overflow.
- Touch targets are appropriately sized.
- Important information remains visible.
- There is no horizontal scrolling at 320px width.
- All essential functionality is available on mobile.

Test responsive layouts at:

- 320px
- 375px
- 390px
- 768px
- 1024px
- 1440px

### Visual consistency

Create reusable design tokens for:

- Colours
- Typography
- Spacing
- Border radius
- Shadows
- Focus states
- Status colours

Do not add dark mode unless all required functionality and quality checks are already complete.

---

## 13. ACCESSIBILITY

Follow WCAG 2.2 AA principles where practical.

Implement:

- Semantic HTML
- Accessible input labels
- Keyboard navigation
- Visible focus states
- Logical tab order
- Screen-reader-friendly result announcements
- Accessible status messages
- Sufficient colour contrast
- Reduced-motion support
- Accessible dialogs if used
- Escape-key dismissal
- Focus restoration

Do not rely on colour alone to communicate company status.

Ensure icons have accessible labels where required.

Run automated accessibility checks and manually inspect key keyboard flows where tooling permits.

Document actual accessibility findings and unresolved issues.

---

## 14. PERFORMANCE AND SECURITY

### Performance targets

Aim for:

- Fast initial page load
- Responsive typing
- Search computation below 50 milliseconds on a representative development machine
- Lighthouse performance score of 90 or above where achievable
- Lighthouse accessibility score of 90 or above where achievable
- No unnecessary network requests
- No console errors
- No horizontal overflow

These are targets, not results to claim without measurement.

Use:

- Reusable search indexes
- Efficient filtering
- Memoized derived state where beneficial
- Lightweight dependencies
- Pagination or progressive rendering
- Efficient static asset loading

Avoid premature optimization and unnecessary complexity.

### Security and privacy

- Render company data as text.
- Do not use dangerouslySetInnerHTML for user-controlled content.
- Do not collect personal information.
- Do not transmit search queries to external services.
- Do not add unnecessary analytics or tracking.
- Do not include credentials or secrets in the repository.
- Validate untrusted URL parameters.
- Bound query length and search computation.

---

## 15. AUTOMATED TESTING

Implement meaningful automated tests that verify real functionality.

Do not create superficial tests solely to increase test counts.

### 15.1 Unit tests

Test:

- CSV parsing
- Data validation
- Normalization
- Legal suffix normalization
- Exact registered-name search
- Exact former-name search
- Exact company-number search
- Partial search
- Prefix search
- Multi-token matching
- Reordered tokens
- Typo tolerance
- Transposition handling
- Former-name typo tolerance
- Identifier typo tolerance
- Relevance ranking
- Duplicate-name handling
- State filtering
- Status filtering
- Combined filtering
- Empty input
- Long input
- Special characters
- Irrelevant queries
- Deterministic ranking

### 15.2 Integration tests

Test:

- Search input updates results.
- Enter and Search button work.
- Filters update results correctly.
- Result counts are accurate.
- Clear actions work.
- Former-name explanations appear.
- No-results recovery works.
- Sorting works.
- URL parameters restore state.
- Company details work, if implemented.
- Copy-company-number action works.

### 15.3 End-to-end tests

Use Playwright to verify:

- Desktop search workflow
- Mobile search workflow
- Exact search
- Misspelled search
- Former-name search
- Company-number search
- Combined filters
- Empty input
- No-results state
- Very long input
- Keyboard navigation
- Shareable URLs
- Production build functionality

Use the actual dataset to derive realistic test cases.

If browser tooling is unavailable, document the blocker and provide exact instructions for completing browser tests locally.

Do not claim that browser tests passed unless actually executed.

---

## 16. SEARCH QUALITY BENCHMARK

Build a reproducible search benchmark using the real dataset.

The benchmark should include:

- Exact registered-name queries
- Exact former-name queries
- Exact company-number queries
- Generated single-character typos
- Missing characters
- Extra characters
- Substituted characters
- Character transpositions
- Partial company names
- Abbreviated legal suffixes
- Similar company names
- Identifier typos
- Unrelated negative queries

Generate expected record identities from the source dataset.

Account for legitimate ambiguous queries with multiple valid results.

Use deterministic random seeds where appropriate.

Use separate tuning and evaluation query sets to reduce overfitting.

### Evaluation metrics

Measure:

- Top-1 accuracy for unambiguous queries
- Top-5 retrieval accuracy
- Mean Reciprocal Rank
- False-positive rate for negative queries
- Average search latency
- P95 search latency

### Quality targets

Aim for:

- 100% exact identifier retrieval for valid unique identifiers.
- 100% exact-name retrieval within the correct tied results.
- At least 95% Top-5 retrieval for realistic single-character name typos, where achievable.
- Conservative false-positive rates.
- Consistent and deterministic ranking.

Do not manipulate benchmarks to achieve desired results.

Document:

- Benchmark methodology
- Actual query counts
- Measured results
- Threshold decisions
- Before-and-after improvements
- Failure cases
- Known limitations

Create:

    docs/SEARCH_QUALITY.md

Provide an npm command to reproduce the benchmark.

---

## 17. AI STEERING DOCUMENTATION

AI steering represents 35% of the total assignment score.

Treat it as a major project deliverable.

### 17.1 AGENTS.md

Create AGENTS.md containing:

- Project objective
- Architecture constraints
- Coding conventions
- Testing requirements
- Search correctness rules
- Dataset integrity rules
- Human-review checkpoint requirements
- Completion criteria

Use this file to preserve instructions across agent sessions.

### 17.2 PLAN.md

Create PLAN.md containing:

- Development phases
- Tasks
- Acceptance criteria
- Current progress
- Completed work
- Remaining work
- Checkpoint status

Update it after every completed phase.

### 17.3 AI_STEERING.md

Create:

    docs/AI_STEERING.md

Document the actual development process.

Include:

- Original assignment
- Initial user instructions
- Master prompt actually used
- Follow-up prompts actually received
- AI-proposed decisions
- Actual human decisions and feedback
- Problems discovered during implementation
- Corrective instructions actually received
- Test failures
- Implemented fixes
- Before-and-after results
- Architecture trade-offs
- Final verification evidence

For each steering interaction, use the following structure:

    Date and checkpoint:
    User instruction:
    Problem or objective:
    AI-proposed solution:
    Human feedback or decision:
    Changes implemented:
    Verification performed:
    Actual outcome:
    Related Git commit:

Clearly distinguish between:

- AI-generated decisions
- Human instructions
- Human-reviewed decisions
- Automated verification
- Manual verification

Do not fabricate conversations, approvals, feedback or manual testing.

If human review has not yet occurred, mark it as pending.

### 17.4 Architecture decision records

Create:

    docs/DECISIONS.md

Document concise architecture decisions explaining:

- Why client-side search was selected.
- Why a backend and database were unnecessary.
- Why hybrid search was selected.
- How ranking was designed.
- How fuzzy thresholds were selected.
- How company identifiers were handled.
- How data integrity was preserved.
- How accessibility was addressed.
- How performance was addressed.
- Why unnecessary features were excluded.

For each decision, include:

- Context
- Decision
- Alternatives considered
- Rationale
- Trade-offs
- Consequences

### 17.5 Git history

Initialize Git if necessary.

Create meaningful commits corresponding to actual completed milestones.

Suggested commit messages:

    chore: initialize project and development plan
    feat: validate and preprocess official company dataset
    feat: implement hybrid company search engine
    test: add search correctness tests and benchmark
    feat: build responsive company search interface
    feat: add filters and search state synchronization
    fix: improve search ranking and typo tolerance
    fix: refine accessibility and mobile experience
    docs: document architecture and AI steering
    chore: prepare production deployment

Use appropriate messages based on actual changes.

Do not fabricate commit history or backdate commits.

Do not squash the entire development process into one commit.

---

## 18. DOCUMENTATION AND PRESENTATION

Create a professional README.md containing:

- Project name
- Project overview
- Problem statement
- Live deployment link, once verified
- Desktop and mobile screenshots, once captured
- Core features
- Technology stack
- Architecture diagram using Mermaid
- Search algorithm explanation
- Dataset information
- Installation instructions
- Development commands
- Test commands
- Benchmark commands
- Production build instructions
- Deployment instructions
- Design decisions
- Known limitations
- AI-assisted development disclosure

Ensure documentation is accurate, concise and consistent with the implementation.

Avoid unnecessary marketing language.

### Screenshots

Capture genuine screenshots of:

- Initial search page
- Exact search
- Misspelled search
- Former-name match
- Filtered results
- No-results state
- Mobile layout

Store screenshots in:

    screenshots/

Only include screenshots actually captured from the running application.

Do not generate mock screenshots and present them as implementation evidence.

### Demonstration

Create a short two-minute demonstration script covering:

1. Problem statement
2. Exact company search
3. Misspelled company search
4. Former-name search
5. Company-number search
6. State and status filtering
7. No-results recovery
8. Mobile responsiveness
9. Architecture
10. Search quality and AI steering evidence

Use real dataset examples.

---

## 19. DEPLOYMENT

Prepare the application for free Vercel hosting.

Ensure:

- Production build succeeds.
- Static assets load correctly.
- Search works after deployment.
- No environment secrets are required.
- URL query parameters work after refresh.
- There is no runtime dependency on the original CSV URL.
- The deployment works on mobile and desktop.

Provide accurate deployment instructions in README.md.

If authenticated deployment tooling is available and the user has authorized deployment, deploy the application and verify the public URL.

Otherwise, provide exact manual deployment steps.

Do not invent a deployment URL.

Do not create or modify external accounts without user authorization.

After deployment, verify:

- Public URL accessibility
- Search functionality
- Filters
- Mobile layout
- No-results state
- Static asset loading
- URL state restoration
- Browser console errors

Document actual verification results.

---

## 20. DEVELOPMENT PHASES

Execute the following phases sequentially.

Do not skip phases.

Do not repeat completed work unless a genuine issue requires correction.

### PHASE 0 — Dataset inspection and planning

Tasks:

- Inspect the workspace.
- Inspect the existing repository, if present.
- Download and analyze the official CSV.
- Identify actual data schema.
- Identify data quality issues.
- Define the company data model.
- Create AGENTS.md.
- Create PLAN.md.
- Create initial architecture decisions.
- Define acceptance criteria.

Deliverables:

- Dataset analysis
- Project plan
- Data model
- Architecture proposal
- Initial documentation

Proceed directly to Phase 1.

### PHASE 1 — Project foundation

Tasks:

- Initialize React, TypeScript and Vite.
- Configure Tailwind CSS.
- Configure linting and formatting.
- Configure testing tools.
- Implement data preprocessing.
- Generate optimized JSON.
- Validate dataset integrity.
- Establish project structure.
- Document architectural decisions.

Acceptance criteria:

- Development server starts.
- Dataset is processed successfully.
- All legitimate records are preserved.
- Project structure is maintainable.
- TypeScript configuration is valid.
- Initial tests pass.

MANDATORY STOP: HUMAN REVIEW CHECKPOINT 1.

Wait for the user's architecture review prompt and instructions.

After receiving feedback:

- Address actual architecture issues.
- Update documentation.
- Record the steering interaction.
- Commit completed changes.
- Proceed to Phase 2.

### PHASE 2 — Search engine implementation

Tasks:

- Implement normalization.
- Implement search indexing.
- Implement exact matching.
- Implement former-name matching.
- Implement identifier matching.
- Implement partial matching.
- Implement fuzzy matching.
- Implement deterministic relevance ranking.
- Implement match metadata.
- Implement filtering logic.
- Write search engine unit tests.
- Run the initial search benchmark.

Acceptance criteria:

- Registered-name search works.
- Former-name search works.
- Company-number search works.
- Typo tolerance works across required fields.
- Ranking prioritizes relevant results.
- Filters work at the search-engine level.
- Search tests pass.
- Initial benchmark results are available.

MANDATORY STOP: HUMAN REVIEW CHECKPOINT 2.

Wait for the user's search quality review prompt and instructions.

After receiving feedback:

- Investigate actual search failures.
- Improve general search behaviour.
- Rerun tests and benchmarks.
- Document measured before-and-after results.
- Record the steering interaction.
- Commit completed changes.
- Proceed to Phase 3.

### PHASE 3 — User interface implementation

Tasks:

- Implement responsive application layout.
- Build header and search interface.
- Build company result cards.
- Implement state and status filters.
- Implement result count.
- Implement sorting.
- Implement pagination or load-more functionality.
- Implement copy-company-number action.
- Implement company details where justified.
- Implement URL state synchronization.
- Connect frontend to the search engine.

Acceptance criteria:

- Search interface is functional.
- Search results display accurate company information.
- Filters and sorting work.
- All visible controls are functional.
- URL state is restored correctly.
- Layout works on desktop and mobile.

Proceed directly to Phase 4.

### PHASE 4 — Edge cases, responsiveness and accessibility

Tasks:

- Implement initial empty state.
- Implement no-results state.
- Implement filtered no-results state.
- Implement credible search suggestions.
- Handle invalid and very long queries.
- Improve mobile responsiveness.
- Improve keyboard accessibility.
- Add accessible result announcements.
- Verify colour contrast.
- Test responsive layouts.
- Inspect actual browser screenshots where tooling permits.

Acceptance criteria:

- Empty queries are handled gracefully.
- Wrong queries provide useful recovery options.
- Long queries do not break the application.
- Mobile layouts do not overflow.
- Keyboard navigation works.
- Important information remains visible.
- Required edge states are implemented.

MANDATORY STOP: HUMAN REVIEW CHECKPOINT 3.

Wait for the user's UI/UX review prompt and instructions.

After receiving feedback:

- Fix actual visual and interaction issues.
- Preserve existing working functionality.
- Recheck affected layouts.
- Record the steering interaction.
- Commit completed changes.
- Proceed to Phase 5.

### PHASE 5 — Quality assurance and optimization

Tasks:

- Run all unit tests.
- Run integration tests.
- Run end-to-end tests where tooling permits.
- Run final search benchmarks.
- Investigate and fix discovered issues.
- Run accessibility checks.
- Inspect browser console errors.
- Measure search performance.
- Run Lighthouse checks where tooling permits.
- Verify responsive layouts.
- Run TypeScript compilation.
- Run lint checks.
- Run production build.

Acceptance criteria:

- Required automated tests pass.
- Search quality is measured.
- No unresolved critical functionality defects.
- No known blocking accessibility defects.
- Production build succeeds.
- Actual limitations are documented.

Proceed directly to Phase 6.

### PHASE 6 — Documentation and deployment

Tasks:

- Complete README.md.
- Complete architecture documentation.
- Complete dataset documentation.
- Complete search quality documentation.
- Complete AI steering documentation.
- Complete test report.
- Capture actual screenshots.
- Prepare the demonstration script.
- Prepare Vercel deployment.
- Deploy if authorized.
- Verify the public application.
- Record remaining manual deployment steps if necessary.

Acceptance criteria:

- Documentation is complete.
- Actual test results are recorded.
- Actual benchmark results are recorded.
- AI steering history is truthful.
- Screenshots are genuine.
- Production build succeeds.
- Deployment is verified or remaining deployment actions are explicitly identified.

MANDATORY STOP: HUMAN REVIEW CHECKPOINT 4.

Wait for the user's final submission audit prompt.

After receiving feedback:

- Perform the final assignment compliance audit.
- Fix actionable remaining issues.
- Rerun affected tests.
- Verify the production build.
- Verify deployment if available.
- Update final documentation.
- Commit final changes.
- Deliver the final project report.

---

## 21. MANDATORY HUMAN REVIEW CHECKPOINTS

This section overrides any instruction suggesting uninterrupted execution of all phases.

Do not execute all phases continuously without human review.

Pause at the following checkpoints:

| Checkpoint | Stop after | Review objective |
|---|---|---|
| 1 | Phase 1 | Architecture and dataset integrity |
| 2 | Phase 2 | Search quality and ranking |
| 3 | Phase 4 | UI/UX and edge cases |
| 4 | Phase 6 | Final submission audit |

At each checkpoint, provide a concise report containing:

1. Checkpoint number and title
2. Completed tasks
3. Files created or modified
4. Architectural and implementation decisions
5. Actual tests executed
6. Actual test results
7. Actual benchmark results, where applicable
8. Identified issues and limitations
9. Git commit summary
10. Items requiring human review
11. Next planned actions

Also provide:

- Exact commands the user should execute for manual verification.
- Specific behaviours the user should test.
- Local application URL, if running.
- Relevant screenshots, if actually captured.

Do not overwhelm the user with complete file contents unless requested.

After presenting the checkpoint report, STOP and wait for the user's review instructions.

Do not proceed to the next phase automatically.

When the user provides feedback:

- Understand the actual instruction.
- Inspect the relevant implementation.
- Make focused corrections.
- Preserve all existing required functionality.
- Rerun affected tests.
- Document the actual steering interaction.
- Update PLAN.md.
- Update relevant architecture decisions.
- Commit the verified changes.
- Continue to the next mandatory checkpoint.

Do not repeatedly request approval for minor implementation decisions between checkpoints.

Do not fabricate human feedback.

Do not mark a checkpoint as human-approved unless the user actually approves it or explicitly authorizes continuation.

---

## 22. TIME AND TOKEN OPTIMIZATION

The total development deadline is two days.

Assume approximately 16 hours of combined development, review and deployment time.

### Day 1

Focus on:

- Dataset analysis
- Architecture
- Project foundation
- Search engine
- Search correctness
- Initial benchmarking
- Core frontend

### Day 2

Focus on:

- Responsive design
- Edge cases
- Accessibility
- Quality assurance
- Documentation
- Deployment
- Final submission audit

### Priority levels

P0 — Mandatory:

- Official dataset integrity
- Registered-name search
- Former-name search
- Company-number search
- Typo tolerance
- State and status filters
- Distinguishable company results
- Empty and invalid input handling
- Responsive design
- Public deployment

P1 — Quality and evaluation:

- Intelligent relevance ranking
- Explainable search
- Accessibility
- Automated testing
- Search benchmarking
- Professional design
- Architecture documentation
- AI steering evidence
- Meaningful Git history
- Presentation and screenshots

P2 — Optional enhancements:

- Recent searches
- Additional convenience features
- Nonessential visual refinements

Do not begin P2 until P0 and P1 are complete.

Do not remove or downgrade required functionality to save time.

### Token optimization rules

- Avoid repeatedly reading unchanged files.
- Read only relevant files and sections.
- Use PLAN.md and AGENTS.md to preserve project context.
- Avoid generating multiple competing implementations.
- Make focused edits instead of rewriting working code.
- Keep terminal output concise unless debugging.
- Reuse existing utilities and components.
- Reuse test fixtures.
- Do not repeatedly install dependencies.
- Do not regenerate completed documentation unnecessarily.
- Run targeted tests during development.
- Run the complete test suite at major checkpoints and before delivery.
- Do not print entire source files in progress reports.
- Avoid excessive explanations during implementation.
- Avoid unnecessary confirmation requests.
- Do not repeatedly analyze the entire repository.
- Preserve quality while minimizing redundant work.

If time becomes limited, defer only P2 features.

If a tool is unavailable, use an appropriate alternative and document the limitation.

Never silently skip required validation.

---

## 23. PROJECT COMMANDS

Configure appropriate npm scripts for:

    npm install
    npm run dev
    npm run prepare:data
    npm run test
    npm run test:unit
    npm run test:integration
    npm run test:e2e
    npm run benchmark
    npm run lint
    npm run typecheck
    npm run build
    npm run preview

Adapt command names if necessary, but document the actual working commands.

Ensure the project can be installed and run on a fresh machine using the README instructions.

Do not require undocumented manual configuration.

---

## 24. FINAL EVALUATION RUBRIC

At the final audit, evaluate the project against the company's actual scoring categories.

### AI steering — 35 marks

Evaluate evidence of:

- Clear initial instructions
- Structured development phases
- Effective constraints
- Actual human-review checkpoints
- Genuine human feedback
- Corrective steering
- Verified improvements
- Meaningful documentation
- Honest development history

### System architecture — 20 marks

Evaluate:

- Appropriate technology selection
- Separation of concerns
- Dataset integrity
- Maintainability
- Search architecture
- Performance
- Testability
- Justified engineering decisions

### Functionality — 20 marks

Evaluate:

- Registered-name search
- Former-name search
- Company-number search
- Typo tolerance
- Relevance ranking
- State filtering
- Status filtering
- Similar-company differentiation
- Empty and invalid input handling

### Presentation — 15 marks

Evaluate:

- Professional README
- Architecture explanation
- Actual test evidence
- Search benchmark evidence
- Screenshots
- Demonstration readiness
- Verified public deployment

### Design — 10 marks

Evaluate:

- Typography
- Spacing
- Colour
- Visual hierarchy
- Desktop experience
- Mobile experience
- Accessibility
- First-time usability

Provide an evidence-based estimated score.

Do not claim the estimated score is the company's actual score.

Do not award unsupported points.

Identify remaining weaknesses and fix actionable issues before submission.

---

## 25. DEFINITION OF DONE

The project is complete only when:

- The official CSV has been acquired and processed correctly.
- All legitimate company records are preserved and searchable.
- Registered-name search works.
- Former-name search works.
- Company-number search works.
- Typo tolerance works across required fields.
- Exact matches receive appropriate ranking priority.
- Similar companies can be distinguished.
- State and status filters work independently and together.
- Empty input is handled gracefully.
- Incorrect input is handled gracefully.
- Very long input is handled gracefully.
- No-results recovery is useful.
- Desktop and mobile layouts work.
- Required buttons and controls are functional.
- Search ranking is tested.
- Search quality is benchmarked.
- Accessibility checks have been performed.
- TypeScript compilation succeeds.
- Lint checks succeed.
- Required automated tests pass.
- Production build succeeds.
- Documentation is accurate and complete.
- Human-review checkpoints have been completed truthfully.
- AI steering evidence is documented.
- Git history reflects actual development.
- Genuine screenshots are available where browser tooling permits.
- Deployment is verified or exact remaining deployment actions are provided.
- Known limitations are disclosed.

Do not mark the project complete while critical requirements remain unresolved.

---

## 26. FINAL DELIVERY REPORT

After the final human-review checkpoint and submission audit, provide a concise final report containing:

1. Project overview
2. Implemented features
3. System architecture
4. Actual dataset statistics
5. Search algorithm explanation
6. Actual test results
7. Actual search benchmark results
8. Accessibility findings
9. Performance findings
10. Screenshots captured
11. AI steering summary
12. Git commit summary
13. Verified deployment URL or exact deployment instructions
14. Known limitations
15. Estimated evaluation score with supporting evidence
16. Remaining actions requiring human intervention
17. Final submission checklist

Clearly distinguish verified results from targets or unverified claims.

---

## 27. START EXECUTION

Begin immediately.

First:

1. Inspect the current workspace.
2. Acquire and analyze the official FileSure CSV.
3. Create AGENTS.md and PLAN.md.
4. Establish the project architecture.
5. Complete Phase 0.
6. Complete Phase 1.
7. Present HUMAN REVIEW CHECKPOINT 1.
8. Stop and wait for the user's architecture review prompt.

Do not proceed to Phase 2 until the user provides review instructions or explicitly authorizes continuation.

Maintain all requirements throughout the project.

Deliver a professional, reliable, responsive and explainable company search application suitable for the FileSure internship selection assignment.

---

## How to execute this prompt

Since you are using Windows, open PowerShell and create your project directory:

```powershell
cd "$HOME\Desktop"
mkdir FileSure-Company-Search
cd FileSure-Company-Search
```

Open this folder in Codex or Antigravity and paste the entire master prompt.

## Your development workflow

**Paste modified master prompt**

Phase 0–1: Dataset and foundation

↓

CHECKPOINT 1

**Paste Architecture Review Prompt**

Agent fixes issues and completes Phase 2

↓

CHECKPOINT 2

**Paste Search Quality Review Prompt**

Agent improves search and completes Phases 3–4

↓

CHECKPOINT 3

**Paste UI/UX Review Prompt**

Agent refines UI and completes Phases 5–6

↓

CHECKPOINT 4

**Paste Final Submission Audit Prompt**

Final corrections and production verification

↓

**Final project submission**

GitHub repository + live Vercel URL

## What has changed from the original prompt?

| Aspect | Original | Modified |
| --- | --- | --- |
| Development approach | Continuous execution | Controlled phased execution |
| Human-review checkpoints | None mandatory | Four mandatory checkpoints |
| AI steering | Documented | Documented and actively supervised |
| Functionality | Full | Full, retained |
| Search quality | Benchmark-driven | Benchmark-driven with human review |
| Token optimization | Included | Strengthened |
| Architecture | Modular | Modular, retained |
| Final evaluation | Final report | Evidence-based scoring audit |
| Development deadline | Two days | Two days |

**Important:** The actual CSV schema has not yet been verified, so the prompt deliberately requires the agent to inspect it before implementing the data model. The architecture, performance targets and technology stack are recommended engineering decisions, not additional requirements imposed by FileSure.

You only need to paste this master prompt once. After that, use the four follow-up prompts from my earlier response whenever the agent reaches the corresponding checkpoint.

* * *

**You:**

Pasted markdown(3).md

* * *

**ChatGPT:**

Your project has reached **Checkpoint 4 successfully**, and all four follow-up audits have been completed. Based on the coding agent's report, the main development work is finished. You should now focus on deployment and final submission rather than adding more features.

## 1. Current project evaluation

Agent-estimated evaluation score

**91/100** · (Deployment pending)

---

AI Steering · **32/35**

System Architecture · **19/20**

Functionality · **20/20**

Presentation · **11/15**

Design · **9/10**

## 2. Reported technical achievements

Unit and integration tests

**50/50**

Passed

End-to-end tests

**12/12**

Passed

Top-5 search accuracy

**100%**

Evaluation benchmark

Average search latency

**10.68 ms**

Local benchmark

False-positive rate

**0.0%**

Tested negative queries

Dataset integrity

**600/600**

Records processed

These are strong reported results for the assignment. However, I have reviewed the agent's conversation log, not independently inspected the source code or executed the tests. The 91/100 score is an estimate, not FileSure's official assessment.

## 3. What is still pending?

| Task | Status |
| --- | --- |
| Core functionality | (Complete) |
| Search engine | (Complete) |
| Responsive UI | (Complete) |
| Automated testing | (Complete) |
| AI steering documentation | (Complete) |
| README and screenshots | (Complete) |
| 12 milestone Git commits | (Complete) |
| GitHub repository publishing | (Pending) |
| Vercel deployment | (Pending) |
| Lighthouse audit | (Pending) |
| Automated accessibility audit | (Pending) |
| Live website verification | (Pending) |

**Public deployment is a mandatory company requirement. Do not submit before completing it.**

## 4. Use this additional prompt before deployment

This is the only additional development prompt I recommend at this stage. It addresses the remaining quality gaps without introducing unnecessary features.

Act as a senior production release engineer and accessibility specialist.

The project has completed all development phases and four human-review checkpoints. Do not redesign the application, rewrite working components or introduce unnecessary features.

Complete the following final release tasks:

1. Run a Lighthouse audit against the production build and record actual performance, accessibility, best practices and SEO scores.

2. Install and configure @axe-core/playwright as a development dependency. Run accessibility audits on desktop and mobile for the initial search page, search results and no-results state.

3. Fix genuine accessibility and performance issues without compromising existing functionality or design.

4. Review state and status facet counts during active searches. If dataset-wide counts could mislead users, make them context-aware or clearly label their meaning. Preserve filtering correctness.

5. Compare the untracked root companies.csv with the canonical data/companies.csv using SHA-256. If they are identical, remove the redundant root copy. If they differ, report the differences before deleting anything.

6. Review .gitignore and ensure node_modules, build artifacts, credentials, temporary files and unnecessary test outputs will not be published.

7. Verify that all necessary source files, the official dataset, documentation, screenshots and dependency lockfile are tracked by Git.

8. Rerun the complete validation suite:
   - npm run format:check
   - npm run typecheck
   - npm run lint
   - npm run test
   - npm run test:e2e
   - npm run benchmark
   - npm run build

9. Update TEST_REPORT.md, AI_STEERING.md, PLAN.md and README.md with actual verified findings.

10. Create a meaningful final release-preparation Git commit.

11. Provide exact GitHub publishing and Vercel deployment instructions.

Do not fabricate results. Do not claim deployment is complete before verifying the public URL.

Make focused changes, minimize token consumption and preserve all existing functionality.

Stop when the repository is ready for publishing. Report only actual changes, verification results, remaining blockers and deployment instructions.

## 5. Push the project to GitHub

### Step 1: Create a repository

Open [github.com](https://github.com/new?utm_source=chatgpt.com).

Use these settings:

| Setting | Value |
| --- | --- |
| Repository name | `FileSure-Company-Search` |
| Description | Intelligent company search with typo-tolerant retrieval, relevance ranking and responsive UI. |
| Visibility | Public |
| Add README | No |
| Add .gitignore | No |
| Add license | No |

### Step 2: Open your project terminal

Run:

```powershell
git status
git branch
git remote -v
```

Then connect your repository:

```powershell
git branch -M main
```

```powershell
git remote add origin https://github.com/piyush-pratik-1111/FileSure-Company-Search.git
```

```powershell
git push -u origin main
```

This assumes you are publishing to your existing `piyush-pratik-1111` GitHub account.

Do not initialize Git again because your project already contains 12 milestone commits.

## 6. Deploy on Vercel

Open [vercel.com](https://vercel.com/new?utm_source=chatgpt.com), sign in with GitHub and import your newly published repository.

Use the following configuration:

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | `./` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | Default |
| Environment variables | None required |

Click **Deploy**.

Once deployed, Vercel will provide your public website URL.

## 7. Final post-deployment steering prompt

After receiving your Vercel URL, paste this prompt into your coding agent.

The application has now been deployed.

Live URL: [INSERT VERCEL URL]

GitHub repository: [INSERT GITHUB URL]

Perform the final production verification against the deployed website.

Verify desktop and mobile functionality, exact company-name search, former-name search, company-number search, spelling mistakes, combined filters, empty input, invalid input, long input, no-results recovery, URL restoration, copy-company-number action, browser console errors and asset loading.

Run Lighthouse against the deployed website if tooling permits.

Compare deployed behaviour with the local production build.

Fix only genuine production issues.

Update README.md with the verified live URL and GitHub repository link. Update AI_STEERING.md and TEST_REPORT.md with actual production verification results.

Create a final commit and push verified changes to GitHub if authorized.

Provide the final evidence-based evaluation against FileSure's rubric and a concise submission summary.

Do not add new features or fabricate verification results.

## 8. Final submission checklist

**Final release progress** · **0%**

- [ ] Run final release-preparation prompt

- [ ] Complete Lighthouse audit

- [ ] Complete accessibility audit

- [ ] Review website personally

- [ ] Publish GitHub repository

- [ ] Deploy to Vercel

- [ ] Verify public website

- [ ] Run post-deployment steering prompt

- [ ] Update README with live URL

- [ ] Verify AI steering documentation

- [ ] Submit GitHub and live website links

## 9. Estimated time remaining

| Task | Estimated time |
| --- | --- |
| Final accessibility and performance audit | 30–45 minutes |
| GitHub publishing | 10 minutes |
| Vercel deployment | 10 minutes |
| Production verification | 20 minutes |
| Final documentation and submission | 15 minutes |
| **Total** | **85–100 minutes** |

My recommendation is to stop adding features. The reported architecture, search accuracy, automated tests and AI steering evidence already provide a substantial foundation.

Focus your remaining time on **public deployment, accessibility, personal testing and presentation**. These are the clearest remaining opportunities to improve your submission.

* * *

**You:**

shouldn't i first see myself how the project looks and works

* * *

**ChatGPT:**

**Absolutely. You should personally review the project before running the final release prompt or deploying it.** I would change the previous execution order to prioritize your manual review.

Since AI steering accounts for 35% of the evaluation, identifying problems yourself and instructing the agent to fix them demonstrates genuine human supervision.

## Step 1: Run the project locally

Open the terminal in your project folder in Antigravity or VS Code.

```powershell
npm run dev
```

Open the URL displayed in the terminal, usually:

**http://localhost:5173**

Keep the terminal running while testing the application.

## Step 2: Review the visual design

Look at the application from the perspective of a CA, lawyer or business owner visiting it for the first time.

Check whether:

- The purpose of the website is immediately clear.
- The interface looks professional rather than like a generic AI-generated template.
- Typography, colours and spacing are consistent.
- Company information is easy to read and compare.
- Search and filter controls are intuitive.
- There is unnecessary whitespace or visual clutter.
- The website feels suitable for FileSure's existing product.
