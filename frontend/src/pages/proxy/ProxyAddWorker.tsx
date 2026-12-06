import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiPost } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { UserPlus, ShieldCheck, MapPin, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/layout/DashboardLayout";
import UserChip from "@/components/layout/UserChip";
import { getBrowserLocation } from "@/lib/location";

const SERVICES = [
  { slug: "plumbing", name: "Plumbing" },
  { slug: "electrical", name: "Electrical" },
  { slug: "maid-services", name: "Maid Services" },
  { slug: "cleaning", name: "Cleaning" },
  { slug: "carpentry", name: "Carpentry" },
  { slug: "painting", name: "Painting" },
];

const LANGUAGES = ["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"];

export default function ProxyAddWorker() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  const [form, setForm] = useState({
    workerName: "",
    workerPhone: "",
    serviceCategory: "plumbing",
    skills: "pipe fitting, leak repairs",
    experienceYears: 4,
    preferredLanguage: "Marathi",
    area: "Kalyan West",
    city: "Kalyan",
    pincode: "421301",
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    consentGiven: true,
    consentMethod: "verbal_confirmed" as "verbal_confirmed" | "written_form" | "phone_verified",
    notes: "Worker authorized proxy in person.",
  });

  const handleGetLocation = async () => {
    setLocating(true);
    try {
      const coords = await getBrowserLocation();
      if (coords) {
        setForm((prev) => ({
          ...prev,
          latitude: coords.latitude,
          longitude: coords.longitude,
        }));
        toast.success("GPS Coordinates retrieved!");
      } else {
        toast.info("Browser location unavailable, using locality name geocoding.");
      }
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.consentGiven) {
      toast.error("You must confirm the worker's informed consent before proceeding");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(form.experienceYears),
      };
      await apiPost("/proxy/workers/request", payload);
      toast.success("Worker representation request submitted! Awaiting administrator approval.");
      navigate("/proxy/workers");
    } catch (err: any) {
      toast.error(err.message || "Failed to submit representation request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role="proxy" topbarRight={<UserChip showBell />}>
      <div className="max-w-2xl mx-auto space-y-6" data-testid="proxy-add-worker-page">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 text-slate-600 hover:text-slate-900 -ml-2"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <UserPlus className="h-5 w-5" />
              </span>
              <div>
                <CardTitle className="text-xl font-bold text-slate-900">Add Represented Worker</CardTitle>
                <CardDescription>
                  Onboard a skilled local worker who does not own a smartphone.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="wname">Worker's Full Name</Label>
                  <Input
                    id="wname"
                    required
                    placeholder="e.g. Tukaram Shinde"
                    value={form.workerName}
                    onChange={(e) => setForm({ ...form, workerName: e.target.value })}
                    data-testid="worker-fullname-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wphone">Worker's Mobile Number</Label>
                  <Input
                    id="wphone"
                    required
                    placeholder="+919876543210"
                    value={form.workerPhone}
                    onChange={(e) => setForm({ ...form, workerPhone: e.target.value })}
                    data-testid="worker-phone-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Primary Service Category</Label>
                  <Select
                    value={form.serviceCategory}
                    onValueChange={(val) => setForm({ ...form, serviceCategory: val })}
                  >
                    <SelectTrigger data-testid="service-category-select">
                      <SelectValue placeholder="Select service" />
                    </SelectTrigger>
                    <SelectContent>
                      {SERVICES.map((s) => (
                        <SelectItem key={s.slug} value={s.slug}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="exp">Experience (Years)</Label>
                  <Input
                    id="exp"
                    type="number"
                    min="0"
                    max="50"
                    required
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
                    data-testid="worker-experience-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="skills">Specific Skills (comma separated)</Label>
                <Input
                  id="skills"
                  placeholder="e.g. wall repair, leak fixes, tile fitting"
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  data-testid="worker-skills-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Preferred Language</Label>
                  <Select
                    value={form.preferredLanguage}
                    onValueChange={(val) => setForm({ ...form, preferredLanguage: val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Language" />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map((l) => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="area">Location / Area</Label>
                    <button
                      type="button"
                      onClick={handleGetLocation}
                      disabled={locating}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                    >
                      <MapPin className="h-3 w-3" />
                      {locating ? "Locating..." : form.latitude ? "GPS Set ✓" : "Fetch GPS"}
                    </button>
                  </div>
                  <Input
                    id="area"
                    required
                    placeholder="e.g. Kalyan East, Thane West"
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    data-testid="worker-area-input"
                  />
                </div>
              </div>

              {/* Consent & Verification Section */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
                <div className="flex items-center gap-2 text-blue-900 font-semibold text-sm">
                  <ShieldCheck className="h-4 w-4 text-blue-600" /> Worker Representation & Consent
                </div>
                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="consent"
                    checked={form.consentGiven}
                    onCheckedChange={(checked) => setForm({ ...form, consentGiven: !!checked })}
                    data-testid="consent-checkbox"
                  />
                  <Label htmlFor="consent" className="text-xs text-slate-700 leading-normal font-normal cursor-pointer">
                    I confirm that the worker has explicitly authorized me to create and manage their SevaSaathi profile, receive job requests, and record their decisions on their behalf.
                  </Label>
                </div>

                <div className="space-y-1.5 pt-1">
                  <Label className="text-xs text-slate-700 font-medium">Consent Method</Label>
                  <Select
                    value={form.consentMethod}
                    onValueChange={(val: any) => setForm({ ...form, consentMethod: val })}
                  >
                    <SelectTrigger className="text-xs h-9 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="verbal_confirmed">Verbal Confirmation in Person</SelectItem>
                      <SelectItem value="written_form">Signed Representation Form</SelectItem>
                      <SelectItem value="phone_verified">Phone Call Verification</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-slate-700 font-medium">Notes for Administrator</Label>
                  <Textarea
                    placeholder="Provide any details about how you know the worker..."
                    className="text-xs h-18 bg-white"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  disabled={loading}
                  data-testid="submit-representation-request-button"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting Request...
                    </>
                  ) : (
                    "Submit Representation Request"
                  )}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
}
