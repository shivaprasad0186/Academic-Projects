# Pharmacy Management System

A full-stack enterprise-grade pharmacy operations portal for managing medicine inventory, suppliers, restocks, sales, GST-compliant billing, and real-time business reports.

## Key Features

1. **Role-Based Access Control (RBAC)**: Distinct permissions for Admins, Pharmacists, and Staff.
2. **Real-time Inventory**: Batch tracking, stock adjustments, and automatically generated low-stock alerts.
3. **Expiry System**: Continuous warning lists for products expired or expiring within 30, 60, and 90 days.
4. **GST Billing counter**: Dynamic tax calculations (CGST/SGST), flat discounts, and printable/PDF-exportable invoices.
5. **Supplier logs**: History logs of invoices supplied by each vendor.
6. **Reports & Analytics**: Daily/Monthly revenue graphs, top products sold, profit margins, and cost-vs-retail inventory valuations.
7. **Security Audits**: System event tracing and logs of crucial user operations.

---

## Technology Stack

- **Frontend**: React.js (Vite), Tailwind CSS v3, React Router, Recharts, Lucide Icons.
- **Backend**: Node.js, Express.js (MVC architecture).
- **Database**: PostgreSQL.
- **Security**: JWT tokens, bcryptjs password hashing, SQL Transaction rollback guarantees.

---

## User Accounts (Demo Credentials)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@pharmacy.com` | `admin123` |
| **Pharmacist** | `pharmacist@pharmacy.com` | `pharmacist123` |
| **Staff** | `staff@pharmacy.com` | `staff123` |

---

## Getting Started

### Option A: Using Docker (Recommended)

Make sure you have Docker and Docker Compose installed.

1. **Spin up containers**:
   ```bash
   docker-compose up --build -d
   ```
   This spins up the database, initializes the tables using `schema.sql`, builds the backend API service, builds the production React application, and serves it using Nginx.
2. **Access the application**:
   - Web Portal: [http://localhost](http://localhost)
   - Backend API: [http://localhost:5000/api](http://localhost:5000/api)
3. **Seed mock data**:
   Execute the seeding script inside the backend container:
   ```bash
   docker exec -it pharmacy_backend_api npm run seed
   ```

### Option B: Local Setup

#### Prerequisites
- Node.js (v18+)
- PostgreSQL server (running locally)

#### 1. Database Setup
1. Create a PostgreSQL database named `pharmacy_db`.
2. Run the SQL schema script:
   ```bash
   psql -U postgres -d pharmacy_db -f backend/db/schema.sql
   ```

#### 2. Backend Configuration
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file:
   ```env
   PORT=5000
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pharmacy_db
   JWT_SECRET=supersecretjwtkeyforpharmacyoperations
   ```
4. Run database seed script to populate demo users, medicines, and logs:
   ```bash
   npm run seed
   ```
5. Start development server:
   ```bash
   npm run dev
   ```

#### 3. Frontend Configuration
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start development server:
   ```bash
   npm run dev
   ```
4. Open the application: [http://localhost:5173](http://localhost:5173)

---

## API Routes Reference

### Authentication
- `POST /api/auth/login` - Authenticate user, returns JWT token.
- `POST /api/auth/forgot-password` - Requests password reset.
- `GET /api/auth/me` - Returns logged-in user profile.
- `GET/POST/PUT/DELETE /api/auth/users` - Admin user accounts controls.

### Medicines Inventory
- `GET /api/medicines` - Paginated medicine listings (supports filters `search`, `category`, `stockStatus`).
- `POST /api/medicines` - Registers new medicine.
- `PUT /api/medicines/:id` - Updates medicine details.
- `DELETE /api/medicines/:id` - Removes medicine (Admin only).
- `GET /api/medicines/expiry` - Timeline warning lists.
- `GET /api/medicines/low-stock` - Critical warning lists.

### Suppliers
- `GET/POST/PUT/DELETE /api/suppliers` - Manage suppliers.
- `GET /api/suppliers/:id/history` - Supplier supply history details.

### Purchases & Restocks
- `GET /api/purchases` - Inward restock history.
- `POST /api/purchases` - Records new restock invoice (automatically increases medicine stock).

### Sales Checkouts
- `GET /api/sales` - Sales invoice logs.
- `POST /api/sales` - Records checkout sales (automatically calculates GST, decreases stock, logs security audits).

### Reports
- `GET /api/reports/dashboard` - Real-time counters, monthly trend, top products.
- `GET /api/reports/sales` - Sales invoice registers with tax breakdowns.
- `GET /api/reports/profit` - Profit Margin spreadsheets (Admin only).
- `GET /api/reports/inventory` - Stock valuations cost-vs-retail.

### Notifications & Audits
- `GET /api/notifications` - navbar alerts list.
- `PUT /api/notifications/:id/read` - Marks alert read.
- `GET /api/audit-logs` - System audit events trace logs (Admin only).
