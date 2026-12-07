**WEB-BASED PRESCRIPTION SYSTEM**

This repository contains the Web Systems Programming project for the fast and efficient management of medical prescriptions, patient records, consultations, and appointment schedules.

## 1. Technologies Used
- **Backend:** Node.js, Express, TypeScript (`tsx`)
- **Database and ORM:** MySQL 8+ (`InnoDB`, `utf8mb4_unicode_ci`) and Sequelize
- **Automated Testing:** `node:test` + `node:assert` (nativo de Node.js)
* **Gestión de Configuración:** `dotenv` (variables de entorno) y Gitflow


## 2. ARCHITECTURE DESIGN AND SEPARATION OF RESPONSIBILITIES

The project implements the **MVC (Model-View-Controller)** pattern, exposed through a **REST API** under the prefix `/api/v1`, using **ACID** transactions (`sequelize.transaction()`) to ensure the integrity of clinical data:

* **Models (`src/models/`):** These map MySQL relational tables using Sequelize and exclusively execute parameterized queries (*prepared statements*) to prevent SQL injection (**RS-04**). The `associations.ts` file centralizes the `1:N` relationships and the recursive relationship between general and controlled prescriptions (`id_origin_prescription`).
* **Controllers (`src/controllers/`):** Contain business logic, input validations, dynamic age calculation, atomic prescription issuance with automatic separation of controlled medications (**HU-08**), preloading subsequent patient data while excluding previous vital signs (**HU-07**), maintaining immutable snapshots of the prescribing physician (**HU-01 / RS-06**), exporting clinical data (**HU-11**), and logging to the audit trail.
* **Routes (`src/routes/`):** Define the REST endpoints mounted from `src/routes/index.ts`.
* **Middlewares (`src/middlewares/`):** Filter requests before they reach the controllers to validate active sessions and enforce role-based access control (`doctor` vs. `secretary`) (**RS-01 / RS-03**).

## 3. Project Folder Structure

   SistemaMedico-Web/
   ├── database/
   │   ├── schema.sql               # Relational schema (10 tables, FKs, UNIQUE constraints, indexes)
   │   └── seeds.sql                # Initial seed data (users, doctor, patients, medications, appointments)
   ├── src/
   │   ├── conf/
   │   │   └── sequelize.connection.ts
   │   ├── controllers/             # Application business logic
   │   ├── middlewares/             # Security filters and role validation
   │   ├── models/                  # Sequelize models and associations.ts
   │   ├── routes/                  # Express HTTP route definitions (/api/v1/...)
   │   ├── app.ts                   # Application entry point
   │   └── server.ts                # Express server setup
   ├── test/
   │   └── integration/             # Automated integration test suites (Sprints 2, 3, and 4)
   │       ├── sprint2.test.ts
   │       ├── sprint3.test.ts
   │       └── sprint4.test.ts
   ├── .env.example                 # Environment variables template
   ├── .gitignore                   # Excludes .env and node_modules
   ├── package.json
   └── README.md


## 4. Database 

The physical schema (`database/schema.sql`) is normalized according to 3NF and consists of **10 tables**:

1. `users`: Encrypted credentials, role (`doctor` / `secretary`), failed login attempt tracking, and temporary lockout.
2. `doctors` and `professional_titles`: Practice information and multiple professional titles/licenses for the physician (**HU-01**).
3. `patients`: Patient record with a `UNIQUE (full_name, birthdate)` constraint to prevent duplicates (**HU-02**).
4. `medical_appointments`: Schedule of medical appointments with statuses (`Pending`, `Confirmed`, `Completed`, `Canceled`).
5. `consultations`: Mandatory diagnosis and optional vital signs per visit (**HU-03**).
6. `medications`: Catalog with the constraint `UNIQUE (brand_name, presentation)` and the `is_controlled` flag (**HU-04 / HU-05**).
7. `prescriptions`: Immutable prescriptions with `medical_snapshot` in `JSON` format and a self-referencing foreign key `id_origin_prescription` with `ON DELETE RESTRICT` to link controlled prescriptions to their master prescription (**HU-08 / RS-06**).
8. `prescription_details`: Dosage, route of administration (`ENUM`), frequency, and duration for each medication (**HU-06**).
9. `clinical_audit_logs`: Event traceability (`RECORD_CONSULTATION`, `PRESCRIPTION_ISSUE`, `PRESCRIPTION_REPRINT`, `DATA_EXPORT`).

## 5. Installation and Execution

### Prerequisites
* **Node.js** v20 or higher
* **MySQL Server** 8.0 or higher

### Configuration Steps

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <https://github.com/balearaujo/SistemaMedico-Web.git>
   cd MedicalSystem-Web
   npm install
   ```

2. **Set environment variables (RS-10):**
   Create a `.env` file in the project root based on `.env.example` (the `.env` file is protected by `.gitignore` and should never be committed to the repository):
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=system_prescriptions
   PORT=3000
   NODE_ENV=development
   ```

3. **Initialize the Database in MySQL:**
   Run the scripts in the `database/` folder in the exact order listed below (from MySQL Workbench or the CLI):
   1. `database/schema.sql` — Creates the `system_prescriptions` database and its 10 tables.
   2. `database/seeds.sql` — Inserts the initial test data (users, a doctor with 2 titles, new and subsequent patients, general/controlled medications, and appointments for the day).

4. **Start the server in development mode:**
   ```bash
   npm run dev
   ```
   The API will be available at: `http://localhost:3000/api/v1`

## 6. Main API Endpoints

| Module | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Patients** | `POST` | `/api/v1/patients` | Patient registration with duplicate validation by name and date of birth (**HU-02**). |
| **Patients** | `GET` | `/api/v1/patients/search` | Search for patients with dynamic age calculation (**HU-02 / HU-18**). |
| **Medications** | `POST` | `/api/v1/medicine` | Quick medication registration preventing duplicates by brand name and dosage form (**HU-05**). |
| **Medications** | `GET` | `/api/v1/medicine/search` | Medication autocomplete by brand or generic name (**HU-04**). |
| **Prescriptions** | `POST` | `/api/v1/prescriptions` | ACID-compliant transactional issuance that automatically separates each controlled substance into its own prescription (**HU-06 / HU-08**). |
| **Prescriptions** | `GET` | `/api/v1/prescriptions/patient/:patientId/last` | Pre-populates the latest diagnosis and medications for a subsequent patient, excluding previous vital signs (**HU-07**). |
| **Prescriptions** | `GET` | `/api/v1/prescriptions/patient/:patientId/history` | Chronological history of a patient’s visits and prescriptions (**HU-10**). |
| **Prescriptions** | `GET` | `/api/v1/prescriptions/:id` | Retrieve an immutable prescription with `medical_snapshot`; supports `?reprint=true` to track reprints (**HU-09 / HU-10 / RS-06**). |
| **Physician** | `GET` / `PUT` | `/api/v1/doctors/:id` | Retrieve and update a physician’s profile and credentials without altering rec
| **Doctor** | `GET` / `PUT` | `/api/v1/doctors/:id` | View and update a doctor's profile and credentials without altering previously issued prescriptions (**HU-01**). |
| **Export** | `GET` | `/api/v1/doctors/export/patient/:patientId` | Retrieve clinical data (name, age, date of birth, and diagnosis) for Word/Excel with the `EXPORTACION_DATOS` record (**HU-11**). |

## 7. Automated Integration Testing

To run the entire set of regression tests (Sprints 2, 3, and 4) against the MySQL database:

```bash
npm test
```

The command runs `tsx --test test/integration/*.test.ts` (3 suites, 9 tests):
* **Sprint 2 (`sprint2.test.ts`):** Patient registration, duplicate rejection, quick medication registration, and seed reading.
* **Sprint 3 (`sprint3.test.ts`):** Preloading a subsequent patient without vital signs (**HU-07**), mixed issuance in an ACID transaction linking a controlled prescription via `id_origin_prescription` (**HU-08**), and verification of the clinical log.
* **Sprint 4 (`sprint4.test.ts`):** Immutability of the `medical_snapshot` when modifying physician data (**HU-01 / RS-06**), dynamic age calculation, and `EXPORTACION_DATOS` audit log (**HU-11**).

## 8. Security Tests and Requirements

| ID | Test Scenario | Expected Result |
| :--- | :--- | :--- |
| **SEC-01** | A user attempts to log in with an incorrect password 5 times in a row. | The system temporarily locks the account and denies access (**RS-01**). |
| **SEC-02** | The secretary attempts to access prescription or diagnosis issuance via a URL. | The RBAC middleware rejects the request due to lack of permissions (**RS-03**). |
| **SEC-03** | An attempt is made to inject SQL code into the patient or medication search tools. | Sequelize processes the input as plain text using parameterized queries (**RS-04**). |
| **SEC-04** | An attempt is made to modify or delete an already issued prescription or the physician’s historical data. | There are no edit/delete endpoints for prescriptions, and the `medical_snapshot` remains unalterable (**RS-06**). |
| **SEC-05** | Review of the repository for exposed credentials. | Database passwords reside exclusively in `.env` (ignored by Git), and only `.env.example` is shared (**RS-10**). |

## 9. Workflow (Gitflow)

* **`main`:** Production branch containing stable, release-ready versions.
* **`develop`:** Continuous integration branch where progress from each Sprint converges.
* **`feature/*`:** Individual branches for each feature or user story, integrated into `develop` via *pull requests* linked to issues on the board.