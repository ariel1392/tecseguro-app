import { defaultJobs, technicians as seedTechnicians } from "../data/seedData.js";
import { isSupabaseConfigured, supabase } from "./supabaseClient.js";

const STORAGE_KEY = "tecseguro:jobs:v3";

function readLocalJobs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultJobs;
  } catch {
    return defaultJobs;
  }
}

function writeLocalJobs(jobs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
}

export async function listJobs() {
  if (!isSupabaseConfigured) return readLocalJobs();

  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data.map(fromSupabaseJob);
}

export async function listTechnicians() {
  if (!isSupabaseConfigured) return seedTechnicians;

  const { data, error } = await supabase
    .from("technicians")
    .select("*")
    .eq("verified", true)
    .order("rating", { ascending: false });

  if (error) throw error;
  return data.map(fromSupabaseTechnician);
}

export async function createJob(job) {
  if (!isSupabaseConfigured) {
    const jobs = [{ ...job, id: `job-${Date.now()}` }, ...readLocalJobs()];
    writeLocalJobs(jobs);
    return jobs[0];
  }

  const { data, error } = await supabase
    .from("jobs")
    .insert(toSupabaseJob(job))
    .select()
    .single();

  if (error) throw error;
  return fromSupabaseJob(data);
}

export async function updateJobStatus(id, status) {
  if (!isSupabaseConfigured) {
    const jobs = readLocalJobs().map((job) => (job.id === id ? { ...job, status } : job));
    writeLocalJobs(jobs);
    return jobs.find((job) => job.id === id);
  }

  const { data, error } = await supabase
    .from("jobs")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return fromSupabaseJob(data);
}

export function resetLocalDemo() {
  writeLocalJobs(defaultJobs);
}

function toSupabaseJob(job) {
  return {
    technician_id: job.technicianId,
    client_id: job.clientId,
    client_name: job.client,
    title: job.title,
    address: job.address,
    description: job.description,
    urgency: job.urgency,
    status: job.status,
    price: job.price
  };
}

function fromSupabaseJob(job) {
  return {
    id: job.id,
    technicianId: job.technician_id,
    clientId: job.client_id,
    client: job.client_name,
    title: job.title,
    address: job.address,
    description: job.description,
    urgency: job.urgency,
    status: job.status,
    createdAt: job.created_at ? new Date(job.created_at).toLocaleString("es-DO", { dateStyle: "medium", timeStyle: "short" }) : "Ahora",
    price: job.price
  };
}

function fromSupabaseTechnician(tech) {
  return {
    id: tech.id,
    profileId: tech.profile_id,
    name: tech.name,
    initials: tech.initials,
    category: tech.category,
    title: tech.title,
    rating: Number(tech.rating || 5),
    reviews: tech.reviews || 0,
    price: tech.price,
    eta: tech.eta || 15,
    distance: Number(tech.distance || 1),
    pro: Boolean(tech.pro),
    verified: Boolean(tech.verified),
    color: tech.color || "blue",
    location: { x: tech.location_x || 62, y: tech.location_y || 34 },
    specialties: tech.specialties?.length ? tech.specialties : ["Diagnostico", "Reparacion", "Instalacion"],
    bio: tech.bio || "Tecnico verificado disponible para servicios a domicilio.",
    completed: tech.completed || 0
  };
}
