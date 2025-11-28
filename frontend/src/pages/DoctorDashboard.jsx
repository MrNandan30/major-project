import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import axios from "axios";
import {
  Stethoscope, LogOut, User, MapPin, AlertTriangle, MessageSquare,
  BarChart3, Phone, CheckCircle, Clock, Activity, Users
} from "lucide-react";

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, token, logout, updateUser } = useAuth();
  const [checkedIn, setCheckedIn] = useState(user?.checked_in || false);
  const [queue, setQueue] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");
  const [view, setView] = useState("queue"); // queue, messages, stats

  useEffect(() => {
    if (checkedIn) {
      fetchQueue();
    }
    fetchStats();
  }, [checkedIn]);

  const fetchQueue = async () => {
    try {
      const response = await axios.get(`${API}/doctor/queue`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setQueue(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/doctor/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCheckIn = async () => {
    try {
      if (!checkedIn) {
        await axios.post(`${API}/doctor/check-in`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Checked in successfully!");
      } else {
        await axios.post(`${API}/doctor/check-out`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Checked out successfully!");
        setQueue([]);
        setSelectedPatient(null);
      }
      setCheckedIn(!checkedIn);
      updateUser({ checked_in: !checkedIn });
    } catch (err) {
      toast.error("Failed to update check-in status");
    }
  };

  const handleCallPatient = async (patient) => {
    setSelectedPatient(patient);
    setDiagnosis(patient.diagnosis || "");
    setPrescription(patient.prescription || "");
    try {
      await axios.put(`${API}/doctor/appointments/${patient.id}`, 
        { status: "in-progress" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchQueue();
      toast.success(`Calling ${patient.patient_name}...`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteCheckup = async () => {
    if (!diagnosis.trim()) {
      toast.error("Please enter diagnosis before completing");
      return;
    }
    try {
      await axios.put(`${API}/doctor/appointments/${selectedPatient.id}`,
        { status: "completed", diagnosis, prescription },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Checkup completed!");
      setSelectedPatient(null);
      setDiagnosis("");
      setPrescription("");
      fetchQueue();
      fetchStats();
    } catch (err) {
      toast.error("Failed to complete checkup");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="layout-container">
      {/* Left Sidebar */}
      <aside className="sidebar bg-gradient-to-b from-white to-blue-50/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">MediSync</h1>
            <p className="text-xs text-slate-500">Doctor Portal</p>
          </div>
        </div>

        <Separator className="mb-6" />

        <div className="p-4 rounded-xl bg-white border border-slate-100 shadow-sm mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <User className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-slate-800" data-testid="doctor-name">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.specialization || "Doctor"}</p>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${checkedIn ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
            <div className={`w-2 h-2 rounded-full ${checkedIn ? 'bg-green-500' : 'bg-slate-400'}`} />
            <span className="text-sm font-medium">{checkedIn ? "Checked In" : "Checked Out"}</span>
          </div>
        </div>

        <nav className="space-y-2">
          <Button
            variant={view === "queue" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setView("queue")}
            data-testid="view-queue-btn"
          >
            <Users className="w-4 h-4 mr-2" />
            Patient Queue
          </Button>
          <Button
            variant={view === "messages" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => navigate("/messages")}
            data-testid="messages-btn"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            Messages
          </Button>
          <Button
            variant={view === "stats" ? "secondary" : "ghost"}
            className="w-full justify-start"
            onClick={() => setView("stats")}
            data-testid="stats-btn"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Reports & Stats
          </Button>
        </nav>

        <div className="mt-auto pt-6 space-y-2">
          <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/maps")}>
            <MapPin className="w-4 h-4 mr-2" />
            Maps
          </Button>
          <Button variant="ghost" className="w-full justify-start text-red-600" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {view === "queue" ? "Patient Queue" : view === "stats" ? "Reports & Statistics" : "Messages"}
            </h2>
            {view === "queue" && (
              <p className="text-slate-500">{queue.length} patients waiting</p>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <Label htmlFor="check-in" className="text-slate-600">
                {checkedIn ? "Checked In" : "Check In"}
              </Label>
              <Switch
                id="check-in"
                data-testid="check-in-switch"
                checked={checkedIn}
                onCheckedChange={handleCheckIn}
              />
            </div>
          </div>
        </div>

        {!checkedIn ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-20">
              <Clock className="w-16 h-16 text-slate-300 mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">You are not checked in</h3>
              <p className="text-slate-500 mb-6">Check in to view and manage your patient queue</p>
              <Button className="bg-blue-600 hover:bg-blue-700" onClick={handleCheckIn}>
                Check In Now
              </Button>
            </CardContent>
          </Card>
        ) : view === "queue" ? (
          <div className="grid grid-cols-2 gap-6">
            {/* Patient Details */}
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Current Patient</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedPatient ? (
                  <div className="space-y-4 animate-fade-in">
                    <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                      <p className="font-semibold text-lg text-slate-800">{selectedPatient.patient_name}</p>
                      <p className="text-sm text-slate-500">Queue #{selectedPatient.queue_position}</p>
                    </div>

                    <div>
                      <Label className="text-slate-500">Symptoms</Label>
                      <p className="mt-1 p-3 rounded-lg bg-slate-50 text-slate-700">
                        {selectedPatient.symptoms}
                      </p>
                    </div>

                    <div>
                      <Label className="text-slate-500">Triage Level</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className={`triage-dot-${selectedPatient.triage_score || 'yellow'}`} />
                        <span className="capitalize font-medium">
                          {selectedPatient.triage_score || "Medium"} Priority
                        </span>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <Label htmlFor="diagnosis">Diagnosis *</Label>
                      <Textarea
                        id="diagnosis"
                        data-testid="diagnosis-input"
                        placeholder="Enter diagnosis..."
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        className="mt-1"
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="prescription">Prescription</Label>
                      <Textarea
                        id="prescription"
                        data-testid="prescription-input"
                        placeholder="Enter prescription..."
                        value={prescription}
                        onChange={(e) => setPrescription(e.target.value)}
                        className="mt-1"
                        rows={3}
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        className="flex-1 bg-blue-600 hover:bg-blue-700"
                        onClick={() => navigate(`/messages?userId=${selectedPatient.patient_id}`)}
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Message
                      </Button>
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={handleCompleteCheckup}
                        data-testid="complete-checkup-btn"
                        disabled={!diagnosis.trim()}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Complete
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <User className="w-16 h-16 text-slate-200 mb-4" />
                    <p className="text-slate-500">Select a patient from the queue</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card className="border-0 shadow-sm bg-green-50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-green-600">Completed Today</p>
                        <p className="text-2xl font-bold text-green-700">{stats?.today?.completed || 0}</p>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-blue-50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-blue-600">Total Today</p>
                        <p className="text-2xl font-bold text-blue-700">{stats?.today?.total || 0}</p>
                      </div>
                      <Activity className="w-8 h-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-slate-500">Severity Distribution (Week)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="triage-dot-red" />
                      <span className="text-sm text-slate-600 flex-1">Critical</span>
                      <span className="font-semibold">{stats?.severity?.red || 0}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="triage-dot-yellow" />
                      <span className="text-sm text-slate-600 flex-1">Urgent</span>
                      <span className="font-semibold">{stats?.severity?.yellow || 0}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="triage-dot-green" />
                      <span className="text-sm text-slate-600 flex-1">Non-urgent</span>
                      <span className="font-semibold">{stats?.severity?.green || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="p-6 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
                  <p className="text-sm text-blue-600 mb-1">Total This Week</p>
                  <p className="text-3xl font-bold text-blue-700">{stats?.week?.total || 0}</p>
                </div>
                <div className="p-6 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100">
                  <p className="text-sm text-green-600 mb-1">Completed Today</p>
                  <p className="text-3xl font-bold text-green-700">{stats?.today?.completed || 0}</p>
                </div>
                <div className="p-6 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
                  <p className="text-sm text-amber-600 mb-1">Pending Today</p>
                  <p className="text-3xl font-bold text-amber-700">
                    {(stats?.today?.total || 0) - (stats?.today?.completed || 0)}
                  </p>
                </div>
              </div>

              <h3 className="font-semibold text-slate-800 mb-4">Severity Distribution</h3>
              <div className="h-8 rounded-full overflow-hidden flex bg-slate-100">
                {stats?.severity && (
                  <>
                    <div 
                      className="bg-red-500 h-full" 
                      style={{ width: `${(stats.severity.red / (stats.severity.red + stats.severity.yellow + stats.severity.green || 1)) * 100}%` }}
                    />
                    <div 
                      className="bg-amber-500 h-full" 
                      style={{ width: `${(stats.severity.yellow / (stats.severity.red + stats.severity.yellow + stats.severity.green || 1)) * 100}%` }}
                    />
                    <div 
                      className="bg-green-500 h-full" 
                      style={{ width: `${(stats.severity.green / (stats.severity.red + stats.severity.yellow + stats.severity.green || 1)) * 100}%` }}
                    />
                  </>
                )}
              </div>
              <div className="flex justify-between mt-2 text-sm text-slate-500">
                <span>Critical: {stats?.severity?.red || 0}</span>
                <span>Urgent: {stats?.severity?.yellow || 0}</span>
                <span>Non-urgent: {stats?.severity?.green || 0}</span>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Right Panel - Queue */}
      <aside className="right-panel bg-gradient-to-b from-white to-blue-50/50">
        <h3 className="font-semibold text-slate-800 mb-4">Patient Queue</h3>
        
        {!checkedIn ? (
          <div className="text-center py-8 text-slate-500">
            Check in to see queue
          </div>
        ) : queue.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500">No patients in queue</p>
          </div>
        ) : (
          <ScrollArea className="h-[calc(100vh-180px)]">
            <div className="space-y-3">
              {queue.map((patient) => (
                <div
                  key={patient.id}
                  data-testid={`queue-patient-${patient.id}`}
                  className={`queue-card ${selectedPatient?.id === patient.id ? 'active' : ''}`}
                  onClick={() => setSelectedPatient(patient)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`triage-dot-${patient.triage_score || 'yellow'}`} />
                      <span className="font-medium text-slate-800">{patient.patient_name}</span>
                    </div>
                    <span className="text-xs text-slate-400">#{patient.queue_position}</span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-1">{patient.symptoms}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-400">{patient.time}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCallPatient(patient);
                      }}
                      data-testid={`call-patient-${patient.id}`}
                    >
                      <Phone className="w-3 h-3 mr-1" />
                      Call
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </aside>
    </div>
  );
};

export default DoctorDashboard;
