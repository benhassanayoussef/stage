# Rotations — Transport / Départ / Exploitation

A workforce rotation management system built with **React 19**, **TypeScript**, and **Create React App**. Manages shift rotations and agent substitutions for a transport/departure operation. Fully localized in Arabic with RTL support.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Pages](#pages)
- [Internationalization](#internationalization)
- [Key Features](#key-features)
- [Bug Fixes](#bug-fixes)
- [Build & Run](#build--run)

---

## Tech Stack

| Category | Library |
|----------|---------|
| UI Framework | React 19.2.8 |
| Language | TypeScript 4.9.5 |
| Routing | React Router DOM 6.30.4 |
| HTTP Client | Axios 1.19.0 |
| i18n | i18next + react-i18next |
| Build System | Create React App 5.0.1 |

---

## Project Structure

```
src/
├── api/
│   └── axios.ts               # Axios instance with baseURL configuration
├── components/
│   ├── AppLayout.tsx           # Authenticated layout wrapper (navbar + children)
│   ├── Navbar.tsx              # Top navigation bar (brand, links, logout)
│   ├── ProtectedRoute.tsx      # Route guard redirecting to /login if unauthenticated
│   └── Navbar.css / AppLayout.css
├── context/
│   └── AuthContext.tsx          # Auth state (user, token, center, agency, login/logout/signup)
├── i18n.ts                     # i18next initialization (Arabic, default language)
├── locales/
│   └── ar/
│       └── translation.json    # All Arabic UI translations
├── pages/
│   ├── Login.tsx               # Login form
│   ├── Signup.tsx              # Registration form (center + agency)
│   ├── Deprotat.tsx            # Shift rotation table + agent substitution
│   ├── Agents.tsx              # Available agents list
│   ├── AgentEdit.tsx           # Edit agent phone numbers
│   ├── Profile.tsx             # Update center/agency, change password
│   └── Auth.css / Deprotat.css / Agents.css / AgentEdit.css / Profile.css
├── utils/
│   └── date.ts                 # Date helpers (todayDated, isTodayDated, formattedToday)
├── App.tsx                     # Root component with all routes
├── App.test.js                 # Basic smoke tests
├── index.js                    # Entry point
└── index.css                   # Global styles + CSS reset
```

---

## Pages

### Login (`/login`)
Authentication form. Calls `POST /users/login`. On success, stores the JWT and redirects to `/deprotat`.

### Signup (`/signup`)
Registration form with username, password, center (décret), and agency (décret). Validates that center and agency are positive integers.

### Deprotat — Rotations (`/deprotat`)
The main page. Displays today's shift rotations in a table with columns:

| Column | Description |
|--------|-------------|
| Service | Service code |
| Ligne | Line number |
| Nom de ligne | Line name |
| Départ | Departure time |
| Arrêt | Stop/return time |
| Matricule / Agent | Primary agent assignment |
| Matricule 2 / Agent 2 | Secondary agent |
| Substituted agent | Input field to assign a substitute |

**Substitution conflict detection**: When a substitute is entered, the system checks if that agent is already in another rotation today (within the user's scope) where their stop time (`harrrete`) is greater than the new rotation's departure time (`hdeparte`). If so, a warning is displayed.

**Line filter**: Dropdown to filter rotations by line number.

**Sync button**: Calls `POST /deprotat/sync` and `POST /agents/sync` to refresh data from the external source.

### Agents (`/agents`)
Lists available agents (CDFONC 64–69) who are **not** already assigned to a rotation today. Includes:
- Search by matricule, name, or function
- Click to navigate to agent edit page

### Agent Edit (`/agents/:matric`)
View and edit an agent's phone numbers (`numtel`, `numtel2`).

### Profile (`/profile`)
- Update center and agency numbers
- Change password (requires current password, new password ≥ 8 chars, confirmation)

---

## Internationalization

All UI text is in **Arabic** with RTL layout support.

### Setup

| File | Purpose |
|------|---------|
| `src/i18n.ts` | i18next config: default language `ar`, resources loaded inline |
| `src/locales/ar/translation.json` | All translation keys organized by page namespace |
| `public/index.html` | `lang="ar"` and `dir="rtl"` on `<html>` element |
| `src/utils/date.ts` | `formattedToday()` uses `Intl.DateTimeFormat('ar', ...)` |

### Namespaces

Translations are organized by page:

```
navbar.*      — Navigation bar
login.*       — Login page
signup.*      — Signup page
agents.*      — Agents list
agentEdit.*   — Agent edit form
profile.*     — Profile page
deprotat.*    — Rotations page
```

### Usage in Components

```tsx
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();
  return <h1>{t('deprotat.title')}</h1>;
}
```

---

## Key Features

### Agent Substitution with Conflict Detection

When assigning a substitute agent to a rotation, the system validates:

1. The agent is not the same agent already in the rotation
2. The agent does not have another rotation today where their stop time exceeds the new departure time

This prevents double-booking an agent across overlapping shifts.

### Rotation-Based Filtering

- `todayRows`: Rotations filtered to the user's center and agency (used for display and conflict checks)
- Available agents are those with CDFONC 64–69 who are **not** in today's assigned rotation set

### localStorage Persistence

Substitution selections are persisted to localStorage under `substitutions-{center}-{agency}`, scoped per center/agency.

---

## Bug Fixes

### 1. Substitution Conflict Scope (`Deprotat.tsx:504`)

**Problem**: The conflict check was using `todayAllRows` (all rotations across all centers/agencies), causing false positives when an agent was already assigned at a different center.

**Fix**: Changed to `todayRows` so the check only considers rotations within the user's own center/agency scope.

```diff
- const conflicts = todayAllRows.filter((other) => {
+ const conflicts = todayRows.filter((other) => {
```

---

## Build & Run

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start development server (port 3000)
npm start

# Build for production
npm run build

# Run tests
npm test
```

---

## API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/users/login` | Authenticate user |
| POST | `/users/signup` | Register new user |
| GET | `/users/me` | Get current user profile |
| PATCH | `/users/me` | Update center/agency |
| POST | `/users/me/change-password` | Change password |
| GET | `/deprotat/fields` | Fetch rotation data |
| POST | `/deprotat/sync` | Sync rotations from source |
| GET | `/agents/fields` | Fetch agent data |
| POST | `/agents/sync` | Sync agents from source |
