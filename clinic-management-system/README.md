# HealthDesk Clinic Management

HealthDesk is a clinic management app built around the way a hospital team works. A Super Admin sets up hospitals, hospital Admins manage staff, Receptionists run the front desk, and Doctors and Patients each have their own dashboards.

The project uses React and Vite for the website, Node.js and Express for the API, and MySQL for its database.

## What you can do

- **Super Admins** can create hospitals and their first Admin accounts.
- **Admins** can add and manage Doctors and Receptionists, and review or remove patient records.
- **Receptionists** can book and review appointments, manage beds, look up patient histories, record payments, and run reports.
- **Doctors** can manage their schedules and record diagnoses, treatments, and prescriptions for their patients.
- **Patients** can register, request appointments, and view or print their medical history and reports.
- Clinic staff can track invoices, payments, and outstanding balances.

Payments in this project are recorded for demonstration; there is no live payment gateway connected.

## Screenshots

The screenshots below show the latest app screens with sample data. Before sharing this repository publicly, check that screenshots contain no real patient or staff information.

### Hospital setup and staff accounts

![Super Admin hospital setup](../docs/HealthDesk_Screenshots/01_super_admin_hospital_setup.png)

![Admin dashboard](../docs/HealthDesk_Screenshots/03_admin_dashboard.png)

![Patient records for the Admin](../docs/HealthDesk_Screenshots/04_patient_records.png)

![Doctor management](../docs/HealthDesk_Screenshots/05_doctor_management.png)

![Receptionist management](../docs/HealthDesk_Screenshots/06_receptionist_management.png)

### Receptionist workflows

![Reception desk and appointment requests](../docs/HealthDesk_Screenshots/07_reception_desk_appointment_requests.png)

![Bed management and allocation](../docs/HealthDesk_Screenshots/08_bed_management.png)

![Appointment management](../docs/HealthDesk_Screenshots/09_appointment_management.png)

![Patient medical history list](../docs/HealthDesk_Screenshots/10_patient_medical_history_list.png)

![Prescription management](../docs/HealthDesk_Screenshots/11_prescription_management.png)

![Billing and payments](../docs/HealthDesk_Screenshots/12_billing_and_payments.png)

![Clinic reports](../docs/HealthDesk_Screenshots/13_reports_dashboard.png)

### Doctor and patient workflows

![Doctor dashboard and appointments](../docs/HealthDesk_Screenshots/18_doctor_dashboard.png)

![Patient registration](../docs/HealthDesk_Screenshots/15_patient_registration.png)

![Patient appointment booking](../docs/HealthDesk_Screenshots/16_patient_book_appointment.png)

![Patient appointments and payment status](../docs/HealthDesk_Screenshots/17_patient_my_appointments.png)

![Patient appointment status](../docs/HealthDesk_Screenshots/19_patient_appointment_status.png)

![Patient medical history details](../docs/HealthDesk_Screenshots/14_patient_medical_history_detail.png)

### Account settings and database setup

![Account settings](../docs/HealthDesk_Screenshots/02_account_settings.png)

![Running the database SQL](../docs/HealthDesk_Screenshots/20_database_sql_execution.png)

![Database schema](../docs/HealthDesk_Screenshots/21_database_schema_code.png)

![Database in MySQL Workbench](../docs/HealthDesk_Screenshots/22_mysql_workbench_database_view.png)

## Run the project locally

To run HealthDesk on your computer, install Node.js with npm and MySQL. You'll also need a MySQL account that can create and update the `clinic_management` database.

### 1. Install the dependencies

Open PowerShell in the project folder and install the backend and frontend packages:

```powershell
npm install --prefix .\backend
npm install --prefix .\frontend
```

### 2. Set up the database

Make your local environment file from the example:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Open `backend/.env` and add your MySQL connection details and a private `JWT_SECRET` with at least 32 characters. Keep this file private; it should never be committed to GitHub.

### Keep secrets out of GitHub

The project-root `.gitignore` keeps environment files, dependencies (`node_modules`), build output, logs, and common local editor or operating-system files out of Git. Example files such as `backend/.env.example` are still included so others can configure their own setup.

The Kaggle sample CSV in `database/` is included as demo data. Never add real patient details, database exports, passwords, or production uploads to the repository.

For a **new demo database**, run the SQL files below in order from the project folder. If your MySQL username isn't `root`, replace it in the commands:

```powershell
& $env:ComSpec /c 'mysql.exe --user root --password < "database\schema.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\sample_data.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\migration_001_clinic_upgrade.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\migration_002_roles_and_patient_auth.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\migration_003_patient_appointment_workflow.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\migration_004_superadmin_reception_beds.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\migration_005_admin_details_and_legacy_tenant_backfill.sql"'
& $env:ComSpec /c 'mysql.exe --user root --password clinic_management < "database\migration_006_unique_hospital_names.sql"'
```

MySQL will ask for your password. If you prefer, open the SQL files in MySQL Workbench and run them in the same order.

Already have clinic data? Back it up first, then run migrations 001 through 006 in order. Migration 005 assigns older patient and doctor records to the first hospital and adds Admin display names. New patient accounts are linked to the first active hospital too. Migration 006 prevents duplicate hospital names, and asks you to resolve any existing duplicates before it can finish. Don't run `sample_data.sql` on a database that already has demo records.

### 3. Create the first Super Admin

From the project folder, run:

```powershell
npm run create-super-admin --prefix .\backend
```

The command reads `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` from `backend/.env`. Once signed in, the Super Admin can set up a hospital and its Admin account.

### 4. Add the sample patients (optional)

To load the 200 sample patient records, first create a hospital in the Super Admin dashboard, then run:

```powershell
npm run import-kaggle-patients --prefix .\backend
```

The CSV contains 200 demo records. Its healthcare fields are based on Kaggle's [Healthcare Dataset](https://www.kaggle.com/datasets/prasad22/healthcare-dataset), and Indian-style given names come from [Indian Names (Boys & Girls)](https://www.kaggle.com/datasets/meemr5/indian-names-boys-girls). The importer uses non-deliverable `.test` email addresses. These records are for demonstration, not real patient care.

### 5. Start HealthDesk

Open two PowerShell windows in the project folder. In the first one, start the backend:

```powershell
npm run dev --prefix .\backend
```

In the second window, start the frontend:

```powershell
npm run dev --prefix .\frontend
```

Visit [http://localhost:5173](http://localhost:5173) and sign in with an account for the role you want to try.

## A good place to start

1. Sign in as Admin to add Doctors and Receptionists, then review the patient list.
2. Sign in as Receptionist to handle appointment requests, book visits, and allocate beds.
3. Use **Billing and Payments** to review invoices, and **Reports** to filter or export clinic activity.
4. Doctors can record a diagnosis and treatment, then create prescriptions for their patients.
5. Patients can request appointments and view or print their own medical history.

Each role is restricted to the parts of the app it needs. Available appointment times refresh while a patient is booking, and the API checks for conflicting bookings.

## API at a glance

When running locally, the API is at `http://localhost:5000`. Login and patient registration are public; the other routes require a signed-in account and enforce role-based access.

- `/api/auth` — Sign in, register a patient, and manage account passwords.
- `/api/hospitals` and `/api/admin/receptionists` — Super Admin hospital setup and Admin staff management.
- `/api/patients` and `/api/doctors` — View patient records and manage or browse doctors, depending on your role.
- `/api/appointments` — Receptionist booking and appointment management.
- `/api/beds` — Receptionist bed setup, allocation, and release.
- `/api/prescriptions`, `/api/invoices`, and `/api/reports` — Clinical records, billing, and reports.

## Run the project checks

To create a production frontend build:

```powershell
npm run build --prefix .\frontend
```

To run the frontend linter:

```powershell
npm run lint --prefix .\frontend
```
