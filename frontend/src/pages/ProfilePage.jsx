import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import axios from "axios";
import {
  ArrowLeft, User, Heart, MapPin, Phone, Droplets, AlertCircle, Plus, X, Save
} from "lucide-react";

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, token, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: user?.name || "",
    blood_group: user?.blood_group || "",
    address: user?.address || "",
    phone: user?.phone || "",
    allergies: user?.allergies || []
  });

  const [emergencyContacts, setEmergencyContacts] = useState(
    user?.emergency_contacts || []
  );

  const [newAllergy, setNewAllergy] = useState("");
  const [newContact, setNewContact] = useState({ name: "", phone: "", relation: "" });

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      await axios.put(`${API}/patient/profile`, {
        ...formData,
        emergency_contacts: emergencyContacts
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      updateUser({ ...formData, emergency_contacts: emergencyContacts });
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const addAllergy = () => {
    if (newAllergy.trim() && !formData.allergies.includes(newAllergy.trim())) {
      setFormData({
        ...formData,
        allergies: [...formData.allergies, newAllergy.trim()]
      });
      setNewAllergy("");
    }
  };

  const removeAllergy = (allergy) => {
    setFormData({
      ...formData,
      allergies: formData.allergies.filter(a => a !== allergy)
    });
  };

  const addEmergencyContact = () => {
    if (newContact.name && newContact.phone) {
      setEmergencyContacts([...emergencyContacts, { ...newContact }]);
      setNewContact({ name: "", phone: "", relation: "" });
    }
  };

  const removeEmergencyContact = (index) => {
    setEmergencyContacts(emergencyContacts.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/${user?.role || 'patient'}`)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-xl font-bold text-slate-800">Profile Settings</h1>
          </div>
          <Button
            onClick={handleSaveProfile}
            className="bg-teal-600 hover:bg-teal-700"
            disabled={loading}
            data-testid="save-profile-btn"
          >
            <Save className="w-4 h-4 mr-2" />
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="profile">Profile Info</TabsTrigger>
            <TabsTrigger value="emergency">Emergency Contacts</TabsTrigger>
            <TabsTrigger value="medical">Medical Info</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-teal-600" />
                  Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      data-testid="profile-name-input"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Your full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      data-testid="profile-phone-input"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 555 0123"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    data-testid="profile-address-input"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Your address"
                  />
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-sm text-slate-600">
                    <span className="font-medium">Email:</span> {user?.email}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emergency">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500" />
                  Emergency Contacts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-500 mb-6">
                  These contacts will be notified during SOS emergencies via SMS.
                </p>

                {/* Existing Contacts */}
                <div className="space-y-3 mb-6">
                  {emergencyContacts.map((contact, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div>
                        <p className="font-medium text-slate-800">{contact.name}</p>
                        <p className="text-sm text-slate-500">{contact.phone}</p>
                        {contact.relation && (
                          <p className="text-xs text-slate-400">{contact.relation}</p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeEmergencyContact(index)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}

                  {emergencyContacts.length === 0 && (
                    <div className="text-center py-8 text-slate-500">
                      <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                      No emergency contacts added yet
                    </div>
                  )}
                </div>

                <Separator className="my-6" />

                {/* Add New Contact */}
                <div className="space-y-4">
                  <h4 className="font-medium text-slate-700">Add New Contact</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <Input
                      placeholder="Name"
                      value={newContact.name}
                      onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                      data-testid="emergency-contact-name"
                    />
                    <Input
                      placeholder="Phone"
                      value={newContact.phone}
                      onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                      data-testid="emergency-contact-phone"
                    />
                    <Input
                      placeholder="Relation (optional)"
                      value={newContact.relation}
                      onChange={(e) => setNewContact({ ...newContact, relation: e.target.value })}
                      data-testid="emergency-contact-relation"
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={addEmergencyContact}
                    disabled={!newContact.name || !newContact.phone}
                    data-testid="add-emergency-contact-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Contact
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="medical">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-red-500" />
                  Medical Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="blood_group">Blood Group</Label>
                  <Input
                    id="blood_group"
                    data-testid="blood-group-input"
                    value={formData.blood_group}
                    onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                    placeholder="e.g., A+, B-, O+, AB+"
                    className="max-w-xs"
                  />
                </div>

                <Separator />

                <div>
                  <Label className="mb-3 block">Allergies</Label>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {formData.allergies.map((allergy, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm"
                      >
                        {allergy}
                        <button
                          onClick={() => removeAllergy(allergy)}
                          className="hover:bg-red-200 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {formData.allergies.length === 0 && (
                      <span className="text-sm text-slate-400">No allergies recorded</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add allergy (e.g., Penicillin)"
                      value={newAllergy}
                      onChange={(e) => setNewAllergy(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addAllergy()}
                      className="max-w-xs"
                      data-testid="allergy-input"
                    />
                    <Button variant="outline" onClick={addAllergy} data-testid="add-allergy-btn">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-amber-50 border border-amber-100">
                  <p className="text-sm text-amber-800">
                    <AlertCircle className="w-4 h-4 inline mr-2" />
                    This information is shared with medical staff during appointments and emergencies.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ProfilePage;
