import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Heart, Stethoscope, Building2, Shield, User, Lock, Mail, Phone, Droplets, AlertCircle } from "lucide-react";
import axios from "axios";

const HomePage = () => {
  const navigate = useNavigate();
  const { user, login, signup, guestLogin } = useAuth();
  const [selectedRole, setSelectedRole] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup form
  const [signupData, setSignupData] = useState({
    name: "",
    email: "",
    password: "",
    blood_group: "",
    phone: ""
  });

  // Guest form
  const [guestData, setGuestData] = useState({
    name: "",
    blood_group: "",
    phone: ""
  });

  useEffect(() => {
    // Seed database on first load
    const seedDb = async () => {
      try {
        await axios.post(`${API}/seed`);
      } catch (e) {
        // Already seeded or error
      }
    };
    seedDb();
  }, []);

  useEffect(() => {
    if (user) {
      navigate(`/${user.role}`);
    }
  }, [user, navigate]);

  const handleCardClick = (role) => {
    if (role === "insurance") {
      toast.info("Insurance module coming soon!");
      return;
    }
    setSelectedRole(role);
    setDialogOpen(true);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(loginEmail, loginPassword, selectedRole);
      toast.success("Welcome back!");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signup({ ...signupData, role: "patient" });
      toast.success("Account created successfully!");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await guestLogin(guestData);
      toast.success("Welcome! You're logged in as a guest.");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Guest login failed");
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case "patient": return <Heart className="w-12 h-12" />;
      case "doctor": return <Stethoscope className="w-12 h-12" />;
      case "staff": return <Building2 className="w-12 h-12" />;
      case "insurance": return <Shield className="w-12 h-12" />;
      default: return null;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case "patient": return "text-teal-600";
      case "doctor": return "text-blue-600";
      case "staff": return "text-purple-600";
      case "insurance": return "text-gray-400";
      default: return "";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/30 to-cyan-50/40">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(20,184,166,0.08),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(6,182,212,0.06),transparent_50%)]" />
        
        <div className="relative max-w-7xl mx-auto px-6 py-12">
          {/* Header */}
          <header className="flex items-center justify-between mb-16">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">MediSync</h1>
                <p className="text-xs text-slate-500">Integrated Healthcare</p>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-800 mb-6">
              Your Health,
              <span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent"> Synchronized</span>
            </h2>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
              A complete digital healthcare ecosystem connecting patients, doctors, and hospitals seamlessly.
            </p>
          </div>

          {/* Portal Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {["patient", "doctor", "staff", "insurance"].map((role) => (
              <div
                key={role}
                data-testid={`${role}-portal-card`}
                onClick={() => handleCardClick(role)}
                className={`home-card ${role} animate-fade-in`}
                style={{ animationDelay: `${["patient", "doctor", "staff", "insurance"].indexOf(role) * 0.1}s` }}
              >
                <div className={`${getRoleColor(role)} mb-4`}>
                  {getRoleIcon(role)}
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2 capitalize">
                  {role === "staff" ? "Hospital Staff" : role}
                </h3>
                <p className="text-sm text-slate-600">
                  {role === "patient" && "Book appointments, view records, SOS"}
                  {role === "doctor" && "Manage queue, diagnose patients"}
                  {role === "staff" && "Hospital management, triage control"}
                  {role === "insurance" && "Coming soon..."}
                </p>
                {role !== "insurance" && (
                  <div className="mt-4 text-sm font-medium text-slate-500">
                    Click to enter →
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Features */}
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { icon: <AlertCircle className="w-6 h-6" />, title: "AI Triage", desc: "Smart severity assessment" },
              { icon: <Stethoscope className="w-6 h-6" />, title: "Doctor Match", desc: "AI-powered recommendations" },
              { icon: <Heart className="w-6 h-6" />, title: "Emergency SOS", desc: "One-tap emergency alerts" }
            ].map((feature, idx) => (
              <div key={idx} className="text-center p-6">
                <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center mx-auto mb-4">
                  {feature.icon}
                </div>
                <h4 className="font-semibold text-slate-800 mb-1">{feature.title}</h4>
                <p className="text-sm text-slate-500">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Auth Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className={getRoleColor(selectedRole)}>{getRoleIcon(selectedRole)}</span>
              <span className="capitalize">{selectedRole === "staff" ? "Hospital Staff" : selectedRole} Portal</span>
            </DialogTitle>
            <DialogDescription>
              {selectedRole === "patient" 
                ? "Login, sign up, or continue as guest"
                : "Login to access your dashboard"
              }
            </DialogDescription>
          </DialogHeader>

          {selectedRole === "patient" ? (
            <Tabs defaultValue="login" className="mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="login" data-testid="login-tab">Login</TabsTrigger>
                <TabsTrigger value="signup" data-testid="signup-tab">Sign Up</TabsTrigger>
                <TabsTrigger value="guest" data-testid="guest-tab">Guest</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4 mt-4">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="login-email"
                        data-testid="login-email-input"
                        type="email"
                        placeholder="patient@example.com"
                        className="pl-10"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="login-password"
                        data-testid="login-password-input"
                        type="password"
                        placeholder="••••••••"
                        className="pl-10"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <Button type="submit" data-testid="login-submit-btn" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
                    {loading ? "Logging in..." : "Login"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup" className="space-y-4 mt-4">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input
                        data-testid="signup-name-input"
                        placeholder="John Doe"
                        value={signupData.name}
                        onChange={(e) => setSignupData({ ...signupData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Blood Group</Label>
                      <Input
                        data-testid="signup-blood-input"
                        placeholder="A+"
                        value={signupData.blood_group}
                        onChange={(e) => setSignupData({ ...signupData, blood_group: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      data-testid="signup-email-input"
                      type="email"
                      placeholder="you@example.com"
                      value={signupData.email}
                      onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input
                      data-testid="signup-phone-input"
                      placeholder="+1 555 0123"
                      value={signupData.phone}
                      onChange={(e) => setSignupData({ ...signupData, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input
                      data-testid="signup-password-input"
                      type="password"
                      placeholder="Min 6 characters"
                      value={signupData.password}
                      onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                      required
                    />
                  </div>
                  <Button type="submit" data-testid="signup-submit-btn" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading}>
                    {loading ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="guest" className="space-y-4 mt-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                  Guest mode is for emergency situations. Some features may be limited.
                </div>
                <form onSubmit={handleGuestLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Your Name</Label>
                    <Input
                      data-testid="guest-name-input"
                      placeholder="Your name"
                      value={guestData.name}
                      onChange={(e) => setGuestData({ ...guestData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Blood Group</Label>
                      <Input
                        data-testid="guest-blood-input"
                        placeholder="A+"
                        value={guestData.blood_group}
                        onChange={(e) => setGuestData({ ...guestData, blood_group: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone (for SOS)</Label>
                      <Input
                        data-testid="guest-phone-input"
                        placeholder="+1 555 0123"
                        value={guestData.phone}
                        onChange={(e) => setGuestData({ ...guestData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <Button type="submit" data-testid="guest-submit-btn" className="w-full bg-amber-600 hover:bg-amber-700" disabled={loading}>
                    {loading ? "Entering..." : "Continue as Guest"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="staff-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="staff-email"
                    data-testid="staff-email-input"
                    type="email"
                    placeholder={selectedRole === "doctor" ? "doctor0_0@medisync.com" : "staff0@medisync.com"}
                    className="pl-10"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="staff-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="staff-password"
                    data-testid="staff-password-input"
                    type="password"
                    placeholder="••••••••"
                    className="pl-10"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="text-xs text-slate-500">
                Demo credentials: {selectedRole === "doctor" ? "doctor0_0@medisync.com / doctor123" : "staff0@medisync.com / staff123"}
              </div>
              <Button 
                type="submit" 
                data-testid="staff-login-btn" 
                className={`w-full ${selectedRole === "doctor" ? "bg-blue-600 hover:bg-blue-700" : "bg-purple-600 hover:bg-purple-700"}`}
                disabled={loading}
              >
                {loading ? "Logging in..." : "Login"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HomePage;
