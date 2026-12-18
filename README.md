# DayFlow – Smart Daily Planner

A full-stack productivity application designed to help users organize daily tasks, manage priorities, and stay productive.

## About the Project

DayFlow is a Smart Daily Planner developed to simplify daily task management. Users can create, update, delete, and filter tasks through a user-friendly interface.

The application uses Firebase Authentication for secure user sign-in and a Flask backend to manage application data.

## Features

- Email and password registration and login
- Google authentication
- Email verification
- Password reset
- Create, read, update, and delete tasks (CRUD)
- Task filtering and organization
- Task priority management
- User-specific task management

*GitHub authentication is currently under development.*

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Development Tool | Vite |
| Backend | Python, Flask |
| Database | SQLite |
| Authentication | Firebase Authentication |
| API Communication | REST API |
| Version Control | Git and GitHub |

## Project Structure

```text
smart-daily-planner/
│
├── backend/
│   ├── app.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── Auth.jsx
│   │   ├── firebase.js
│   │   └── App.css
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12 or later
- Node.js and npm
- Git
- Firebase project

### 1. Clone the Repository

```bash
git clone https://github.com/ramyavenkateshvn-sketch/smart-daily-planner.git
cd smart-daily-planner
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the following before starting the backend:

- Set the `JWT_SECRET_KEY` environment variable.
- Configure Firebase Admin credentials using your own Firebase service-account JSON file.
- Keep the service-account file private and never upload it to GitHub.

Start the backend:

```bash
python app.py
```

Backend URL: `http://127.0.0.1:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Configure your own Firebase web application settings in `src/firebase.js`.

Start the frontend:

```bash
npm run dev -- --port 5174
```

Frontend URL: `http://localhost:5174`

## Screenshots

Screenshots of the DayFlow application will be added here.

## Future Enhancements

- Complete GitHub authentication
- Mobile-responsive improvements
- Task reminders and notifications
- AI-powered productivity assistant
- Progressive Web App (PWA) support
- Application deployment

## Developer

**Ramya Venkatesh**

Computer Science and Engineering Student

GitHub: [ramyavenkateshvn-sketch](https://github.com/ramyavenkateshvn-sketch)

## Screenshots

### Login Page
![DayFlow Login](screenshots/login.png)

### Dashboard
![DayFlow Dashboard](screenshots/dashboard.png)

### Task Management
![Task Management](screenshots/task-management.png)

---

*DayFlow – Plan your day. Focus on your goals. Flow towards succe