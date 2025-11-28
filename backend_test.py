#!/usr/bin/env python3
"""
MediSync Backend API Testing Suite
Tests all major endpoints including authentication, AI features, and CRUD operations
"""

import requests
import sys
import json
from datetime import datetime, timedelta
import time

class MediSyncAPITester:
    def __init__(self, base_url="https://healthbridge-64.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tokens = {}
        self.users = {}
        self.test_data = {}
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
        
    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, auth_token=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
            
        if auth_token:
            test_headers['Authorization'] = f'Bearer {auth_token}'

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                self.log(f"Response: {response.text[:200]}", "ERROR")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except requests.exceptions.Timeout:
            self.log(f"❌ {name} - Request timeout", "FAIL")
            self.failed_tests.append({"test": name, "error": "Timeout"})
            return False, {}
        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "FAIL")
            self.failed_tests.append({"test": name, "error": str(e)})
            return False, {}

    def test_database_seeding(self):
        """Test database seeding"""
        self.log("=== Testing Database Seeding ===")
        success, response = self.run_test("Database Seed", "POST", "seed", 200)
        return success

    def test_authentication(self):
        """Test all authentication flows"""
        self.log("=== Testing Authentication ===")
        
        # Test patient signup
        patient_data = {
            "name": "Test Patient",
            "email": f"patient_test_{int(time.time())}@medisync.com",
            "password": "testpass123",
            "role": "patient",
            "blood_group": "A+",
            "phone": "+1234567890"
        }
        
        success, response = self.run_test("Patient Signup", "POST", "auth/signup", 200, patient_data)
        if success and 'access_token' in response:
            self.tokens['patient'] = response['access_token']
            self.users['patient'] = response['user']
            self.log("Patient signup successful")
        
        # Test doctor login with demo credentials
        doctor_login = {
            "email": "doctor0_0@medisync.com",
            "password": "doctor123",
            "role": "doctor"
        }
        
        success, response = self.run_test("Doctor Login", "POST", "auth/login", 200, doctor_login)
        if success and 'access_token' in response:
            self.tokens['doctor'] = response['access_token']
            self.users['doctor'] = response['user']
            self.log("Doctor login successful")
        
        # Test staff login with demo credentials
        staff_login = {
            "email": "staff0@medisync.com",
            "password": "staff123",
            "role": "staff"
        }
        
        success, response = self.run_test("Staff Login", "POST", "auth/login", 200, staff_login)
        if success and 'access_token' in response:
            self.tokens['staff'] = response['access_token']
            self.users['staff'] = response['user']
            self.log("Staff login successful")
        
        # Test guest login
        guest_data = {
            "name": "Guest User",
            "blood_group": "O+",
            "phone": "+1987654321"
        }
        
        success, response = self.run_test("Guest Login", "POST", "auth/guest", 200, guest_data)
        if success and 'access_token' in response:
            self.tokens['guest'] = response['access_token']
            self.users['guest'] = response['user']
            self.log("Guest login successful")
        
        # Test /me endpoint for each user
        for role in ['patient', 'doctor', 'staff']:
            if role in self.tokens:
                self.run_test(f"Get {role} profile", "GET", "auth/me", 200, auth_token=self.tokens[role])

    def test_hospitals_and_maps(self):
        """Test hospital and medical store endpoints"""
        self.log("=== Testing Hospitals & Maps ===")
        
        # Get all hospitals
        success, response = self.run_test("Get Hospitals", "GET", "hospitals", 200)
        if success and response:
            self.test_data['hospitals'] = response
            self.log(f"Found {len(response)} hospitals")
        
        # Get hospitals with location
        self.run_test("Get Hospitals with Location", "GET", "hospitals?lat=40.7128&lon=-74.0060", 200)
        
        # Get medical stores
        success, response = self.run_test("Get Medical Stores", "GET", "medical-stores", 200)
        if success and response:
            self.test_data['stores'] = response
            self.log(f"Found {len(response)} medical stores")

    def test_ai_features(self):
        """Test AI triage and doctor recommendation"""
        self.log("=== Testing AI Features ===")
        
        # Test AI triage
        triage_data = {
            "symptoms": "Severe chest pain, shortness of breath, dizziness",
            "age": 45,
            "medical_history": "History of hypertension"
        }
        
        success, response = self.run_test("AI Triage Assessment", "POST", "ai/triage", 200, triage_data)
        if success and response:
            self.log(f"Triage result: {response.get('score')} - {response.get('urgency_level')}")
        
        # Test doctor recommendations (need hospital ID)
        if 'hospitals' in self.test_data and self.test_data['hospitals']:
            hospital_id = self.test_data['hospitals'][0]['id']
            doctor_rec_data = {
                "symptoms": "Chest pain and irregular heartbeat",
                "hospital_id": hospital_id,
                "patient_history": "Previous cardiac issues"
            }
            
            success, response = self.run_test("AI Doctor Recommendations", "POST", "ai/recommend-doctors", 200, doctor_rec_data)
            if success and response:
                self.log(f"Got {len(response)} doctor recommendations")
        
        # Test wait time prediction
        if 'hospitals' in self.test_data and self.test_data['hospitals']:
            hospital_id = self.test_data['hospitals'][0]['id']
            self.run_test("AI Wait Time Prediction", "GET", f"ai/wait-time/{hospital_id}", 200)

    def test_patient_features(self):
        """Test patient-specific features"""
        self.log("=== Testing Patient Features ===")
        
        if 'patient' not in self.tokens:
            self.log("No patient token available, skipping patient tests")
            return
        
        patient_token = self.tokens['patient']
        
        # Test profile update
        profile_update = {
            "blood_group": "B+",
            "allergies": ["Penicillin", "Shellfish"],
            "emergency_contacts": [{"name": "John Doe", "phone": "+1234567890"}]
        }
        
        self.run_test("Update Patient Profile", "PUT", "patient/profile", 200, profile_update, auth_token=patient_token)
        
        # Test appointment booking
        if 'hospitals' in self.test_data and self.test_data['hospitals']:
            hospital_id = self.test_data['hospitals'][0]['id']
            appointment_data = {
                "hospital_id": hospital_id,
                "symptoms": "Headache and fever for 3 days",
                "date": (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
                "time": "10:00"
            }
            
            success, response = self.run_test("Book Appointment", "POST", "patient/appointments", 201, appointment_data, auth_token=patient_token)
            if success and 'id' in response:
                self.test_data['appointment_id'] = response['id']
                self.log("Appointment booked successfully")
        
        # Test get appointments
        self.run_test("Get Patient Appointments", "GET", "patient/appointments", 200, auth_token=patient_token)
        
        # Test cancel appointment
        if 'appointment_id' in self.test_data:
            self.run_test("Cancel Appointment", "PUT", f"patient/appointments/{self.test_data['appointment_id']}/cancel", 200, auth_token=patient_token)

    def test_doctor_features(self):
        """Test doctor-specific features"""
        self.log("=== Testing Doctor Features ===")
        
        if 'doctor' not in self.tokens:
            self.log("No doctor token available, skipping doctor tests")
            return
        
        doctor_token = self.tokens['doctor']
        
        # Test check-in
        self.run_test("Doctor Check-in", "POST", "doctor/check-in", 200, auth_token=doctor_token)
        
        # Test get queue
        self.run_test("Get Doctor Queue", "GET", "doctor/queue", 200, auth_token=doctor_token)
        
        # Test get stats
        self.run_test("Get Doctor Stats", "GET", "doctor/stats", 200, auth_token=doctor_token)
        
        # Test check-out
        self.run_test("Doctor Check-out", "POST", "doctor/check-out", 200, auth_token=doctor_token)

    def test_staff_features(self):
        """Test staff-specific features"""
        self.log("=== Testing Staff Features ===")
        
        if 'staff' not in self.tokens:
            self.log("No staff token available, skipping staff tests")
            return
        
        staff_token = self.tokens['staff']
        
        # Test get all appointments
        self.run_test("Get All Appointments", "GET", "staff/appointments", 200, auth_token=staff_token)
        
        # Test get doctors
        self.run_test("Get Hospital Doctors", "GET", "staff/doctors", 200, auth_token=staff_token)
        
        # Test get queue
        self.run_test("Get Hospital Queue", "GET", "staff/queue", 200, auth_token=staff_token)
        
        # Test get SOS alerts
        self.run_test("Get SOS Alerts", "GET", "staff/sos-alerts", 200, auth_token=staff_token)
        
        # Test get stats
        self.run_test("Get Hospital Stats", "GET", "staff/stats", 200, auth_token=staff_token)

    def test_sos_features(self):
        """Test SOS emergency features"""
        self.log("=== Testing SOS Features ===")
        
        if 'patient' not in self.tokens:
            self.log("No patient token available, skipping SOS tests")
            return
        
        patient_token = self.tokens['patient']
        
        # Test create SOS alert
        sos_data = {
            "latitude": 40.7128,
            "longitude": -74.0060,
            "message": "Emergency! Need immediate help!"
        }
        
        success, response = self.run_test("Create SOS Alert", "POST", "sos", 200, sos_data, auth_token=patient_token)
        if success and 'id' in response:
            self.test_data['sos_id'] = response['id']
            self.log("SOS alert created successfully")
        
        # Test get my SOS alerts
        self.run_test("Get My SOS Alerts", "GET", "sos/my-alerts", 200, auth_token=patient_token)

    def test_messaging(self):
        """Test messaging features"""
        self.log("=== Testing Messaging ===")
        
        if 'patient' not in self.tokens or 'doctor' not in self.tokens:
            self.log("Need both patient and doctor tokens for messaging tests")
            return
        
        patient_token = self.tokens['patient']
        doctor_id = self.users['doctor']['id']
        
        # Test send message
        message_data = {
            "receiver_id": doctor_id,
            "content": "Hello doctor, I have a question about my appointment."
        }
        
        success, response = self.run_test("Send Message", "POST", "messages", 200, message_data, auth_token=patient_token)
        if success and 'id' in response:
            self.test_data['message_id'] = response['id']
        
        # Test get messages
        self.run_test("Get Messages", "GET", "messages", 200, auth_token=patient_token)
        
        # Test get conversations
        self.run_test("Get Conversations", "GET", "messages/conversations", 200, auth_token=patient_token)

    def run_all_tests(self):
        """Run all test suites"""
        self.log("🚀 Starting MediSync API Testing Suite")
        self.log(f"Testing against: {self.base_url}")
        
        start_time = time.time()
        
        # Run test suites in order
        self.test_database_seeding()
        self.test_authentication()
        self.test_hospitals_and_maps()
        self.test_ai_features()
        self.test_patient_features()
        self.test_doctor_features()
        self.test_staff_features()
        self.test_sos_features()
        self.test_messaging()
        
        end_time = time.time()
        duration = end_time - start_time
        
        # Print summary
        self.log("=" * 50)
        self.log("🏁 TEST SUMMARY")
        self.log(f"Total tests run: {self.tests_run}")
        self.log(f"Tests passed: {self.tests_passed}")
        self.log(f"Tests failed: {len(self.failed_tests)}")
        self.log(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        self.log(f"Duration: {duration:.2f} seconds")
        
        if self.failed_tests:
            self.log("\n❌ FAILED TESTS:")
            for test in self.failed_tests:
                error_msg = test.get('error', f"Expected {test.get('expected')}, got {test.get('actual')}")
                self.log(f"  - {test['test']}: {error_msg}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = MediSyncAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())