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

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- MongoDB

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd medisync
```

2. **Backend Setup**
```bash
cd backend
pip install -r requirements.txt
```

3. **Frontend Setup**
```bash
cd frontend
yarn install
```

4. **Environment Variables**

Backend `.env`:
```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="medisync_db"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY="your-key-here"
JWT_SECRET="your-secret-key"
```

Frontend `.env`:
```env
REACT_APP_BACKEND_URL="http://localhost:8001"
```

### Running the Application

1. **Start MongoDB**
```bash
mongod
```

2. **Start Backend**
```bash
cd backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

3. **Start Frontend**
```bash
cd frontend
yarn start
```

4. **Seed Database**
Visit the app and the database will be automatically seeded with sample data.

### Demo Credentials

**Doctor Login:**
- Email: `doctor0_0@medisync.com`
- Password: `doctor123`

**Hospital Staff Login:**
- Email: `staff0@medisync.com`
- Password: `staff123`

**Patient:**
- Sign up with your email or use Guest mode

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
- `GET /api/medical-stores` - List pharmacies
- `POST /api/messages` - Send message
- `GET /api/messages` - Get messages
- `POST /api/sos` - Create SOS alert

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

## Security Notes

- JWT-based authentication
- Passwords are hashed using bcrypt
- All API endpoints are protected with Bearer token authentication
- CORS is configured for cross-origin requests

## Future Enhancements

- [ ] Mobile app (React Native)
- [ ] OCR for document scanning
- [ ] Insurance module integration
- [ ] Wearable device integration
- [ ] Family health linking
- [ ] Video consultation
- [ ] Prescription e-signing

## License

MIT License
