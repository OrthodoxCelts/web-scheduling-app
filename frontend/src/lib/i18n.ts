import type { Dayjs } from "dayjs";
import type { Appointment, AppointmentKind, AppointmentStatus, StaffRole, TrainingFormat, UserRole } from "@/lib/api";

export type Language = "sr" | "en";

export const LANGUAGES: Language[] = ["sr", "en"];

/** A cookie rather than localStorage, so the server already renders the chosen language. */
export const LANGUAGE_COOKIE = "language";

/** Serbian unless English was chosen. */
export const parseLanguage = (value?: string): Language => (value === "en" ? "en" : "sr");

/** For <html lang> and Intl. Plain "sr" would mean Cyrillic. */
export const LOCALE: Record<Language, string> = { sr: "sr-Latn", en: "en" };

const en = {
  appName: "Web scheduling app",
  appDescription: "Schedule physical therapy, trainings and doctor's appointments",
  language: "Language",

  kind: {
    THERAPY: "Physical therapy", TRAINING: "Training", DOCTOR_VISIT: "Doctor's appointment",
  } as Record<AppointmentKind, string>,
  status: {
    SCHEDULED: "Scheduled", COMPLETED: "Done", CANCELLED: "Cancelled", NO_SHOW: "No show",
  } as Record<AppointmentStatus, string>,
  role: { DOCTOR: "Doctor", TRAINER: "Trainer" } as Record<StaffRole, string>,
  /** Inside a sentence or list. */
  roleInline: (role: StaffRole, external: boolean) =>
    `${external ? "external " : ""}${role === "DOCTOR" ? "doctor" : "trainer"}`,
  trainingTitle: (format: TrainingFormat | null, typeName?: string) =>
    `${typeName ?? "Training"}${format === "GROUP" ? " group" : ""} session`,
  people: (n: number) => `${n} ${n === 1 ? "person" : "people"}`,
  unnamedPeople: (n: number) => `${n} ${n === 1 ? "person" : "people"} (no names)`,
  dateTime: (d: Dayjs) => d.locale("en").format("ddd D MMM, HH:mm"),
  minutes: (n: number) => `${n} min`,

  common: {
    menu: "Menu", cancel: "Cancel", save: "Save", delete: "Delete", edit: "Edit", confirm: "Confirm",
    name: "Name", firstName: "First name", lastName: "Last name", email: "Email", phone: "Phone", notes: "Notes",
    description: "Description", status: "Status", type: "Type", format: "Format", duration: "Duration",
    active: "Active", inactive: "Inactive",
    individual: "Individual", group: "Group",
    calendarColor: "Calendar color",
    color: (c: string) => `color ${c}`,
    saved: (name: string) => `${name} saved`,
    deleted: (name: string) => `${name} deleted`,
    willBeDeleted: (name: string) => `${name} will be permanently deleted.`,
  },
  errors: {
    server: "Could not reach the server",
    request: (status: number) => `Request failed (${status})`,
    save: "Save failed",
    delete: "Delete failed",
    loadClients: "Could not load clients",
    loadDoctors: "Could not load doctors and trainers",
    loadTrainingTypes: "Could not load training types",
    loadAppointments: "Could not load appointments",
    loadUsers: "Could not load users",
  },
  nav: { calendar: "Calendar", clients: "Clients", doctors: "Doctors & trainers", trainingTypes: "Training types" },

  calendar: {
    showAppointments: "Show appointments",
    colorBy: "Color by",
    colorByLabel: "Color appointments by",
    leader: "Doctor / trainer",
    client: "Client",
    today: "Today", month: "Month", week: "Week", day: "Day", threeDays: "3 days",
    previous: (unit: string) => `Previous ${unit.toLowerCase()}`,
    next: (unit: string) => `Next ${unit.toLowerCase()}`,
    view: (unit: string) => `${unit} view`,
    goTo: (date: string) => `Go to ${date}`,
    more: (n: number) => `+${n} more`,
    moreHint: (n: number) => `Show ${n} more ${n === 1 ? "appointment" : "appointments"}`,
    close: "Close",
    external: "external",
    statusLine: (status: string) => `Status: ${status}`,
    scheduleAppointment: "Schedule an appointment",
    scheduled: (who: string | undefined, when: string) => `Scheduled ${who ?? "appointment"} on ${when}`,
    updated: (who: string, when: string) => `Updated ${who} on ${when}`,
    moved: (who: string, when: string) => `${who} moved to ${when}`,
    appointmentDeleted: "Appointment deleted",
    clientAdded: (name: string) => `${name} added`,
    doubleBooking: "Double booking",
    scheduleAnywayQuestion: (message: string) => `${message}. Schedule anyway?`,
    scheduleAnyway: "Schedule anyway",
  },

  sidebar: {
    title: "Clients",
    help: "Drag a client onto the calendar to schedule an appointment at that day and time.",
    find: "Find client",
    noClients: "No clients yet.",
    noMatches: "No matching clients.",
    newClient: "New client",
    whenDropping: "When dropping a client",
    appointment: "Appointment",
    instantSave: "Save instantly on drop",
    instantSaveHelp: "Off: a pre-filled form opens so you can review details before saving. Doctor's appointments always open the form, because they need a doctor.",
  },

  appointment: {
    editTitle: "Edit appointment",
    newTitle: "Schedule appointment",
    saveAnyway: "Save anyway",
    kind: "Kind of appointment",
    individual: "Individual (1–2 people)",
    group: "Group (any number)",
    trainingType: "Training type",
    noTrainingTypes: "Add one on the Training types page.",
    client: "Client",
    clients: "Clients",
    tooMany: (max: number, extra: number) =>
      `At most ${max} ${max === 1 ? "person" : "people"}. Remove ${extra}.`,
    nobody: "Pick clients, or enter how many people are coming if you don't have their names",
    places: (count: number, max: number) => `${count} of ${max} places`,
    moreThanUsual: (count: number, max: number, usual: number) =>
      `${count} of ${max} places. More than the usual ${usual} at the same time.`,
    unnamed: "People without a name",
    unnamedHelp: "People who are coming but aren't in your client list",
    noLeaders: "Nobody to choose. Add them on the Doctors & trainers page.",
    doctor: "Doctor",
    ledBy: "Led by",
    ledByOptional: "Led by (optional)",
    externalLeader: (role: StaffRole) => `External ${role === "DOCTOR" ? "doctor" : "trainer"}`,
    doctorHelp: "In-house or external",
    leaderHelp: "Doctor or trainer. Different leaders can have appointments at the same time.",
    title: "Title (optional)",
    day: "Day",
    startTime: "Start time",
    endsAt: (time: string) => `Ends at ${time}`,
    location: "Location",
    locationExample: "Therapy room, gym, online…",
    notes: "Notes / plan",
    statusHelp: "Changes to Done by itself when the appointment ends",
    saveAndAnother: "Save and add another at this time",
    saveAndAnotherShort: "Save + another",
    schedule: "Schedule",
  },

  clients: {
    title: "Clients",
    search: "Search name, email, phone",
    add: "Add client",
    empty: "No clients yet. Add your first client to start scheduling.",
    deleteTitle: "Delete client?",
    deleteMessage: (name: string) =>
      `${name} and their own appointments will be permanently deleted. They will be removed from appointments shared with other people.`,
    editTitle: "Edit client",
    newTitle: "New client",
    notes: "Notes (goals, injuries, preferences…)",
    active: "Active (shown in the scheduling sidebar)",
  },

  doctors: {
    title: "Doctors & trainers",
    add: "Add doctor or trainer",
    role: "Role",
    specialty: "Specialty",
    external: "External",
    inHouse: "In-house",
    empty: "Nobody here yet. Add the doctors and trainers who lead your appointments.",
    deleteTitle: (role: StaffRole) => `Delete ${role === "DOCTOR" ? "doctor" : "trainer"}?`,
    editTitle: (role: StaffRole) => `Edit ${role === "DOCTOR" ? "doctor" : "trainer"}`,
    newTitle: (role: StaffRole) => `New ${role === "DOCTOR" ? "doctor" : "trainer"}`,
    specialtyExample: (role: StaffRole): string =>
      role === "TRAINER" ? "Strength, yoga…" : "Orthopedics, physiotherapy…",
    externalLabel: "External (not part of our practice)",
    active: "Active (can be chosen for new appointments)",
  },

  trainingTypes: {
    title: "Training types",
    add: "Add training type",
    empty: "No training types yet. Add one to schedule trainings.",
    deleteTitle: "Delete training type?",
    editTitle: "Edit training type",
    newTitle: "New training type",
    name: "Name",
    nameExample: "Boxing, stretching…",
    active: "Active (can be chosen for new trainings)",
  },

  auth: {
    title: "Log in",
    login: "Log in",
    logout: "Log out",
    logoutFailed: "Could not log out",
    account: "Account",
    password: "Password",
    showPassword: "Show password",
    forgot: "Forgot your password? Ask an administrator for a new link.",
    retry: "Try again",
    choosePassword: "Choose a password",
    choosePasswordFor: (name: string, email: string) => `${name}, you will log in with ${email}.`,
    newPassword: "New password",
    repeatPassword: "Repeat the password",
    passwordHelp: (min: number) => `At least ${min} characters`,
    passwordsDiffer: "The passwords are not the same",
    passwordSaved: "Password saved. You can log in now.",
    incompleteLink: "The link is not complete. Copy all of it, or ask an administrator for a new one.",
    toLogin: "Go to login",
  },

  users: {
    title: "Users",
    add: "Add user",
    role: "Role",
    roles: { ADMIN: "Administrator", STAFF: "Staff" } as Record<UserRole, string>,
    roleHelp: "Administrators also manage users",
    pending: "No password yet",
    you: "you",
    deleteTitle: "Delete user?",
    editTitle: "Edit user",
    newTitle: "New user",
    active: "Active (can log in)",
    createLink: "New password link",
    createLinkTitle: "Create a new password link?",
    createLinkMessage: (name: string) =>
      `You will get a link with which ${name} can choose a new password. Any earlier link stops working.`,
    create: "Create link",
    createLinkFailed: "Could not create the link",
    linkTitle: (name: string) => `Link for ${name}`,
    linkHelp: "Send this link only to them: whoever opens it can choose the password. It works once, for 3 days, and won't be shown again.",
    link: "Link",
    copy: "Copy",
    copied: "Link copied",
    copyManually: "The browser didn't allow copying. The link is selected, copy it yourself.",
    done: "Done",
  },
};

export type Messages = typeof en;

/** Serbian plural: 1 osoba, 2 osobe, 5 osoba, 11 osoba, 21 osoba. */
const plural = (n: number, one: string, few: string, many: string) => {
  const ones = n % 10;
  const teens = n % 100 >= 11 && n % 100 <= 14;
  if (ones === 1 && !teens) return one;
  return ones >= 2 && ones <= 4 && !teens ? few : many;
};

const srPeople = (n: number) => `${n} ${plural(n, "osoba", "osobe", "osoba")}`;
const srPlaces = (count: number, max: number) => `Popunjeno ${count} od ${max} mesta`;

const sr: Messages = {
  appName: "Zakazivanje termina",
  appDescription: "Zakazivanje fizikalne terapije, treninga i pregleda kod lekara",
  language: "Jezik",

  kind: { THERAPY: "Fizikalna terapija", TRAINING: "Trening", DOCTOR_VISIT: "Pregled kod lekara" },
  status: { SCHEDULED: "Zakazano", COMPLETED: "Završeno", CANCELLED: "Otkazano", NO_SHOW: "Nedolazak" },
  role: { DOCTOR: "Lekar", TRAINER: "Trener" },
  roleInline: (role, external) => `${external ? "spoljni " : ""}${role === "DOCTOR" ? "lekar" : "trener"}`,
  trainingTitle: (format, typeName) =>
    `${format === "GROUP" ? "Grupni trening" : "Trening"}${typeName ? `: ${typeName}` : ""}`,
  people: srPeople,
  unnamedPeople: (n) => `${srPeople(n)} (bez imena)`,
  // Day and month names are lowercase inside a sentence.
  dateTime: (d) => `${d.locale("sr").format("ddd D. MMM").toLowerCase()} u ${d.format("HH:mm")}`,
  minutes: (n) => `${n} min`,

  common: {
    menu: "Meni", cancel: "Otkaži", save: "Sačuvaj", delete: "Obriši", edit: "Izmeni", confirm: "Potvrdi",
    name: "Ime", firstName: "Ime", lastName: "Prezime", email: "Email", phone: "Telefon", notes: "Napomene",
    description: "Opis", status: "Status", type: "Vrsta", format: "Oblik", duration: "Trajanje",
    active: "Aktivno", inactive: "Neaktivno",
    individual: "Individualni", group: "Grupni",
    calendarColor: "Boja u kalendaru",
    color: (c) => `boja ${c}`,
    saved: (name) => `Sačuvano: ${name}`,
    deleted: (name) => `Obrisano: ${name}`,
    willBeDeleted: (name) => `Trajno brisanje: ${name}. Ovo se ne može poništiti.`,
  },
  errors: {
    server: "Server nije dostupan",
    request: (status) => `Zahtev nije uspeo (${status})`,
    save: "Čuvanje nije uspelo",
    delete: "Brisanje nije uspelo",
    loadClients: "Učitavanje klijenata nije uspelo",
    loadDoctors: "Učitavanje lekara i trenera nije uspelo",
    loadTrainingTypes: "Učitavanje vrsta treninga nije uspelo",
    loadAppointments: "Učitavanje termina nije uspelo",
    loadUsers: "Učitavanje korisnika nije uspelo",
  },
  nav: { calendar: "Kalendar", clients: "Klijenti", doctors: "Lekari i treneri", trainingTypes: "Vrste treninga" },

  calendar: {
    showAppointments: "Prikaži termine",
    colorBy: "Boja prema",
    colorByLabel: "Boja termina prema",
    leader: "Lekaru / treneru",
    client: "Klijentu",
    today: "Danas", month: "Mesec", week: "Nedelja", day: "Dan", threeDays: "3 dana",
    previous: () => "Prethodni period",
    next: () => "Sledeći period",
    view: (unit) => `Prikaz: ${unit.toLowerCase()}`,
    goTo: (date) => `Idi na ${date}`,
    more: (n) => `+ još ${n}`,
    moreHint: (n) => `Prikaži još ${n} ${plural(n, "termin", "termina", "termina")}`,
    close: "Zatvori",
    external: "spoljni",
    statusLine: (status) => `Status: ${status}`,
    scheduleAppointment: "Zakaži termin",
    scheduled: (who, when) => (who ? `Zakazano: ${who}, ${when}` : `Termin je zakazan, ${when}`),
    updated: (who, when) => `Izmenjeno: ${who}, ${when}`,
    moved: (who, when) => `Termin je pomeren: ${who}, ${when}`,
    appointmentDeleted: "Termin je obrisan",
    clientAdded: (name) => `Klijent je dodat: ${name}`,
    doubleBooking: "Dvostruko zakazivanje",
    scheduleAnywayQuestion: (message) => `${message}. Želite li ipak da zakažete?`,
    scheduleAnyway: "Ipak zakaži",
  },

  sidebar: {
    title: "Klijenti",
    help: "Prevucite klijenta na kalendar da zakažete termin za taj dan i vreme.",
    find: "Pronađi klijenta",
    noClients: "Još nema klijenata.",
    noMatches: "Nijedan klijent ne odgovara pretrazi.",
    newClient: "Novi klijent",
    whenDropping: "Kada prevučete klijenta",
    appointment: "Termin",
    instantSave: "Sačuvaj odmah",
    instantSaveHelp: "Isključeno: otvara se popunjen formular da proverite podatke pre čuvanja. Za pregled kod lekara formular se uvek otvara, jer treba izabrati lekara.",
  },

  appointment: {
    editTitle: "Izmena termina",
    newTitle: "Zakazivanje termina",
    saveAnyway: "Ipak sačuvaj",
    kind: "Vrsta termina",
    individual: "Individualni (1–2 osobe)",
    group: "Grupni (bilo koji broj)",
    trainingType: "Vrsta treninga",
    noTrainingTypes: "Dodajte je na stranici Vrste treninga.",
    client: "Klijent",
    clients: "Klijenti",
    tooMany: (max, extra) => `Najviše ${srPeople(max)}. Uklonite ${extra}.`,
    nobody: "Izaberite klijente ili unesite koliko osoba dolazi ako nemate njihova imena",
    places: srPlaces,
    moreThanUsual: (count, max, usual) => `${srPlaces(count, max)}. Više od uobičajenog broja (${usual}) u isto vreme.`,
    unnamed: "Osobe bez imena",
    unnamedHelp: "Osobe koje dolaze, a nisu na listi klijenata",
    noLeaders: "Nema nikoga za izbor. Dodajte ih na stranici Lekari i treneri.",
    doctor: "Lekar",
    ledBy: "Vodi",
    ledByOptional: "Vodi (opciono)",
    externalLeader: (role) => (role === "DOCTOR" ? "Spoljni lekar" : "Spoljni trener"),
    doctorHelp: "Naš ili spoljni",
    leaderHelp: "Lekar ili trener. Više njih može imati termine u isto vreme.",
    title: "Naziv (opciono)",
    day: "Dan",
    startTime: "Početak",
    endsAt: (time) => `Završava se u ${time}`,
    location: "Mesto",
    locationExample: "Sala za terapiju, teretana, onlajn…",
    notes: "Napomene / plan",
    statusHelp: "Samo prelazi u Završeno kada se termin završi",
    saveAndAnother: "Sačuvaj i dodaj još jedan u isto vreme",
    saveAndAnotherShort: "Sačuvaj + još",
    schedule: "Zakaži",
  },

  clients: {
    title: "Klijenti",
    search: "Ime, email ili telefon",
    add: "Dodaj klijenta",
    empty: "Još nema klijenata. Dodajte prvog klijenta da počnete sa zakazivanjem.",
    deleteTitle: "Obrisati klijenta?",
    deleteMessage: (name) =>
      `Trajno brisanje: ${name}, zajedno sa sopstvenim terminima. Termini koje klijent deli sa drugima ostaju, ali bez ovog klijenta.`,
    editTitle: "Izmena klijenta",
    newTitle: "Novi klijent",
    notes: "Napomene (ciljevi, povrede, želje…)",
    active: "Aktivan klijent (prikazuje se pored kalendara)",
  },

  doctors: {
    title: "Lekari i treneri",
    add: "Dodaj lekara ili trenera",
    role: "Uloga",
    specialty: "Specijalnost",
    external: "Spoljni",
    inHouse: "Naš",
    empty: "Još nema nikoga. Dodajte lekare i trenere koji vode termine.",
    deleteTitle: (role) => (role === "DOCTOR" ? "Obrisati lekara?" : "Obrisati trenera?"),
    editTitle: (role) => (role === "DOCTOR" ? "Izmena lekara" : "Izmena trenera"),
    newTitle: (role) => (role === "DOCTOR" ? "Novi lekar" : "Novi trener"),
    specialtyExample: (role) => (role === "TRAINER" ? "Snaga, joga…" : "Ortopedija, fizioterapija…"),
    externalLabel: "Spoljni saradnik (nije deo naše ordinacije)",
    active: "Aktivno (može se izabrati za nove termine)",
  },

  trainingTypes: {
    title: "Vrste treninga",
    add: "Dodaj vrstu treninga",
    empty: "Još nema vrsta treninga. Dodajte jednu da biste zakazivali treninge.",
    deleteTitle: "Obrisati vrstu treninga?",
    editTitle: "Izmena vrste treninga",
    newTitle: "Nova vrsta treninga",
    name: "Naziv",
    nameExample: "Boks, istezanje…",
    active: "Aktivno (može se izabrati za nove treninge)",
  },

  auth: {
    title: "Prijava",
    login: "Prijavi se",
    logout: "Odjavi se",
    logoutFailed: "Odjava nije uspela",
    account: "Nalog",
    password: "Lozinka",
    showPassword: "Prikaži lozinku",
    forgot: "Zaboravljena lozinka? Zatražite novi link od administratora.",
    retry: "Pokušaj ponovo",
    choosePassword: "Izaberite lozinku",
    choosePasswordFor: (name, email) => `${name}, prijavljivaćete se emailom ${email}.`,
    newPassword: "Nova lozinka",
    repeatPassword: "Ponovite lozinku",
    passwordHelp: (min) => `Najmanje ${min} znakova`,
    passwordsDiffer: "Lozinke nisu iste",
    passwordSaved: "Lozinka je sačuvana. Sada možete da se prijavite.",
    incompleteLink: "Link nije potpun. Kopirajte ga celog ili zatražite novi od administratora.",
    toLogin: "Idi na prijavu",
  },

  users: {
    title: "Korisnici",
    add: "Dodaj korisnika",
    role: "Uloga",
    roles: { ADMIN: "Administrator", STAFF: "Osoblje" },
    roleHelp: "Administratori upravljaju i korisnicima",
    pending: "Još nema lozinku",
    you: "vi",
    deleteTitle: "Obrisati korisnika?",
    editTitle: "Izmena korisnika",
    newTitle: "Novi korisnik",
    active: "Aktivan korisnik (može da se prijavi)",
    createLink: "Novi link za lozinku",
    createLinkTitle: "Napraviti novi link za lozinku?",
    createLinkMessage: (name) =>
      `Dobićete link za izbor nove lozinke. Korisnik: ${name}. Raniji link prestaje da važi.`,
    create: "Napravi link",
    createLinkFailed: "Pravljenje linka nije uspelo",
    linkTitle: (name) => `Link za lozinku: ${name}`,
    linkHelp: "Pošaljite ovaj link samo toj osobi: ko ga otvori, može da izabere lozinku. Važi jednom, 3 dana, i neće biti ponovo prikazan.",
    link: "Link",
    copy: "Kopiraj",
    copied: "Link je kopiran",
    copyManually: "Pregledač nije dozvolio kopiranje. Link je označen, kopirajte ga sami.",
    done: "Gotovo",
  },
};

export const MESSAGES: Record<Language, Messages> = { sr, en };

/** Title shown when the user doesn't give one. */
export const defaultTitle = (t: Messages, kind: AppointmentKind, format: TrainingFormat | null, typeName?: string) =>
  kind === "TRAINING" ? t.trainingTitle(format, typeName) : t.kind[kind];

/** The server stores generated titles in English, whatever the language of the app. */
export const hasGeneratedTitle = (a: Appointment) =>
  a.title === defaultTitle(en, a.kind, a.trainingFormat, a.trainingType?.name);

/** A title typed by the user as is, a generated one in the language of the app. */
export const displayTitle = (t: Messages, a: Appointment) =>
  hasGeneratedTitle(a) ? defaultTitle(t, a.kind, a.trainingFormat, a.trainingType?.name) : a.title;

/** "Ana Kovac, Ivan Horvat +2", or "3 people (no names)" when no client is named. */
export const clientNames = (t: Messages, a: Appointment, max = 2) => {
  if (a.clients.length === 0) return t.unnamedPeople(a.unnamedPeople);
  const names = a.clients.slice(0, max).map((c) => c.fullName).join(", ");
  const more = Math.max(0, a.clients.length - max) + a.unnamedPeople;
  return more > 0 ? `${names} +${more}` : names;
};
