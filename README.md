# Vasatiq — Multi-Property Operations, Sub-Meter Billing & Financial Ledger Platform

**Every Property. One Intelligent Platform.**

Vasatiq is a full-stack property and rental operations SaaS platform designed for landlords, PG operators, and property managers. It replaces scattered notebooks and spreadsheets with a unified system covering multi-property management, room inventory, sub-meter electricity billing, tenant KYC & ledger tracking, AI-assisted diary OCR, payment receipts with WhatsApp/UPI integration, and maintenance/cash-flow analytics across web and Android.

---

## Key Features

- **Authentication & Security:** Owner signup, password sign-in, OTP verification, and password reset secured with Spring Security and stateless JWT (`JJWT 0.12.6`, BCrypt password hashing).
- **Multi-Property Onboarding & Switching:** Guided 4-step setup wizard (`PropertySetup`, `RoomsSetup`, `PricingSetup`, `PropertyReview`) plus instant switching across multiple owned properties (`PropertySelect`).
- **Home Command Dashboard:** Real-time overview cards for monthly collection, outstanding dues, occupied/vacant room counts, pending action center, and recent financial activity.
- **Room Inventory & Sub-Meter Tracking:** Floor-wise and occupancy-filtered room directory (`Rooms`, `RoomDetail`) supporting custom rent tariffs, sub-meter readings (`SubMeter`), historical room entries, and room vacating.
- **Tenant Management, KYC & AI Diary Scanning:** Active and onboarding tenant lists (`Tenants`, `TenantProfile`), Aadhaar/KYC identity-proof uploads & previews, opening/closing balance ledgers, and Gemini Vision OCR (`POST /api/tenants/diary/scan`) for digitizing handwritten rent notebooks.
- **Monthly Billing Engine:** Automatic units-consumed calculation (`current - previous`), tariff computation, arrears & advance credit carry-forward reconciliation, early-generation windows, and overdue tracking (`BillsDashboard`, `BillCreator`).
- **Payment Recording & Itemized Receipts:** Partial and full payment settlement via UPI, Cash, or Bank Transfer (`RecordPayment`, `PaymentSuccess`), generating itemized rent + electricity receipts (`BillReceipt`) with one-tap WhatsApp (`wa.me`) and `upi://pay` sharing.
- **Maintenance, Expenses & Cash-Flow Analytics:** Room repair logs categorized by cause (`TENANT` / `NORMAL` / `OTHER`), shared property expenses, interactive 12-month Collected vs. Maintenance cash-flow chart, and a scrollable Highest Cost Rooms leaderboard (`MaintenanceDashboard`).
- **Enterprise Design System & Mobile Support:** Unified Lucide icon library (`AppIcons.jsx`), responsive mobile-first bottom navigation, interactive in-browser Android device preview (`MobilePreview` at `/preview`), and Capacitor 8 Android packaging.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React `19.2.8`, Vite `8.3.0`, React Router `7.18.4`, Lucide React `1.52.0` |
| **Mobile Wrapper** | Capacitor `8.6.3` (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`) |
| **Backend** | Java `21`, Spring Boot `3.3.4`, Spring Web, Spring Data JPA, Spring Validation |
| **Security** | Spring Security, Stateless JWT (`io.jsonwebtoken:jjwt` `0.12.6`), BCrypt |
| **Database** | MySQL `8.0` (default local/production) with H2 runtime dependency fallback |
| **AI Integration** | Google Gemini Vision REST API (`AiDiaryScannerService`) |

---

## Project Structure

```text
rentmanager-pro/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/rentmanager/
│       │   ├── controller/     # Auth, Property, Tenant, Bill, Payment, Maintenance, PropertyExpense
│       │   ├── dto/            # Request/response DTOs
│       │   ├── model/          # 9 JPA entities (User, Property, Room, SubMeter, Tenant, Bill, Payment, MaintenanceRecord, PropertyExpense)
│       │   ├── repository/     # Spring Data JPA repositories
│       │   ├── security/       # SecurityConfig, CorsConfig, JwtAuthenticationFilter, JwtTokenProvider
│       │   └── service/        # Business logic, billing, financials, AI diary scanning
│       ├── main/resources/
│       │   └── application.properties
│       └── test/java/com/rentmanager/
└── frontend/
    ├── package.json
    ├── capacitor.config.json
    ├── vite.config.js          # Dev server + /api -> localhost:8080 proxy
    ├── android/                # Capacitor Android native project
    └── src/
        ├── components/         # AppIcons, BottomNav, VasatiqLogo, dashboard widgets
        ├── context/            # PropertySetupContext
        ├── pages/              # Login, HomeDashboard, Rooms, Tenants, Bills, Maintenance, Settings, MobilePreview
        └── services/           # Centralized API client (api.js)
```

---

## API Modules

All protected endpoints require an `Authorization: Bearer <token>` header and support active `propertyId` scoping.

| Module | Base Path | Key Operations |
| :--- | :--- | :--- |
| **Authentication** | `/api/auth` | `/login`, `/signup`, `/otp/send`, `/otp/verify`, `/password/reset` |
| **Properties & Rooms** | `/api/properties` | Property CRUD, `/owned`, `/setup-status`, `/dashboard-stats`, `/rooms-inventory`, `/rooms/{roomId}`, `/rooms/{roomId}/history`, `/rooms/{roomId}/vacate` |
| **Tenants & AI OCR** | `/api/tenants` | Tenant CRUD, `/ledger-summary`, `/{id}/history`, `/{id}/vacate`, `/diary/scan` |
| **Billing** | `/api/bills` | `/draft`, `/generate`, `/dashboard`, `/{invoiceNumber}` |
| **Payments** | `/api/payments` | `/record`, `/{receiptNumber}` |
| **Maintenance** | `/api/maintenance` | List, create, update, and delete room maintenance logs |
| **Expenses & Analytics** | `/api/property-expenses` | Shared expense CRUD and `/analytics` (cash flow & room cost rankings) |

---

## Getting Started

### Prerequisites

- **Java 21+** and **Maven**
- **Node.js 20+** and **npm**
- **MySQL 8.0** (or configure `DB_URL` for H2 / cloud MySQL)

### 1. Environment Variables (Backend)

Configure environment variables as needed before running the backend (see `backend/src/main/resources/application.properties`):

```bash
DB_URL=jdbc:mysql://localhost:3306/rentmanager_pro?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=your_db_username
DB_PASSWORD=your_db_password
JWT_SECRET=your_256_bit_hex_or_base64_secret
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-flash-lite-latest
```

### 2. Run the Backend (`http://localhost:8080`)

```bash
cd backend
mvn spring-boot:run
```

### 3. Run the Frontend (`http://localhost:5173`)

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests automatically to `http://localhost:8080`.

### 4. Build & Sync Android (Capacitor)

```bash
cd frontend
npm run build
npx cap copy android
```

---

## Verification Commands

```bash
# Frontend lint & production build
cd frontend
npm run lint
npm run build

# Backend unit & integration tests
cd backend
mvn test
```
