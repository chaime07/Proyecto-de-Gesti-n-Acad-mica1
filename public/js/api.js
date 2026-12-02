const api = {
  async solicitar(ruta, opciones = {}) {
    const url = `${API_BASE_URL}/${ruta}`;

    const respuesta = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(opciones.headers || {}),
      },
      ...opciones,
    });

    if (!respuesta.ok) {
      throw new Error(`Error ${respuesta.status} al comunicarse con ${url}.`);
    }

    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : null;
  },

  obtenerTodos(recurso) {
    return this.solicitar(recurso);
  },

  crear(recurso, datos) {
    const payload = { ...datos };
    delete payload.id;

    return this.solicitar(recurso, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  actualizar(recurso, id, datos) {
    const payload = { ...datos };
    delete payload.id;

    return this.solicitar(`${recurso}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  eliminar(recurso, id) {
    return this.solicitar(`${recurso}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
