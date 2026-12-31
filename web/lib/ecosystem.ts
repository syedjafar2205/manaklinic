export type ShiftName = "morning" | "evening";
export type VisitStatus = "confirmed" | "checked_in" | "in_consultation" | "completed" | "no_show" | "cancelled";

export interface DoctorShift {
  shift: ShiftName;
  label: string;
  hours: string;
  maxTokens: number;
}

export interface HospitalDoctor {
  id: string;
  name: string;
  department: string;
  room: string;
  avgConsultMinutes: number;
  shifts: DoctorShift[];
}

export interface HospitalAppointment {
  bookingCode: string;
  tokenNumber: number;
  shift: ShiftName;
  patientName: string;
  phone: string;
  doctorId: string;
  status: VisitStatus;
  source: "ai_voice_call" | "whatsapp" | "walk_in";
  isEmergency?: boolean;
  triageNote?: string;
  clinicalNote?: string;
  followUpDate?: string;
  reportSent?: boolean;
}

export interface HospitalInstance {
  slug: string;
  name: string;
  city: string;
  state: string;
  online: boolean;
  whatsappHealthy: boolean;
  voiceTeluguHindiHealthy: boolean;
  shiftSchedulerHealthy: boolean;
  lastHeartbeat: string;
  uptimePct: string;
  doctors: HospitalDoctor[];
  appointments: HospitalAppointment[];
}

export interface CompanyHealthRecord {
  slug: string;
  name: string;
  city: string;
  state: string;
  online: boolean;
  whatsappHealthy: boolean;
  voiceTeluguHindiHealthy: boolean;
  shiftSchedulerHealthy: boolean;
  activeDoctors: number;
  activeShifts: number;
  lastHeartbeat: string;
  uptimePct: string;
}

export const HOSPITALS_SEED: HospitalInstance[] = [
  {
    slug: "sri-sai-hospital",
    name: "Sri Sai Multi-Specialty Hospital",
    city: "Hyderabad",
    state: "Telangana",
    online: true,
    whatsappHealthy: true,
    voiceTeluguHindiHealthy: true,
    shiftSchedulerHealthy: true,
    lastHeartbeat: "12s ago",
    uptimePct: "99.94%",
    doctors: [
      {
        id: "dr-mehta",
        name: "Dr. Rajesh Mehta",
        department: "General Medicine",
        room: "Room 101",
        avgConsultMinutes: 12,
        shifts: [
          { shift: "morning", label: "Morning Shift", hours: "10:00 AM – 2:00 PM", maxTokens: 20 },
          { shift: "evening", label: "Evening Shift", hours: "5:00 PM – 10:00 PM", maxTokens: 25 },
        ],
      },
      {
        id: "dr-rao",
        name: "Dr. Sneha Rao",
        department: "Pediatrics",
        room: "Room 204",
        avgConsultMinutes: 10,
        shifts: [
          { shift: "morning", label: "Morning Shift", hours: "10:00 AM – 2:00 PM", maxTokens: 25 },
          { shift: "evening", label: "Evening Shift", hours: "5:00 PM – 10:00 PM", maxTokens: 20 },
        ],
      },
    ],
    appointments: [
      { bookingCode: "SSH-101", tokenNumber: 1, shift: "morning", patientName: "Srinivas Rao", phone: "+919848011122", doctorId: "dr-mehta", status: "completed", source: "ai_voice_call", clinicalNote: "Viral fever — paracetamol 3 days", followUpDate: "2027-01-07", reportSent: true },
      { bookingCode: "SSH-102", tokenNumber: 2, shift: "morning", patientName: "Lakshmi Devi", phone: "+919848033344", doctorId: "dr-mehta", status: "in_consultation", source: "ai_voice_call", triageNote: "BP follow-up" },
      { bookingCode: "SSH-103", tokenNumber: 3, shift: "morning", patientName: "Ramesh Kumar", phone: "+919848055566", doctorId: "dr-mehta", status: "checked_in", source: "whatsapp" },
      { bookingCode: "SSH-104", tokenNumber: 4, shift: "morning", patientName: "Anitha Reddy", phone: "+919848077788", doctorId: "dr-mehta", status: "confirmed", source: "ai_voice_call", isEmergency: true, triageNote: "High fever 103F" },
      { bookingCode: "SSH-201", tokenNumber: 1, shift: "evening", patientName: "Prakash N.", phone: "+919848099900", doctorId: "dr-mehta", status: "confirmed", source: "whatsapp" },
    ],
  },
  {
    slug: "citycare-clinic",
    name: "CityCare Family Clinic",
    city: "Warangal",
    state: "Telangana",
    online: true,
    whatsappHealthy: true,
    voiceTeluguHindiHealthy: true,
    shiftSchedulerHealthy: true,
    lastHeartbeat: "28s ago",
    uptimePct: "99.89%",
    doctors: [
      {
        id: "dr-verma",
        name: "Dr. Kavita Verma",
        department: "General Medicine",
        room: "Cabin 1",
        avgConsultMinutes: 10,
        shifts: [
          { shift: "morning", label: "Morning Shift", hours: "10:00 AM – 2:00 PM", maxTokens: 20 },
          { shift: "evening", label: "Evening Shift", hours: "5:00 PM – 10:00 PM", maxTokens: 25 },
        ],
      },
    ],
    appointments: [
      { bookingCode: "CCC-101", tokenNumber: 1, shift: "morning", patientName: "Venkat P.", phone: "+919866011122", doctorId: "dr-verma", status: "checked_in", source: "ai_voice_call" },
    ],
  },
];

// STRICTLY ZERO-PII selector for the ClinicOS Company (CEO) Dashboard
export function getCompanyHealthView(hospitals: HospitalInstance[]): CompanyHealthRecord[] {
  return hospitals.map((h) => ({
    slug: h.slug,
    name: h.name,
    city: h.city,
    state: h.state,
    online: h.online,
    whatsappHealthy: h.whatsappHealthy,
    voiceTeluguHindiHealthy: h.voiceTeluguHindiHealthy,
    shiftSchedulerHealthy: h.shiftSchedulerHealthy,
    activeDoctors: h.doctors.length,
    activeShifts: h.doctors.reduce((sum, d) => sum + d.shifts.length, 0),
    lastHeartbeat: h.lastHeartbeat,
    uptimePct: h.uptimePct,
  }));
}
