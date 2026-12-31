import { ClinicTenant, Doctor, PresetType } from "./types";

export const PRESETS: Record<
  PresetType,
  {
    label: string;
    departments: { name: string; slotMinutes: number; doctor: string; qualification: string; fee: number; room: string }[];
  }
> = {
  multispecialty: {
    label: "Multi-Specialty Hospital",
    departments: [
      { name: "General Medicine", slotMinutes: 15, doctor: "Dr. Rajesh Mehta", qualification: "MBBS, MD", fee: 600, room: "Rm 101" },
      { name: "Dental", slotMinutes: 30, doctor: "Dr. Sneha Rao", qualification: "BDS, MDS", fee: 500, room: "Rm 202" },
      { name: "Dermatology", slotMinutes: 15, doctor: "Dr. Kavita Kapoor", qualification: "MBBS, DVD", fee: 700, room: "Rm 105" },
      { name: "Cardiology", slotMinutes: 20, doctor: "Dr. Arjun Nair", qualification: "MD, DM", fee: 1200, room: "Rm 301" },
      { name: "Ophthalmology", slotMinutes: 15, doctor: "Dr. Meera Joshi", qualification: "MS", fee: 600, room: "Rm 204" },
      { name: "Orthopedics", slotMinutes: 20, doctor: "Dr. Vikram Shah", qualification: "MS (Ortho)", fee: 800, room: "Rm 108" },
    ],
  },
  dental: {
    label: "Dental Clinic",
    departments: [
      { name: "General Dentistry", slotMinutes: 30, doctor: "Dr. Ananya Verma", qualification: "BDS", fee: 400, room: "Chair 1" },
      { name: "Orthodontics & RCT", slotMinutes: 30, doctor: "Dr. Kabir Malhotra", qualification: "MDS", fee: 700, room: "Chair 2" },
    ],
  },
  dermatology: {
    label: "Skin & Hair Clinic",
    departments: [
      { name: "Dermatology", slotMinutes: 15, doctor: "Dr. Priya Kulkarni", qualification: "MBBS, MD", fee: 800, room: "Suite 1" },
      { name: "Hair & Aesthetics", slotMinutes: 30, doctor: "Dr. Rohan Iyer", qualification: "MD (Skin)", fee: 1000, room: "Suite 2" },
    ],
  },
  eye: {
    label: "Eye Hospital",
    departments: [
      { name: "Optometry & Eye Exam", slotMinutes: 15, doctor: "Dr. Neha Gupta", qualification: "MS", fee: 500, room: "Rm 102" },
      { name: "Cataract & Retina", slotMinutes: 20, doctor: "Dr. Sanjay Patel", qualification: "MS, FICO", fee: 900, room: "Rm 104" },
    ],
  },
};

export function buildDoctors(code: string, preset: PresetType): Doctor[] {
  return PRESETS[preset].departments.map((d, i) => ({
    id: `${code.toLowerCase()}-doc-${i + 1}`,
    name: d.doctor,
    department: d.name,
    qualification: d.qualification,
    fee: d.fee,
    room: d.room,
    slotMinutes: d.slotMinutes,
    avgConsultMinutes: 12,
    onLeave: false,
  }));
}

export const INITIAL_TENANTS: ClinicTenant[] = [
  {
    id: "tenant-amc",
    code: "AMC",
    name: "Aapka Multispecialty Hospital",
    city: "Hyderabad",
    state: "Telangana",
    phone: "+919876543210",
    adminEmail: "admin@aapkahospital.in",
    whatsappPhoneNumberId: "109876543210123",
    voiceDid: "+914012345678",
    presetType: "multispecialty",
    paymentMode: "pay_at_clinic",
    active: true,
    doctors: buildDoctors("AMC", "multispecialty"),
    patients: [
      { id: "pat-1", fullName: "Srinivas Rao", phone: "+919848011122", age: 48, gender: "male", preferredLanguage: "Telugu", visits: 3, lastVisit: "2026-12-31", reportsCount: 2 },
      { id: "pat-2", fullName: "Lakshmi Devi", phone: "+919848033344", age: 54, gender: "female", preferredLanguage: "Telugu", visits: 5, lastVisit: "2026-12-31", reportsCount: 4 },
      { id: "pat-3", fullName: "Rahul Verma", phone: "+919848055566", age: 31, gender: "male", preferredLanguage: "Hinglish", visits: 1, lastVisit: "2026-12-31", reportsCount: 0 },
      { id: "pat-4", fullName: "Venkat P.", phone: "+919848077788", age: 39, gender: "male", preferredLanguage: "English", visits: 2, lastVisit: "2026-12-24", reportsCount: 1 },
    ],
    appointments: [
      {
        id: "appt-1",
        bookingCode: "AMC-261231-A8F211",
        tokenNumber: 1,
        patientName: "Srinivas Rao",
        phone: "+919848011122",
        doctorId: "amc-doc-1",
        doctorName: "Dr. Rajesh Mehta",
        department: "General Medicine",
        timeLabel: "10:00 AM",
        source: "ai_voice_call",
        status: "in_consultation",
        fee: 600,
      },
      {
        id: "appt-2",
        bookingCode: "AMC-261231-B4C190",
        tokenNumber: 2,
        patientName: "Lakshmi Devi",
        phone: "+919848033344",
        doctorId: "amc-doc-1",
        doctorName: "Dr. Rajesh Mehta",
        department: "General Medicine",
        timeLabel: "10:15 AM",
        source: "ai_voice_call",
        status: "checked_in",
        fee: 600,
      },
      {
        id: "appt-3",
        bookingCode: "AMC-261231-D9E722",
        tokenNumber: 3,
        patientName: "Rahul Verma",
        phone: "+919848055566",
        doctorId: "amc-doc-1",
        doctorName: "Dr. Rajesh Mehta",
        department: "General Medicine",
        timeLabel: "10:30 AM",
        source: "whatsapp",
        status: "confirmed",
        fee: 600,
      },
    ],
    lowRatingAlerts: [
      {
        id: "alert-1",
        patient: "Venkat P.",
        doctor: "Dr. Rajesh Mehta",
        rating: 2,
        note: "Waited 30 minutes past estimated token time.",
      },
    ],
  },
];
