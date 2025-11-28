import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import {
  Building2, LogOut, LayoutDashboard, Calendar, Users, AlertTriangle,
  BarChart3, Activity, Bed, Heart, Stethoscope, Phone, CheckCircle,
  Clock, X, MessageSquare, Ambulance, MapPin
} from "lucide-react";

const StaffDashboard = () => {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [queue, setQueue] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [aptsRes, docsRes, queueRes, sosRes, statsRes] = await Promise.all([
        axios.get(`${API}/staff/appointments`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/staff/doctors`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/staff/queue`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/staff/sos-alerts`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/staff/stats`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setAppointments(aptsRes.data);
      setDoctors(docsRes.data);
      setQueue(queueRes.data);
      setSosAlerts(sosRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateAppointment = async (id, updates) => {
    try {
      await axios.put(`${API}/staff/appointments/${id}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Appointment updated");
      fetchData();
    } catch (err) {
      toast.error("Failed to update appointment");
    }
  };

  const updateDoctorAvailability = async (doctorId, onLeave) => {
    try {
      await axios.put(`${API}/staff/doctors/${doctorId}/availability`, 
        { on_leave: onLeave },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Doctor availability updated");
      fetchData();
    } catch (err) {
      toast.error("Failed to update availability");
    }
  };

  const dispatchAmbulance = async (alertId) => {
    try {
      await axios.put(`${API}/staff/sos-alerts/${alertId}/dispatch`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Ambulance dispatched!");
      fetchData();
    } catch (err) {
      toast.error("Failed to dispatch ambulance");
    }
  };

  const resolveAlert = async (alertId) => {
    try {
      await axios.put(`${API}/staff/sos-alerts/${alertId}/resolve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Alert resolved");
      fetchData();
    } catch (err) {
      toast.error("Failed to resolve alert");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const pendingAppointments = appointments.filter(a => a.status === "pending");
  const activeDoctors = doctors.filter(d => d.checked_in);

  const getTriageClass = (score) => {
    switch (score) {
      case "red": return "triage-red";
      case "yellow": return "triage-yellow";
      case "green": return "triage-green";
      default: return "";
    }
  };

  return (
    <div className="layout-container">
      {/* Left Sidebar */}
      <aside className="sidebar bg-gradient-to-b from-white to-purple-50/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center shadow-lg">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">MediSync</h1>
            <p className="text-xs text-slate-500">Staff Portal</p>
          </div>
        </div>

        <Separator className="mb-6" />

        <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="font-semibold text-slate-800" data-testid="staff-name">{user?.name}</p>
              <p className="text-xs text-slate-500">Hospital Staff</p>
            </div>
          </div>
        </div>

        <nav className="space-y-2">
          <Button
            variant={activeTab === "dashboard" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setActiveTab("dashboard")}
            data-testid="nav-dashboard"
          >
            <LayoutDashboard className="w-4 h-4 mr-2" />
            Dashboard
          </Button>
          <Button
            variant={activeTab === "appointments" ? "secondary" : "ghost"}
            className="w-full justify-start relative"
            onClick={() => setActiveTab("appointments")}
            data-testid="nav-appointments"
          >
            <Calendar className="w-4 h-4 mr-2" />
            Appointments
            {pendingAppointments.length > 0 && (
              <Badge className="ml-auto bg-amber-500">{pendingAppointments.length}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === "doctors" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setActiveTab("doctors")}
            data-testid="nav-doctors"
          >
            <Stethoscope className="w-4 h-4 mr-2" />
            Doctors
          </Button>
          <Button
            variant={activeTab === "emergency" ? "secondary" : "ghost"}
            className="w-full justify-start relative"
            onClick={() => setActiveTab("emergency")}
            data-testid="nav-emergency"
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Emergency
            {sosAlerts.length > 0 && (
              <Badge className="ml-auto bg-red-500 animate-pulse">{sosAlerts.length}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === "stats" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setActiveTab("stats")}
            data-testid="nav-stats"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Statistics
          </Button>
        </nav>

        <div className="mt-auto pt-6">
          <Button variant="ghost" className="w-full justify-start text-red-600" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content flex-1">
        {activeTab === "dashboard" && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Dashboard Overview</h2>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-blue-600">Today&apos;s Queue</p>
                      <p className="text-3xl font-bold text-blue-700">{stats?.today?.in_queue || 0}</p>
                    </div>
                    <Users className="w-10 h-10 text-blue-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-gradient-to-br from-green-50 to-emerald-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-600">Completed</p>
                      <p className="text-3xl font-bold text-green-700">{stats?.today?.completed || 0}</p>
                    </div>
                    <CheckCircle className="w-10 h-10 text-green-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-gradient-to-br from-purple-50 to-violet-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-purple-600">Active Doctors</p>
                      <p className="text-3xl font-bold text-purple-700">{stats?.active_doctors || 0}</p>
                    </div>
                    <Stethoscope className="w-10 h-10 text-purple-400" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-gradient-to-br from-red-50 to-rose-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-red-600">SOS Alerts</p>
                      <p className="text-3xl font-bold text-red-700">{stats?.active_sos || 0}</p>
                    </div>
                    <AlertTriangle className="w-10 h-10 text-red-400" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Bed Status */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Bed className="w-5 h-5 text-slate-400" />
                    Bed Availability
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-600">General Beds</span>
                        <span className="font-medium">{stats?.beds?.available || 0} / {stats?.beds?.total || 0}</span>
                      </div>
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-green-500 rounded-full transition-all duration-500"
                          style={{ width: `${((stats?.beds?.available || 0) / (stats?.beds?.total || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-600">ICU Beds</span>
                        <span className="font-medium">{stats?.beds?.icu_available || 0} / {stats?.beds?.icu_total || 0}</span>
                      </div>
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-red-500 rounded-full transition-all duration-500"
                          style={{ width: `${((stats?.beds?.icu_available || 0) / (stats?.beds?.icu_total || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="w-5 h-5 text-slate-400" />
                    Severity Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="triage-dot-red" />
                      <span className="text-sm text-slate-600 flex-1">Critical</span>
                      <span className="font-semibold text-red-600">{stats?.severity?.red || 0}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="triage-dot-yellow" />
                      <span className="text-sm text-slate-600 flex-1">Urgent</span>
                      <span className="font-semibold text-amber-600">{stats?.severity?.yellow || 0}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="triage-dot-green" />
                      <span className="text-sm text-slate-600 flex-1">Non-urgent</span>
                      <span className="font-semibold text-green-600">{stats?.severity?.green || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Pending Approvals */}
            {pendingAppointments.length > 0 && (
              <Card className="border-0 shadow-sm border-l-4 border-l-amber-500">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2 text-amber-700">
                    <Clock className="w-5 h-5" />
                    Pending Approvals ({pendingAppointments.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {pendingAppointments.slice(0, 3).map((apt) => (
                      <div key={apt.id} className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100">
                        <div>
                          <p className="font-medium text-slate-800">{apt.patient_name}</p>
                          <p className="text-sm text-slate-500">{apt.symptoms.substring(0, 50)}...</p>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => {
                              setSelectedAppointment(apt);
                              setAssignDialogOpen(true);
                            }}
                          >
                            Assign Doctor
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => updateAppointment(apt.id, { status: "cancelled" })}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {activeTab === "appointments" && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Appointment Management</h2>
            
            <Tabs defaultValue="pending" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="pending">Pending ({pendingAppointments.length})</TabsTrigger>
                <TabsTrigger value="all">All Appointments</TabsTrigger>
              </TabsList>

              <TabsContent value="pending">
                <ScrollArea className="h-[calc(100vh-250px)]">
                  <div className="space-y-3">
                    {pendingAppointments.length === 0 ? (
                      <div className="text-center py-12 text-slate-500">
                        No pending appointments
                      </div>
                    ) : (
                      pendingAppointments.map((apt) => (
                        <Card key={apt.id} className={`border-0 shadow-sm ${getTriageClass(apt.triage_score)}`}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3">
                                <div className={`triage-dot-${apt.triage_score || 'yellow'} mt-1`} />
                                <div>
                                  <p className="font-semibold text-slate-800">{apt.patient_name}</p>
                                  <p className="text-sm text-slate-600">{apt.symptoms}</p>
                                  <p className="text-xs text-slate-400 mt-1">{apt.date} at {apt.time}</p>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Button 
                                  size="sm" 
                                  className="bg-purple-600 hover:bg-purple-700"
                                  onClick={() => {
                                    setSelectedAppointment(apt);
                                    setAssignDialogOpen(true);
                                  }}
                                  data-testid={`assign-btn-${apt.id}`}
                                >
                                  Assign & Approve
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="destructive"
                                  onClick={() => updateAppointment(apt.id, { status: "cancelled" })}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="all">
                <ScrollArea className="h-[calc(100vh-250px)]">
                  <div className="space-y-3">
                    {appointments.map((apt) => (
                      <Card key={apt.id} className="border-0 shadow-sm">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3">
                              <div className={`triage-dot-${apt.triage_score || 'yellow'} mt-1`} />
                              <div>
                                <p className="font-semibold text-slate-800">{apt.patient_name}</p>
                                <p className="text-sm text-slate-500">
                                  {apt.doctor_name || "No doctor assigned"}
                                </p>
                                <p className="text-xs text-slate-400">{apt.date} at {apt.time}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`status-${apt.status}`}>{apt.status}</span>
                              {apt.status !== "completed" && apt.status !== "cancelled" && (
                                <Select
                                  value={apt.triage_score || "yellow"}
                                  onValueChange={(val) => updateAppointment(apt.id, { triage_score: val })}
                                >
                                  <SelectTrigger className="w-[100px] h-8">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="red">Critical</SelectItem>
                                    <SelectItem value="yellow">Urgent</SelectItem>
                                    <SelectItem value="green">Normal</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {activeTab === "doctors" && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Doctor Management</h2>
            
            <div className="grid grid-cols-2 gap-4">
              {doctors.map((doctor) => (
                <Card key={doctor.id} className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${doctor.checked_in ? 'bg-green-100' : 'bg-slate-100'}`}>
                          <Stethoscope className={`w-6 h-6 ${doctor.checked_in ? 'text-green-600' : 'text-slate-400'}`} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{doctor.name}</p>
                          <p className="text-sm text-slate-500">{doctor.specialization || "General"}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={doctor.checked_in ? 'bg-green-500' : 'bg-slate-400'}>
                          {doctor.checked_in ? 'Available' : 'Offline'}
                        </Badge>
                        <div className="mt-2">
                          <Button
                            size="sm"
                            variant={doctor.on_leave ? "default" : "outline"}
                            onClick={() => updateDoctorAvailability(doctor.id, !doctor.on_leave)}
                          >
                            {doctor.on_leave ? 'End Leave' : 'Set Leave'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "emergency" && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              Emergency Alerts
            </h2>
            
            {sosAlerts.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <Heart className="w-16 h-16 text-green-300 mb-4" />
                  <h3 className="text-xl font-semibold text-slate-700 mb-2">No Active Emergencies</h3>
                  <p className="text-slate-500">All clear! No SOS alerts at the moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {sosAlerts.map((alert) => (
                  <Card key={alert.id} className="border-0 shadow-sm border-l-4 border-l-red-500 bg-red-50">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />
                            <span className="font-semibold text-red-700">SOS ALERT</span>
                          </div>
                          <p className="font-semibold text-slate-800">{alert.patient_name}</p>
                          <p className="text-sm text-slate-600">Phone: {alert.patient_phone || "N/A"}</p>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}
                          </p>
                          {alert.message && (
                            <p className="text-sm text-slate-700 mt-2 p-2 bg-white rounded">
                              {alert.message}
                            </p>
                          )}
                          {alert.emergency_contacts?.length > 0 && (
                            <div className="mt-2 text-xs text-slate-500">
                              Emergency contacts: {alert.emergency_contacts.map(c => c.name).join(", ")}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          {!alert.ambulance_dispatched ? (
                            <Button
                              className="bg-red-600 hover:bg-red-700"
                              onClick={() => dispatchAmbulance(alert.id)}
                              data-testid={`dispatch-btn-${alert.id}`}
                            >
                              <Ambulance className="w-4 h-4 mr-2" />
                              Dispatch Ambulance
                            </Button>
                          ) : (
                            <Badge className="bg-green-500 py-2">
                              <Ambulance className="w-4 h-4 mr-1" />
                              Dispatched
                            </Badge>
                          )}
                          <Button
                            variant="outline"
                            onClick={() => resolveAlert(alert.id)}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Resolve
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "stats" && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Hospital Statistics</h2>
            
            <div className="grid grid-cols-3 gap-6 mb-8">
              <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-indigo-50">
                <CardContent className="p-6">
                  <p className="text-sm text-blue-600 mb-1">Total Today</p>
                  <p className="text-4xl font-bold text-blue-700">{stats?.today?.total || 0}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-gradient-to-br from-green-50 to-emerald-50">
                <CardContent className="p-6">
                  <p className="text-sm text-green-600 mb-1">Completed</p>
                  <p className="text-4xl font-bold text-green-700">{stats?.today?.completed || 0}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm bg-gradient-to-br from-amber-50 to-orange-50">
                <CardContent className="p-6">
                  <p className="text-sm text-amber-600 mb-1">Pending</p>
                  <p className="text-4xl font-bold text-amber-700">{stats?.today?.pending || 0}</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle>Severity Breakdown (This Week)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-12 rounded-xl overflow-hidden flex bg-slate-100 mb-4">
                  {stats?.severity && (
                    <>
                      <div 
                        className="bg-red-500 h-full flex items-center justify-center text-white text-sm font-medium transition-all duration-500" 
                        style={{ width: `${(stats.severity.red / (stats.severity.red + stats.severity.yellow + stats.severity.green || 1)) * 100}%` }}
                      >
                        {stats.severity.red > 0 && stats.severity.red}
                      </div>
                      <div 
                        className="bg-amber-500 h-full flex items-center justify-center text-white text-sm font-medium transition-all duration-500" 
                        style={{ width: `${(stats.severity.yellow / (stats.severity.red + stats.severity.yellow + stats.severity.green || 1)) * 100}%` }}
                      >
                        {stats.severity.yellow > 0 && stats.severity.yellow}
                      </div>
                      <div 
                        className="bg-green-500 h-full flex items-center justify-center text-white text-sm font-medium transition-all duration-500" 
                        style={{ width: `${(stats.severity.green / (stats.severity.red + stats.severity.yellow + stats.severity.green || 1)) * 100}%` }}
                      >
                        {stats.severity.green > 0 && stats.severity.green}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex justify-center gap-8">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-red-500" />
                    <span className="text-sm text-slate-600">Critical ({stats?.severity?.red || 0})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-amber-500" />
                    <span className="text-sm text-slate-600">Urgent ({stats?.severity?.yellow || 0})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded bg-green-500" />
                    <span className="text-sm text-slate-600">Normal ({stats?.severity?.green || 0})</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Right Panel - Queue */}
      <aside className="right-panel bg-gradient-to-b from-white to-purple-50/50">
        <h3 className="font-semibold text-slate-800 mb-4">Today&apos;s Queue</h3>
        
        {queue.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500">No patients in queue</p>
          </div>
        ) : (
          <ScrollArea className="h-[calc(100vh-180px)]">
            <div className="space-y-3">
              {queue.map((patient, idx) => (
                <div
                  key={patient.id}
                  className={`queue-card ${getTriageClass(patient.triage_score)}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <div className={`triage-dot-${patient.triage_score || 'yellow'}`} />
                      <span className="font-medium text-slate-800">{patient.patient_name}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1">{patient.symptoms}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-400">{patient.doctor_name || "Unassigned"}</span>
                    <span className={`status-${patient.status}`}>{patient.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </aside>

      {/* Assign Doctor Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Doctor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedAppointment && (
              <div className="p-4 rounded-lg bg-slate-50">
                <p className="font-medium">{selectedAppointment.patient_name}</p>
                <p className="text-sm text-slate-500">{selectedAppointment.symptoms}</p>
              </div>
            )}
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Select Doctor:</p>
              {activeDoctors.length === 0 ? (
                <p className="text-sm text-slate-500">No doctors currently available</p>
              ) : (
                activeDoctors.map((doctor) => (
                  <Button
                    key={doctor.id}
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      updateAppointment(selectedAppointment.id, { 
                        doctor_id: doctor.id, 
                        status: "confirmed" 
                      });
                      setAssignDialogOpen(false);
                    }}
                  >
                    <Stethoscope className="w-4 h-4 mr-2" />
                    {doctor.name} - {doctor.specialization || "General"}
                  </Button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StaffDashboard;
