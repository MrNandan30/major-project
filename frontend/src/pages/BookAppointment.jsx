import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import axios from "axios";
import { format } from "date-fns";
import {
  ArrowLeft, Search, MapPin, Building2, Stethoscope, Calendar as CalendarIcon,
  Clock, Sparkles, CheckCircle, Loader2, ChevronRight
} from "lucide-react";

const BookAppointment = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  
  // Data
  const [hospitals, setHospitals] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [recommendedDoctors, setRecommendedDoctors] = useState([]);
  const [waitTime, setWaitTime] = useState(null);
  
  // Form
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [symptoms, setSymptoms] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [triageResult, setTriageResult] = useState(null);
  
  // User location
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    fetchHospitals();
  }, []);

  useEffect(() => {
    if (selectedHospital) {
      fetchHospitalDoctors();
      fetchWaitTime();
    }
  }, [selectedHospital]);

  useEffect(() => {
    if (symptoms.length > 20 && selectedHospital) {
      const debounce = setTimeout(() => {
        getAIRecommendations();
      }, 1000);
      return () => clearTimeout(debounce);
    }
  }, [symptoms, selectedHospital]);

  const fetchHospitals = async () => {
    try {
      let url = `${API}/hospitals`;
      if (userLocation) {
        url += `?lat=${userLocation.lat}&lon=${userLocation.lon}`;
      }
      const response = await axios.get(url);
      setHospitals(response.data);
    } catch (err) {
      toast.error("Failed to fetch hospitals");
    }
  };

  const fetchHospitalDoctors = async () => {
    try {
      const response = await axios.get(`${API}/staff/doctors`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const hospitalDoctors = response.data.filter(d => d.hospital_id === selectedHospital.id);
      setDoctors(hospitalDoctors);
    } catch (err) {
      // If staff endpoint fails, try to get doctors from hospital
      setDoctors([]);
    }
  };

  const fetchWaitTime = async () => {
    try {
      const response = await axios.get(`${API}/ai/wait-time/${selectedHospital.id}`);
      setWaitTime(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const getAIRecommendations = async () => {
    setAiLoading(true);
    try {
      // Get triage score
      const triageRes = await axios.post(`${API}/ai/triage`, {
        symptoms,
        age: null,
        medical_history: null
      });
      setTriageResult(triageRes.data);

      // Get doctor recommendations
      const docsRes = await axios.post(`${API}/ai/recommend-doctors`, {
        symptoms,
        hospital_id: selectedHospital.id,
        patient_history: null
      });
      setRecommendedDoctors(docsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleGetLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude
          });
          toast.success("Location detected!");
          fetchHospitals();
        },
        () => {
          toast.error("Could not get your location");
        }
      );
    }
  };

  const handleBookAppointment = async () => {
    if (!selectedHospital || !symptoms || !selectedDate || !selectedTime) {
      toast.error("Please fill all required fields");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/patient/appointments`, {
        hospital_id: selectedHospital.id,
        doctor_id: selectedDoctor?.doctor_id || selectedDoctor?.id || null,
        symptoms,
        date: format(selectedDate, "yyyy-MM-dd"),
        time: selectedTime
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Appointment booked successfully!");
      navigate("/patient");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to book appointment");
    } finally {
      setLoading(false);
    }
  };

  const filteredHospitals = hospitals.filter(h => 
    h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const timeSlots = [
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "12:00", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/patient")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-xl font-bold text-slate-800">Book Appointment</h1>
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  step >= s ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}
              >
                {step > s ? <CheckCircle className="w-4 h-4" /> : s}
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="col-span-2">
            {/* Step 1: Select Hospital */}
            {step === 1 && (
              <Card className="border-0 shadow-sm animate-fade-in">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-teal-600" />
                    Select Hospital
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-3 mb-6">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Search hospitals..."
                        className="pl-10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        data-testid="hospital-search-input"
                      />
                    </div>
                    <Button variant="outline" onClick={handleGetLocation}>
                      <MapPin className="w-4 h-4 mr-2" />
                      Near Me
                    </Button>
                  </div>

                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3">
                      {filteredHospitals.map((hospital) => (
                        <div
                          key={hospital.id}
                          data-testid={`hospital-card-${hospital.id}`}
                          className={`p-4 rounded-xl border cursor-pointer transition-all hover:shadow-md ${
                            selectedHospital?.id === hospital.id
                              ? 'border-teal-500 bg-teal-50'
                              : 'border-slate-200 hover:border-teal-300'
                          }`}
                          onClick={() => setSelectedHospital(hospital)}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-slate-800">{hospital.name}</p>
                              <p className="text-sm text-slate-500 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {hospital.address}
                              </p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {hospital.specialties?.slice(0, 3).map((s, i) => (
                                  <Badge key={i} variant="secondary" className="text-xs">
                                    {s}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            {hospital.distance && (
                              <span className="text-sm text-teal-600 font-medium">
                                {hospital.distance} km
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>

                  <div className="flex justify-end mt-6">
                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={() => setStep(2)}
                      disabled={!selectedHospital}
                      data-testid="next-step-1-btn"
                    >
                      Continue
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 2: Describe Symptoms */}
            {step === 2 && (
              <Card className="border-0 shadow-sm animate-fade-in">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-teal-600" />
                    Describe Your Symptoms
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="symptoms">What symptoms are you experiencing?</Label>
                      <Textarea
                        id="symptoms"
                        data-testid="symptoms-input"
                        placeholder="Describe your symptoms in detail... (e.g., headache for 3 days, mild fever, fatigue)"
                        className="mt-2 min-h-[150px]"
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                      />
                    </div>

                    {aiLoading && (
                      <div className="flex items-center gap-2 text-teal-600 p-4 bg-teal-50 rounded-lg">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>AI is analyzing your symptoms...</span>
                      </div>
                    )}

                    {triageResult && !aiLoading && (
                      <div className={`p-4 rounded-lg border ${
                        triageResult.score === 'red' ? 'bg-red-50 border-red-200' :
                        triageResult.score === 'yellow' ? 'bg-amber-50 border-amber-200' :
                        'bg-green-50 border-green-200'
                      }`}>
                        <div className="flex items-center gap-2 mb-2">
                          <Sparkles className="w-4 h-4" />
                          <span className="font-medium">AI Triage Assessment</span>
                        </div>
                        <p className="text-sm">
                          <span className="font-medium">Urgency Level:</span> {triageResult.urgency_level}
                        </p>
                        <p className="text-sm text-slate-600 mt-1">{triageResult.reasoning}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between mt-6">
                    <Button variant="outline" onClick={() => setStep(1)}>
                      Back
                    </Button>
                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={() => setStep(3)}
                      disabled={!symptoms.trim()}
                      data-testid="next-step-2-btn"
                    >
                      Continue
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Select Date & Time */}
            {step === 3 && (
              <Card className="border-0 shadow-sm animate-fade-in">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarIcon className="w-5 h-5 text-teal-600" />
                    Select Date & Time
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label>Select Date</Label>
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => date < new Date() || date > new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)}
                        className="rounded-lg border mt-2"
                      />
                    </div>
                    <div>
                      <Label>Select Time Slot</Label>
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        {timeSlots.map((time) => (
                          <Button
                            key={time}
                            variant={selectedTime === time ? "default" : "outline"}
                            className={selectedTime === time ? "bg-teal-600 hover:bg-teal-700" : ""}
                            onClick={() => setSelectedTime(time)}
                            data-testid={`time-slot-${time}`}
                          >
                            {time}
                          </Button>
                        ))}
                      </div>

                      {waitTime && (
                        <div className="mt-4 p-4 rounded-lg bg-blue-50 border border-blue-100">
                          <div className="flex items-center gap-2 text-blue-700">
                            <Clock className="w-4 h-4" />
                            <span className="font-medium">Estimated Wait Time</span>
                          </div>
                          <p className="text-2xl font-bold text-blue-800 mt-1">
                            ~{waitTime.estimated_wait_minutes} minutes
                          </p>
                          <p className="text-xs text-blue-600 mt-1">
                            {waitTime.queue_count} patients in queue • {waitTime.active_doctors} doctors available
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between mt-6">
                    <Button variant="outline" onClick={() => setStep(2)}>
                      Back
                    </Button>
                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={() => setStep(4)}
                      disabled={!selectedTime}
                      data-testid="next-step-3-btn"
                    >
                      Continue
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 4: Select Doctor & Confirm */}
            {step === 4 && (
              <Card className="border-0 shadow-sm animate-fade-in">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-teal-600" />
                    Select Doctor (Optional)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {recommendedDoctors.length > 0 && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles className="w-4 h-4 text-teal-600" />
                        <span className="font-medium text-slate-700">AI Recommended</span>
                      </div>
                      <div className="space-y-3">
                        {recommendedDoctors.map((doc) => (
                          <div
                            key={doc.doctor_id}
                            data-testid={`recommended-doctor-${doc.doctor_id}`}
                            className={`p-4 rounded-xl border cursor-pointer transition-all ${
                              selectedDoctor?.doctor_id === doc.doctor_id
                                ? 'border-teal-500 bg-teal-50'
                                : 'border-slate-200 hover:border-teal-300'
                            }`}
                            onClick={() => setSelectedDoctor(doc)}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold text-slate-800">{doc.doctor_name}</p>
                                <p className="text-sm text-slate-500">{doc.specialization}</p>
                                <p className="text-xs text-slate-400 mt-1">{doc.reasoning}</p>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <Badge className={doc.available ? 'bg-green-500' : 'bg-slate-400'}>
                                  {doc.available ? 'Available' : 'Unavailable'}
                                </Badge>
                                <span className="text-xs text-teal-600 font-medium">
                                  {Math.round(doc.match_score * 100)}% match
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {doctors.length > 0 && (
                    <div>
                      <Label className="text-slate-700">All Available Doctors</Label>
                      <div className="space-y-2 mt-2">
                        {doctors.map((doc) => (
                          <div
                            key={doc.id}
                            className={`p-3 rounded-lg border cursor-pointer transition-all ${
                              selectedDoctor?.id === doc.id
                                ? 'border-teal-500 bg-teal-50'
                                : 'border-slate-200 hover:border-teal-300'
                            }`}
                            onClick={() => setSelectedDoctor(doc)}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-slate-800">{doc.name}</p>
                                <p className="text-sm text-slate-500">{doc.specialization || "General"}</p>
                              </div>
                              <Badge className={doc.checked_in ? 'bg-green-500' : 'bg-slate-400'}>
                                {doc.checked_in ? 'Available' : 'Offline'}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Note:</span> If you don't select a doctor, the hospital staff will assign one based on your symptoms and doctor availability.
                    </p>
                  </div>

                  <div className="flex justify-between mt-6">
                    <Button variant="outline" onClick={() => setStep(3)}>
                      Back
                    </Button>
                    <Button
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={handleBookAppointment}
                      disabled={loading}
                      data-testid="book-appointment-submit-btn"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Booking...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Book Appointment
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Panel - Summary */}
          <div className="space-y-4">
            <Card className="border-0 shadow-sm sticky top-24">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedHospital && (
                  <div className="p-3 rounded-lg bg-teal-50 border border-teal-100">
                    <div className="flex items-center gap-2 text-teal-700 mb-1">
                      <Building2 className="w-4 h-4" />
                      <span className="text-sm font-medium">Hospital</span>
                    </div>
                    <p className="font-semibold text-slate-800">{selectedHospital.name}</p>
                  </div>
                )}

                {symptoms && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-sm text-slate-500">Symptoms</span>
                    <p className="text-slate-700 line-clamp-2">{symptoms}</p>
                  </div>
                )}

                {selectedDate && selectedTime && (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
                    <div className="flex items-center gap-2 text-blue-700 mb-1">
                      <CalendarIcon className="w-4 h-4" />
                      <span className="text-sm font-medium">Schedule</span>
                    </div>
                    <p className="font-semibold text-slate-800">
                      {format(selectedDate, "MMMM d, yyyy")}
                    </p>
                    <p className="text-slate-600">{selectedTime}</p>
                  </div>
                )}

                {selectedDoctor && (
                  <div className="p-3 rounded-lg bg-purple-50 border border-purple-100">
                    <div className="flex items-center gap-2 text-purple-700 mb-1">
                      <Stethoscope className="w-4 h-4" />
                      <span className="text-sm font-medium">Doctor</span>
                    </div>
                    <p className="font-semibold text-slate-800">
                      {selectedDoctor.doctor_name || selectedDoctor.name}
                    </p>
                    <p className="text-sm text-slate-600">
                      {selectedDoctor.specialization || "General"}
                    </p>
                  </div>
                )}

                {triageResult && (
                  <div className={`p-3 rounded-lg border ${
                    triageResult.score === 'red' ? 'bg-red-50 border-red-200' :
                    triageResult.score === 'yellow' ? 'bg-amber-50 border-amber-200' :
                    'bg-green-50 border-green-200'
                  }`}>
                    <span className="text-sm font-medium">Priority Level</span>
                    <p className="font-semibold capitalize">{triageResult.urgency_level}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;
