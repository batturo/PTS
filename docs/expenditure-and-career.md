# School Expenditure and Career Counselling: audit, design and tests

## 1. School Expenditure

**Where:** Finance → School Expenditure (`client/src/pages/Expenses.jsx`, `server/src/routes/expenses.js`, tables in `server/src/schemaModules.js`).

### Data and integrity
- Tables: `expense_categories`, `expenses`, `expense_log`, `expense_access`.
- Amounts are integer paise (`CHECK amount_paise > 0`). Input must be a plain number with at most 2 decimals, up to ₹100 crore.
- Dates must be real ISO dates, not in the future and not before 2000. Dates are calendar dates, so no time zone shifts. "Today" is India time.
- Deleting is a soft delete with an optional reason. Deleted records can be listed and restored only by users with the delete permission. Categories that have been used cannot be deleted, only turned off.
- Every change is written to `expense_log` with the user, time and a field-by-field before/after.
- Receipts are stored with a `private-` prefix. `/uploads` refuses these (including URL-encoded tricks), and they are served only by `GET /api/expenses/:id/receipt` after a permission check, with `Cache-Control: no-store`.
- CSV export escapes formula-like cells (`=`, `+`, `-`, `@`) to stop spreadsheet formula injection.
- **One school per database.** Each deployment holds a single school, so "linked to the correct school" is guaranteed by the database itself. Every endpoint also requires login and the matching permission on the server.

### Permissions
| | View | Add | Edit | Delete / restore | Export | Settings and access |
|---|---|---|---|---|---|---|
| Administrator | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Accountant (default) | ✅ | ✅ | ✅ | | ✅ | |
| Teacher, librarian, driver | only if the administrator grants it (Settings → Who can see and manage financial records) |||||
| Student, parent | never |||||

### Definitions
- **Financial year** runs April–March by default (setting `expense_year_start`). Quarters follow the financial year; weeks run Monday–Sunday.
- **"This month vs last month"** compares the same number of days (1st to today), so it is fair mid-month. The same applies to **financial year to date vs last year to date**.
- **Average monthly** = financial-year-to-date total ÷ months started in the financial year.
- **Unusually high month**: more than one standard deviation and at least 25% above the year's monthly mean. This needs 3 or more months with spending.
- **PDF** reports use the browser's "Save as PDF" from the print view. No extra library is added.

## 2. Career Counselling (Career Counselling India)

### Audit of the reference project
Source: github.com/batturo/careercounseling (the github.io page is the same code; it was read from the repository because this build environment cannot open github.io).

The reference is a dependency-free web app (PWA) with these features, **all recreated**:
- Home: 5 qualification dropdowns (class, 10+2 stream, graduation, PG, doctorate), the "Your path so far" ladder, Find my courses / Clear, and the selection remembered.
- Course list grouped by level (highest first), "If you studied …" hints for partially matching courses, and the "Also show courses open to my lower qualifications" toggle.
- Course page: duration, "You are eligible", the "Open after …" ladder, exam and college counts, About / Eligibility / Career options, and the three option tiles.
- Competitive exams: name, full name, conducting body, level, schedule, course-specific note, and the official website (or a search link).
- Colleges: search by name or city, state filter, type filter (government / private / aided), map link.
- Colleges near me: GPS (nearest listed city within 60 km) or state → city; radius 25/50/100/250/500 km or any; if nothing is in range, the 5 nearest; "In your city" under 5 km.
- Class 11 streams show a school note and a "find schools near me" link instead of college lists.
- Disclaimer, toasts, a not-found page; open to everyone with no login.

All 57 courses, 76 exams, 89 cities and 326 institutions were imported. The eligibility rules (JavaScript functions in the reference) were converted to JSON so they can be edited. The conversion was checked against the original functions for every qualification combination: 2,407,680 checks, all identical.

**Not in the reference, so not copied:** the reference has **no assessments, quizzes, accounts, saved items or progress tracking, and no career categories**. Its PWA install and offline mode were not ported, because PTS already has its own Android and iOS apps.

### Added in PTS (new, not from the reference)
- **Career areas:** 14 groups (Engineering, Medicine & health, Law, …). Each course was placed in one of them.
- **Interest explorer:** 12 questions written for this module. Each answer gives 0–5 points to career areas. Results show areas ordered by points, with the exact answers that gave them. It is labelled everywhere as an informal reflection activity, **not a validated psychometric or aptitude test**. Answers are saved after each question, so it can be resumed.
- **Saved items and progress:** saved courses, colleges and resources, courses viewed and explored per area, past results, and the course-finder selection and location stored on the account.
- **Resources:** 12 official portals (NTA, JoSAA, MCC, National Scholarship Portal, NCS, SWAYAM, NIOS, UGC, AICTE, NMC, Bar Council of India, ICAI).
- **Manage (administrator only):** add, edit, hide or publish, and delete hidden courses (with a rule builder), exams, colleges, cities, career areas, resources and questions; questionnaire title, intro, on/off and number of top areas; labels of qualifications; usage totals and a content-change log.
- **Public access:** like the reference, the course finder, explore and resources work without logging in at `#/careers` (link on the login page). Choices are then kept only on that device.

### Privacy
Answers, results, saved items and locations belong to the user only. Other users, including other students, cannot read them. The administrator's usage page shows totals only.

### Tables
`cc_categories, cc_qualifications, cc_courses, cc_exams, cc_course_exams, cc_cities, cc_institutions, cc_institution_courses, cc_resources, cc_questions, cc_options, cc_attempts, cc_responses, cc_profiles, cc_saved, cc_views, cc_audit`.

## 3. Tests run
- **Expenditure API:** 65 checks: role access (all 7 roles and anonymous), validation (amounts, dates, categories, methods), filters and date boundaries (day, Mon–Sun week, financial-year quarter and year, custom range, amount ranges, multiple categories, sorting, pagination), totals equal the sum of months and of categories, receipts (upload, file-type rejection, download, private-file blocking), CSV, soft delete and restore, history and log, access grants and reset, categories, and the financial-year setting.
- **Career API:** 54 checks: public data, the client engine against known cases, profile validation, saved items and views, privacy between students, questionnaire start, resume, completion check, scoring and results, admin create, hide, delete and validation, the questionnaire switch, and usage totals.
- **Browser (Playwright):** the public course finder end to end; a student taking the questionnaire; admin expenditure (dashboard, filters, add with validation, reports, print view, log, settings); career admin; access checks for accountant and teacher; phone-size layouts with no sideways scrolling.
- **Regression:** every navigation page for all 7 roles (130 pages) loads without errors.
