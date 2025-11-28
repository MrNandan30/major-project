import React, { useState, useEffect } from "react";
import { useNavigate, Routes, Route } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import axios from "axios";
import {
  Heart, Calendar, MapPin, AlertTriangle, LogOut, User,
  Clock, Building2, Stethoscope, MessageSquare, X, FileText
} from "lucide-react";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get(`${API}/patient/appointments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppointments(response.data);
    } catch (err) {
      toast.error("Failed to fetch appointments");
    } finally {
      setLoading(false);
    }
  };

  const cancelAppointment = async (id) => {
    try {
      await axios.put(`${API}/patient/appointments/${id}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Appointment cancelled");
      fetchAppointments();
    } catch (err) {
      toast.error("Failed to cancel appointment");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const upcomingAppointments = appointments.filter(a => 
    ["confirmed", "pending", "on-hold", "in-progress"].includes(a.status)
  );
  const pastAppointments = appointments.filter(a => 
    ["completed", "cancelled"].includes(a.status)
  );

  const getStatusClass = (status) => {
    switch (status) {
      case "confirmed": return "status-confirmed";
      case "pending": return "status-pending";
      case "on-hold": return "status-on-hold";
      case "completed": return "status-completed";
      case "cancelled": return "status-cancelled";
      default: return "";
    }
  };

  const getTriageClass = (score) => {
    switch (score) {
      case "red": return "triage-red";
      case "yellow": return "triage-yellow";
      case "green": return "triage-green";
      default: return "";
    }
  };

  const maskAddress = (address) => {
    if (!address) return "Not provided";
    if (address.length <= 4) return "****";
    return address.charAt(0) + "****" + address.slice(-2);
  };

  return (
    <div className="layout-container">
      {/* Left Sidebar - Patient Info */}
      <aside className="sidebar bg-gradient-to-b from-white to-slate-50">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">MediSync</h1>
            <p className="text-xs text-slate-500">Patient Portal</p>
          </div>
        </div>

        <Separator className="mb-6" />

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                <User className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-800" data-testid="patient-name">{user?.name}</p>
                <p className="text-xs text-slate-500">Patient</p>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between p-3 rounded-lg bg-white border border-slate-100">
              <span className="text-slate-500">Blood Group</span>
              <span className="font-semibold text-red-600" data-testid="patient-blood-group">
                {user?.blood_group || "N/A"}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-white border border-slate-100">
              <span className="text-slate-500">Allergies</span>
              <span className="font-medium text-slate-700">
                {user?.allergies?.length > 0 ? user.allergies.join(", ") : "None"}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-white border border-slate-100">
              <span className="text-slate-500">Address</span>
              <span className="font-medium text-slate-700">{maskAddress(user?.address)}</span>
            </div>
            <div className="p-3 rounded-lg bg-white border border-slate-100">
              <span className="text-slate-500 block mb-2">Emergency Contacts</span>
              {user?.emergency_contacts?.length > 0 ? (
                user.emergency_contacts.map((c, i) => (
                  <div key={i} className="text-xs text-slate-600">
                    {c.name}: {c.phone}
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-400">Not set</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-auto pt-6">
          <Button
            variant="ghost"
            className="w-full justify-start text-slate-600 hover:text-slate-800"
            onClick={() => navigate("/profile")}
            data-testid="profile-btn"
          >
            <User className="w-4 h-4 mr-2" />
            Profile Settings
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => navigate("/book-appointment")}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="book-appointment-btn"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Book Appointment
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/maps")}
              data-testid="maps-btn"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Maps
            </Button>
            <Button
              variant="destructive"
              onClick={() => navigate("/sos")}
              data-testid="sos-btn"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              SOS
            </Button>
            <Button
              variant="ghost"
              onClick={handleLogout}
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Upcoming Appointments */}
        <Card className="mb-6 border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-600" />
              Upcoming Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-slate-500">Loading...</div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No upcoming appointments</p>
                <Button
                  variant="link"
                  className="text-teal-600"
                  onClick={() => navigate("/book-appointment")}
                >
                  Book your first appointment
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    data-testid={`appointment-card-${apt.id}`}
                    className={`p-4 rounded-xl border cursor-pointer hover:shadow-md transition-shadow ${getTriageClass(apt.triage_score)}`}
                    onClick={() => setSelectedAppointment(apt)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className={`triage-dot-${apt.triage_score || 'yellow'}`} />
                        <div>
                          <p className="font-semibold text-slate-800">{apt.hospital_name}</p>
                          <p className="text-sm text-slate-600 flex items-center gap-1">
                            <Stethoscope className="w-3 h-3" />
                            {apt.doctor_name || "Doctor to be assigned"}
                          </p>
                          <p className="text-sm text-slate-500 mt-1">
                            {apt.date} at {apt.time}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={getStatusClass(apt.status)}>
                          {apt.status}
                        </span>
                        {apt.status !== "in-progress" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelAppointment(apt.id);
                            }}
                            data-testid={`cancel-btn-${apt.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-1">
                      <span className="text-slate-400">Symptoms:</span> {apt.symptoms}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Past Appointments */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="w-5 h-5 text-slate-400" />
              Past Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pastAppointments.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                No past appointments
              </div>
            ) : (
              <ScrollArea className="h-[300px]">
                <div className="space-y-3">
                  {pastAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      data-testid={`past-appointment-${apt.id}`}
                      className="p-4 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => setSelectedAppointment(apt)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-slate-800">{apt.hospital_name}</p>
                          <p className="text-sm text-slate-600">{apt.doctor_name}</p>
                          <p className="text-xs text-slate-400">{apt.date}</p>
                        </div>
                        <span className={getStatusClass(apt.status)}>
                          {apt.status}
                        </span>
                      </div>
                      {apt.diagnosis && (
                        <div className="mt-2 text-sm">
                          <span className="text-slate-400">Diagnosis:</span>
                          <span className="text-slate-700 ml-1">{apt.diagnosis}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Right Panel - Appointment Details / Messages */}
      <aside className="right-panel bg-gradient-to-b from-white to-slate-50">
        {selectedAppointment ? (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800">Appointment Details</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedAppointment(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-100">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-500">Hospital</span>
                </div>
                <p className="font-semibold text-slate-800">{selectedAppointment.hospital_name}</p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-100">
                <div className="flex items-center gap-2 mb-2">
                  <Stethoscope className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-500">Doctor</span>
                </div>
                <p className="font-semibold text-slate-800">
                  {selectedAppointment.doctor_name || "To be assigned"}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-100">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span className="text-sm text-slate-500">Schedule</span>
                </div>
                <p className="font-semibold text-slate-800">
                  {selectedAppointment.date} at {selectedAppointment.time}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-100">
                <span className="text-sm text-slate-500 block mb-2">Symptoms</span>
                <p className="text-slate-700">{selectedAppointment.symptoms}</p>
              </div>

              {selectedAppointment.diagnosis && (
                <div className="p-4 rounded-xl bg-green-50 border border-green-100">
                  <span className="text-sm text-green-600 block mb-2">Diagnosis</span>
                  <p className="text-slate-700">{selectedAppointment.diagnosis}</p>
                </div>
              )}

              {selectedAppointment.prescription && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                  <span className="text-sm text-blue-600 block mb-2">Prescription</span>
                  <p className="text-slate-700">{selectedAppointment.prescription}</p>
                </div>
              )}

              {selectedAppointment.status === "in-progress" && selectedAppointment.doctor_id && (
                <Button
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  onClick={() => navigate(`/messages?userId=${selectedAppointment.doctor_id}`)}
                  data-testid="message-doctor-btn"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Message Doctor
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <FileText className="w-12 h-12 text-slate-200 mb-4" />
            <p className="text-slate-500">Select an appointment to view details</p>
          </div>
        )}
      </aside>
    </div>
  );
};

export default PatientDashboard;
