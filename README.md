# EduTrack — Smart Student Management System

EduTrack is a full-stack, production-style **Student Management System** built with the **MERN Stack** (MongoDB, Express.js, React + Vite, Node.js). Designed as a modern SaaS administrative suite, it combines dark-first glassmorphism with violet/indigo accents, real-time MongoDB analytics, role-based access control, file uploads, and PDF/CSV reporting.

---

## Key Features

- **Authentication & RBAC**: JWT authentication, Bcrypt password hashing, Admin & Teacher roles, protected routes, password visibility toggle, and end-to-end Forgot/Reset Password flow.
- **Analytics Dashboard**: Real-time MongoDB aggregations for Total Students, Total Teachers, Total Classes, Fees Collected, Pending Fees, Today's Attendance, Enrollment Trend, Monthly Revenue, 7-Day Attendance Analytics, Recent Registrations, Activity Feed, and Campus Events.
- **Student Management**: Complete CRUD, duplicate Student ID & Email prevention, profile photo upload (`Multer`), search, multi-filter (class, gender, status), pagination, and rich Student Profile drawer/modal with attendance & fee summary.
- **Teacher Management**: Complete CRUD, profile photo upload, search, status filter, teacher profiles, and direct class/advisor assignment.
- **Class Management**: Class creation/editing, room & capacity tracking, enrolled student roster, bulk student assignment, and interactive weekly timetable builder.
- **Attendance Management**: Class & date-based roll call (`Present`, `Absent`, `Late`, `Leave`), unique compound index preventing duplicate daily records per student, edit existing entries, attendance history logs, and daily/monthly percentage reports.
- **Fees & Billing**: Tuition invoicing, installment payments, automatic remaining balance & status (`Paid` / `Partial` / `Unpaid`) calculation, payment history ledger, monthly collection chart, and downloadable **PDF Fee Receipts**.
- **Reports & Exports**: Student, Teacher, Attendance, Fee, and Class reports with date filtering, **CSV export**, **PDF export**, and **Print** layout.
- **Notifications & Activity Feed**: Real-time system notifications for registrations, fee payments, and attendance alerts with read/unread state.

---

## Project Structure

```text
EduTrack/
  backend/
    config/         # MongoDB connection & Multer image upload config
    controllers/    # Auth, Dashboard, Student, Teacher, Class, Attendance, Fee, Report, Notification
    middleware/     # JWT auth, role authorization, express-validator, error handler
    models/         # Mongoose schemas (User, Student, Teacher, Class, Attendance, Fee, Notification, Event)
    routes/         # Express REST API routers
    uploads/        # Uploaded profile images (students/, teachers/)
    utils/          # ApiError, asyncHandler, notificationHelper, fileHelper, seedData.js
    server.js       # Express entry point
  frontend/
    src/
      assets/
      components/   # Avatar, ConfirmModal, Modal, NotificationDropdown, ProtectedRoute, Skeletons, StateViews, StatusBadge
      context/      # AuthContext, ThemeContext, ToastContext
      hooks/
      layouts/      # Responsive collapsible DashboardLayout
      pages/        # Dashboard, Students, Teachers, Classes, Attendance, Fees, Reports, Notifications, Settings, auth/*
      services/     # Configured Axios client + interceptors
      utils/        # Formatters, CSV/PDF exporters, PDF fee receipt generator
      App.jsx
      main.jsx
  README.md
```

---

## Local Development Setup

### Prerequisites
- Node.js `v18+` (tested on `v24.20.0`)
- MongoDB running locally on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Update MONGO_URI and JWT_SECRET inside .env if needed
npm install
npm run seed   # Populates sample teachers, classes, students, attendance, fees, events & users
npm run dev    # Starts Express API on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

### Demo Credentials (after `npm run seed`)
- **Admin**: `admin@edutrack.edu` / `Password123!`
- **Teacher**: `teacher@edutrack.edu` / `Password123!`

---

## REST API Documentation

Base URL: `/api` (all private routes require `Authorization: Bearer <JWT>`)

| Module | Method & Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register Admin or Teacher account |
| | `POST /api/auth/login` | Public | Authenticate and receive JWT |
| | `GET /api/auth/me` | Private | Fetch current authenticated profile |
| | `PUT /api/auth/profile` | Private | Update name or change password |
| | `POST /api/auth/forgot-password` | Public | Generate password reset token |
| | `POST /api/auth/reset-password/:token` | Public | Reset password using token |
| **Dashboard** | `GET /api/dashboard` | Private | KPI cards, charts, events, recent activity |
| | `POST /api/dashboard/events` | Admin | Schedule a campus event |
| **Students** | `GET /api/students` | Private | List/search/filter/paginate students |
| | `GET /api/students/:id` | Private | Student profile + attendance & fee summary |
| | `POST /api/students` | Admin | Create student (`multipart/form-data`) |
| | `PUT /api/students/:id` | Admin | Update student & profile photo |
| | `DELETE /api/students/:id` | Admin | Delete student & linked records |
| **Teachers** | `GET /api/teachers` | Private | Search/filter teachers with assigned classes |
| | `GET /api/teachers/:id` | Private | Teacher details & assigned classes |
| | `POST /api/teachers` | Admin | Create teacher (`multipart/form-data`) |
| | `PUT /api/teachers/:id` | Admin | Update teacher profile |
| | `POST /api/teachers/:id/assign-class` | Admin | Assign teacher to a class |
| | `DELETE /api/teachers/:id` | Admin | Delete teacher |
| **Classes** | `GET /api/classes` | Private | List classes with live student counts |
| | `GET /api/classes/:id` | Private | Class details, roster & schedule |
| | `POST /api/classes` | Admin | Create class |
| | `PUT /api/classes/:id` | Admin | Update class & weekly schedule |
| | `POST /api/classes/:id/assign-students` | Admin | Bulk assign students to class |
| | `DELETE /api/classes/:id` | Admin | Delete empty class |
| **Attendance** | `GET /api/attendance/sheet` | Private | Get class roster & attendance for date |
| | `POST /api/attendance/mark` | Private | Save or update daily attendance (upsert) |
| | `GET /api/attendance/history` | Private | Filterable attendance log |
| | `GET /api/attendance/report` | Private | Daily/Monthly attendance % summary |
| **Fees** | `GET /api/fees` | Private | List/search/filter fees + totals |
| | `GET /api/fees/:id` | Private | Fee detail + payment history |
| | `GET /api/fees/reports/monthly` | Private | Monthly revenue aggregation |
| | `POST /api/fees` | Admin | Create fee invoice |
| | `PUT /api/fees/:id` | Admin | Record installment or update fee |
| | `DELETE /api/fees/:id` | Admin | Delete fee record |
| **Reports** | `GET /api/reports/:type` | Private | `students`, `teachers`, `attendance`, `fees`, `classes` |
| **Notifications** | `GET /api/notifications` | Private | List alerts + unread count |
| | `PATCH /api/notifications/mark-all-read` | Private | Mark all notifications read |
| | `PATCH /api/notifications/:id/read` | Private | Toggle read status |
| | `DELETE /api/notifications/:id` | Admin | Delete notification |

---

## Production Deployment Guide

### Backend (Render / Railway / VPS)
1. Provision a MongoDB Atlas cluster and obtain the `MONGO_URI`.
2. Set environment variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGO_URI=<atlas-connection-string>`
   - `JWT_SECRET=<64-char-random-secret>`
   - `CLIENT_URL=https://your-frontend-domain.com`
3. Start command: `npm start` (inside `backend/`).
4. Note: For persistent image storage in ephemeral containers, mount a persistent disk at `backend/uploads` or swap Multer storage to S3/Cloudinary.

### Frontend (Vercel / Netlify)
1. Set build root to `frontend/`.
2. Set environment variables:
   - `VITE_API_URL=https://your-backend-domain.com/api`
   - `VITE_ASSET_URL=https://your-backend-domain.com`
3. Build command: `npm run build` | Output directory: `dist`.
4. Configure SPA rewrite rule (`/* -> /index.html`) so React Router routes reload cleanly.
