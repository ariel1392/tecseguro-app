import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="error-screen">
        <section>
          <span className="kicker">Error de carga</span>
          <h1>No se pudo abrir TecSeguro</h1>
          <p>{this.state.error.message}</p>
          <p>Reinicia el servidor con <strong>npm run start</strong> y abre <strong>http://localhost:5174</strong>.</p>
        </section>
      </main>
    );
  }
}
