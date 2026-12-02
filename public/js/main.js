let recursoActual = 'programas';
let registroEditandoId = null;
const datosCache = {};

const menuRecursos = document.getElementById('menu-recursos');
const tituloRecurso = document.getElementById('titulo-recurso');
const contadorRegistros = document.getElementById('contador-registros');
const filtroBusqueda = document.getElementById('filtro-busqueda');
const btnNuevo = document.getElementById('btn-nuevo');
const alertaGlobal = document.getElementById('alerta');

const tablaCabecera = document.getElementById('tabla-cabecera');
const tablaCuerpo = document.getElementById('tabla-cuerpo');
const estadoVacio = document.getElementById('estado-vacio');

const modalBackdrop = document.getElementById('modal-backdrop');
const tituloModal = document.getElementById('titulo-modal');
const alertaModal = document.getElementById('alerta-modal');
const formRecurso = document.getElementById('recurso-form');
const camposFormulario = document.getElementById('campos-formulario');
const btnGuardar = document.getElementById('btn-guardar');
const btnCerrarModal = document.getElementById('btn-cerrar-modal');
const btnCancelarModal = document.getElementById('btn-cancelar-modal');

let alertaTimer = null;

function escaparHTML(valor = '') {
  const div = document.createElement('div');
  div.textContent = String(valor);
  return div.innerHTML;
}

function normalizarTexto(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function mostrarAlerta(mensaje, tipo = 'success') {
  clearTimeout(alertaTimer);
  alertaGlobal.textContent = mensaje;
  alertaGlobal.className = `alert ${tipo}`;
  alertaGlobal.hidden = false;

  alertaTimer = setTimeout(() => {
    alertaGlobal.hidden = true;
  }, 4000);
}

function mostrarAlertaModal(mensaje, tipo = 'error') {
  if (!mensaje) {
    alertaModal.hidden = true;
    alertaModal.textContent = '';
    return;
  }

  alertaModal.textContent = mensaje;
  alertaModal.className = `alert ${tipo}`;
  alertaModal.hidden = false;
}

function buscarPorId(recurso, id) {
  const lista = datosCache[recurso] || [];
  return lista.find((item) => String(item.id) === String(id)) || null;
}

function obtenerNombreRelacion(recursoRelacionado, id) {
  if (id === undefined || id === null || id === '') {
    return 'Sin asignar';
  }

  const registro = buscarPorId(recursoRelacionado, id);
  if (!registro) {
    return 'No encontrado';
  }

  if (recursoRelacionado === 'instructores' || recursoRelacionado === 'aprendices') {
    return `${registro.nombres} ${registro.apellidos}`.trim();
  }

  if (recursoRelacionado === 'cursos') {
    return registro.nombre;
  }

  if (recursoRelacionado === 'matriculas') {
    const nombreAprendiz = obtenerNombreRelacion('aprendices', registro.aprendizId);
    const nombreCurso = obtenerNombreRelacion('cursos', registro.cursoId);
    return `${nombreAprendiz} - ${nombreCurso}`;
  }

  return String(registro.id);
}

function obtenerValorLegible(campo, registro) {
  const valor = registro[campo.nombre];

  if (campo.tipo === 'relacion') {
    return obtenerNombreRelacion(campo.recursoRelacionado, valor);
  }

  if (campo.tipo === 'checkbox') {
    return valor ? 'Activo' : 'Inactivo';
  }

  if (valor === undefined || valor === null || valor === '') {
    return '-';
  }

  return String(valor);
}

function esEstadoPositivo(valor) {
  if (typeof valor === 'boolean') {
    return valor;
  }
  const normalizado = normalizarTexto(valor);
  return ['activo', 'disponible', 'matriculado', 'en curso', 'finalizado'].includes(normalizado);
}

async function cargarDatosRecurso() {
  const config = RECURSOS_CONFIG[recursoActual];
  tituloRecurso.textContent = config.titulo;
  btnNuevo.textContent = `+ Nuevo ${config.singular}`;
  contadorRegistros.textContent = 'Cargando registros...';
  estadoVacio.hidden = true;

  const recursosACargar = Array.from(new Set([recursoActual, ...(config.relaciones || [])]));

  try {
    const resultados = await Promise.all(
      recursosACargar.map(async (recurso) => {
        const datos = await api.obtenerTodos(recurso);
        return { recurso, datos: Array.isArray(datos) ? datos : [] };
      })
    );

    resultados.forEach(({ recurso, datos }) => {
      datosCache[recurso] = datos;
    });

    renderizarTabla();
  } catch (error) {
    datosCache[recursoActual] = [];
    tablaCabecera.innerHTML = '';
    tablaCuerpo.innerHTML = '';
    contadorRegistros.textContent = 'Error de conexión';
    estadoVacio.innerHTML = `No se pudo conectar con <strong>${escaparHTML(API_BASE_URL)}</strong>. Verifica que <code>npm start</code> (en <strong>servidor</strong>) y <code>node proxy.js</code> (en <strong>public</strong>) estén ejecutándose.`;
    estadoVacio.hidden = false;
    mostrarAlerta(error.message || 'Error al cargar los datos.', 'error');
  }
}

function renderizarTabla() {
  const config = RECURSOS_CONFIG[recursoActual];
  const registros = datosCache[recursoActual] || [];
  const termino = normalizarTexto(filtroBusqueda.value);

  const columnasHTML = config.campos
    .map((campo) => `<th>${escaparHTML(campo.etiquetaTabla || campo.etiqueta)}</th>`)
    .join('');

  tablaCabecera.innerHTML = `<tr>${columnasHTML}<th>Acciones</th></tr>`;

  const filtrados = registros.filter((registro) => {
    if (!termino) return true;
    return config.campos.some((campo) =>
      normalizarTexto(obtenerValorLegible(campo, registro)).includes(termino)
    );
  });

  contadorRegistros.textContent = `Mostrando ${filtrados.length} de ${registros.length} registros`;

  if (filtrados.length === 0) {
    tablaCuerpo.innerHTML = '';
    estadoVacio.textContent =
      registros.length === 0
        ? `No hay ${config.titulo.toLowerCase()} registrados todavía.`
        : 'No se encontraron registros con ese criterio de búsqueda.';
    estadoVacio.hidden = false;
    return;
  }

  estadoVacio.hidden = true;

  tablaCuerpo.innerHTML = filtrados
    .map((registro) => {
      const celdas = config.campos
        .map((campo) => {
          const texto = obtenerValorLegible(campo, registro);

          if (campo.nombre === 'estado') {
            const claseBadge = esEstadoPositivo(registro[campo.nombre])
              ? 'badge-active'
              : 'badge-inactive';
            return `<td><span class="badge ${claseBadge}">${escaparHTML(texto)}</span></td>`;
          }

          return `<td>${escaparHTML(texto)}</td>`;
        })
        .join('');

      const idSeguro = escaparHTML(String(registro.id));
      return `
        <tr>
          ${celdas}
          <td>
            <div class="table-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-accion="editar" data-id="${idSeguro}">
                Editar
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${idSeguro}">
                Eliminar
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function construirFormulario(registro = null) {
  const config = RECURSOS_CONFIG[recursoActual];
  camposFormulario.innerHTML = '';

  config.campos.forEach((campo) => {
    const contenedor = document.createElement('div');
    contenedor.className = `field${campo.anchoCompleto ? ' field-full' : ''}`;

    const valorInicial =
      registro !== null && registro[campo.nombre] !== undefined
        ? registro[campo.nombre]
        : campo.valorDefecto !== undefined
          ? campo.valorDefecto
          : '';

    if (campo.tipo === 'checkbox') {
      const label = document.createElement('label');
      label.className = 'checkbox';
      label.htmlFor = `campo-${campo.nombre}`;

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = `campo-${campo.nombre}`;
      input.name = campo.nombre;
      input.checked = Boolean(valorInicial);

      const span = document.createElement('span');
      span.textContent = campo.etiqueta;

      label.appendChild(input);
      label.appendChild(span);
      contenedor.classList.add('field-full');
      contenedor.appendChild(label);
      camposFormulario.appendChild(contenedor);
      return;
    }

    const label = document.createElement('label');
    label.htmlFor = `campo-${campo.nombre}`;
    label.textContent = `${campo.etiqueta}${campo.requerido ? ' *' : ''}`;
    contenedor.appendChild(label);

    let control;

    if (campo.tipo === 'select' || campo.tipo === 'relacion') {
      control = document.createElement('select');
      const opcionVacia = document.createElement('option');
      opcionVacia.value = '';
      opcionVacia.textContent = 'Selecciona una opción...';
      control.appendChild(opcionVacia);

      if (campo.tipo === 'select') {
        campo.opciones.forEach((opcionTexto) => {
          const option = document.createElement('option');
          option.value = opcionTexto;
          option.textContent = opcionTexto;
          control.appendChild(option);
        });
      } else {
        const listaRelacionada = datosCache[campo.recursoRelacionado] || [];
        listaRelacionada.forEach((item) => {
          const option = document.createElement('option');
          option.value = String(item.id);
          option.textContent = obtenerNombreRelacion(campo.recursoRelacionado, item.id);
          control.appendChild(option);
        });
      }

      const opcionCoincidente = Array.from(control.options).find(
        (opt) => String(opt.value) === String(valorInicial)
      );
      control.value = opcionCoincidente ? opcionCoincidente.value : '';
    } else if (campo.tipo === 'textarea') {
      control = document.createElement('textarea');
      control.placeholder = campo.placeholder || '';
      control.value = valorInicial;
    } else {
      control = document.createElement('input');
      control.type = campo.tipo;
      control.placeholder = campo.placeholder || '';
      if (campo.min !== undefined) control.min = String(campo.min);
      if (campo.max !== undefined) control.max = String(campo.max);
      if (campo.step !== undefined) control.step = String(campo.step);
      control.value = valorInicial;
    }

    control.id = `campo-${campo.nombre}`;
    control.name = campo.nombre;
    if (campo.requerido) {
      control.required = true;
    }

    contenedor.appendChild(control);
    camposFormulario.appendChild(contenedor);
  });
}

function abrirModal(registro = null) {
  const config = RECURSOS_CONFIG[recursoActual];
  registroEditandoId = registro ? String(registro.id) : null;

  tituloModal.textContent = registro
    ? `Editar ${config.singular}`
    : `Nuevo ${config.singular}`;
  btnGuardar.textContent = registro ? 'Actualizar' : 'Guardar';

  mostrarAlertaModal('');
  construirFormulario(registro);
  modalBackdrop.hidden = false;

  const primerCampo = camposFormulario.querySelector('input, select, textarea');
  if (primerCampo) {
    primerCampo.focus();
  }
}

function cerrarModal() {
  modalBackdrop.hidden = true;
  registroEditandoId = null;
  formRecurso.reset();
  mostrarAlertaModal('');
}

function obtenerYValidarDatosFormulario() {
  const config = RECURSOS_CONFIG[recursoActual];
  const payload = {};

  for (const campo of config.campos) {
    const control = document.getElementById(`campo-${campo.nombre}`);
    if (!control) continue;

    if (campo.tipo === 'checkbox') {
      payload[campo.nombre] = control.checked;
      continue;
    }

    const valorCrudo = control.value.trim();

    if (campo.requerido && valorCrudo === '') {
      control.focus();
      return { error: `El campo "${campo.etiqueta}" es obligatorio.` };
    }

    if (campo.validarEmail && !EMAIL_REGEX.test(valorCrudo)) {
      control.focus();
      return { error: `Ingresa un correo electrónico válido en "${campo.etiqueta}".` };
    }

    if (campo.tipo === 'number') {
      const numero = Number(valorCrudo);
      if (Number.isNaN(numero)) {
        control.focus();
        return { error: `El campo "${campo.etiqueta}" debe ser un número válido.` };
      }

      if (campo.nombre === 'nota' && (numero < 0 || numero > 5)) {
        control.focus();
        return { error: 'La nota debe estar entre 0 y 5.' };
      }

      if (campo.nombre !== 'nota' && campo.min !== undefined && numero < campo.min) {
        control.focus();
        return { error: `El campo "${campo.etiqueta}" debe ser mayor o igual a ${campo.min}.` };
      }

      payload[campo.nombre] = numero;
      continue;
    }

    payload[campo.nombre] = valorCrudo;
  }

  return { payload };
}

formRecurso.addEventListener('submit', async (e) => {
  e.preventDefault();
  mostrarAlertaModal('');

  const { payload, error } = obtenerYValidarDatosFormulario();
  if (error) {
    mostrarAlertaModal(error, 'error');
    return;
  }

  btnGuardar.disabled = true;

  try {
    const esEdicion = registroEditandoId !== null;

    if (esEdicion) {
      await api.actualizar(recursoActual, registroEditandoId, payload);
    } else {
      await api.crear(recursoActual, payload);
    }

    cerrarModal();
    await cargarDatosRecurso();
    mostrarAlerta(
      esEdicion
        ? 'Registro actualizado correctamente.'
        : 'Registro creado correctamente.',
      'success'
    );
  } catch (err) {
    mostrarAlertaModal(err.message || 'Ocurrió un error al guardar el registro.', 'error');
  } finally {
    btnGuardar.disabled = false;
  }
});

menuRecursos.addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-recurso]');
  if (!boton) return;

  const nuevoRecurso = boton.dataset.recurso;
  if (!RECURSOS_CONFIG[nuevoRecurso] || nuevoRecurso === recursoActual) return;

  recursoActual = nuevoRecurso;
  filtroBusqueda.value = '';

  menuRecursos.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.recurso === recursoActual);
  });

  cargarDatosRecurso();
});

tablaCuerpo.addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;

  const { accion, id } = boton.dataset;
  const registro = buscarPorId(recursoActual, id);
  if (!registro) return;

  if (accion === 'editar') {
    abrirModal(registro);
    return;
  }

  if (accion === 'eliminar') {
    const config = RECURSOS_CONFIG[recursoActual];
    const confirmado = confirm(
      `¿Estás seguro de eliminar este ${config.singular}? Esta acción no se puede deshacer.`
    );
    if (!confirmado) return;

    try {
      await api.eliminar(recursoActual, registro.id);
      await cargarDatosRecurso();
      mostrarAlerta('Registro eliminado correctamente.', 'success');
    } catch (err) {
      mostrarAlerta(err.message || 'No se pudo eliminar el registro.', 'error');
    }
  }
});

filtroBusqueda.addEventListener('input', renderizarTabla);
btnNuevo.addEventListener('click', () => abrirModal(null));
btnCerrarModal.addEventListener('click', cerrarModal);
btnCancelarModal.addEventListener('click', cerrarModal);

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) {
    cerrarModal();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalBackdrop.hidden) {
    cerrarModal();
  }
});

cargarDatosRecurso();
