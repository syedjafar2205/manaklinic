export type AppointmentStatus =
  | "confirmed"
  | "checked_in"
  | "in_consultation"
  | "completed"
  | "no_show"
  | "cancelled";

export type PresetType = "multispecialty" | "dental" | "dermatology" | "eye";
export type StaffRole = "admin" | "receptionist" | "doctor";

export interface PatientRecord {
  id: string;
  fullName: string;
  phone: string;
  age?: number;
  gender?: "male" | "female" | "other";
  preferredLanguage: "Telugu" | "English" | "Hinglish";
  visits: number;
  lastVisit: string;
  reportsCount: number;
}

export interface Doctor {
  id: string;
  name: string;
  department: string;
  qualification: string;
  fee: number;
  room: string;
  slotMinutes: number;
  avgConsultMinutes: number;
  onLeave: boolean;
}

export interface Appointment {
  id: string;
  bookingCode: string;
  tokenNumber: number;
  patientName: string;
  phone: string;
  doctorId: string;
  doctorName: string;
  department: string;
  timeLabel: string;
  source: "whatsapp" | "ai_voice_call" | "walk_in";
  status: AppointmentStatus;
  fee: number;
  reportSent?: boolean;
}

export interface ClinicTenant {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  phone: string;
  adminEmail: string;
  whatsappPhoneNumberId: string;
  voiceDid: string;
  presetType: PresetType;
  paymentMode: "pay_at_clinic" | "advance_deposit" | "hybrid";
  active: boolean;
  doctors: Doctor[];
  patients: PatientRecord[];
  appointments: Appointment[];
  lowRatingAlerts: { id: string; patient: string; doctor: string; rating: number; note: string }[];
}
