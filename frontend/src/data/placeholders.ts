// PLACEHOLDER DATA — Phase 1 only.
// Everything in this file is sample content for the dashboard layouts. It is NOT read
// from the database and will be replaced by real API data in later phases.

export const PLACEHOLDER_LOCATIONS = ["Kalyan East", "Kalyan West", "Dombivli", "Thane", "Ulhasnagar", "Ambernath"];

export const PLACEHOLDER_SERVICE_NAMES = ["Maid Services", "Cleaning", "Plumbing", "Electrical", "Carpentry", "Painting"];

export const PLACEHOLDER_CUSTOMER = { firstName: "Raj", fullName: "Raj Patil", location: "Kalyan East" };

export const PLACEHOLDER_WORKER = { firstName: "Suresh", fullName: "Suresh Jadhav", skill: "Plumber", area: "Kalyan East" };

export const PLACEHOLDER_WORKER_STATS = [
  { key: "new-requests", label: "New Requests", value: "3", icon: "requests", tone: "blue" },
  { key: "active-bookings", label: "Active Bookings", value: "5", icon: "bookings", tone: "indigo" },
  { key: "total-earnings", label: "Total Earnings", value: "₹3,200", icon: "earnings", tone: "green" },
] as const;

export interface PlaceholderJobRequest {
  id: string;
  title: string;
  location: string;
  distanceKm: number;
  when: string;
  offeredPrice: string;
  channel: "App" | "IVR";
}

export const PLACEHOLDER_JOB_REQUESTS: PlaceholderJobRequest[] = [
  { id: "JR-1041", title: "Home Plumbing Service", location: "Kalyan East", distanceKm: 2.4, when: "25 Jan, 10:00 AM", offeredPrice: "₹600", channel: "App" },
  { id: "JR-1042", title: "Kitchen Tap Replacement", location: "Kalyan West", distanceKm: 3.1, when: "25 Jan, 2:30 PM", offeredPrice: "₹350", channel: "IVR" },
  { id: "JR-1043", title: "Bathroom Pipe Leakage", location: "Dombivli East", distanceKm: 4.8, when: "26 Jan, 9:00 AM", offeredPrice: "₹750", channel: "App" },
];

export const PLACEHOLDER_PLATFORM_STATS = [
  { value: "10,000+", label: "Workers" },
  { value: "5,000+", label: "Customers" },
  { value: "20+", label: "Service Categories" },
];

export const PLACEHOLDER_LANGUAGES = ["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil"];

export const PLACEHOLDER_EXPERIENCE = ["Less than 1 Year", "1 Year", "2 Years", "3 Years", "5 Years", "10+ Years"];
