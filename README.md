# Expense & Commission Tracker for Travel Agents & Property Managers

A production-ready SaaS web application designed for small travel agents, vacation rental managers, and property managers to track expenses, calculate commissions, generate invoices, and produce tax-ready reports.

## Features

- **User Authentication** — JWT-based signup/login with role-based access (Admin/User)
- **Data Import** — Upload CSV/Excel files with auto-parsing, validation, and error logging
- **Commission Calculator** — Client-wise rules (percentage or fixed), automatic calculation per booking
- **Expense Management** — Categorized expenses (Hotel, Transport, Food, etc.) with optional receipt upload and expense splitting
- **Invoice Generator** — Professional PDF invoices with company branding, multi-currency, and itemized breakdowns
- **Reporting System** — Dashboard with revenue/expenses/profit charts, monthly/yearly/tax reports, export to PDF and Excel
- **Multi-Currency Support** — USD, GBP, EUR, PKR with exchange rate API integration and historical conversions
- **Dark Mode** — Full dark/light theme support
- **Mobile Responsive** — Clean sidebar navigation, works on all devices

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + Tailwind CSS 4 |
| Backend | Node.js + Express.js |
| Database | PostgreSQL |
| Auth | JWT + bcrypt |
| Charts | Recharts |
| PDF | Puppeteer |
| File Parsing | SheetJS (xlsx) |
| Currency | ExchangeRate-API |

## Project Structure

```
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Route handlers (MVC)
│   ├── middleware/       # Auth, validation middleware
│   ├── models/          # (Schema in database/schema.sql)
│   ├── routes/          # Express route definitions
│   ├── services/        # PDF generation, business logic
│   ├── tests/           # Jest test suites
│   ├── uploads/         # File upload directory
│   ├── server.js        # App entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # Layout, reusable UI components
│   │   ├── context/     # Auth & Theme providers
│   │   ├── pages/       # Dashboard, Clients, Expenses, etc.
│   │   ├── services/    # API client (axios)
│   │   └── utils/       # Helpers, constants
│   ├── vite.config.js
│   └── package.json
├── database/
│   ├── schema.sql       # Full PostgreSQL schema
│   └── seed.sql         # Demo data
└── docs/
    ├── sample-bookings.csv
    └── sample-expenses.csv
```

## Setup Guide

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+

### 1. Clone the Repository

```bash
git clone https://github.com/shoaibvehni/newbusnes1.git
cd newbusnes1
```

### 2. Database Setup

```bash
# Create the database
createdb expense_tracker

# Run the schema
psql -d expense_tracker -f database/schema.sql

# Load demo data (optional)
psql -d expense_tracker -f database/seed.sql
```

### 3. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your database URL and JWT secret
npm install
npm run dev
```

The backend runs on `http://localhost:5000`.

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:3000` with API proxy to the backend.

### 5. Demo Login

After loading the seed data, use these credentials:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@traveltrack.com | Demo@123 |
| User | user@traveltrack.com | Demo@123 |

## API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login and get JWT token |
| GET | `/api/auth/profile` | Get current user profile |
| PUT | `/api/auth/profile` | Update profile |

### Clients

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/clients` | List all clients (paginated) |
| GET | `/api/clients/:id` | Get client details |
| POST | `/api/clients` | Create client |
| PUT | `/api/clients/:id` | Update client |
| DELETE | `/api/clients/:id` | Delete client |

### Bookings

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings` | List bookings (filter by status, client) |
| GET | `/api/bookings/:id` | Get booking details |
| POST | `/api/bookings` | Create booking |
| PUT | `/api/bookings/:id` | Update booking |
| DELETE | `/api/bookings/:id` | Delete booking |

### Expenses

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/expenses` | List expenses (filter by category, date) |
| GET | `/api/expenses/:id` | Get expense with splits |
| POST | `/api/expenses` | Create expense (with optional splits) |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |

### Commission Rules

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/commissions` | List commission rules |
| POST | `/api/commissions` | Create rule |
| PUT | `/api/commissions/:id` | Update rule |
| DELETE | `/api/commissions/:id` | Delete rule |
| POST | `/api/commissions/calculate` | Calculate commission |

### Invoices

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/invoices` | List invoices |
| GET | `/api/invoices/:id` | Get invoice with items |
| POST | `/api/invoices` | Create invoice |
| PUT | `/api/invoices/:id` | Update invoice status |
| DELETE | `/api/invoices/:id` | Delete invoice |
| GET | `/api/invoices/:id/pdf` | Download invoice PDF |

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Dashboard statistics |
| GET | `/api/reports/monthly` | Monthly report |
| GET | `/api/reports/yearly` | Yearly report |
| GET | `/api/reports/tax` | Tax-ready summary |

### Currency

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/currency/supported` | List supported currencies |
| GET | `/api/currency/rates` | Get exchange rates |
| GET | `/api/currency/convert` | Convert amount between currencies |
| POST | `/api/currency/refresh` | Refresh exchange rates |

### File Upload

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload CSV/Excel file |
| GET | `/api/upload/history` | Get upload history |

## Testing

```bash
cd backend
npm test
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend server port | 5000 |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | Token expiration | 7d |
| `EXCHANGE_RATE_API_KEY` | ExchangeRate-API key (optional) | - |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |
| `MAX_FILE_SIZE` | Max upload size in bytes | 10485760 |

## Deployment

### Frontend → Vercel

```bash
cd frontend
npm run build
# Deploy the dist/ folder to Vercel
```

### Backend → Render/Railway

- Set environment variables
- Use `npm start` as the start command
- Connect to a PostgreSQL cloud instance (e.g., Supabase, Neon, Railway)

## License

MIT
