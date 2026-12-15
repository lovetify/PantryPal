<p align="center">
  <img src="logo.svg" alt="PantryPal grocery bag with a heart" width="88">
</p>

# PantryPal

PantryPal is our **2026–2027 FBLA Coding & Programming** project. It helps nonprofits find volunteers for food drives, fill shifts, and keep track of service hours on one laptop.

**[Download the project ZIP](https://github.com/lovetify/PantryPal/archive/refs/heads/main.zip)** · [How to run](#how-to-open-and-run) · [Try both accounts](#default-demo-accounts) · [Testing](#testing)

Extract the ZIP and double-click **PantryPal.html**. You can run the app offline without installing anything.

## Project Overview

### Problem We Solved

A pantry might have ten people willing to help, but only three who are free to pack groceries on Saturday morning. A list of names alone doesn't tell the coordinator who is available, who has already signed up, or which jobs still need help.

### Our Solution

PantryPal connects each drive to a specific job, time, place, and number of volunteers. Volunteers can find shifts that fit their schedules. Managers can start from an understaffed drive and find people who are available. Both views use the same local records.

## Feature Highlights

### Volunteer Features

- Create an account, set preferred roles, and choose available days and hours.
- Search by drive or location. Filter by role, date range, or weekends.
- Use **Match me** to see open shifts ranked by preference and staffing need.
- Save a drive for later, reserve a spot, or cancel before the shift begins.
- Check upcoming shifts, attendance history, and verified service hours.

### Nonprofit Manager Features

- Create a manager account with a nonprofit name.
- Create, edit, and remove future drives. Each manager sees their own drives, rosters, and reports.
- Find volunteers who opted into recruitment and add them after confirming their availability.
- Record walk-in volunteers who don't have a login. Download an invitation to share manually.
- Record attendance after a shift, correct an entry, and export a customized participation report.

### Unique / Intelligent Features

**Two-way matching.** The same function finds shifts for a volunteer and volunteers for a shift. It checks time conflicts, remaining capacity, and the full availability window. Preferred roles earn two points. The share of spots still open adds up to one more point.

For example, if Maya prefers packing, a packing shift with 3 of 10 spots open scores **2.30**. A collecting shift with 7 of 12 spots open scores **0.58**. Packing comes first. Between two equally preferred roles, the drive with the higher fraction of unfilled spots ranks first.

The manager can also see candidates labeled **Outside availability** for follow-up. Full, conflicting, already booked, and started shifts cannot be booked through this list. Matching runs locally with no external AI service.

## Rubric Alignment Snapshot

| Rubric area | How PantryPal addresses it |
| --- | --- |
| Functionality | Connects recruitment, scheduling, rosters, attendance, and service history. |
| Data storage | Links accounts, volunteers, shifts, and attendance using stable IDs. Maps group totals and sets identify duplicates. |
| Report output and analysis | Filters by date, role, and drive. Groups by drive or volunteer and exports matching rows. |
| Validation | Checks email format, duplicate accounts, real dates, capacity, ownership, and overlapping shifts. |
| UX and navigation | Each role has two main tabs. Searchable help and empty states explain the next step. |
| Intelligent feature | Recommendations explain whether a candidate matches the time, role, or both. |
| Accessibility | Labeled fields, keyboard navigation, visible focus, live feedback, and text labels alongside colors. |
| Code quality | Separate files for scheduling, accounts, presentation, illustrations, and tests. |

## Technology Stack

| Layer | Technology |
| --- | --- |
| Interface | HTML, CSS Grid, Flexbox, and inline SVG |
| Application logic | JavaScript with event listeners and separate modules bundled into one file |
| Local data | Browser localStorage and JSON |
| Accounts and backups | Web Crypto, PBKDF2 with SHA-256, and AES-GCM for backup files |
| Reports | HTML tables, CSV downloads, and print styles |
| Optional development tools | Node.js 22 or later, with no package installation |

### Language Selection Process

The main requirement was a usable offline app that could start on a judging laptop. HTML provides native form validation, keyboard controls, and dialogs. CSS adapts the same interface to different screen widths. JavaScript handles event-driven updates, scheduling, and report calculations directly in the browser. Bundling these resources into one file avoids needing a server during a demonstration.

## How to Open and Run

### Method 1 · Download ZIP

1. Click **Code → Download ZIP** on [this repository](https://github.com/lovetify/PantryPal).
2. Extract the folder. On macOS, double-click the ZIP. On Windows, choose **Extract All**.
3. Open **PantryPal.html** in a recent browser such as Chrome, Edge, or Safari.
4. Choose a demo or **Create account**.

### Method 2 · Download only the app

Open [PantryPal.html](PantryPal.html) on GitHub and choose **Download raw file**. Save it with the HTML extension and double-click it. This file includes the style sheet, illustrations, code, tests, and user guide.

### Quick Troubleshooting

- **Seeing code on GitHub?** Download the raw file or extract the ZIP before opening it.
- **No drives in your account?** Start with a manager account and create the first drive on this device. The example drives live in the demo.
- **Can't find an account?** Use the same file path and browser profile. Check that local storage and JavaScript are enabled. Avoid private browsing for saved records.
- **Need to move the project?** Export a backup before moving the HTML file. Follow the backup instructions below.

## Default Demo Accounts

Both demo buttons open fictional accounts without a password. They share temporary data with each other. Refreshing the page resets the demo.

| Select under **Try a demo** | Identity | First thing to try |
| --- | --- | --- |
| Volunteer | Maya Chen | Open **Match me** and sign up for Pantry Pack Day. |
| Nonprofit manager | Jamie Lee, Seaside Food Pantry | Open **Roster** for Pantry Pack Day and find Maya. |

To switch between demos without losing a signup, open the name menu or use the role switch at the bottom of the page. No public test password unlocks saved accounts.

## How to Use

### Create a drive and fill it

1. Choose **Create account → Nonprofit manager**. Enter the nonprofit name and your account details.
2. Select **Create drive**. Choose the job, date, time, location, capacity, and instructions.
3. Sign out. Create a **Volunteer** account with a different email. Complete your availability and choose whether managers may find you.
4. Use **Find drives → View shift → Sign up**. The new booking appears in **My shifts**.
5. Sign in as the original manager and open **Organizer → Roster** to check the signup.
6. After the end time, go to **Past drives → Attendance**. Mark each volunteer and save.

A manager can also create a walk-in record under **Volunteers**. A walk-in record has no login. Only the creator manages it. Self-registered volunteers edit their own profiles.

## Reports and Data Analysis

Use **Reports** to select a date range, a role, or one drive. Switch between **By drive** and **By volunteer**. Export CSV for a spreadsheet or use **Print report** to print or save a PDF.

| Metric | Calculation | Starting demo |
| --- | --- | ---: |
| Volunteers | Distinct volunteers with a signup in the selection | 12 |
| Signups | Total roster entries | 47 |
| Open spots | Capacity still available on future shifts | 23 |
| Attendance | Attended divided by attended plus absent | 86% |
| Service hours | Scheduled minutes for attended shifts divided by 60 | 26.5 |

Dates include both endpoints. Future bookings and unmarked shifts earn no credit. Marking the absent volunteer at **School Pantry Restock** as attended adds 2.5 hours and brings the demo total to **29 hours**.

## Validation and Reliability

- Each account uses a distinct email. The app checks password confirmation and uses a unique salt for each password verifier.
- A drive needs a valid future start and a later same-day end. Capacity must be a whole number from 1 through 500 and cannot drop below existing signups.
- Overlapping shifts are rejected. Back-to-back shifts are allowed.
- The app checks ownership before opening manager tools. Roster edits and imports are validated before saving.
- A volunteer can opt out of recruitment. Signing up still shares contact details with that drive's manager.
- Bookmarks do not use capacity. Invitations download as text, so a manager decides when and how to share them.

### Local Data and Backups

PantryPal is a **single-device project**. Use the same file and browser profile for both roles. A second device will have independent records. No Supabase account, API key, or internet connection is needed.

Use fictional information and unique practice passwords on a trusted laptop. The browser stores account verifiers and local records. Anyone who controls the device can inspect or modify browser data. The app has no remote identity verification, password reset service, or automatic synchronization.

The first nonprofit manager on the laptop can export an encrypted backup of **all** local records through **Data & settings**. Use a separate passphrase and store the backup privately. On an empty installation, choose **Restore backup** on the sign-in screen. Restoring does not merge existing accounts. The earlier profile-only prototype uses a different data format.

## Project Structure (Key Files)

| File | Purpose |
| --- | --- |
| [PantryPal.html](PantryPal.html) | Complete offline application to open on the laptop |
| [app.js](app.js) | Screens, forms, navigation, role checks, local saves, and exports |
| [accounts.js](accounts.js) | Account creation, password verification, ownership, and encrypted backups |
| [planner.js](planner.js) | Scheduling rules, validation, matching, sample data, and report calculations |
| [styles.css](styles.css) | Responsive layout, focus indicators, and print design |
| [art.js](art.js) and [logo.svg](logo.svg) | Grocery illustrations, interface icons, and logo |
| [Guide.txt](Guide.txt) | Offline user instructions and credits |
| [checks.js](checks.js) and [test.mjs](test.mjs) | In-app scheduling checks and additional developer tests |
| [build.mjs](build.mjs) | Assembles the standalone HTML and logo from source |

## Testing

Choose **Project guide → Run checks** on the sign-in screen to run 26 scheduling checks without altering saved records.

For development, run the following commands from the project folder with Node.js 22 or later. Skip these steps if you only want to use PantryPal.

```sh
node build.mjs
node test.mjs
```

The tests also check account registration, invalid logins, manager ownership, recruitment consent, backup encryption and restoration, and demo isolation.

## Documentation of Resources

- Future Business Leaders of America. *Coding & Programming, 2026–2027 Competitive Events Guidelines*. August 2026, pp. 1–9. Project topic and rating criteria.
- [Venice Local](https://github.com/lovetify/Venice-Local). Reference for the account experience and README organization.
- [OpenAI ChatGPT (Codex)](https://chatgpt.com/), December 2026. Generated the initial prototype and assisted with the local accounts, interface, matching and reporting code, illustrations, fictional records, tests, and documentation from the team's concept, requirements, and feedback.

### Image and Logo Credits

The grocery bag logo, icons, and food illustrations were generated as SVG code for PantryPal. The app uses system fonts. No third-party templates, external packages, stock photos, or hosted assets are bundled. All events and sample participants are fictional.

## Project Team

- Koreena Hickey
- Emma Nguyen
- Sophia Tavakalian

## Contact

Open an [issue](https://github.com/lovetify/PantryPal/issues) for questions or bug reports. Please leave out passwords, contact information, participant records, and backups.
