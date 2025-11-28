# MediSync - Integrated Digital Healthcare System

MediSync is a comprehensive city-wide digital healthcare platform that connects patients, doctors, and hospital staff seamlessly.

## Features

### Patient Portal
- Book appointments with AI-powered doctor recommendations
- View upcoming and past appointments
- Real-time messaging with doctors
- SOS emergency alerts with GPS location
- Profile management with medical history

### Doctor Portal
- Check-in/Check-out system
- Patient queue management with triage priority
- Diagnosis and prescription entry
- Messaging with patients
- Performance statistics and reports

### Hospital Staff Portal
- Dashboard with real-time statistics
- Appointment approval and doctor assignment
- Doctor availability management
- Emergency SOS alert handling
- Triage override capabilities
- Bed availability monitoring

### AI Features
- **Triage Scoring**: Automatic severity classification (Red/Yellow/Green)
- **Doctor Recommendations**: AI-powered matching based on symptoms
- **Wait Time Prediction**: Estimated queue times

## Tech Stack

- **Frontend**: React 19, Tailwind CSS, Shadcn UI, Leaflet Maps
- **Backend**: FastAPI, Python 3.11
- **Database**: MongoDB
- **AI**: OpenAI GPT-4o-mini via Emergent Integrations

## Getting Started (Local Setup)

### Prerequisites
- Node.js 18+ (https://nodejs.org/)
- Python 3.11+ (https://python.org/)
- MongoDB (https://mongodb.com/try/download/community)
- Yarn package manager (`npm install -g yarn`)

### Step 1: Start MongoDB

**On macOS (with Homebrew):**
```bash
brew services start mongodb-community
```

**On Windows:**
```bash
# Start MongoDB as a service or run:
mongod --dbpath C:\data\db
```

**On Linux:**
```bash
sudo systemctl start mongod
```

**Using Docker:**
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### Step 2: Backend Setup

```bash
cd backend

# Create virtual environment (optional but recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cat > .env << 'EOF'
MONGO_URL="mongodb://localhost:27017"
DB_NAME="medisync_db"
CORS_ORIGINS="*"
JWT_SECRET="your-secret-key-here"
EMERGENT_LLM_KEY="your-emergent-key-here"
EOF

# Start backend server
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Step 3: Frontend Setup

```bash
cd frontend

# Install dependencies
yarn install

# Create .env file
cat > .env << 'EOF'
REACT_APP_BACKEND_URL="http://localhost:8001"
EOF

# Start frontend server
yarn start
```

### Step 4: Access the Application

Open your browser and go to: **http://localhost:3000**

The database will be **automatically seeded** with sample data on first backend startup:
- 5 Hospitals
- 15 Doctors (3 per hospital)
- 5 Hospital Staff members
- 3 Medical Stores/Pharmacies

### Demo Credentials

**Doctor Login:**
- Email: `doctor0_0@medisync.com`
- Password: `doctor123`

**Hospital Staff Login:**
- Email: `staff0@medisync.com`
- Password: `staff123`

**Patient:**
- Sign up with your email or use **Guest mode** for quick access

## Troubleshooting

### Database Not Showing Data?
1. Make sure MongoDB is running: `mongosh` should connect
2. Check backend logs for seed confirmation
3. Manually trigger seed: `curl -X POST http://localhost:8001/api/seed`

### Backend Not Starting?
1. Check if port 8001 is available
2. Verify MongoDB connection: `mongosh mongodb://localhost:27017`
3. Check all dependencies installed: `pip install -r requirements.txt`

### Frontend Not Loading?
1. Check if backend is running on port 8001
2. Verify `.env` file has correct `REACT_APP_BACKEND_URL`
3. Clear browser cache and restart: `yarn start`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/guest` - Guest login (patients only)
- `GET /api/auth/me` - Get current user

### Patient
- `GET /api/patient/appointments` - List appointments
- `POST /api/patient/appointments` - Book appointment
- `PUT /api/patient/appointments/{id}/cancel` - Cancel appointment
- `PUT /api/patient/profile` - Update profile

### Doctor
- `POST /api/doctor/check-in` - Check in
- `POST /api/doctor/check-out` - Check out
- `GET /api/doctor/queue` - Get patient queue
- `PUT /api/doctor/appointments/{id}` - Update appointment
- `GET /api/doctor/stats` - Get statistics

### Hospital Staff
- `GET /api/staff/appointments` - List all appointments
- `PUT /api/staff/appointments/{id}` - Update appointment
- `GET /api/staff/doctors` - List doctors
- `PUT /api/staff/doctors/{id}/availability` - Update availability
- `GET /api/staff/queue` - Get hospital queue
- `GET /api/staff/sos-alerts` - Get SOS alerts
- `PUT /api/staff/sos-alerts/{id}/dispatch` - Dispatch ambulance
- `GET /api/staff/stats` - Get statistics

### AI
- `POST /api/ai/triage` - Get triage score
- `POST /api/ai/recommend-doctors` - Get doctor recommendations
- `GET /api/ai/wait-time/{hospital_id}` - Get wait time prediction

### General
- `GET /api/hospitals` - List hospitals
- `GET /api/hospitals/{id}/doctors` - Get hospital doctors
- `GET /api/medical-stores` - List pharmacies
- `POST /api/messages` - Send message
- `GET /api/messages` - Get messages
- `POST /api/sos` - Create SOS alert
- `POST /api/seed` - Manually seed database

## Project Structure

```
/app
├── backend/
│   ├── server.py        # Main FastAPI application
│   ├── requirements.txt # Python dependencies
│   └── .env             # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js       # Main React app with routing
│   │   ├── App.css      # Global styles
│   │   ├── pages/       # Page components
│   │   │   ├── HomePage.jsx
│   │   │   ├── PatientDashboard.jsx
│   │   │   ├── DoctorDashboard.jsx
│   │   │   ├── StaffDashboard.jsx
│   │   │   ├── BookAppointment.jsx
│   │   │   ├── MapsPage.jsx
│   │   │   ├── SOSPage.jsx
│   │   │   ├── MessagesPage.jsx
│   │   │   └── ProfilePage.jsx
│   │   └── components/ui/  # Shadcn UI components
│   ├── package.json
│   └── .env
└── README.md
```

## How Data Sync Works

1. **All data is stored in MongoDB** - patients, doctors, hospitals, appointments, messages
2. **Real-time updates**: When a doctor checks in, they appear as "Available" in booking
3. **Cross-portal visibility**: 
   - Patient books appointment → Shows in Staff's pending approvals
   - Staff assigns doctor → Patient sees confirmed appointment
   - Doctor completes checkup → Patient sees diagnosis in history
4. **The database is the single source of truth** - all portals read from the same collections

## Security Notes

- JWT-based authentication
- Passwords are hashed using bcrypt
- All API endpoints are protected with Bearer token authentication
- CORS is configured for cross-origin requests

## License

MIT License
