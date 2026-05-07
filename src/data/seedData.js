export const technicians = [
  {
    id: "cg",
    name: "Carlos Garcia",
    initials: "CG",
    category: "PC & Redes",
    title: "Tecnico PC & Redes",
    rating: 5,
    reviews: 61,
    price: 700,
    eta: 12,
    distance: 2,
    pro: true,
    verified: true,
    color: "blue",
    location: { x: 62, y: 34 },
    specialties: ["Laptop", "Redes", "Camaras IP", "Wi-Fi empresarial"],
    bio: "Soporte tecnico para oficinas, redes cableadas, Wi-Fi, laptops y mantenimiento preventivo.",
    completed: 184
  },
  {
    id: "jp",
    name: "Juan Perez",
    initials: "JP",
    category: "Electricidad",
    title: "Electricista residencial",
    rating: 4.9,
    reviews: 38,
    price: 800,
    eta: 8,
    distance: 1.2,
    pro: false,
    verified: true,
    color: "green",
    location: { x: 27, y: 30 },
    specialties: ["Instalaciones", "Paneles", "Inversores", "Emergencias"],
    bio: "Especialista en instalaciones residenciales, breakers, inversores y diagnostico electrico.",
    completed: 121
  },
  {
    id: "am",
    name: "Ana Martinez",
    initials: "AM",
    category: "Plomeria",
    title: "Plomeria general",
    rating: 4.8,
    reviews: 44,
    price: 650,
    eta: 16,
    distance: 2.7,
    pro: false,
    verified: true,
    color: "purple",
    location: { x: 72, y: 57 },
    specialties: ["Fugas", "Bombas", "Banos", "Tinacos"],
    bio: "Soluciones de plomeria para hogares, deteccion de fugas y reparaciones rapidas.",
    completed: 97
  },
  {
    id: "rv",
    name: "Roberto Vargas",
    initials: "RV",
    category: "Climatizacion",
    title: "A/C & Refrigeracion",
    rating: 4.7,
    reviews: 29,
    price: 900,
    eta: 18,
    distance: 3.1,
    pro: true,
    verified: true,
    color: "amber",
    location: { x: 29, y: 60 },
    specialties: ["Split", "Mantenimiento", "Refrigeracion", "Carga de gas"],
    bio: "Instalacion, limpieza profunda y reparacion de aire acondicionado residencial y comercial.",
    completed: 88
  }
];

export const serviceTypes = [
  "Reparacion de laptop",
  "Instalacion de red",
  "Instalacion electrica",
  "Reparacion de panel",
  "Plomeria general",
  "Mantenimiento A/C"
];

export const defaultJobs = [
  {
    id: "seed-1",
    technicianId: "cg",
    client: "Maria Rodriguez",
    title: "Reparacion de laptop",
    address: "Zona Colonial, Santo Domingo",
    description: "La laptop no enciende luego de una caida. Necesito diagnostico y posible reparacion.",
    urgency: "Urgente",
    status: "Pendiente",
    createdAt: "Hoy 11:00 AM",
    price: 700
  },
  {
    id: "seed-2",
    technicianId: "jp",
    client: "Maria Rodriguez",
    title: "Instalacion electrica",
    address: "Los Rios, Santo Domingo",
    description: "Instalar tomacorrientes nuevos y revisar breaker principal.",
    urgency: "Normal",
    status: "En progreso",
    createdAt: "Hoy 10:00 AM",
    price: 800
  },
  {
    id: "seed-3",
    technicianId: "rv",
    client: "Maria Rodriguez",
    title: "Instalacion A/C",
    address: "Piantini, Santo Domingo",
    description: "Servicio completado exitosamente.",
    urgency: "Normal",
    status: "Completado",
    createdAt: "Ayer",
    price: 900
  }
];
