# PTS School – app idea & prompts for Rork

How to use this file:
1. Paste **Prompt 1 (master prompt)** into a new Rork project.
2. When the first version works, paste **Prompts 2 to 8**, one at a time.
3. Test with the demo logins at the bottom after each step. Rork builds large apps far better in stages than all at once.

The app talks to your **existing live server**, `https://parent-teacher-student.netlify.app`. It uses the same logins and the same data as the website, so anything a teacher enters on the website shows up in the app, and vice versa. Part 3 gives Rork the full API reference.

---

## The app idea (one paragraph)

**PTS School** is a school ERP mobile app for Indian schools. It connects school management, accountants, teachers, librarians, bus drivers, students and parents. Each person signs in with a login given by the school and sees only what their role allows:
- **Parents and students:** attendance, results, homework, study material, video classes, timetable, fees and receipts, admit cards, certificates, the photo gallery, the school calendar, notices, and a live map of their school bus.
- **Teachers:** mark attendance, enter marks, post homework and material, and message parents. Each teacher can work only on the classes and subjects allotted to them.
- **Accountants:** collect fees month by month, see who hasn't paid, and run payroll.
- **Bus drivers:** share their live location.
- **Management:** controls everything, including admissions, enquiries and transfer certificates.

---

## PART 1 – Master prompt (paste this first)

```
Build a mobile app called "PTS School" – a school management (ERP) app for an Indian school, in English, with ₹ (INR) amounts and dates shown as "12 Dec 2026".

BACKEND – DO NOT BUILD A NEW ONE. Use my existing REST API:
  Base URL: https://parent-teacher-student.netlify.app/api
  - Login: POST /auth/login with JSON {"username","password"} → {"token","user"}. Save the token securely (SecureStore) and send it on every request as the header "Authorization: Bearer <token>".
  - On app start, if a token is saved, call GET /auth/me → {"user","student","scope"}. If it returns 401, clear the token and show the login screen.
  - Every error response is JSON {"error":"message"} – show that message to the user in a toast/alert.
  - All requests and responses are JSON. Dates are "YYYY-MM-DD" strings.

USERS (user.role) – each role gets its own home screen and bottom tabs:
  admin (school management), accountant, teacher, driver (bus driver), librarian, student, parent.
  Students and parents see the same screens about one student (from /auth/me → student).

DESIGN
  - Clean, modern, friendly; light mode with dark mode support.
  - Primary colour deep blue #1E3A8A, buttons #2563EB, accent amber #F59E0B, success green #15803D, danger red #B91C1C, background #F4F6FB, cards white with soft shadow and 12px radius.
  - Font: Inter (or system). Large readable text; big touch targets.
  - App icon: white graduation cap with an amber band on a deep-blue rounded square.
  - Status chips: Paid/Present/Approved = green, Due/Pending/Leave = amber, Overdue/Absent/Rejected = red.
  - Pull-to-refresh on every list, skeleton loaders, friendly empty states.

SCREENS FOR THIS FIRST VERSION
1. Splash → Login screen: school name & logo (GET /settings/public → {school_name, school_address, academic_year}), username + password fields, "Sign in" button, error message on wrong password. Below it a button "New admission? Send an enquiry" that opens the Enquiry form (no login needed): fields student name*, class sought (dropdown from GET /public/classes → ["9","10",...]), date of birth, parent name*, mobile*, email, address, current school, message → POST /public/enquiry. Show a thank-you screen afterwards.
2. Student / Parent home (bottom tabs: Home, Academics, Fees, Bus, More):
   - Home: greeting "Namaste, <first name>", student card (name, class-section, admission no.), 4 tiles from GET /dashboard: attendance % (red if below 75), fee balance (₹), books issued, homework due; "Today's classes" (dashboard.todayTimetable), "Homework due" (dashboard.homeworkDue), "Upcoming events" (dashboard.events) and "Latest notices" (dashboard.notices).
   - More tab: My ID card, Notices, Apply for leave, Gallery, School calendar, Admit card, Certificates, Change password, Log out.
   - ID card screen: a beautiful digital school ID card using /auth/me → student (photo or initial, name, admission no., class & section, roll no., father's & mother's name, DOB, mobile, blood group, bus route, address).
3. A simple placeholder home for every other role showing the user's name and role, with a Log out button (we will build those next).
4. Change password: POST /auth/change-password {"current","next"} (min 6 characters).

Build this first version now. Keep all API calls in one api.ts file with a typed fetch helper so we can add more screens later.
```

---

## PART 2 – Follow-up prompts (one at a time)

### Prompt 2 – Student & parent screens
```
Add the remaining student/parent screens. All use GET requests with the saved token; the server already filters data to this student.

Academics tab (segmented control or list of cards):
  - Attendance: GET /attendance → {records:[{date,status}], summary:{working,present,absent,leave,percent}}. Show the % in a big ring, counts of present/absent/leave, and a month calendar where each day is coloured by status (P=green present, A=red absent, L=amber leave, H=grey holiday). Warn if percent < 75: "Below 75% needed for board exams".
  - Results: GET /results → [{exam_name, subject, max_marks, marks_obtained, percent, grade, remarks}]. Group by exam_name; show a report-card table per exam with total and overall %; grade chips (A1, A2…E).
  - Homework: GET /homework → [{subject, title, description, assigned_date, due_date, attachment_url}], grouped by subject; "Due tomorrow" badge.
  - Study material: GET /materials → [{title, subject, description, file_url}]. Tap opens the PDF (if file_url starts with "/" prefix it with https://parent-teacher-student.netlify.app).
  - Video classes: GET /videos → [{title, subject, description, video_url}]. Play YouTube links in an embedded player (WebView) or open the link.
  - Timetable: GET /timetable → [{day, period, start_time, end_time, subject, teacher_name}]. Show a day selector (Mon–Sat) with today selected and a list of periods.
  - Lesson plans: GET /lesson-plans → [{subject, topic, week_start, objectives, activities, status}].
  - Date sheet: GET /datesheets → [{exam_name, subject, exam_date, start_time, end_time, room}] grouped by exam.
  - Events: GET /events → [{title, description, event_date, venue}].
Notices: GET /notices → [{title, body, category, notice_date, student_id}] (student_id set = personal notice, show a "Personal" chip; category "Fees" or "Library" with its own icon).
Apply for leave: form from/to date + reason → POST /leaves {"from_date","to_date","reason"}; list GET /leaves → [{from_date,to_date,reason,status,reviewer_remark}] with status chips; pending ones can be withdrawn with DELETE /leaves/{id}.
Fees tab: GET /fees/my → {invoices:[{id, period ("2026-11"), invoice_no, items:[{head,amount}], payable, paid, balance, late_fee, status, due_date}], receipts:[{id, receipt_no, paid_on, mode, amount}], totals:{payable, paid, balance}}. Show 3 summary tiles, invoices by month (tap for item breakdown), and receipts (tap → GET /fees/receipts/{id} → {receipt_no, paid_on, mode, reference, amount, lines:[{period, invoice_no, amount}]} shown as a receipt with "Share/Download PDF").
Books issued: GET /library/my → [{title, author, issue_date, due_date, return_date, status ("Issued"/"Overdue"/"Returned"), fine}].
Gallery: GET /gallery → albums [{id, title, event_date, photo_count, cover_url, audience_label}]; album → GET /gallery/{id} → {photos:[{url, caption}]}; grid of photos, full-screen swipe viewer with pinch-zoom and Save/Share. Image URLs starting with "/" need the site prefix.
School calendar: GET /calendar?from=YYYY-MM-01&to=YYYY-MM-31 → [{title, type (Holiday/Event/Exam/PTM/Vacation/Other), start_date, end_date, description}]. Month view with coloured dots per type and a list below.
Admit card: GET /admit-cards/my → [{exam:{name}, issued_on, papers:[{subject, exam_date, start_time, end_time, room}], student:{name, admission_no, roll_no, class, section, father_name, dob, photo_url}, class_teacher}]. Show a printable/shareable admit card (export to PDF with expo-print).
Certificates: GET /certificates/my → [{cert_no, title, body, issued_on, layout ("award"|"letter")}]. Show each as a certificate design (award = landscape decorative border; letter = letterhead), with "Download PDF".
```

### Prompt 3 – Live school-bus tracking
```
Bus tab (students/parents): GET /transport/track every 5 seconds while the screen is open → {route_no, route_name, bus_no, driver_name, driver_phone, stops:[{name,time,lat,lng}], trip_active, trip_type, lat, lng, speed, location_updated_at (UTC "YYYY-MM-DD HH:MM:SS")}. If null → "You are not on a school bus route".
Show a full-screen map (react-native-maps) with numbered stop markers joined by a dashed line, and a bus marker at lat/lng that moves smoothly. Top card: route, bus no., LIVE badge if trip_active and updated within 2 minutes, speed, "last updated X sec ago", nearest stop and distance, and a "Call driver" button (tel:). When not live, show "Bus is not running right now".

Driver role (bottom tabs: Trip, Route, More):
  - Trip: GET /transport/my-route. Big buttons "Start morning pickup" / "Start afternoon drop" → POST /transport/trip {"active":true,"trip_type":"Morning pickup"} then start foreground location tracking (expo-location, high accuracy, keep screen awake) and POST /transport/location {"lat","lng","speed" (km/h),"heading"} every 5 seconds. Show a map of the route with my position, count of updates sent, and a big red "End trip" button → POST /transport/trip {"active":false}. Ask for location permission with a clear explanation.
  - Route: edit route → PUT /transport/my-route {"route_no","route_name","bus_no","stops":[{name,time,lat,lng}]}; each stop row has a "Use my current location" button.
```

### Prompt 4 – Teacher app
```
Teacher role (bottom tabs: Home, Class, Teach, Messages, More). GET /auth/me → scope = {classTeacherOf:[{class,section}], subjects:[{class,section,subject}], linked:[{class,section}]}. Teachers may only work on what is in scope – only offer those classes/sections/subjects in every picker. GET /structure gives all classes, sections, subjects and exams (exams:[{id,name,max_marks}]).
Home: GET /dashboard + a card "Your classes & subjects" from scope.
Class tab (class teacher only – classTeacherOf):
  - Attendance: pick date (default today) → GET /attendance?class=10&section=A&date=YYYY-MM-DD → [{student_id, name, roll_no, status}]. One row per student with big P / A / L toggles, "All present" button, Save → POST /attendance {"date","class","section","records":[{"student_id","status"}]}. Monthly report: GET /attendance/report?class&section&month=YYYY-MM.
  - Students: GET /students?class&section → list; add student POST /students {admission_no, name, father_name, mother_name, dob, gender, class, section, roll_no, mobile, address, ...} → returns {credentials:{student:{username,password}, parent:{username,password}}} – show them in a "Share login details" sheet; edit PUT /students/{id}.
  - Leave requests: GET /leaves?status=Pending → approve/reject PUT /leaves/{id} {"status":"Approved"|"Rejected","reviewer_remark"}.
  - Admit cards: pick exam → GET /admit-cards?exam_id&class&section → tick students → POST /admit-cards/issue {"exam_id","class","section","student_ids":[...]}.
Teach tab (subject teacher – scope.subjects):
  - Enter marks: pick class/section, exam, subject → GET /results?class&section&exam_name&subject → rows; number inputs; Save → POST /results {"exam_name","subject","class","section","max_marks","records":[{"student_id","marks_obtained","remarks"}]}.
  - Post homework POST /homework {"class","section","subject","title","description","due_date"}; study material POST /materials (upload the PDF first: POST /upload as multipart field "file" → {url}); video class POST /videos {"title","subject","class","section","video_url" (YouTube link)}; lesson plans POST /lesson-plans; date sheet POST /datesheets {"exam_name","class","subject","exam_date","start_time","end_time","room"}. Lists come from the same paths with GET; rows have can_edit (false = view only).
  - Gallery: create album POST /gallery {"title","event_date","audience":{"type":"classes","targets":[{"class":"10","section":"A"}]}} and add photos (pick multiple from camera roll, compress to max 1600px, upload each via POST /upload, then POST /gallery/{id}/photos {"photos":[{"url"}]}).
Messages tab (also for admin & accountant): compose → choose WhatsApp or SMS, audience (classes from scope, or search students via GET /students-lookup?q=), text with {name} {class} placeholders, toggle "Also post in Notices" → POST /messages {"channel","body","audience","also_notice"} → returns recipients [{phone, names, text}]. Show a list with one-tap buttons opening WhatsApp (https://wa.me/<phone>?text=...) or SMS (sms:+<phone>?body=...). History: GET /messages.
```

### Prompt 5 – Accountant app (fees & payroll)
```
Accountant role (bottom tabs: Fee Entry, Status, Defaulters, Payroll, More).
  - Fee Entry: search bar → GET /fees/search?q= (name / admission no. / father / mobile) → [{id, name, admission_no, class, section, father_name, outstanding}]. Pick a student → GET /fees/student/{id}/ledger → {student, ay_label, months:[{period, amount, paid, balance, status ("Paid"|"Partially Paid"|"Due"|"Overdue"|"Not billed"|"Upcoming"|"No fee"), billed, invoice_id}], pastDues:[...], otherDues:[...], totals:{expected, collected, due, notBilledTillDate, pastDues}, receipts}. Show 12 month tiles (Apr→Mar) that can be ticked; pre-tick unpaid months up to this month. Collect form: amount (defaults to total ticked), mode (Cash, UPI, Cheque, Bank Transfer, Card, Online), reference, date → POST /fees/collect {"student_id","months":[unbilled periods],"invoice_ids":[billed invoice ids],"amount","mode","reference","paid_on"} → {id, receipt_no}; then show the receipt (GET /fees/receipts/{id}) with Share PDF.
  - Status: GET /fees/status → {ay_label, classes:[{class, students, expected, collected, due, notBilledTillDate, pastDues, defaulters, sections:[...]}], total, todayCollection}. Summary tiles + class-wise cards that expand to sections; collection % progress bars.
  - Defaulters: filters class, section, and "Any dues" / "Unpaid for month" (month=YYYY-MM) / "Unpaid N+ months" (min_months=N) → GET /fees/defaulters?... → {rows:[{id, name, class, section, mobile, father_name, unpaid_months:[{period,balance}], past_due, total_due, last_paid_on}], total_due}. Each row: call button, WhatsApp reminder button, "Collect" (opens Fee Entry). Multi-select → "Send fee reminder" POST /fees/reminders {"student_ids":[...]}.
  - Payroll: GET /payroll?month=YYYY-MM → {rows:[{id, name, emp_code, profession, gross, total_deductions, net_pay, status, details}], totals}; "Calculate payroll" POST /payroll/run {"month"}; payslip detail screen; staff attendance GET/POST /payroll/attendance?date=.
```

### Prompt 6 – Librarian
```
Librarian role (tabs: Books, Issue/Return, More).
  - Books: GET /library/books?q= → [{id, accession_no, title, author, genre, cabinet_no, shelf_no, row_no, column_no, total_copies, available_copies}]; add/edit POST/PUT /library/books.
  - Issue: scan or type student admission no. + pick book → POST /library/issue {"book_id","admission_no"}. Add a barcode/QR scanner (expo-camera) for book accession numbers.
  - Return/renew: GET /library/issues?status=Active|Overdue → POST /library/return/{id}, POST /library/renew/{id}. "Send overdue notices" → POST /library/reminders {"scope":"overdue"}.
```

### Prompt 7 – Management (admin) & front office
```
Admin role sees everything a teacher and accountant can (admin passes all their permission checks) plus:
  - Dashboard GET /dashboard (users by role, students, fee collected/outstanding, books, bus routes).
  - Leads & enquiries (also for accountant): GET /leads?status=Open|due=today → list with call/WhatsApp; GET /leads/stats for tiles (open, due_today, overdue, conversion); lead detail GET /leads/{id} with follow-up timeline; add follow-up POST /leads/{id}/followups {"mode":"Call","note","status","next_followup"}; new lead POST /leads; "Convert to admission" opens the New Admission form pre-filled.
  - New admission (also accountant): long sectioned form → POST /students with all fields (admission_no, name, dob, gender, class, section, father/mother names, occupations, mobiles, address, nationality, religion, category, aadhaar_no, previous_school, route_no, medical_notes, "lead_id") → share the generated logins.
  - School calendar editing: POST /calendar {"title","type","start_date","end_date","description","audience":{"type":"school"},"staff_holiday":true}.
  - Transfer certificate (also accountant): search student → GET /tc/prefill/{student_id} → {data:{...25 fields}, dues} → edit → POST /tc {"student_id","data"} → share as PDF.
  - Classes & teachers (read-only on mobile is fine): GET /structure.
  - User accounts: GET /users, create POST /users {"role","name","username","password","phone"}.
```

### Prompt 8 – Polish
```
Polish the whole app:
  - Offline: cache the last response of every GET in AsyncStorage and show it (with a small "offline" banner) when there is no internet.
  - Local notifications: remind parents the evening before a homework due date and on the fee due date (from /fees/my).
  - Accessibility: screen-reader labels, dynamic type, 44pt touch targets.
  - Hindi language toggle for all labels (keep data as is).
  - Empty states with illustrations, haptic feedback on save, success toasts.
  - App store assets: icon, splash screen (deep blue with the cap logo and "PTS School"), screenshots.
```

---

## PART 3 – API quick reference (for Rork or a developer)

Base: `https://parent-teacher-student.netlify.app/api`. Auth: `Authorization: Bearer <token>`. CORS is open, so mobile apps can call it directly.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login` · `GET /auth/me` · `POST /auth/change-password` · `GET /settings/public` |
| Dashboard | `GET /dashboard` (role-specific) |
| Structure | `GET /structure` (classes, sections, subjects, allotments, exams, teachers) · `GET /my-scope` |
| Students | `GET /students?class&section&q` · `GET /students/{id}` · `POST /students` · `PUT /students/{id}` · `GET /students-lookup?q` |
| Attendance | `GET /attendance` (student) · `GET /attendance?class&section&date` · `POST /attendance` · `GET /attendance/report` |
| Results | `GET /results` · `POST /results` |
| Content (GET list, POST, PUT /{id}, DELETE /{id}) | `/notices` `/homework` `/materials` `/videos` `/timetable` `/lesson-plans` `/events` `/datesheets` |
| Leave | `GET /leaves` · `POST /leaves` · `PUT /leaves/{id}` · `DELETE /leaves/{id}` |
| Upload | `POST /upload` (multipart `file`; max 4.5 MB) → `{url}` |
| Fees | `GET /fees/my` · `GET /fees/search` · `GET /fees/student/{id}/ledger` · `POST /fees/collect` · `GET /fees/receipts/{id}` · `GET /fees/status` · `GET /fees/defaulters` · `POST /fees/reminders` · `GET /fees/invoices` · `POST /fees/generate` |
| Payroll | `GET /payroll?month` · `POST /payroll/run` · `GET /payroll/my` · `GET/POST /payroll/attendance` · `GET /payroll/employees` |
| Library | `GET /library/my` · `GET /library/books` · `POST /library/issue` · `POST /library/return/{id}` · `POST /library/renew/{id}` · `GET /library/issues` |
| Transport | `GET /transport/track` · `GET/PUT /transport/my-route` · `POST /transport/trip` · `POST /transport/location` · `GET /transport/routes` |
| Gallery | `GET /gallery` · `GET /gallery/{id}` · `POST /gallery` · `POST /gallery/{id}/photos` |
| Calendar | `GET /calendar?from&to` · `POST/PUT/DELETE /calendar` (admin) |
| Messages | `POST /messages/recipients` · `POST /messages` · `GET /messages` |
| Admit cards | `GET /admit-cards/my` · `GET /admit-cards?exam_id&class&section` · `POST /admit-cards/issue` · `POST /admit-cards/revoke` |
| Certificates | `GET /certificates/my` · `GET /certificates/templates` · `POST /certificates/issue` · `GET /certificates` |
| TC | `GET /tc/prefill/{student_id}` · `POST /tc` · `GET /tc` |
| Leads | `GET /leads` · `GET /leads/stats` · `GET /leads/{id}` · `POST /leads` · `POST /leads/{id}/followups` · `POST /public/enquiry` (no login) · `GET /public/classes` |

Permissions are enforced by the server: if the app offers something a user isn't allowed to do, the server replies `403` with a clear message.

---

## PART 4 – Test logins & tips

| Role | Username | Password |
|---|---|---|
| Admin (management) | `admin` | `admin123` |
| Accountant | `accountant` | `accounts123` |
| Teacher (class teacher 10-A; Maths & English 10-A, Maths 9-B) | `teacher` | `teacher123` |
| Teacher (class teacher 9-B; Science, Hindi, Social Science) | `teacher2` | `teacher123` |
| Librarian | `librarian` | `library123` |
| Bus driver | `driver` | `driver123` |
| Student (Class 10-A) | `2026001` | `student123` |
| Parent | `P2026001` | `parent123` |

Tips for Rork:
- **Fixing a broken screen:** paste the error text and say "fix this using the API reference in Part 3".
- **If Rork offers to create its own database or backend:** say *"No – keep using my existing API at https://parent-teacher-student.netlify.app/api"*. Otherwise the app gets separate data that never matches the website.
- **Live bus location** only works on a real phone (Expo Go or a build), not in the web preview.
- **Change the demo passwords** before real students and parents use the app. They're shown in the website's demo login buttons.
