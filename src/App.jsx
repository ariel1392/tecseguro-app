import { useEffect, useMemo, useState } from "react";
import { serviceTypes, technicians as seedTechnicians } from "./data/seedData.js";
import { createJob, listJobs, listTechnicians, updateJobStatus } from "./services/backend.js";
import { ensureProfile, getMyTechnicianProfile, getProfile, getSession, onAuthChange, signIn, signOut, signUp } from "./services/auth.js";
import { isSupabaseConfigured } from "./services/supabaseClient.js";
import { cx, money } from "./lib/format.js";

const clientRoutes = [
  ["discover", "Explorar", "ti-search"],
  ["map", "Mapa", "ti-map-2"],
  ["client-services", "Servicios", "ti-clipboard-list"],
  ["client-profile", "Perfil", "ti-user"]
];

const techRoutes = [
  ["tech-dashboard", "Panel", "ti-layout-dashboard"],
  ["tech-jobs", "Trabajos", "ti-tool"],
  ["tech-profile", "Perfil", "ti-id-badge-2"]
];

const initialUi = {
  role: "client",
  route: "discover",
  selectedTechnicianId: "cg",
  search: "",
  category: "Todos",
  urgency: "Normal",
  clientTab: "Activos",
  techTab: "Pendientes",
  availability: "Disponible"
};

export default function App() {
  const [ui, setUi] = useState(initialUi);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [myTechnician, setMyTechnician] = useState(null);
  const [technicians, setTechnicians] = useState(seedTechnicians);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    boot();
    return onAuthChange(async (nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        await loadAccount(nextSession.user);
      } else {
        setProfile(null);
        setMyTechnician(null);
        setJobs([]);
      }
    });
    // Initial auth bootstrap intentionally runs once; auth changes are handled by the subscription above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const selectedTech = useMemo(
    () => technicians.find((tech) => tech.id === ui.selectedTechnicianId) || technicians[0] || seedTechnicians[0],
    [technicians, ui.selectedTechnicianId]
  );

  const filteredTechs = useMemo(() => {
    const query = ui.search.trim().toLowerCase();
    return technicians.filter((tech) => {
      const inCategory = ui.category === "Todos" || tech.category === ui.category;
      const haystack = [tech.name, tech.category, tech.title, tech.specialties.join(" ")].join(" ").toLowerCase();
      return inCategory && (!query || haystack.includes(query));
    });
  }, [technicians, ui.category, ui.search]);

  async function boot() {
    setLoading(true);
    try {
      const currentSession = await getSession();
      setSession(currentSession);
      await refreshTechnicians();
      if (currentSession?.user) {
        await loadAccount(currentSession.user);
      }
    } catch (error) {
      setToast(error.message || "No se pudo iniciar la app");
    } finally {
      setLoading(false);
    }
  }

  async function loadAccount(user) {
    setLoading(true);
    setAccountError("");
    try {
      let nextProfile;
      nextProfile = await getProfile(user.id);
      if (!nextProfile) {
        nextProfile = await ensureProfile({
          user,
          fullName: user.user_metadata?.full_name || user.email,
          role: user.user_metadata?.role || "client"
        });
      }

      const technicianProfile = nextProfile.role === "technician" ? await getMyTechnicianProfile(user.id) : null;
      setProfile(nextProfile);
      setMyTechnician(technicianProfile);
      setUi((current) => ({
        ...current,
        role: nextProfile.role === "technician" ? "tech" : "client",
        route: nextProfile.role === "technician" ? "tech-dashboard" : "discover"
      }));
      await refreshTechnicians();
      await refreshJobs();
    } catch (error) {
      const message = error.message || "No se pudo cargar tu perfil";
      setAccountError(message);
      setToast(message);
    } finally {
      setLoading(false);
    }
  }

  async function repairProfile() {
    if (!session?.user) return;
    setLoading(true);
    setAccountError("");
    try {
      await ensureProfile({
        user: session.user,
        fullName: session.user.user_metadata?.full_name || session.user.email,
        role: session.user.user_metadata?.role || "client"
      });
      await loadAccount(session.user);
      setToast("Perfil reparado");
    } catch (error) {
      const message = error.message || "No se pudo reparar el perfil";
      setAccountError(message);
      setToast(message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshTechnicians() {
    const data = await listTechnicians();
    setTechnicians(data.length ? data : seedTechnicians);
    setUi((current) => {
      const exists = data.some((tech) => tech.id === current.selectedTechnicianId);
      return exists ? current : { ...current, selectedTechnicianId: data[0]?.id || "cg" };
    });
  }

  async function refreshJobs() {
    setJobs(await listJobs());
  }

  function patchUi(patch) {
    setUi((current) => ({ ...current, ...patch }));
  }

  function selectTech(id, route = "technician") {
    patchUi({ selectedTechnicianId: id, route });
  }

  async function handleLogin({ email, password }) {
    try {
      const nextSession = await signIn(email, password);
      setSession(nextSession);
      await loadAccount(nextSession.user);
      setToast("Sesion iniciada");
    } catch (error) {
      setToast(error.message || "No se pudo iniciar sesion");
    }
  }

  async function handleRegister(payload) {
    try {
      const data = await signUp(payload);
      if (!data.session) {
        setToast("Cuenta creada. Revisa tu correo o desactiva confirmacion de email para pruebas.");
        return;
      }
      setSession(data.session);
      await loadAccount(data.session.user);
      setToast("Cuenta creada");
    } catch (error) {
      setToast(error.message || "No se pudo crear la cuenta");
    }
  }

  async function handleLogout() {
    try {
      await signOut();
    } catch {
      localStorage.clear();
      sessionStorage.clear();
    }
    setSession(null);
    setProfile(null);
    setMyTechnician(null);
    setJobs([]);
    setAccountError("");
    setToast("Sesion cerrada");
  }

  async function submitRequest(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await createJob({
        technicianId: selectedTech.id,
        clientId: session.user.id,
        client: profile.full_name,
        title: form.get("title"),
        address: form.get("address"),
        description: form.get("description"),
        urgency: ui.urgency,
        status: "Pendiente",
        createdAt: "Ahora",
        price: selectedTech.price
      });
      setToast("Solicitud enviada al tecnico");
      patchUi({ route: "client-services", clientTab: "Activos" });
      await refreshJobs();
    } catch (error) {
      setToast(error.message || "No se pudo enviar la solicitud");
    }
  }

  async function setJobStatus(id, status) {
    try {
      await updateJobStatus(id, status);
      setToast("Estado actualizado");
      await refreshJobs();
    } catch (error) {
      setToast(error.message || "No se pudo actualizar");
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <AuthLayout toast={toast}>
        <div className="auth-card">
          <span className="kicker">Configuracion requerida</span>
          <h1>Conecta Supabase para usar login real</h1>
          <p>Agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env` y reinicia la app.</p>
        </div>
      </AuthLayout>
    );
  }

  if (!session) {
    return (
      <AuthLayout toast={toast}>
        <AuthView loading={loading} onLogin={handleLogin} onRegister={handleRegister} />
      </AuthLayout>
    );
  }

  if (!profile) {
    return (
      <AuthLayout toast={toast}>
        <div className="auth-card">
          <span className="kicker">Cargando cuenta</span>
          <h1>Preparando tu perfil</h1>
          <p>Estamos leyendo o creando tu perfil en Supabase.</p>
          {accountError && <p className="error-text">{accountError}</p>}
          <button className="soft-button full" type="button" onClick={handleLogout}>
            <Icon name="ti-logout" /> Cerrar sesion y volver al login
          </button>
          <button className="danger-button full" type="button" onClick={() => {
            localStorage.clear();
            sessionStorage.clear();
            window.location.reload();
          }}>
            <Icon name="ti-trash" /> Limpiar sesion local
          </button>
          <button className="primary-button full" type="button" onClick={() => loadAccount(session.user)}>
            <Icon name="ti-refresh" /> Reintentar cargar perfil
          </button>
          <button className="success-button full" type="button" onClick={repairProfile}>
            <Icon name="ti-tool" /> Reparar perfil de esta cuenta
          </button>
        </div>
      </AuthLayout>
    );
  }

  const context = {
    ui,
    jobs,
    loading,
    profile,
    myTechnician,
    technicians,
    selectedTech,
    filteredTechs,
    patchUi,
    selectTech,
    submitRequest,
    setJobStatus,
    logout: handleLogout
  };

  return (
    <>
      <div className="app-shell">
        <Sidebar {...context} />
        <main className="main">
          <RouteView {...context} />
        </main>
      </div>
      <Toast message={toast} />
    </>
  );
}

function AuthLayout({ children, toast }) {
  return (
    <>
      <main className="auth-screen">
        <section className="auth-hero">
          <span className="brand-mark"><Icon name="ti-shield-check" /></span>
          <span className="kicker">TecSeguro</span>
          <h1>Contrata tecnicos verificados con seguimiento real.</h1>
          <p>Clientes crean solicitudes, tecnicos reciben trabajos y cada cuenta ve solo sus propios servicios.</p>
        </section>
        {children}
      </main>
      <Toast message={toast} />
    </>
  );
}

function AuthView({ loading, onLogin, onRegister }) {
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("client");

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      email: form.get("email"),
      password: form.get("password"),
      fullName: form.get("fullName"),
      phone: form.get("phone"),
      category: form.get("category"),
      role
    };
    if (mode === "login") onLogin(payload);
    else onRegister(payload);
  }

  return (
    <form className="auth-card" onSubmit={submit}>
      <div className="tabs auth-tabs">
        <button className={cx(mode === "login" && "active")} type="button" onClick={() => setMode("login")}>Entrar</button>
        <button className={cx(mode === "register" && "active")} type="button" onClick={() => setMode("register")}>Crear cuenta</button>
      </div>

      {mode === "register" && (
        <>
          <label>Nombre completo
            <input name="fullName" required placeholder="Ej. Maria Rodriguez" />
          </label>
          <label>Telefono
            <input name="phone" placeholder="Ej. 809-000-0000" />
          </label>
          <div>
            <span className="form-label">Tipo de cuenta</span>
            <div className="segmented">
              <button className={cx(role === "client" && "active")} type="button" onClick={() => setRole("client")}>Cliente</button>
              <button className={cx(role === "technician" && "active")} type="button" onClick={() => setRole("technician")}>Tecnico</button>
            </div>
          </div>
          {role === "technician" && (
            <label>Categoria principal
              <select name="category">
                <option>PC & Redes</option>
                <option>Electricidad</option>
                <option>Plomeria</option>
                <option>Climatizacion</option>
              </select>
            </label>
          )}
        </>
      )}

      <label>Email
        <input name="email" type="email" required placeholder="tu@email.com" />
      </label>
      <label>Contrasena
        <input name="password" type="password" required minLength={6} placeholder="Minimo 6 caracteres" />
      </label>

      <button className="primary-button full" type="submit" disabled={loading}>
        <Icon name={mode === "login" ? "ti-login" : "ti-user-plus"} /> {mode === "login" ? "Entrar" : "Crear cuenta"}
      </button>
      <p className="auth-note">Para pruebas, en Supabase Auth desactiva email confirmation o confirma el correo antes de entrar.</p>
    </form>
  );
}

function Sidebar({ ui, filteredTechs, patchUi, profile, myTechnician, logout }) {
  const isClient = ui.role === "client";
  const routes = isClient ? clientRoutes : techRoutes;
  const displayName = profile?.full_name || "TecSeguro";
  const initials = initialsFrom(displayName);

  return (
    <aside className="sidebar">
      <button className="brand" type="button" onClick={() => patchUi({ route: isClient ? "discover" : "tech-dashboard" })}>
        <span className="brand-mark"><Icon name="ti-shield-check" /></span>
        <span><strong>TecSeguro</strong><small>{displayName}</small></span>
      </button>

      <div className="account-chip">
        <span className="account-avatar">{initials}</span>
        <div className="account-copy">
          <strong>{isClient ? "Cliente" : "Tecnico"}</strong>
          <small>{isClient ? "Contrata servicios" : myTechnician?.title || "Perfil tecnico"}</small>
        </div>
      </div>

      <nav className="nav">
        {routes.map(([route, label, icon]) => (
          <button key={route} className={cx("nav-item", ui.route === route && "active")} type="button" onClick={() => patchUi({ route })}>
            <Icon name={icon} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <button className="soft-button full" type="button" onClick={logout}><Icon name="ti-logout" /> Cerrar sesion</button>

      <div className="sidebar-card">
        <span className="live-dot" />
        <div>
          <strong>{isClient ? `${filteredTechs.length} tecnicos disponibles` : "Disponible"}</strong>
          <small>{isClient ? "Santo Domingo ahora" : "Estado visible para clientes"}</small>
        </div>
      </div>
    </aside>
  );
}

function RouteView(props) {
  const routes = {
    discover: <DiscoverView {...props} />,
    map: <MapView {...props} />,
    technician: <TechnicianView {...props} />,
    request: <RequestView {...props} />,
    "client-services": <ServicesView {...props} />,
    "client-profile": <ClientProfileView {...props} />,
    "tech-dashboard": <TechDashboardView {...props} />,
    "tech-jobs": <TechJobsView {...props} />,
    "tech-profile": <TechProfileView {...props} />
  };

  return routes[props.ui.route] || routes.discover;
}

function PageHeader({ kicker, title, action, ui, patchUi, profile }) {
  const displayName = profile?.full_name || "TecSeguro";
  return (
    <header className="page-header">
      <div>
        <span className="kicker">{kicker}</span>
        <h1>{title}</h1>
      </div>
      <div className="header-actions">
        {action}
        <button className="avatar-button" type="button" onClick={() => patchUi({ route: ui.role === "client" ? "client-profile" : "tech-profile" })}>
          {initialsFrom(displayName)}
        </button>
      </div>
    </header>
  );
}

function DiscoverView(props) {
  const { ui, patchUi, filteredTechs, technicians, selectedTech, selectTech, profile } = props;
  const categories = ["Todos", ...new Set(technicians.map((tech) => tech.category))];

  return (
    <>
      <PageHeader
        kicker="Cliente"
        title="Encuentra ayuda tecnica confiable"
        ui={ui}
        patchUi={patchUi}
        profile={profile}
      />
      <section className="hero-grid">
        <div className="hero-panel">
          <div className="hero-content">
            <span className="kicker">Servicio bajo demanda</span>
            <h2>Tecnicos verificados cerca de ti, con precio claro y seguimiento del servicio.</h2>
            <p className="hero-copy">Solicita, confirma y da seguimiento al trabajo desde una sola cuenta. Cada servicio queda registrado para cliente y tecnico.</p>
            <div className="search-bar">
              <Icon name="ti-search" />
              <input value={ui.search} placeholder="Busca laptop, red, electricidad, plomeria..." onChange={(event) => patchUi({ search: event.target.value })} />
            </div>
            <div className="chip-row">
              {categories.map((category) => (
                <button key={category} className={cx("chip", ui.category === category && "active")} type="button" onClick={() => patchUi({ category })}>{category}</button>
              ))}
            </div>
          </div>
          <div className="hero-stats">
            <div><strong>4.9</strong><small>rating promedio</small></div>
            <div><strong>12 min</strong><small>llegada media</small></div>
            <div><strong>RD$700</strong><small>desde</small></div>
          </div>
        </div>
        <MapPanel {...props} />
      </section>
      <TrustStrip />
      <section className="content-grid">
        <div className="panel">
          <PanelHeading title="Tecnicos recomendados" meta={`${filteredTechs.length} resultados`} />
          <div className="stack">
            {filteredTechs.length ? filteredTechs.map((tech) => <TechnicianCard key={tech.id} tech={tech} selected={tech.id === selectedTech.id} selectTech={selectTech} />) : <EmptyState>No encontramos tecnicos con ese filtro.</EmptyState>}
          </div>
        </div>
        <RequestPreview {...props} />
      </section>
    </>
  );
}

function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="Garantias del servicio">
      <div><Icon name="ti-shield-check" /><strong>Tecnicos verificados</strong><span>Perfiles revisados y visibles antes de contratar.</span></div>
      <div><Icon name="ti-receipt" /><strong>Solicitud registrada</strong><span>Cada trabajo queda guardado con estado e historial.</span></div>
      <div><Icon name="ti-route" /><strong>Seguimiento claro</strong><span>Pendiente, confirmado, en progreso y completado.</span></div>
    </section>
  );
}

function TechnicianCard({ tech, selected, selectTech, compact = false }) {
  return (
    <article className={cx("tech-card", selected && "selected")}>
      <button className="tech-main" type="button" onClick={() => selectTech(tech.id)}>
        <span className={`tech-avatar tone-${tech.color}`}>{tech.initials}</span>
        <span className="tech-copy">
          <strong>{tech.name}</strong>
          <small>{tech.title} · {tech.distance} km · {tech.eta} min</small>
          <span className="badge-row">
            {tech.verified && <Badge tone="success"><Icon name="ti-shield-check" /> Verificado</Badge>}
            {tech.pro && <Badge tone="orange"><Icon name="ti-crown" /> PRO</Badge>}
            <Badge tone="warning"><Icon name="ti-star-filled" /> {tech.rating.toFixed(1)} ({tech.reviews})</Badge>
          </span>
        </span>
      </button>
      <div className="tech-side">
        <strong>{money(tech.price)}</strong>
        <small>por hora</small>
        {!compact && <button className="tiny-button" type="button" onClick={() => selectTech(tech.id, "request")}>Solicitar</button>}
      </div>
    </article>
  );
}

function MapPanel({ selectedTech, selectTech, patchUi, technicians }) {
  return (
    <section className="map-panel">
      <div className="map-canvas">
        <span className="road road-a" /><span className="road road-b" /><span className="road road-c" />
        <span className="road-v road-d" /><span className="road-v road-e" /><span className="road-v road-f" />
        <svg className="route-line" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="42" y1="46" x2={selectedTech.location.x} y2={selectedTech.location.y} />
        </svg>
        <span className="client-pin" style={{ left: "42%", top: "46%" }}><Icon name="ti-home" /></span>
        {technicians.map((tech) => (
          <button key={tech.id} className={cx("map-tech", `tone-${tech.color}`, tech.id === selectedTech.id && "active")} style={{ left: `${tech.location.x}%`, top: `${tech.location.y}%` }} type="button" onClick={() => selectTech(tech.id)}>
            {tech.initials}
          </button>
        ))}
      </div>
      <div className="map-summary">
        <div>
          <span className="kicker">Ruta estimada</span>
          <strong>{selectedTech.name}</strong>
          <small>{selectedTech.eta} min · {selectedTech.distance} km · {money(selectedTech.price)}/h</small>
        </div>
        <button className="primary-button" type="button" onClick={() => patchUi({ route: "request" })}><Icon name="ti-send" /> Solicitar</button>
      </div>
    </section>
  );
}

function RequestPreview({ selectedTech, patchUi }) {
  return (
    <aside className="panel detail-panel">
      <div className="tech-profile-mini">
        <span className={`tech-avatar large tone-${selectedTech.color}`}>{selectedTech.initials}</span>
        <div>
          <h3>{selectedTech.name}</h3>
          <p>{selectedTech.bio}</p>
        </div>
      </div>
      <div className="metric-grid two">
        <Metric label="Servicios" value={selectedTech.completed} />
        <Metric label="Precio" value={money(selectedTech.price)} />
      </div>
      <div className="chip-row compact">
        {selectedTech.specialties.map((item) => <span className="chip static" key={item}>{item}</span>)}
      </div>
      <button className="primary-button full" type="button" onClick={() => patchUi({ route: "request" })}><Icon name="ti-calendar-plus" /> Crear solicitud</button>
    </aside>
  );
}

function TechnicianView(props) {
  const { ui, patchUi, selectedTech, profile } = props;
  return (
    <>
      <PageHeader kicker="Perfil tecnico" title={selectedTech.name} ui={ui} patchUi={patchUi} profile={profile} action={<button className="soft-button" type="button" onClick={() => patchUi({ route: "discover" })}><Icon name="ti-arrow-left" /> Volver</button>} />
      <section className="profile-layout">
        <div className="panel profile-hero">
          <span className={`tech-avatar xlarge tone-${selectedTech.color}`}>{selectedTech.initials}</span>
          <div>
            <span className="kicker">{selectedTech.category}</span>
            <h2>{selectedTech.title}</h2>
            <p>{selectedTech.bio}</p>
            <div className="badge-row">
              <Badge tone="success"><Icon name="ti-shield-check" /> Identidad verificada</Badge>
              {selectedTech.pro && <Badge tone="orange"><Icon name="ti-crown" /> Tecnico PRO</Badge>}
              <Badge tone="warning"><Icon name="ti-star-filled" /> {selectedTech.rating.toFixed(1)} de {selectedTech.reviews} resenas</Badge>
            </div>
          </div>
        </div>
        <div className="panel">
          <div className="metric-grid">
            <Metric label="Llegada" value={`${selectedTech.eta} min`} />
            <Metric label="Distancia" value={`${selectedTech.distance} km`} />
            <Metric label="Precio" value={money(selectedTech.price)} />
            <Metric label="Completados" value={selectedTech.completed} />
          </div>
        </div>
      </section>
      <section className="content-grid">
        <MapPanel {...props} />
        <div className="panel">
          <PanelHeading title="Especialidades" meta="Disponibilidad hoy" />
          <div className="specialty-list">{selectedTech.specialties.map((item) => <span key={item}><Icon name="ti-check" /> {item}</span>)}</div>
          <button className="primary-button full" type="button" onClick={() => patchUi({ route: "request" })}><Icon name="ti-send" /> Solicitar a {selectedTech.name.split(" ")[0]}</button>
        </div>
      </section>
    </>
  );
}

function RequestView({ ui, patchUi, selectedTech, submitRequest, profile }) {
  return (
    <>
      <PageHeader kicker="Nueva solicitud" title="Describe el trabajo que necesitas" ui={ui} patchUi={patchUi} profile={profile} />
      <section className="content-grid">
        <form className="panel form-panel" onSubmit={submitRequest}>
          <div className="selected-tech-strip">
            <span className={`tech-avatar tone-${selectedTech.color}`}>{selectedTech.initials}</span>
            <div><strong>{selectedTech.name}</strong><small>{selectedTech.title} · {selectedTech.eta} min · {money(selectedTech.price)}/h</small></div>
          </div>
          <label>Tipo de servicio
            <select name="title" required>{serviceTypes.map((type) => <option key={type}>{type}</option>)}</select>
          </label>
          <label>Descripcion
            <textarea name="description" required placeholder="Ejemplo: laptop no enciende, necesito diagnostico hoy." />
          </label>
          <label>Direccion
            <input name="address" required placeholder="Calle, sector, ciudad" />
          </label>
          <div>
            <span className="form-label">Urgencia</span>
            <div className="segmented">
              {["Normal", "Urgente", "Emergencia"].map((item) => (
                <button key={item} className={cx(ui.urgency === item && "active")} type="button" onClick={() => patchUi({ urgency: item })}>{item}</button>
              ))}
            </div>
          </div>
          <button className="primary-button full" type="submit"><Icon name="ti-send" /> Enviar solicitud</button>
        </form>
        <RequestPreview selectedTech={selectedTech} patchUi={patchUi} />
      </section>
    </>
  );
}

function ServicesView({ ui, patchUi, jobs, loading, setJobStatus, technicians, profile }) {
  const filtered = jobs.filter((job) => {
    if (ui.clientTab === "Activos") return ["Pendiente", "Confirmado", "En progreso"].includes(job.status);
    if (ui.clientTab === "Historial") return job.status === "Completado";
    return job.status === "Cancelado";
  });

  return (
    <>
      <PageHeader kicker="Cliente" title="Mis servicios" ui={ui} patchUi={patchUi} profile={profile} />
      <section className="panel">
        <Tabs items={["Activos", "Historial", "Cancelados"]} active={ui.clientTab} onChange={(clientTab) => patchUi({ clientTab })} />
        <div className="stack">
          {loading ? <EmptyState>Cargando servicios...</EmptyState> : filtered.length ? filtered.map((job) => <ClientJobCard key={job.id} job={job} setJobStatus={setJobStatus} patchUi={patchUi} technicians={technicians} />) : <EmptyState>No hay servicios en esta vista.</EmptyState>}
        </div>
      </section>
    </>
  );
}

function ClientJobCard({ job, setJobStatus, patchUi, technicians }) {
  const tech = technicians.find((item) => item.id === job.technicianId);
  return (
    <article className="job-card">
      <div>
        <div className="job-title-line"><h3>{job.title}</h3><StatusPill status={job.status} /></div>
        <p>{job.createdAt} · {job.address}</p>
        <p>{job.description}</p>
        <div className="badge-row"><Badge tone="orange">{job.urgency}</Badge><Badge tone="success">{tech?.name || "Tecnico"}</Badge></div>
      </div>
      <div className="job-actions">
        {job.status === "Pendiente" && <button className="danger-button" type="button" onClick={() => setJobStatus(job.id, "Cancelado")}><Icon name="ti-x" /> Cancelar</button>}
        {job.status === "En progreso" && <button className="primary-button" type="button" onClick={() => setJobStatus(job.id, "Completado")}><Icon name="ti-star" /> Valorar</button>}
        <button className="soft-button" type="button" onClick={() => patchUi({ route: "map" })}><Icon name="ti-map-pin" /> Ver mapa</button>
      </div>
    </article>
  );
}

function TechDashboardView({ ui, patchUi, jobs, loading, setJobStatus, profile, myTechnician }) {
  const pending = jobs.filter((job) => job.status === "Pendiente");
  const active = jobs.filter((job) => ["Confirmado", "En progreso"].includes(job.status));

  return (
    <>
      <PageHeader kicker="Tecnico" title="Panel operativo" ui={ui} patchUi={patchUi} profile={profile} action={<button className="status-button" type="button" onClick={() => patchUi({ route: "tech-profile" })}><span className="live-dot" /> Disponible</button>} />
      <section className="metric-grid dashboard">
        <Metric label="Ingresos mes" value={money(active.reduce((total, job) => total + Number(job.price || 0), 0))} />
        <Metric label="Servicios" value={jobs.length} />
        <Metric label="Rating" value="5.0" />
        <Metric label="Pendientes" value={pending.length} />
      </section>
      {!myTechnician && <EmptyState>Tu cuenta tecnica aun no tiene perfil de tecnico. Cierra sesion y registrate como Tecnico, o ejecuta el schema real.</EmptyState>}
      <section className="content-grid">
        <div className="panel">
          <PanelHeading title="Solicitudes entrantes" meta={`${pending.length} por revisar`} />
          <div className="stack">{loading ? <EmptyState>Cargando...</EmptyState> : pending.length ? pending.map((job) => <TechRequestCard key={job.id} job={job} setJobStatus={setJobStatus} />) : <EmptyState>No hay solicitudes pendientes.</EmptyState>}</div>
        </div>
        <div className="panel">
          <PanelHeading title="Trabajo activo" meta={`${active.length} en agenda`} />
          <div className="stack">{active.length ? active.map((job) => <TechJobCard key={job.id} job={job} setJobStatus={setJobStatus} />) : <EmptyState>No tienes trabajos activos.</EmptyState>}</div>
        </div>
      </section>
    </>
  );
}

function TechJobsView({ ui, patchUi, jobs, setJobStatus, profile }) {
  const filtered = jobs.filter((job) => {
    if (ui.techTab === "Pendientes") return job.status === "Pendiente";
    if (ui.techTab === "Activos") return ["Confirmado", "En progreso"].includes(job.status);
    return job.status === "Completado";
  });

  return (
    <>
      <PageHeader kicker="Tecnico" title="Mis trabajos" ui={ui} patchUi={patchUi} profile={profile} />
      <section className="panel">
        <Tabs items={["Pendientes", "Activos", "Historial"]} active={ui.techTab} onChange={(techTab) => patchUi({ techTab })} />
        <div className="stack">{filtered.length ? filtered.map((job) => <TechJobCard key={job.id} job={job} setJobStatus={setJobStatus} />) : <EmptyState>No hay trabajos en esta vista.</EmptyState>}</div>
      </section>
    </>
  );
}

function TechRequestCard({ job, setJobStatus }) {
  return (
    <article className="job-card highlight">
      <div>
        <div className="job-title-line"><h3>{job.title}</h3><Badge tone="orange">{job.urgency}</Badge></div>
        <p>{job.client} · {job.address} · {job.createdAt}</p>
        <p>{job.description}</p>
      </div>
      <div className="job-actions">
        <button className="danger-button" type="button" onClick={() => setJobStatus(job.id, "Cancelado")}><Icon name="ti-x" /> Rechazar</button>
        <button className="primary-button" type="button" onClick={() => setJobStatus(job.id, "Confirmado")}><Icon name="ti-check" /> Aceptar</button>
      </div>
    </article>
  );
}

function TechJobCard({ job, setJobStatus }) {
  return (
    <article className="job-card">
      <div>
        <div className="job-title-line"><h3>{job.title}</h3><StatusPill status={job.status} /></div>
        <p>{job.client} · {job.address}</p>
        <p>{job.description}</p>
      </div>
      <div className="job-actions">
        {job.status === "Pendiente" && <button className="primary-button" type="button" onClick={() => setJobStatus(job.id, "Confirmado")}>Aceptar</button>}
        {job.status === "Confirmado" && <button className="primary-button" type="button" onClick={() => setJobStatus(job.id, "En progreso")}>Iniciar</button>}
        {job.status === "En progreso" && <button className="success-button" type="button" onClick={() => setJobStatus(job.id, "Completado")}>Cerrar</button>}
        <button className="soft-button" type="button"><Icon name="ti-phone" /> Llamar</button>
      </div>
    </article>
  );
}

function ClientProfileView({ ui, patchUi, jobs, profile }) {
  const active = jobs.filter((job) => ["Pendiente", "Confirmado", "En progreso"].includes(job.status)).length;
  return (
    <>
      <PageHeader kicker="Cuenta" title={profile.full_name} ui={ui} patchUi={patchUi} profile={profile} />
      <section className="profile-layout">
        <div className="panel profile-hero">
          <button className="avatar-button large" type="button">{initialsFrom(profile.full_name)}</button>
          <div>
            <span className="kicker">Cliente verificado</span>
            <h2>{profile.full_name}</h2>
            <p>{profile.city || "Santo Domingo"} · {jobs.length} servicios registrados · cuenta autenticada.</p>
          </div>
        </div>
        <div className="metric-grid">
          <Metric label="Servicios" value={jobs.length} />
          <Metric label="Activos" value={active} />
          <Metric label="Rol" value="Cliente" />
          <Metric label="Zona" value="SD" />
        </div>
      </section>
    </>
  );
}

function TechProfileView({ ui, patchUi, profile, myTechnician }) {
  return (
    <>
      <PageHeader kicker="Cuenta tecnica" title={profile.full_name} ui={ui} patchUi={patchUi} profile={profile} />
      <section className="profile-layout">
        <div className="panel profile-hero">
          <span className={`tech-avatar xlarge tone-${myTechnician?.color || "blue"}`}>{initialsFrom(profile.full_name)}</span>
          <div>
            <span className="kicker">Tecnico autenticado</span>
            <h2>{myTechnician?.title || "Perfil tecnico"}</h2>
            <p>{myTechnician?.bio || "Perfil creado con Supabase Auth. Los clientes podran enviarte solicitudes."}</p>
            <div className="badge-row">
              <Badge tone="success">Verificado</Badge>
              <Badge tone="orange">{myTechnician?.category || "Tecnico"}</Badge>
              <Badge tone="warning">5.0 rating</Badge>
            </div>
          </div>
        </div>
        <div className="panel">
          <PanelHeading title="Backend" meta="Estado" />
          <div className="backend-note">Supabase conectado · RLS por usuario · trabajos ligados a tu cuenta.</div>
        </div>
      </section>
    </>
  );
}

function MapView(props) {
  const sorted = props.technicians.slice().sort((a, b) => a.eta - b.eta);
  return (
    <>
      <PageHeader kicker="Mapa" title="Tecnicos cerca de ti" ui={props.ui} patchUi={props.patchUi} profile={props.profile} />
      <section className="content-grid reverse">
        <MapPanel {...props} />
        <div className="panel">
          <PanelHeading title="Ordenados por llegada" meta="Tiempo estimado" />
          <div className="stack">{sorted.map((tech) => <TechnicianCard key={tech.id} tech={tech} compact selected={tech.id === props.selectedTech.id} selectTech={props.selectTech} />)}</div>
        </div>
      </section>
    </>
  );
}

function Tabs({ items, active, onChange }) {
  return <div className="tabs">{items.map((item) => <button key={item} className={cx(active === item && "active")} type="button" onClick={() => onChange(item)}>{item}</button>)}</div>;
}

function PanelHeading({ title, meta }) {
  return <div className="panel-heading"><h3>{title}</h3><span>{meta}</span></div>;
}

function Metric({ label, value }) {
  return <div className="metric-card"><span>{label}</span><strong>{value}</strong></div>;
}

function Badge({ children, tone = "neutral" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function StatusPill({ status }) {
  const tone = status === "Completado" ? "success" : status === "Cancelado" ? "danger" : status === "Pendiente" ? "warning" : "orange";
  return <Badge tone={tone}>{status}</Badge>;
}

function EmptyState({ children }) {
  return <div className="empty-state">{children}</div>;
}

function Toast({ message }) {
  return <div className={cx("toast", message && "is-visible")} role="status" aria-live="polite">{message}</div>;
}

function Icon({ name }) {
  return <i className={`ti ${name}`} aria-hidden="true" />;
}

function initialsFrom(name = "") {
  return name.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "TS";
}
