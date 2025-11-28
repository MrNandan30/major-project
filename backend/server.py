from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from bson import ObjectId
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'medisync_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="Medisync API")

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["Authentication"])
patient_router = APIRouter(prefix="/patient", tags=["Patient"])
doctor_router = APIRouter(prefix="/doctor", tags=["Doctor"])
staff_router = APIRouter(prefix="/staff", tags=["Hospital Staff"])
ai_router = APIRouter(prefix="/ai", tags=["AI Services"])

security = HTTPBearer()

# ==================== MODELS ====================

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: Literal["patient", "doctor", "staff"]

class UserCreate(UserBase):
    password: str
    blood_group: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    allergies: Optional[List[str]] = []
    emergency_contacts: Optional[List[dict]] = []
    # Doctor specific
    specialization: Optional[str] = None
    hospital_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: Literal["patient", "doctor", "staff"]

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    blood_group: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    allergies: Optional[List[str]] = []
    emergency_contacts: Optional[List[dict]] = []
    specialization: Optional[str] = None
    hospital_id: Optional[str] = None
    checked_in: Optional[bool] = False
    created_at: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class GuestLoginRequest(BaseModel):
    name: str
    blood_group: Optional[str] = None
    phone: Optional[str] = None
    emergency_contacts: Optional[List[dict]] = []

# Appointment Models
class AppointmentCreate(BaseModel):
    hospital_id: str
    doctor_id: Optional[str] = None
    symptoms: str
    date: str
    time: str

class AppointmentUpdate(BaseModel):
    status: Optional[Literal["confirmed", "pending", "on-hold", "completed", "cancelled"]] = None
    doctor_id: Optional[str] = None
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    triage_score: Optional[Literal["red", "yellow", "green"]] = None

class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    hospital_id: str
    hospital_name: Optional[str] = None
    doctor_id: Optional[str] = None
    doctor_name: Optional[str] = None
    symptoms: str
    status: str
    date: str
    time: str
    triage_score: Optional[str] = None
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    created_at: str
    queue_position: Optional[int] = None

# Hospital Models
class HospitalCreate(BaseModel):
    name: str
    address: str
    latitude: float
    longitude: float
    phone: str
    specialties: List[str] = []
    total_beds: int = 100
    available_beds: int = 100
    icu_beds: int = 10
    available_icu: int = 10

class HospitalResponse(BaseModel):
    id: str
    name: str
    address: str
    latitude: float
    longitude: float
    phone: str
    specialties: List[str]
    total_beds: int
    available_beds: int
    icu_beds: int
    available_icu: int
    distance: Optional[float] = None

# Message Models
class MessageCreate(BaseModel):
    receiver_id: str
    content: str
    appointment_id: Optional[str] = None

class MessageResponse(BaseModel):
    id: str
    sender_id: str
    sender_name: str
    receiver_id: str
    receiver_name: str
    content: str
    appointment_id: Optional[str] = None
    read: bool = False
    created_at: str

# SOS Models
class SOSCreate(BaseModel):
    latitude: float
    longitude: float
    message: Optional[str] = None

class SOSResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: str
    patient_phone: Optional[str] = None
    latitude: float
    longitude: float
    message: Optional[str] = None
    status: str
    emergency_contacts: List[dict]
    created_at: str
    hospital_id: Optional[str] = None
    ambulance_dispatched: bool = False

# AI Models
class TriageRequest(BaseModel):
    symptoms: str
    age: Optional[int] = None
    medical_history: Optional[str] = None

class TriageResponse(BaseModel):
    score: Literal["red", "yellow", "green"]
    confidence: float
    reasoning: str
    urgency_level: str

class DoctorRecommendation(BaseModel):
    doctor_id: str
    doctor_name: str
    specialization: str
    match_score: float
    reasoning: str
    available: bool

class DoctorRecommendationRequest(BaseModel):
    symptoms: str
    hospital_id: str
    patient_history: Optional[str] = None

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_user_by_id(user_id: str):
    return await db.users.find_one({"id": user_id})

async def get_hospital_by_id(hospital_id: str):
    return await db.hospitals.find_one({"id": hospital_id})

# ==================== AUTH ROUTES ====================

@auth_router.post("/signup", response_model=TokenResponse)
async def signup(user: UserCreate):
    existing = await db.users.find_one({"email": user.email, "role": user.role})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    user_id = str(uuid.uuid4())
    user_dict = user.model_dump()
    user_dict["id"] = user_id
    user_dict["password"] = hash_password(user.password)
    user_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    user_dict["checked_in"] = False
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user_id, user.role)
    user_response = UserResponse(
        id=user_id,
        email=user.email,
        name=user.name,
        role=user.role,
        blood_group=user.blood_group,
        address=user.address,
        phone=user.phone,
        allergies=user.allergies or [],
        emergency_contacts=user.emergency_contacts or [],
        specialization=user.specialization,
        hospital_id=user.hospital_id,
        created_at=user_dict["created_at"]
    )
    return TokenResponse(access_token=token, user=user_response)

@auth_router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email, "role": credentials.role})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"],
        blood_group=user.get("blood_group"),
        address=user.get("address"),
        phone=user.get("phone"),
        allergies=user.get("allergies", []),
        emergency_contacts=user.get("emergency_contacts", []),
        specialization=user.get("specialization"),
        hospital_id=user.get("hospital_id"),
        checked_in=user.get("checked_in", False),
        created_at=user.get("created_at")
    )
    return TokenResponse(access_token=token, user=user_response)

@auth_router.post("/guest", response_model=TokenResponse)
async def guest_login(guest: GuestLoginRequest):
    user_id = str(uuid.uuid4())
    user_dict = {
        "id": user_id,
        "name": guest.name,
        "email": f"guest_{user_id[:8]}@medisync.local",
        "role": "patient",
        "is_guest": True,
        "blood_group": guest.blood_group,
        "phone": guest.phone,
        "emergency_contacts": guest.emergency_contacts or [],
        "allergies": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_dict)
    
    token = create_token(user_id, "patient")
    user_response = UserResponse(
        id=user_id,
        email=user_dict["email"],
        name=guest.name,
        role="patient",
        blood_group=guest.blood_group,
        phone=guest.phone,
        emergency_contacts=guest.emergency_contacts or [],
        created_at=user_dict["created_at"]
    )
    return TokenResponse(access_token=token, user=user_response)

@auth_router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"],
        blood_group=current_user.get("blood_group"),
        address=current_user.get("address"),
        phone=current_user.get("phone"),
        allergies=current_user.get("allergies", []),
        emergency_contacts=current_user.get("emergency_contacts", []),
        specialization=current_user.get("specialization"),
        hospital_id=current_user.get("hospital_id"),
        checked_in=current_user.get("checked_in", False),
        created_at=current_user.get("created_at")
    )

# ==================== PATIENT ROUTES ====================

@patient_router.put("/profile")
async def update_profile(updates: dict, current_user: dict = Depends(get_current_user)):
    allowed_fields = ["name", "blood_group", "address", "phone", "allergies", "emergency_contacts"]
    update_dict = {k: v for k, v in updates.items() if k in allowed_fields}
    if update_dict:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_dict})
    return {"message": "Profile updated"}

@patient_router.post("/appointments", response_model=AppointmentResponse)
async def create_appointment(appointment: AppointmentCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "patient":
        raise HTTPException(status_code=403, detail="Only patients can book appointments")
    
    hospital = await get_hospital_by_id(appointment.hospital_id)
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")
    
    doctor = None
    doctor_name = None
    status = "pending"
    
    if appointment.doctor_id:
        doctor = await get_user_by_id(appointment.doctor_id)
        if doctor and doctor.get("checked_in"):
            status = "confirmed"
            doctor_name = doctor["name"]
        elif doctor:
            status = "on-hold"
            doctor_name = doctor["name"]
    
    # Get triage score from AI
    triage_score = "yellow"  # Default
    try:
        triage_result = await get_triage_score_internal(appointment.symptoms)
        triage_score = triage_result["score"]
    except Exception:
        pass
    
    appointment_id = str(uuid.uuid4())
    appointment_dict = {
        "id": appointment_id,
        "patient_id": current_user["id"],
        "patient_name": current_user["name"],
        "hospital_id": appointment.hospital_id,
        "hospital_name": hospital["name"],
        "doctor_id": appointment.doctor_id,
        "doctor_name": doctor_name,
        "symptoms": appointment.symptoms,
        "status": status,
        "date": appointment.date,
        "time": appointment.time,
        "triage_score": triage_score,
        "diagnosis": None,
        "prescription": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "queue_position": None
    }
    
    await db.appointments.insert_one(appointment_dict)
    return AppointmentResponse(**appointment_dict)

@patient_router.get("/appointments", response_model=List[AppointmentResponse])
async def get_patient_appointments(current_user: dict = Depends(get_current_user)):
    appointments = await db.appointments.find(
        {"patient_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return [AppointmentResponse(**a) for a in appointments]

@patient_router.put("/appointments/{appointment_id}/cancel")
async def cancel_appointment(appointment_id: str, current_user: dict = Depends(get_current_user)):
    appointment = await db.appointments.find_one({"id": appointment_id, "patient_id": current_user["id"]})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    await db.appointments.update_one({"id": appointment_id}, {"$set": {"status": "cancelled"}})
    return {"message": "Appointment cancelled"}

# ==================== DOCTOR ROUTES ====================

@doctor_router.post("/check-in")
async def doctor_check_in(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can check in")
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"checked_in": True}})
    return {"message": "Checked in successfully"}

@doctor_router.post("/check-out")
async def doctor_check_out(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can check out")
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"checked_in": False}})
    return {"message": "Checked out successfully"}

@doctor_router.get("/queue", response_model=List[AppointmentResponse])
async def get_doctor_queue(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can view queue")
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    appointments = await db.appointments.find(
        {
            "doctor_id": current_user["id"],
            "date": today,
            "status": {"$in": ["confirmed", "in-progress"]}
        },
        {"_id": 0}
    ).sort("time", 1).to_list(100)
    
    # Assign queue positions
    for i, apt in enumerate(appointments):
        apt["queue_position"] = i + 1
    
    return [AppointmentResponse(**a) for a in appointments]

@doctor_router.put("/appointments/{appointment_id}")
async def update_appointment_doctor(appointment_id: str, updates: AppointmentUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can update appointments")
    
    appointment = await db.appointments.find_one({"id": appointment_id, "doctor_id": current_user["id"]})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    update_dict = {k: v for k, v in updates.model_dump().items() if v is not None}
    if update_dict:
        await db.appointments.update_one({"id": appointment_id}, {"$set": update_dict})
    
    return {"message": "Appointment updated"}

@doctor_router.get("/stats")
async def get_doctor_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "doctor":
        raise HTTPException(status_code=403, detail="Only doctors can view stats")
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")
    
    total_today = await db.appointments.count_documents({"doctor_id": current_user["id"], "date": today})
    completed_today = await db.appointments.count_documents({"doctor_id": current_user["id"], "date": today, "status": "completed"})
    total_week = await db.appointments.count_documents({"doctor_id": current_user["id"], "date": {"$gte": week_ago}})
    
    # Severity distribution
    red_count = await db.appointments.count_documents({"doctor_id": current_user["id"], "triage_score": "red", "date": {"$gte": week_ago}})
    yellow_count = await db.appointments.count_documents({"doctor_id": current_user["id"], "triage_score": "yellow", "date": {"$gte": week_ago}})
    green_count = await db.appointments.count_documents({"doctor_id": current_user["id"], "triage_score": "green", "date": {"$gte": week_ago}})
    
    return {
        "today": {"total": total_today, "completed": completed_today},
        "week": {"total": total_week},
        "severity": {"red": red_count, "yellow": yellow_count, "green": green_count}
    }

# ==================== HOSPITAL STAFF ROUTES ====================

@staff_router.get("/appointments", response_model=List[AppointmentResponse])
async def get_all_appointments(status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can view all appointments")
    
    query = {}
    if current_user.get("hospital_id"):
        query["hospital_id"] = current_user["hospital_id"]
    if status:
        query["status"] = status
    
    appointments = await db.appointments.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [AppointmentResponse(**a) for a in appointments]

@staff_router.put("/appointments/{appointment_id}")
async def update_appointment_staff(appointment_id: str, updates: AppointmentUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can update appointments")
    
    update_dict = {k: v for k, v in updates.model_dump().items() if v is not None}
    
    # If assigning doctor, get doctor name
    if "doctor_id" in update_dict:
        doctor = await get_user_by_id(update_dict["doctor_id"])
        if doctor:
            update_dict["doctor_name"] = doctor["name"]
    
    if update_dict:
        await db.appointments.update_one({"id": appointment_id}, {"$set": update_dict})
    
    return {"message": "Appointment updated"}

@staff_router.get("/doctors", response_model=List[UserResponse])
async def get_doctors(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can view doctors")
    
    query = {"role": "doctor"}
    if current_user.get("hospital_id"):
        query["hospital_id"] = current_user["hospital_id"]
    
    doctors = await db.users.find(query, {"_id": 0, "password": 0}).to_list(100)
    return [UserResponse(**d) for d in doctors]

@staff_router.put("/doctors/{doctor_id}/availability")
async def update_doctor_availability(doctor_id: str, on_leave: bool, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can update doctor availability")
    
    await db.users.update_one({"id": doctor_id}, {"$set": {"on_leave": on_leave, "checked_in": not on_leave}})
    return {"message": "Doctor availability updated"}

@staff_router.get("/queue", response_model=List[AppointmentResponse])
async def get_hospital_queue(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can view queue")
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    query = {"date": today, "status": {"$in": ["confirmed", "pending", "in-progress"]}}
    if current_user.get("hospital_id"):
        query["hospital_id"] = current_user["hospital_id"]
    
    appointments = await db.appointments.find(query, {"_id": 0}).sort([("triage_score", 1), ("time", 1)]).to_list(500)
    
    # Sort by priority: red > yellow > green
    priority_order = {"red": 0, "yellow": 1, "green": 2, None: 3}
    appointments.sort(key=lambda x: (priority_order.get(x.get("triage_score"), 3), x.get("time", "")))
    
    for i, apt in enumerate(appointments):
        apt["queue_position"] = i + 1
    
    return [AppointmentResponse(**a) for a in appointments]

@staff_router.get("/sos-alerts", response_model=List[SOSResponse])
async def get_sos_alerts(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can view SOS alerts")
    
    alerts = await db.sos_alerts.find({"status": {"$ne": "resolved"}}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [SOSResponse(**a) for a in alerts]

@staff_router.put("/sos-alerts/{alert_id}/dispatch")
async def dispatch_ambulance(alert_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can dispatch ambulance")
    
    await db.sos_alerts.update_one(
        {"id": alert_id},
        {"$set": {"ambulance_dispatched": True, "hospital_id": current_user.get("hospital_id"), "status": "dispatched"}}
    )
    return {"message": "Ambulance dispatched"}

@staff_router.put("/sos-alerts/{alert_id}/resolve")
async def resolve_sos_alert(alert_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can resolve alerts")
    
    await db.sos_alerts.update_one({"id": alert_id}, {"$set": {"status": "resolved"}})
    return {"message": "Alert resolved"}

@staff_router.get("/stats")
async def get_hospital_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "staff":
        raise HTTPException(status_code=403, detail="Only staff can view stats")
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")
    
    hospital_id = current_user.get("hospital_id")
    base_query = {"hospital_id": hospital_id} if hospital_id else {}
    
    # Today's stats
    today_query = {**base_query, "date": today}
    total_today = await db.appointments.count_documents(today_query)
    completed_today = await db.appointments.count_documents({**today_query, "status": "completed"})
    pending_today = await db.appointments.count_documents({**today_query, "status": "pending"})
    
    # Severity distribution
    red_count = await db.appointments.count_documents({**base_query, "triage_score": "red", "date": {"$gte": week_ago}})
    yellow_count = await db.appointments.count_documents({**base_query, "triage_score": "yellow", "date": {"$gte": week_ago}})
    green_count = await db.appointments.count_documents({**base_query, "triage_score": "green", "date": {"$gte": week_ago}})
    
    # Active doctors
    doctor_query = {"role": "doctor", "checked_in": True}
    if hospital_id:
        doctor_query["hospital_id"] = hospital_id
    active_doctors = await db.users.count_documents(doctor_query)
    
    # Active SOS alerts
    active_sos = await db.sos_alerts.count_documents({"status": {"$ne": "resolved"}})
    
    # Hospital data
    hospital = await get_hospital_by_id(hospital_id) if hospital_id else None
    
    return {
        "today": {
            "total": total_today,
            "completed": completed_today,
            "pending": pending_today,
            "in_queue": total_today - completed_today
        },
        "severity": {"red": red_count, "yellow": yellow_count, "green": green_count},
        "active_doctors": active_doctors,
        "active_sos": active_sos,
        "beds": {
            "total": hospital.get("total_beds", 0) if hospital else 0,
            "available": hospital.get("available_beds", 0) if hospital else 0,
            "icu_total": hospital.get("icu_beds", 0) if hospital else 0,
            "icu_available": hospital.get("available_icu", 0) if hospital else 0
        }
    }

# ==================== HOSPITAL ROUTES ====================

@api_router.get("/hospitals", response_model=List[HospitalResponse])
async def get_hospitals(lat: Optional[float] = None, lon: Optional[float] = None):
    hospitals = await db.hospitals.find({}, {"_id": 0}).to_list(100)
    
    # Calculate distances if coordinates provided
    if lat is not None and lon is not None:
        for h in hospitals:
            h["distance"] = calculate_distance(lat, lon, h["latitude"], h["longitude"])
        hospitals.sort(key=lambda x: x.get("distance", float('inf')))
    
    return [HospitalResponse(**h) for h in hospitals]

@api_router.post("/hospitals", response_model=HospitalResponse)
async def create_hospital(hospital: HospitalCreate):
    hospital_id = str(uuid.uuid4())
    hospital_dict = hospital.model_dump()
    hospital_dict["id"] = hospital_id
    await db.hospitals.insert_one(hospital_dict)
    return HospitalResponse(**hospital_dict)

@api_router.get("/hospitals/{hospital_id}", response_model=HospitalResponse)
async def get_hospital(hospital_id: str):
    hospital = await get_hospital_by_id(hospital_id)
    if not hospital:
        raise HTTPException(status_code=404, detail="Hospital not found")
    return HospitalResponse(**hospital)

@api_router.get("/hospitals/{hospital_id}/doctors", response_model=List[UserResponse])
async def get_hospital_doctors(hospital_id: str):
    """Get doctors for a specific hospital - public endpoint for appointment booking"""
    doctors = await db.users.find(
        {"role": "doctor", "hospital_id": hospital_id},
        {"_id": 0, "password": 0}
    ).to_list(100)
    return [UserResponse(**d) for d in doctors]

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance between two points in km using Haversine formula"""
    from math import radians, sin, cos, sqrt, atan2
    R = 6371  # Earth's radius in km
    
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    
    return round(R * c, 2)

# ==================== MESSAGING ROUTES ====================

@api_router.post("/messages", response_model=MessageResponse)
async def send_message(message: MessageCreate, current_user: dict = Depends(get_current_user)):
    receiver = await get_user_by_id(message.receiver_id)
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
    
    message_id = str(uuid.uuid4())
    message_dict = {
        "id": message_id,
        "sender_id": current_user["id"],
        "sender_name": current_user["name"],
        "receiver_id": message.receiver_id,
        "receiver_name": receiver["name"],
        "content": message.content,
        "appointment_id": message.appointment_id,
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.messages.insert_one(message_dict)
    return MessageResponse(**message_dict)

@api_router.get("/messages", response_model=List[MessageResponse])
async def get_messages(other_user_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {
        "$or": [
            {"sender_id": current_user["id"]},
            {"receiver_id": current_user["id"]}
        ]
    }
    
    if other_user_id:
        query = {
            "$or": [
                {"sender_id": current_user["id"], "receiver_id": other_user_id},
                {"sender_id": other_user_id, "receiver_id": current_user["id"]}
            ]
        }
    
    messages = await db.messages.find(query, {"_id": 0}).sort("created_at", 1).to_list(500)
    return [MessageResponse(**m) for m in messages]

@api_router.get("/messages/conversations")
async def get_conversations(current_user: dict = Depends(get_current_user)):
    """Get list of users the current user has messaged"""
    messages = await db.messages.find(
        {"$or": [{"sender_id": current_user["id"]}, {"receiver_id": current_user["id"]}]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(1000)
    
    conversations = {}
    for msg in messages:
        other_id = msg["receiver_id"] if msg["sender_id"] == current_user["id"] else msg["sender_id"]
        other_name = msg["receiver_name"] if msg["sender_id"] == current_user["id"] else msg["sender_name"]
        
        if other_id not in conversations:
            unread = 1 if not msg["read"] and msg["receiver_id"] == current_user["id"] else 0
            conversations[other_id] = {
                "user_id": other_id,
                "user_name": other_name,
                "last_message": msg["content"],
                "last_message_time": msg["created_at"],
                "unread_count": unread
            }
        elif not msg["read"] and msg["receiver_id"] == current_user["id"]:
            conversations[other_id]["unread_count"] += 1
    
    return list(conversations.values())

@api_router.put("/messages/{message_id}/read")
async def mark_message_read(message_id: str, current_user: dict = Depends(get_current_user)):
    await db.messages.update_one({"id": message_id, "receiver_id": current_user["id"]}, {"$set": {"read": True}})
    return {"message": "Marked as read"}

# ==================== SOS ROUTES ====================

@api_router.post("/sos", response_model=SOSResponse)
async def create_sos_alert(sos: SOSCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "patient":
        raise HTTPException(status_code=403, detail="Only patients can create SOS alerts")
    
    sos_id = str(uuid.uuid4())
    sos_dict = {
        "id": sos_id,
        "patient_id": current_user["id"],
        "patient_name": current_user["name"],
        "patient_phone": current_user.get("phone"),
        "latitude": sos.latitude,
        "longitude": sos.longitude,
        "message": sos.message,
        "status": "active",
        "emergency_contacts": current_user.get("emergency_contacts", []),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "hospital_id": None,
        "ambulance_dispatched": False
    }
    
    await db.sos_alerts.insert_one(sos_dict)
    
    # Mock SMS to emergency contacts
    for contact in current_user.get("emergency_contacts", []):
        print(f"[MOCK SMS] To: {contact.get('phone', 'N/A')} - SOS Alert! {current_user['name']} needs help at location: {sos.latitude}, {sos.longitude}")
    
    return SOSResponse(**sos_dict)

@api_router.get("/sos/my-alerts", response_model=List[SOSResponse])
async def get_my_sos_alerts(current_user: dict = Depends(get_current_user)):
    alerts = await db.sos_alerts.find({"patient_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return [SOSResponse(**a) for a in alerts]

# ==================== AI ROUTES ====================

async def get_triage_score_internal(symptoms: str, age: int = None, history: str = None) -> dict:
    """Internal function to get triage score"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            return {"score": "yellow", "confidence": 0.5, "reasoning": "AI unavailable", "urgency_level": "Medium"}
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"triage-{uuid.uuid4()}",
            system_message="""You are a medical triage AI assistant. Based on symptoms, classify the urgency level.
Respond ONLY with a JSON object in this exact format:
{"score": "red|yellow|green", "confidence": 0.0-1.0, "reasoning": "brief explanation", "urgency_level": "Critical|High|Medium|Low"}

red = Critical/Emergency - needs immediate attention
yellow = Urgent - needs attention within hours
green = Non-urgent - can wait for scheduled appointment"""
        ).with_model("openai", "gpt-4o-mini")
        
        prompt = f"Symptoms: {symptoms}"
        if age:
            prompt += f"\nAge: {age}"
        if history:
            prompt += f"\nMedical History: {history}"
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        import json
        # Clean the response
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        result = json.loads(response_text.strip())
        return result
    except Exception as e:
        print(f"Triage AI error: {e}")
        return {"score": "yellow", "confidence": 0.5, "reasoning": "Default triage due to AI error", "urgency_level": "Medium"}

@ai_router.post("/triage", response_model=TriageResponse)
async def get_triage_score(request: TriageRequest):
    result = await get_triage_score_internal(request.symptoms, request.age, request.medical_history)
    return TriageResponse(**result)

@ai_router.post("/recommend-doctors", response_model=List[DoctorRecommendation])
async def recommend_doctors(request: DoctorRecommendationRequest):
    """Get AI-powered doctor recommendations based on symptoms"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        # Get available doctors from the hospital
        doctors = await db.users.find(
            {"role": "doctor", "hospital_id": request.hospital_id},
            {"_id": 0, "password": 0}
        ).to_list(50)
        
        if not doctors:
            return []
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            # Return first 3 doctors without AI ranking
            return [
                DoctorRecommendation(
                    doctor_id=d["id"],
                    doctor_name=d["name"],
                    specialization=d.get("specialization", "General"),
                    match_score=0.7,
                    reasoning="AI unavailable - general recommendation",
                    available=d.get("checked_in", False)
                )
                for d in doctors[:3]
            ]
        
        # Format doctors for AI
        doctor_list = "\n".join([
            f"- ID: {d['id']}, Name: {d['name']}, Specialization: {d.get('specialization', 'General')}, Available: {d.get('checked_in', False)}"
            for d in doctors
        ])
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"recommend-{uuid.uuid4()}",
            system_message="""You are a medical AI that recommends doctors based on patient symptoms.
Respond ONLY with a JSON array of up to 3 doctor recommendations in this format:
[{"doctor_id": "id", "match_score": 0.0-1.0, "reasoning": "brief explanation"}]
Rank by how well the doctor's specialization matches the symptoms."""
        ).with_model("openai", "gpt-4o-mini")
        
        prompt = f"""Patient symptoms: {request.symptoms}
Patient history: {request.patient_history or 'None provided'}

Available doctors:
{doctor_list}

Recommend the top 3 most suitable doctors."""
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        ai_recommendations = json.loads(response_text.strip())
        
        # Build full recommendations
        recommendations = []
        doctor_map = {d["id"]: d for d in doctors}
        
        for rec in ai_recommendations[:3]:
            doc_id = rec.get("doctor_id")
            if doc_id in doctor_map:
                doc = doctor_map[doc_id]
                recommendations.append(DoctorRecommendation(
                    doctor_id=doc_id,
                    doctor_name=doc["name"],
                    specialization=doc.get("specialization", "General"),
                    match_score=rec.get("match_score", 0.7),
                    reasoning=rec.get("reasoning", "Recommended based on symptoms"),
                    available=doc.get("checked_in", False)
                ))
        
        return recommendations
    except Exception as e:
        print(f"Doctor recommendation AI error: {e}")
        # Fallback to first 3 doctors
        doctors = await db.users.find(
            {"role": "doctor", "hospital_id": request.hospital_id},
            {"_id": 0, "password": 0}
        ).to_list(3)
        
        return [
            DoctorRecommendation(
                doctor_id=d["id"],
                doctor_name=d["name"],
                specialization=d.get("specialization", "General"),
                match_score=0.6,
                reasoning="General recommendation",
                available=d.get("checked_in", False)
            )
            for d in doctors
        ]

@ai_router.get("/wait-time/{hospital_id}")
async def predict_wait_time(hospital_id: str):
    """Predict wait time based on current queue"""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    # Count patients in queue
    queue_count = await db.appointments.count_documents({
        "hospital_id": hospital_id,
        "date": today,
        "status": {"$in": ["confirmed", "pending", "in-progress"]}
    })
    
    # Count active doctors
    active_doctors = await db.users.count_documents({
        "role": "doctor",
        "hospital_id": hospital_id,
        "checked_in": True
    })
    
    # Simple prediction: 15 min per patient, divided by doctors
    if active_doctors == 0:
        estimated_wait = queue_count * 15
    else:
        estimated_wait = (queue_count * 15) // active_doctors
    
    return {
        "hospital_id": hospital_id,
        "queue_count": queue_count,
        "active_doctors": active_doctors,
        "estimated_wait_minutes": estimated_wait,
        "prediction_confidence": 0.75
    }

# ==================== MEDICAL STORES (for Maps) ====================

@api_router.get("/medical-stores")
async def get_medical_stores(lat: Optional[float] = None, lon: Optional[float] = None):
    stores = await db.medical_stores.find({}, {"_id": 0}).to_list(100)
    
    if lat is not None and lon is not None:
        for s in stores:
            s["distance"] = calculate_distance(lat, lon, s["latitude"], s["longitude"])
        stores.sort(key=lambda x: x.get("distance", float('inf')))
    
    return stores

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_database():
    """Seed database with sample data"""
    # Check if already seeded
    existing = await db.hospitals.count_documents({})
    if existing > 0:
        return {"message": "Database already seeded"}
    
    # Sample hospitals
    hospitals = [
        {
            "id": str(uuid.uuid4()),
            "name": "City General Hospital",
            "address": "123 Main Street, Downtown",
            "latitude": 40.7128,
            "longitude": -74.0060,
            "phone": "+1-555-0101",
            "specialties": ["Emergency", "Cardiology", "Orthopedics", "Pediatrics", "Neurology"],
            "total_beds": 200,
            "available_beds": 45,
            "icu_beds": 20,
            "available_icu": 5
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Metro Medical Center",
            "address": "456 Health Avenue, Midtown",
            "latitude": 40.7580,
            "longitude": -73.9855,
            "phone": "+1-555-0102",
            "specialties": ["General Medicine", "Surgery", "Dermatology", "ENT"],
            "total_beds": 150,
            "available_beds": 32,
            "icu_beds": 15,
            "available_icu": 3
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Sunrise Healthcare",
            "address": "789 Wellness Road, Uptown",
            "latitude": 40.7831,
            "longitude": -73.9712,
            "phone": "+1-555-0103",
            "specialties": ["Oncology", "Gynecology", "Psychiatry", "Radiology"],
            "total_beds": 180,
            "available_beds": 28,
            "icu_beds": 18,
            "available_icu": 4
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Community Care Hospital",
            "address": "321 Care Lane, Eastside",
            "latitude": 40.7282,
            "longitude": -73.7949,
            "phone": "+1-555-0104",
            "specialties": ["Family Medicine", "Pediatrics", "Internal Medicine"],
            "total_beds": 100,
            "available_beds": 22,
            "icu_beds": 8,
            "available_icu": 2
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Advanced Medical Institute",
            "address": "555 Research Blvd, Science Park",
            "latitude": 40.6892,
            "longitude": -74.0445,
            "phone": "+1-555-0105",
            "specialties": ["Cardiology", "Neurosurgery", "Transplant", "Research"],
            "total_beds": 250,
            "available_beds": 55,
            "icu_beds": 30,
            "available_icu": 8
        }
    ]
    
    await db.hospitals.insert_many(hospitals)
    
    # Sample doctors for each hospital
    specializations = ["Cardiologist", "Neurologist", "Orthopedic Surgeon", "Pediatrician", "General Physician", "Dermatologist", "ENT Specialist", "Psychiatrist"]
    doctor_names = ["Dr. Sarah Johnson", "Dr. Michael Chen", "Dr. Emily Rodriguez", "Dr. James Wilson", "Dr. Priya Patel", "Dr. David Kim", "Dr. Lisa Thompson", "Dr. Ahmed Hassan"]
    
    doctors = []
    for i, hospital in enumerate(hospitals):
        for j in range(3):  # 3 doctors per hospital
            doc_idx = (i * 3 + j) % len(doctor_names)
            doctor = {
                "id": str(uuid.uuid4()),
                "email": f"doctor{i}_{j}@medisync.com",
                "password": hash_password("doctor123"),
                "name": doctor_names[doc_idx],
                "role": "doctor",
                "specialization": specializations[doc_idx % len(specializations)],
                "hospital_id": hospital["id"],
                "checked_in": j == 0,  # First doctor is checked in
                "on_leave": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            doctors.append(doctor)
    
    await db.users.insert_many(doctors)
    
    # Sample staff for each hospital
    staff_members = []
    for i, hospital in enumerate(hospitals):
        staff = {
            "id": str(uuid.uuid4()),
            "email": f"staff{i}@medisync.com",
            "password": hash_password("staff123"),
            "name": f"Admin Staff {i+1}",
            "role": "staff",
            "hospital_id": hospital["id"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        staff_members.append(staff)
    
    await db.users.insert_many(staff_members)
    
    # Sample medical stores
    stores = [
        {
            "id": str(uuid.uuid4()),
            "name": "MediPlus Pharmacy",
            "address": "100 Health St",
            "latitude": 40.7200,
            "longitude": -74.0000,
            "phone": "+1-555-0201",
            "open_24h": True
        },
        {
            "id": str(uuid.uuid4()),
            "name": "QuickMeds Store",
            "address": "200 Care Ave",
            "latitude": 40.7500,
            "longitude": -73.9900,
            "phone": "+1-555-0202",
            "open_24h": False
        },
        {
            "id": str(uuid.uuid4()),
            "name": "HealthFirst Pharmacy",
            "address": "300 Wellness Blvd",
            "latitude": 40.7700,
            "longitude": -73.9800,
            "phone": "+1-555-0203",
            "open_24h": True
        }
    ]
    
    await db.medical_stores.insert_many(stores)
    
    return {
        "message": "Database seeded successfully",
        "hospitals": len(hospitals),
        "doctors": len(doctors),
        "staff": len(staff_members),
        "medical_stores": len(stores)
    }

# Include routers
api_router.include_router(auth_router)
api_router.include_router(patient_router)
api_router.include_router(doctor_router)
api_router.include_router(staff_router)
api_router.include_router(ai_router)
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    """Auto-seed database on startup if empty"""
    try:
        existing = await db.hospitals.count_documents({})
        if existing == 0:
            logger.info("Database is empty, seeding with sample data...")
            await seed_database()
            logger.info("Database seeded successfully!")
        else:
            logger.info(f"Database already has {existing} hospitals")
    except Exception as e:
        logger.error(f"Error during startup seed: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
