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

    const texto = await respuesta.text();
    let data = null;
    if (texto) {
      try {
        data = JSON.parse(texto);
      } catch {
        data = texto;
      }
    }

    if (!respuesta.ok) {
      const error = new Error(
        `Error ${respuesta.status} ${respuesta.statusText || ''} al comunicarse con ${url}.`.trim()
      );
      error.status = respuesta.status;
      error.statusText = respuesta.statusText;
      throw error;
    }

    return {
      data,
      status: respuesta.status,
      statusText: respuesta.statusText || 'OK',
    };
  },

  obtenerTodos(recurso) {
    return this.solicitar(recurso);
  },

  obtenerPorId(recurso, id) {
    return this.solicitar(`${recurso}/${encodeURIComponent(id)}`);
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
    return this.actualizar(recurso, id, {
      deletedAt: new Date().toISOString(),
    });
  },

  restaurar(recurso, id) {
    return this.actualizar(recurso, id, {
      deletedAt: null,
    });
  },

  eliminarPermanente(recurso, id) {
    return this.solicitar(`${recurso}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
