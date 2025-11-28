import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import axios from "axios";
import { MapContainer, TileLayer, Marker, useMap, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ArrowLeft, Phone, AlertTriangle, Heart, MapPin, Loader2, CheckCircle
} from "lucide-react";

// User location icon
const userIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="#ef4444" stroke="white" stroke-width="2">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="4" fill="white"/>
    </svg>
  `),
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

const RecenterMap = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, 15);
    }
  }, [position, map]);
  return null;
};

const SOSPage = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sosTriggered, setSosTriggered] = useState(false);
  const [message, setMessage] = useState("");
  const [locatingUser, setLocatingUser] = useState(true);

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = () => {
    setLocatingUser(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setLocatingUser(false);
        },
        (error) => {
          toast.error("Please enable location services for SOS");
          setLocatingUser(false);
          // Default to NYC for demo
          setLocation({ lat: 40.7128, lng: -74.0060 });
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const handleSOS = async () => {
    if (!location) {
      toast.error("Cannot determine your location. Please enable GPS.");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/sos`, {
        latitude: location.lat,
        longitude: location.lng,
        message: message || "Emergency! Need immediate assistance."
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setSosTriggered(true);
      toast.success("SOS Alert sent to nearby hospitals!");
      
      // Mock SMS notification
      if (user?.emergency_contacts?.length > 0) {
        toast.info(`SMS sent to ${user.emergency_contacts.length} emergency contact(s)`);
      }
    } catch (err) {
      toast.error("Failed to send SOS. Please try again or call emergency services.");
    } finally {
      setLoading(false);
    }
  };

  const handleCallAmbulance = () => {
    // In a real app, this would use tel: protocol
    toast.info("Dialing emergency services... (Demo mode)");
    // window.location.href = "tel:911";
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-[1000]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate("/patient")}
              className="text-white hover:bg-slate-700"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Safety
            </Button>
          </div>
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
            <span className="font-semibold">Emergency Mode</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {sosTriggered ? (
          <div className="animate-fade-in text-center">
            <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">Help is on the way!</h2>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              Your SOS alert has been sent to nearby hospitals and your emergency contacts.
              Stay calm and wait for assistance.
            </p>
            
            <Card className="bg-slate-800 border-slate-700 mb-6">
              <CardContent className="p-6">
                <h3 className="text-white font-semibold mb-4">Your Location</h3>
                <div className="h-[200px] rounded-xl overflow-hidden">
                  {location && (
                    <MapContainer
                      center={[location.lat, location.lng]}
                      zoom={15}
                      style={{ height: "100%", width: "100%" }}
                    >
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker position={[location.lat, location.lng]} icon={userIcon} />
                      <Circle
                        center={[location.lat, location.lng]}
                        radius={500}
                        pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.1 }}
                      />
                    </MapContainer>
                  )}
                </div>
                <p className="text-slate-400 text-sm mt-2">
                  {location?.lat.toFixed(4)}, {location?.lng.toFixed(4)}
                </p>
              </CardContent>
            </Card>

            <div className="flex gap-4 justify-center">
              <Button
                size="lg"
                className="bg-green-600 hover:bg-green-700"
                onClick={handleCallAmbulance}
              >
                <Phone className="w-5 h-5 mr-2" />
                Call Ambulance
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-slate-600 text-white hover:bg-slate-700"
                onClick={() => navigate("/patient")}
              >
                Return to Dashboard
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Map Section */}
            <Card className="bg-slate-800 border-slate-700 mb-6">
              <CardContent className="p-0">
                <div className="h-[300px] rounded-t-xl overflow-hidden relative">
                  {locatingUser ? (
                    <div className="absolute inset-0 bg-slate-700 flex items-center justify-center">
                      <div className="text-center">
                        <Loader2 className="w-8 h-8 text-red-500 animate-spin mx-auto mb-2" />
                        <p className="text-slate-400">Locating you...</p>
                      </div>
                    </div>
                  ) : location ? (
                    <MapContainer
                      center={[location.lat, location.lng]}
                      zoom={15}
                      style={{ height: "100%", width: "100%" }}
                    >
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <RecenterMap position={[location.lat, location.lng]} />
                      <Marker position={[location.lat, location.lng]} icon={userIcon} />
                      <Circle
                        center={[location.lat, location.lng]}
                        radius={500}
                        pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.1 }}
                      />
                    </MapContainer>
                  ) : (
                    <div className="absolute inset-0 bg-slate-700 flex items-center justify-center">
                      <p className="text-slate-400">Unable to get location</p>
                    </div>
                  )}
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-400">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">
                      {location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : "Location unavailable"}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={getLocation}
                    className="text-slate-400 hover:text-white"
                  >
                    Refresh Location
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Emergency Actions */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <button
                onClick={handleCallAmbulance}
                className="p-8 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 transition-all hover:scale-[1.02] shadow-lg shadow-green-500/20"
                data-testid="call-ambulance-btn"
              >
                <Phone className="w-12 h-12 text-white mx-auto mb-4" />
                <span className="text-xl font-bold text-white block">CALL AMBULANCE</span>
                <span className="text-green-200 text-sm">Dial emergency services</span>
              </button>

              <button
                onClick={handleSOS}
                disabled={loading || !location}
                className="p-8 rounded-2xl bg-gradient-to-br from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 transition-all hover:scale-[1.02] shadow-lg shadow-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                data-testid="sos-button"
              >
                {loading ? (
                  <Loader2 className="w-12 h-12 text-white mx-auto mb-4 animate-spin" />
                ) : (
                  <AlertTriangle className="w-12 h-12 text-white mx-auto mb-4" />
                )}
                <span className="text-xl font-bold text-white block">SOS</span>
                <span className="text-red-200 text-sm">Alert hospitals & contacts</span>
              </button>
            </div>

            {/* Optional Message */}
            <Card className="bg-slate-800 border-slate-700 mb-6">
              <CardContent className="p-4">
                <label className="text-slate-400 text-sm block mb-2">Additional Details (Optional)</label>
                <Textarea
                  placeholder="Describe your emergency... (e.g., chest pain, accident, etc.)"
                  className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  data-testid="sos-message-input"
                />
              </CardContent>
            </Card>

            {/* Emergency Contacts */}
            {user?.emergency_contacts?.length > 0 && (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-4">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-500" />
                    Emergency Contacts
                  </h3>
                  <p className="text-slate-400 text-sm mb-3">
                    These contacts will receive SMS alerts when you trigger SOS
                  </p>
                  <div className="space-y-2">
                    {user.emergency_contacts.map((contact, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                        <span className="text-white">{contact.name}</span>
                        <span className="text-slate-400">{contact.phone}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {(!user?.emergency_contacts || user.emergency_contacts.length === 0) && (
              <Card className="bg-amber-900/30 border-amber-800">
                <CardContent className="p-4">
                  <p className="text-amber-400 text-sm">
                    <AlertTriangle className="w-4 h-4 inline mr-2" />
                    No emergency contacts set. Add contacts in your profile to receive SMS alerts during emergencies.
                  </p>
                  <Button
                    variant="link"
                    className="text-amber-400 p-0 h-auto mt-2"
                    onClick={() => navigate("/profile")}
                  >
                    Add Emergency Contacts →
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SOSPage;
