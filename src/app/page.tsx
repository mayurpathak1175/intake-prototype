"use client";

import { useMemo, useState } from "react";

/** ---------- Option lists ---------- */
const WAIVER_TYPES = ["HCBS-SLS", "HCBS-DD", "HCBS-EBD", "Private Pay"];
const SERVICE_TYPES = [
  "Personal Care",
  "Homemaker",
  "Respite",
  "Skilled Nursing",
  "Behavioral Support",
];
const LANGUAGES = ["English", "Spanish", "Hindi", "Chinese", "Arabic", "Vietnamese", "Other"];
const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"];
const RESIDENCE_TYPES = ["Own home", "Family home", "Group home", "Host home", "Other"];
const SUPERVISION = ["Independent", "Intermittent", "24/7"];
const MOBILITY = ["Independent", "Assistance", "Wheelchair"];

/** ---------- Types ---------- */
type EmergencyContact = {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
};

type PARFileRef = {
  name: string;
  size: number;
  type: string;
  lastModified: number;
};

type FormData = {
  // Demographics
  firstName: string;
  lastName: string;
  dob: string; // YYYY-MM-DD
  gender: string;
  primaryLanguage: string;
  medicaidId: string;
  guardianship: "None" | "Full" | "Partial";
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;

  // Medical
  diagnoses: string;
  allergies: string;
  medications: string;
  primaryPhysician: string;
  mobility: string;

  // Behavioral
  supervisionLevel: string;
  knownTriggers: string;
  supportStrategies: string;

  // Emergency & Living
  contacts: EmergencyContact[];
  residenceType: string;
  roommates: string;
  pets: boolean;
  notes: string;

  // Services
  waiverType: string;
  serviceType: string;
  startDate: string;
  hoursPerWeek: string;

  // PAR attachment (prototype metadata only)
  parFile?: PARFileRef | null;
};

/** ---------- Extras for POC ---------- */
type ServiceAuthWeek = { service: string; units_per_week: number; unit_type: string };
type ServiceAuthMonth = { service: string; units_per_month: number; unit_type: string };
type ServiceAuth = ServiceAuthWeek | ServiceAuthMonth;

type Authorization = {
  par_number: string;
  effective_start: string; // YYYY-MM-DD
  effective_end: string; // YYYY-MM-DD
  authorized_services: ServiceAuth[];
};

type Goal = { goal: string; measure: string; target_date: string };
type ScheduleRow = { day: string; personal_care: string; homemaker: string };
type Tasks = {
  personal_care_tasks: string[];
  homemaker_tasks: string[];
  respite_tasks: string[];
  boundaries: string[];
};

type Extras = {
  authorization?: Authorization;
  goals?: Goal[];
  schedule?: ScheduleRow[];
  tasks?: Tasks;
};

const EMPTY: FormData = {
  firstName: "",
  lastName: "",
  dob: "",
  gender: "",
  primaryLanguage: "",
  medicaidId: "",
  guardianship: "None",
  address1: "",
  address2: "",
  city: "",
  state: "",
  zip: "",

  diagnoses: "",
  allergies: "",
  medications: "",
  primaryPhysician: "",
  mobility: "",

  supervisionLevel: "",
  knownTriggers: "",
  supportStrategies: "",

  contacts: [
    { name: "", relationship: "", phone: "", email: "" },
    { name: "", relationship: "", phone: "", email: "" },
  ],
  residenceType: "",
  roommates: "",
  pets: false,
  notes: "",

  waiverType: "",
  serviceType: "",
  startDate: "",
  hoursPerWeek: "",

  parFile: null,
};

const STEPS = [
  "Demographics",
  "Medical",
  "Behavioral",
  "Emergency & Living",
  "Services & Review",
] as const;

/** ---------- CO Class B MOCK (same content as the mock POC) ---------- */
const MOCK_EXTRAS: Extras = {
  authorization: {
    par_number: "PAR-CO-2025-000123",
    effective_start: "2025-09-22",
    effective_end: "2026-03-21",
    authorized_services: [
      { service: "Personal Care (ADLs)", units_per_week: 14, unit_type: "hours" },
      { service: "Homemaker (IADLs)", units_per_week: 4, unit_type: "hours" },
      { service: "Respite", units_per_month: 8, unit_type: "hours" },
    ],
  },
  goals: [
    {
      goal: "Maintain safe hygiene routine",
      measure: "Completes bathing with ≤ standby assist 3/3 visits weekly",
      target_date: "2025-12-31",
    },
    {
      goal: "Reduce fall risk in bathroom and bedroom",
      measure: "No falls; demonstrates safe use of cane and grab bars over 90 days",
      target_date: "2025-12-31",
    },
    {
      goal: "Improve nutrition and glucose control",
      measure: "Follows simple diabetic-friendly meal plan ≥5 days/week with caregiver support",
      target_date: "2025-12-31",
    },
    {
      goal: "Maintain community engagement and routine",
      measure: "Attends community center 1x/week with transportation coordination",
      target_date: "2025-12-31",
    },
  ],
  schedule: [
    { day: "Mon", personal_care: "9:00–11:00 (2h)", homemaker: "—" },
    { day: "Tue", personal_care: "9:00–11:00 (2h)", homemaker: "—" },
    { day: "Wed", personal_care: "9:00–11:00 (2h)", homemaker: "—" },
    { day: "Thu", personal_care: "9:00–11:00 (2h)", homemaker: "—" },
    { day: "Fri", personal_care: "9:00–11:00 (2h)", homemaker: "—" },
    { day: "Sat", personal_care: "10:00–12:00 (2h)", homemaker: "—" },
    { day: "Sun", personal_care: "—", homemaker: "12:00–14:00 (2h alt weeks)" },
  ],
  tasks: {
    personal_care_tasks: [
      "Shower setup, water temp/safety check, standby assist; assist lower-body dressing as needed",
      "Oral care, grooming setup; cueing for sequencing",
      "Toileting standby assist PRN; ensure hygiene and handwashing",
      "Safe transfers: cue cane use, ensure brakes locked on walker",
    ],
    homemaker_tasks: [
      "Meal planning and prep (diabetic-friendly): salads, baked chicken, steamed vegetables",
      "Light housekeeping: kitchen/bath surfaces, vacuuming traffic areas",
      "Laundry: wash/dry/fold 1 load; bed linen change biweekly",
      "Shopping/errands with client: verify list, carry bags, put away groceries",
    ],
    respite_tasks: [
      "Provide supervision while family caregiver attends appointments/errands",
      "Engage client in preferred activities (puzzles, music); maintain safety",
    ],
    boundaries: [
      "No skilled nursing tasks (wound care, injections)",
      "No med administration or pillbox setup; reminders only",
      "No heavy yard work, climbing ladders, or tasks outside scope of Homemaker/Personal Care",
    ],
  },
};

const MOCK_FORM: FormData = {
  firstName: "Maria",
  lastName: "Thompson",
  dob: "1951-04-18",
  gender: "Female",
  primaryLanguage: "English",
  medicaidId: "CO-123456789",
  guardianship: "None",
  address1: "1247 S Pearl St",
  address2: "",
  city: "Denver",
  state: "CO",
  zip: "80210",

  diagnoses:
    "M17.0 Osteoarthritis of knees; E11.9 Type 2 diabetes mellitus without complications; R41.3 Memory difficulties (mild)",
  allergies: "Penicillin",
  medications: "Metformin 500 mg BID (reminders only); Acetaminophen 500 mg PRN pain",
  primaryPhysician: "",
  mobility: "Assistance",

  supervisionLevel: "Intermittent",
  knownTriggers: "Overexertion; clutter; rushing tasks",
  supportStrategies: "Cueing for sequencing; pacing; encourage rest breaks",

  contacts: [
    { name: "David Thompson", relationship: "Son", phone: "(303) 555-0198", email: "" },
    { name: "", relationship: "", phone: "", email: "" },
  ],
  residenceType: "Own home",
  roommates: "0",
  pets: false,
  notes:
    "Home hazards: throw rugs in hallway; low lighting in entryway. Mitigations: remove rugs, add non-slip mats and nightlights.",

  waiverType: "HCBS-EBD",
  serviceType: "Personal Care",
  startDate: "2025-09-22",
  hoursPerWeek: "14",

  parFile: {
    name: "PAR-CO-2025-000123.pdf",
    size: 0,
    type: "application/pdf",
    lastModified: Date.now(),
  },
};

/** ---------- Validation ---------- */
function validateStep(data: FormData, stepIndex: number) {
  const errors: Record<string, string> = {};
  const req = (cond: boolean, key: string, msg: string) => {
    if (!cond) errors[key] = msg;
  };

  if (stepIndex === 0) {
    req(!!data.firstName.trim(), "firstName", "First name is required");
    req(!!data.lastName.trim(), "lastName", "Last name is required");
    req(!!data.dob, "dob", "Date of birth is required");
    req(!!data.primaryLanguage, "primaryLanguage", "Primary language is required");
    req(!!data.address1.trim(), "address1", "Address is required");
    req(!!data.city.trim(), "city", "City is required");
    req(!!data.state.trim(), "state", "State is required");
    req(!!data.zip.trim(), "zip", "ZIP is required");
  } else if (stepIndex === 1) {
    req(!!data.mobility, "mobility", "Mobility is required");
  } else if (stepIndex === 2) {
    req(!!data.supervisionLevel, "supervisionLevel", "Supervision level is required");
  } else if (stepIndex === 3) {
    const c0 = data.contacts[0];
    req(!!c0.name.trim(), "contact0.name", "At least one contact name is required");
    req(!!c0.phone.trim(), "contact0.phone", "At least one contact phone is required");
    req(!!data.residenceType, "residenceType", "Residence type is required");
  } else if (stepIndex === 4) {
    req(!!data.waiverType, "waiverType", "Waiver type is required");
    req(!!data.serviceType, "serviceType", "Service type is required");
    req(!!data.startDate, "startDate", "Start date is required");
    // To require PAR, uncomment:
    // req(!!data.parFile, "parFile", "PAR attachment is required");
  }
  return errors;
}

/** ---------- UI helpers ---------- */
function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-gray-900 dark:text-gray-100">
      {children}
    </label>
  );
}
function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="text-xs text-red-600 mt-1">{msg}</p>;
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white dark:bg-zinc-900 rounded-2xl p-5 shadow-sm border border-zinc-200/60 dark:border-zinc-800">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </section>
  );
}
function humanFileSize(bytes: number) {
  if (bytes === 0) return "0 B";
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

/** ---------- POC generator ---------- */
function buildPlanOfCareMarkdown(d: FormData, extra?: Extras) {
  const fullName = `${d.firstName} ${d.lastName}`.trim() || "Client";
  const auth = extra?.authorization;
  const goals = extra?.goals || [];
  const schedule = extra?.schedule || [];
  const tasks = extra?.tasks;

  const lines: string[] = [];
  lines.push("# Colorado Class B Home Health Care – Plan of Care");
  lines.push("");
  lines.push(`**Client:** ${fullName}`);
  lines.push(`**DOB:** ${d.dob || "—"}    **Medicaid ID:** ${d.medicaidId || "—"}`);
  lines.push(`**Language:** ${d.primaryLanguage || "—"}    **Gender:** ${d.gender || "—"}`);
  lines.push(`**Address:** ${[d.address1, d.address2].filter(Boolean).join(", ")} ${d.city ? ", " + d.city : ""} ${d.state || ""} ${d.zip || ""}`.replace(/\s+,/g, ",").trim());
  lines.push("");
  lines.push("## Residence & Supports");
  lines.push(`- Residence Type: ${d.residenceType || "—"}`);
  lines.push(`- Roommates: ${d.roommates || "0"}    Pets in home: ${d.pets ? "Yes" : "No"}`);
  lines.push(`- Primary Emergency Contact: ${d.contacts[0]?.name || "—"} (${d.contacts[0]?.relationship || "—"}) ${d.contacts[0]?.phone || ""}`);
  lines.push("");
  lines.push("## Medical Profile (Non-medical scope)");
  lines.push(`- Diagnoses: ${d.diagnoses || "—"}`);
  lines.push(`- Allergies: ${d.allergies || "—"}`);
  lines.push(`- Medications: ${d.medications || "—"}`);
  lines.push(`- Primary Physician: ${d.primaryPhysician || "—"}`);
  lines.push(`- Mobility: ${d.mobility || "—"}`);
  lines.push("");

  if (auth) {
    lines.push("## Authorization (PAR)");
    lines.push(`- PAR Number: ${auth.par_number}`);
    lines.push(`- Effective Dates: ${auth.effective_start} to ${auth.effective_end}`);
    lines.push("- Authorized Services:");
    for (const s of auth.authorized_services) {
      if ("units_per_week" in s) {
        lines.push(`  - ${s.service}: ${s.units_per_week} ${s.unit_type}/week`);
      } else {
        lines.push(`  - ${s.service}: ${s.units_per_month} ${s.unit_type}/month`);
      }
    }
    lines.push("");
  } else {
    lines.push("## Authorized Services (Requested)");
    lines.push(`- Waiver: ${d.waiverType || "—"}`);
    lines.push(`- Service Type: ${d.serviceType || "—"}`);
    lines.push(`- Start Date: ${d.startDate || "—"}`);
    lines.push(`- Hours/Week: ${d.hoursPerWeek || "—"}`);
    lines.push("");
  }

  lines.push("## Behavioral Supports");
  lines.push(`- Supervision Level: ${d.supervisionLevel || "—"}`);
  lines.push(`- Triggers: ${d.knownTriggers || "—"}`);
  lines.push(`- Effective Strategies: ${d.supportStrategies || "—"}`);
  lines.push("");

  if (goals.length) {
    lines.push("## Person-Centered Goals");
    for (const g of goals) {
      lines.push(`- **Goal:** ${g.goal}`);
      lines.push(`  **Measure:** ${g.measure}`);
      lines.push(`  **Target Date:** ${g.target_date}`);
    }
    lines.push("");
  }

  if (schedule.length) {
    lines.push("## Weekly Visit Schedule (Typical)");
    lines.push("| Day | Personal Care | Homemaker |");
    lines.push("|---|---|---|");
    for (const row of schedule) {
      lines.push(`| ${row.day} | ${row.personal_care} | ${row.homemaker} |`);
    }
    lines.push("");
  }

  if (tasks) {
    lines.push("## Tasks / Interventions (Within Class B Scope)");
    lines.push("- **Personal Care (ADLs):**");
    tasks.personal_care_tasks.forEach((t) => lines.push(`  - ${t}`));
    lines.push("- **Homemaker (IADLs):**");
    tasks.homemaker_tasks.forEach((t) => lines.push(`  - ${t}`));
    lines.push("- **Respite:**");
    tasks.respite_tasks.forEach((t) => lines.push(`  - ${t}`));
    lines.push("- **Boundaries/Exclusions:**");
    tasks.boundaries.forEach((t) => lines.push(`  - ${t}`));
    lines.push("");
  }

  lines.push("## PAR Attachment");
  lines.push(d.parFile ? `- File: ${d.parFile.name} (${humanFileSize(d.parFile.size)})` : `- File: Not attached`);
  lines.push("");
  lines.push("> Notes: Prototype POC generated from intake + mock data. Validate against current CO CDPHE and payer policies.");
  lines.push("");
  return lines.join("\n");
}

/** ---------- Main Page ---------- */
export default function IntakePrototype() {
  const [data, setData] = useState<FormData>(EMPTY);
  const [extras, setExtras] = useState<Extras>({});
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validateStep(data, step), [data, step]);
  const canNext = Object.keys(errors).length === 0;

  const markTouched = (key: string) => setTouched((t) => ({ ...t, [key]: true }));
  const onChange =
    <K extends keyof FormData>(key: K) =>
    (val: FormData[K]) =>
      setData((d) => ({ ...d, [key]: val }));

  const onContactChange =
    (index: number, key: keyof EmergencyContact) => (val: string) =>
      setData((d) => {
        const copy = [...d.contacts];
        copy[index] = { ...copy[index], [key]: val };
        return { ...d, contacts: copy };
      });

  const next = () => {
    setSubmitted(false);
    if (!canNext) {
      Object.keys(errors).forEach((k) => markTouched(k));
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => {
    setSubmitted(false);
    setStep((s) => Math.max(s - 1, 0));
  };

  const handleSubmit = () => {
    // full validation sweep
    for (let i = 0; i < STEPS.length; i++) {
      const errs = validateStep(data, i);
      if (Object.keys(errs).length) {
        setStep(i);
        Object.keys(errs).forEach((k) => markTouched(k));
        return;
      }
    }
    setSubmitted(true);
  };

  const downloadJSON = () => {
    const combined = { intake: data, extras };
    const blob = new Blob([JSON.stringify(combined, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `intake-and-poc-${data.firstName || "client"}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPOC = () => {
    const md = buildPlanOfCareMarkdown(data, extras);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `plan-of-care-${data.firstName || "client"}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePARUpload: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      onChange("parFile")(null);
      return;
    }
    const ref: PARFileRef = {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
    };
    onChange("parFile")(ref);
  };

  const loadMock = () => {
    setData(MOCK_FORM);
    setExtras(MOCK_EXTRAS);
    setTouched({});
    setSubmitted(false);
    setStep(4); // jump to review to preview the POC immediately
  };

  return (
    <main className="min-h-screen p-6 sm:p-10 space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">Client Intake Prototype</h1>
          <span className="text-sm text-gray-600 dark:text-gray-400">Step {step + 1} of {STEPS.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="rounded-xl border px-4 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
            onClick={loadMock}
            title="Auto-fill with CO Class B mock + POC"
          >
            Load Mock (CO Class B)
          </button>
        </div>
      </header>

      {/* Stepper */}
      <ol className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${
              i === step ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30" : "border-zinc-200 dark:border-zinc-800"
            }`}
          >
            <div
              className={`w-6 h-6 flex items-center justify-center rounded-full text-xs ${
                i <= step ? "bg-blue-600 text-white" : "bg-zinc-200 dark:bg-zinc-800"
              }`}
            >
              {i + 1}
            </div>
            <span className="truncate">{label}</span>
          </li>
        ))}
      </ol>

      {/* Step 0: Demographics */}
      {step === 0 && (
        <Section title="Demographics">
          <div>
            <Label htmlFor="firstName">First Name*</Label>
            <input
              id="firstName"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.firstName}
              onBlur={() => markTouched("firstName")}
              onChange={(e) => onChange("firstName")(e.target.value)}
            />
            <FieldError msg={touched.firstName ? errors.firstName : ""} />
          </div>
          <div>
            <Label htmlFor="lastName">Last Name*</Label>
            <input
              id="lastName"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.lastName}
              onBlur={() => markTouched("lastName")}
              onChange={(e) => onChange("lastName")(e.target.value)}
            />
            <FieldError msg={touched.lastName ? errors.lastName : ""} />
          </div>
          <div>
            <Label htmlFor="dob">Date of Birth*</Label>
            <input
              id="dob"
              type="date"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.dob}
              onBlur={() => markTouched("dob")}
              onChange={(e) => onChange("dob")(e.target.value)}
            />
            <FieldError msg={touched.dob ? errors.dob : ""} />
          </div>
          <div>
            <Label htmlFor="gender">Gender</Label>
            <select
              id="gender"
              className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
              value={data.gender}
              onChange={(e) => onChange("gender")(e.target.value)}
            >
              <option value="">Select…</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="lang">Primary Language*</Label>
            <select
              id="lang"
              className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
              value={data.primaryLanguage}
              onBlur={() => markTouched("primaryLanguage")}
              onChange={(e) => onChange("primaryLanguage")(e.target.value)}
            >
              <option value="">Select…</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <FieldError msg={touched.primaryLanguage ? errors.primaryLanguage : ""} />
          </div>
          <div>
            <Label htmlFor="medicaidId">Medicaid ID</Label>
            <input
              id="medicaidId"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.medicaidId}
              onChange={(e) => onChange("medicaidId")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="guard">Guardianship</Label>
            <select
              id="guard"
              className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
              value={data.guardianship}
              onChange={(e) => onChange("guardianship")(e.target.value as FormData["guardianship"])}
            >
              <option>None</option>
              <option>Full</option>
              <option>Partial</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address1">Address Line 1*</Label>
            <input
              id="address1"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.address1}
              onBlur={() => markTouched("address1")}
              onChange={(e) => onChange("address1")(e.target.value)}
            />
            <FieldError msg={touched.address1 ? errors.address1 : ""} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address2">Address Line 2</Label>
            <input
              id="address2"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.address2}
              onChange={(e) => onChange("address2")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="city">City*</Label>
            <input
              id="city"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.city}
              onBlur={() => markTouched("city")}
              onChange={(e) => onChange("city")(e.target.value)}
            />
            <FieldError msg={touched.city ? errors.city : ""} />
          </div>
          <div>
            <Label htmlFor="state">State*</Label>
            <input
              id="state"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.state}
              onBlur={() => markTouched("state")}
              onChange={(e) => onChange("state")(e.target.value)}
              placeholder="e.g., CO"
            />
            <FieldError msg={touched.state ? errors.state : ""} />
          </div>
          <div>
            <Label htmlFor="zip">ZIP*</Label>
            <input
              id="zip"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.zip}
              onBlur={() => markTouched("zip")}
              onChange={(e) => onChange("zip")(e.target.value)}
            />
            <FieldError msg={touched.zip ? errors.zip : ""} />
          </div>
        </Section>
      )}

      {/* Step 1: Medical */}
      {step === 1 && (
        <Section title="Medical Needs">
          <div className="sm:col-span-2">
            <Label htmlFor="dx">Active Diagnoses</Label>
            <textarea
              id="dx"
              className="mt-1 w-full rounded-lg border p-2"
              rows={3}
              value={data.diagnoses}
              onChange={(e) => onChange("diagnoses")(e.target.value)}
              placeholder="ICD-10 codes or descriptions"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="all">Allergies</Label>
            <textarea
              id="all"
              className="mt-1 w-full rounded-lg border p-2"
              rows={2}
              value={data.allergies}
              onChange={(e) => onChange("allergies")(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="meds">Current Medications</Label>
            <textarea
              id="meds"
              className="mt-1 w-full rounded-lg border p-2"
              rows={2}
              value={data.medications}
              onChange={(e) => onChange("medications")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="phys">Primary Physician</Label>
            <input
              id="phys"
              className="mt-1 w-full rounded-lg border p-2"
              value={data.primaryPhysician}
              onChange={(e) => onChange("primaryPhysician")(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="mob">Mobility*</Label>
            <select
              id="mob"
              className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
              value={data.mobility}
              onBlur={() => markTouched("mobility")}
              onChange={(e) => onChange("mobility")(e.target.value)}
            >
              <option value="">Select…</option>
              {MOBILITY.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <FieldError msg={touched.mobility ? errors.mobility : ""} />
          </div>
        </Section>
      )}

      {/* Step 2: Behavioral */}
      {step === 2 && (
        <Section title="Behavioral Supports">
          <div>
            <Label htmlFor="sup">Supervision Level*</Label>
            <select
              id="sup"
              className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
              value={data.supervisionLevel}
              onBlur={() => markTouched("supervisionLevel")}
              onChange={(e) => onChange("supervisionLevel")(e.target.value)}
            >
              <option value="">Select…</option>
              {SUPERVISION.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <FieldError msg={touched.supervisionLevel ? errors.supervisionLevel : ""} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="trig">Known Triggers</Label>
            <textarea
              id="trig"
              className="mt-1 w-full rounded-lg border p-2"
              rows={3}
              value={data.knownTriggers}
              onChange={(e) => onChange("knownTriggers")(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="strat">Effective Support Strategies</Label>
            <textarea
              id="strat"
              className="mt-1 w-full rounded-lg border p-2"
              rows={3}
              value={data.supportStrategies}
              onChange={(e) => onChange("supportStrategies")(e.target.value)}
            />
          </div>
        </Section>
      )}

      {/* Step 3: Emergency & Living */}
      {step === 3 && (
        <Section title="Emergency Contacts & Living Arrangements">
          {[0, 1].map((i) => (
            <div key={i} className="sm:col-span-2 border rounded-xl p-4">
              <h3 className="font-medium mb-3">Contact #{i + 1}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Name{i === 0 ? "*" : ""}</Label>
                  <input
                    className="mt-1 w-full rounded-lg border p-2"
                    value={data.contacts[i].name}
                    onBlur={() => i === 0 && markTouched("contact0.name")}
                    onChange={(e) => onContactChange(i, "name")(e.target.value)}
                  />
                  {i === 0 && <FieldError msg={touched["contact0.name"] ? errors["contact0.name"] : ""} />}
                </div>
                <div>
                  <Label>Relationship</Label>
                  <input
                    className="mt-1 w-full rounded-lg border p-2"
                    value={data.contacts[i].relationship}
                    onChange={(e) => onContactChange(i, "relationship")(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Phone{i === 0 ? "*" : ""}</Label>
                  <input
                    className="mt-1 w-full rounded-lg border p-2"
                    value={data.contacts[i].phone}
                    onBlur={() => i === 0 && markTouched("contact0.phone")}
                    onChange={(e) => onContactChange(i, "phone")(e.target.value)}
                    placeholder="###-###-####"
                  />
                  {i === 0 && <FieldError msg={touched["contact0.phone"] ? errors["contact0.phone"] : ""} />}
                </div>
                <div>
                  <Label>Email</Label>
                  <input
                    className="mt-1 w-full rounded-lg border p-2"
                    value={data.contacts[i].email || ""}
                    onChange={(e) => onContactChange(i, "email")(e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}

          <div>
            <Label htmlFor="res">Residence Type*</Label>
            <select
              id="res"
              className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
              value={data.residenceType}
              onBlur={() => markTouched("residenceType")}
              onChange={(e) => onChange("residenceType")(e.target.value)}
            >
              <option value="">Select…</option>
              {RESIDENCE_TYPES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <FieldError msg={touched.residenceType ? errors.residenceType : ""} />
          </div>
          <div>
            <Label htmlFor="roommates"># Roommates</Label>
            <input
              id="roommates"
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border p-2"
              value={data.roommates}
              onChange={(e) => onChange("roommates")(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              id="pets"
              type="checkbox"
              className="h-4 w-4"
              checked={data.pets}
              onChange={(e) => onChange("pets")(e.target.checked)}
            />
            <Label htmlFor="pets">Pets in home</Label>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <textarea
              id="notes"
              className="mt-1 w-full rounded-lg border p-2"
              rows={3}
              value={data.notes}
              onChange={(e) => onChange("notes")(e.target.value)}
            />
          </div>
        </Section>
      )}

      {/* Step 4: Services + PAR + Review */}
      {step === 4 && (
        <>
          <Section title="Requested Services">
            <div>
              <Label htmlFor="waiver">Waiver Type*</Label>
              <select
                id="waiver"
                className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                value={data.waiverType}
                onBlur={() => markTouched("waiverType")}
                onChange={(e) => onChange("waiverType")(e.target.value)}
              >
                <option value="">Select…</option>
                {WAIVER_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
              <FieldError msg={touched.waiverType ? errors.waiverType : ""} />
            </div>
            <div>
              <Label htmlFor="svc">Service Type*</Label>
              <select
                id="svc"
                className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                value={data.serviceType}
                onBlur={() => markTouched("serviceType")}
                onChange={(e) => onChange("serviceType")(e.target.value)}
              >
                <option value="">Select…</option>
                {SERVICE_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <FieldError msg={touched.serviceType ? errors.serviceType : ""} />
            </div>
            <div>
              <Label htmlFor="start">Start Date*</Label>
              <input
                id="start"
                type="date"
                className="mt-1 w-full rounded-lg border p-2"
                value={data.startDate}
                onBlur={() => markTouched("startDate")}
                onChange={(e) => onChange("startDate")(e.target.value)}
              />
              <FieldError msg={touched.startDate ? errors.startDate : ""} />
            </div>
            <div>
              <Label htmlFor="hrs">Hours per week</Label>
              <input
                id="hrs"
                type="number"
                min={0}
                className="mt-1 w-full rounded-lg border p-2"
                value={data.hoursPerWeek}
                onChange={(e) => onChange("hoursPerWeek")(e.target.value)}
              />
            </div>
          </Section>

          <Section title="Attach PAR (Prior Authorization) File">
            <div className="sm:col-span-2">
              <Label htmlFor="par">Upload PAR (PDF/DOC)</Label>
              <input
                id="par"
                type="file"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                onChange={handlePARUpload}
              />
              <p className="text-xs text-gray-600 mt-2">
                Prototype stores filename/size only. (Server parsing can be added later.)
              </p>
              {data.parFile && (
                <div className="mt-2 rounded-lg border p-3 text-sm">
                  <div><b>File:</b> {data.parFile.name}</div>
                  <div><b>Type:</b> {data.parFile.type || "—"}</div>
                  <div><b>Size:</b> {humanFileSize(data.parFile.size)}</div>
                </div>
              )}
            </div>
          </Section>

          <Section title="Review & Plan of Care (Preview)">
            <div className="sm:col-span-2">
              <Label>Combined JSON (Intake + POC extras)</Label>
              <pre className="rounded-xl bg-zinc-950 text-zinc-100 p-4 overflow-auto text-xs">
                {JSON.stringify({ intake: data, extras }, null, 2)}
              </pre>
            </div>
            <div className="sm:col-span-2">
              <Label>Plan of Care (Markdown)</Label>
              <textarea
                className="mt-1 w-full rounded-lg border p-2 font-mono"
                rows={14}
                value={buildPlanOfCareMarkdown(data, extras)}
                readOnly
              />
            </div>
          </Section>
        </>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-2">
        <button
          className="rounded-xl border px-4 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50"
          onClick={back}
          disabled={step === 0}
        >
          ← Back
        </button>

        <div className="flex items-center gap-2">
          <button
            className="rounded-xl border px-4 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
            onClick={() => {
              setData(EMPTY);
              setExtras({});
              setTouched({});
              setSubmitted(false);
              setStep(0);
            }}
          >
            Reset
          </button>

          {step < STEPS.length - 1 ? (
            <button
              className={`rounded-xl px-4 py-2 text-sm text-white ${
                canNext ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-400 cursor-not-allowed"
              }`}
              onClick={next}
            >
              Next →
            </button>
          ) : (
            <>
              <button
                className="rounded-xl bg-green-600 hover:bg-green-700 text-white px-4 py-2 text-sm"
                onClick={handleSubmit}
              >
                Submit
              </button>
              <button
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-sm"
                onClick={downloadJSON}
              >
                Download JSON
              </button>
              <button
                className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 text-sm"
                onClick={downloadPOC}
              >
                Download POC (.md)
              </button>
            </>
          )}
        </div>
      </div>

      {submitted && (
        <p className="text-green-700 bg-green-50 border border-green-200 rounded-xl p-3">
          ✅ Submitted (prototype). POC generated from intake + (optional) PAR/mock authorization.
        </p>
      )}
    </main>
  );
}
