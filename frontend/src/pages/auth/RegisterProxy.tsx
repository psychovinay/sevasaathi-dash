import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { homeFor, useStartSession } from "@/hooks/useAuth";
import { apiPost } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, ShieldCheck, MapPin, ArrowLeft, Loader2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { getBrowserLocation } from "@/lib/location";

export default function RegisterProxy() {
  const navigate = useNavigate();
  const startSession = useStartSession();
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    relationship: "Family Member / Community Representative",
    organization: "",
    area: "Kalyan West",
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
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
        toast.success("GPS Location acquired successfully!");
      } else {
        toast.info("Browser location not available; will use area name.");
      }
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiPost<{ success: boolean; data: any }>("/auth/register/proxy", form);
      if (res.data) {
        startSession(res.data);
        toast.success("Proxy account created! Welcome to the Proxy Representative portal.");
        navigate("/proxy");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to register proxy account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-lg shadow-lg border-slate-200">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 mb-2 text-blue-600 font-semibold text-sm">
            <Link to="/register" className="inline-flex items-center gap-1 hover:underline">
              <ArrowLeft className="h-4 w-4" /> Back to roles
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex p-2 rounded-xl bg-purple-50 text-purple-700">
              <Users className="h-6 w-6" />
            </span>
            <div>
              <CardTitle className="text-2xl font-bold text-slate-900">Register as a Proxy</CardTitle>
              <CardDescription>
                Represent trusted workers who do not have smartphones.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Your Full Name</Label>
              <Input
                id="name"
                required
                placeholder="e.g. Rajesh Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                data-testid="proxy-name-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="rajesh@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  data-testid="proxy-email-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Your Mobile Phone</Label>
                <Input
                  id="phone"
                  required
                  placeholder="+919876543210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  data-testid="proxy-phone-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password (min 8 characters)</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  className="pr-10"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  data-testid="proxy-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  data-testid="proxy-password-toggle"
                  className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="relationship">Relationship to Worker</Label>
                <Input
                  id="relationship"
                  required
                  placeholder="Family Member / Community Leader"
                  value={form.relationship}
                  onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                  data-testid="proxy-relationship-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="org">Organization (Optional)</Label>
                <Input
                  id="org"
                  placeholder="NGO, Self-Help Group, etc."
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  data-testid="proxy-org-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="area">Base Area / Locality</Label>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  <MapPin className="h-3 w-3" />
                  {locating ? "Locating..." : form.latitude ? "GPS Set ✓" : "Use GPS"}
                </button>
              </div>
              <Input
                id="area"
                required
                placeholder="e.g. Kalyan West, Dombivli East, Thane West"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                data-testid="proxy-area-input"
              />
            </div>

            <div className="rounded-lg bg-blue-50/70 border border-blue-100 p-3 text-xs text-blue-800 space-y-1">
              <p className="font-semibold flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Trusted Proxy Representation Policy:
              </p>
              <p>
                As a proxy, you manage jobs and digital communications on behalf of skilled workers who lack smartphones.
                All bookings remain attributed to the actual worker. Consent must be recorded and verified by SevaSaathi administrators.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-3">
            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              disabled={loading}
              data-testid="proxy-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Proxy Account"
              )}
            </Button>
            <p className="text-center text-xs text-slate-500">
              Already have an account?{" "}
              <Link to="/login" className="text-blue-600 hover:underline">
                Sign In
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
