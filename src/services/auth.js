import { isSupabaseConfigured, supabase } from "./supabaseClient.js";

export async function getSession() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthChange(callback) {
  if (!isSupabaseConfigured) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
}

export async function signUp({ email, password, fullName, role, phone, category }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role
      }
    }
  });
  if (error) throw error;

  if (data.session?.user) {
    await ensureProfile({ user: data.session.user, fullName, role, phone, category });
  }

  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getMyTechnicianProfile(userId) {
  const { data, error } = await supabase
    .from("technicians")
    .select("*")
    .eq("profile_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function ensureProfile({ user, fullName, role, phone = "", category = "PC & Redes" }) {
  const profile = {
    id: user.id,
    full_name: fullName || user.user_metadata?.full_name || user.email,
    role: role || user.user_metadata?.role || "client",
    phone,
    city: "Santo Domingo"
  };

  const { error } = await supabase.from("profiles").upsert(profile);
  if (error) throw error;

  if (profile.role === "technician") {
    const technicianId = `tech-${user.id.slice(0, 8)}`;
    const initials = profile.full_name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const { error: technicianError } = await supabase.from("technicians").upsert({
      id: technicianId,
      profile_id: user.id,
      name: profile.full_name,
      initials: initials || "TC",
      category,
      title: category === "PC & Redes" ? "Tecnico PC & Redes" : `Tecnico de ${category}`,
      price: 700,
      eta: 15,
      distance: 1.5,
      pro: false,
      verified: true,
      color: "blue",
      location_x: 58,
      location_y: 38,
      specialties: ["Diagnostico", "Reparacion", "Instalacion"],
      bio: "Tecnico verificado disponible para servicios a domicilio."
    });
    if (technicianError) throw technicianError;
  }

  return profile;
}
