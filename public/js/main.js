let recursoActual = 'programas';
let registroEditandoId = null;
let mostrarPapelera = false;
let solicitudCargaId = 0;
const datosCache = {};

const menuRecursos = document.getElementById('menu-recursos');
const btnMenuMovil = document.getElementById('btn-menu-movil');
const tituloRecurso = document.getElementById('titulo-recurso');
const contadorRegistros = document.getElementById('contador-registros');
const filtroBusqueda = document.getElementById('filtro-busqueda');
const btnPapelera = document.getElementById('btn-papelera');
const btnNuevo = document.getElementById('btn-nuevo');
const btnProbar404 = document.getElementById('btn-probar-404');
const alertaGlobal = document.getElementById('alerta');
const alertaIcono = document.getElementById('alerta-icono');
const alertaTitulo = document.getElementById('alerta-titulo');
const alertaMensaje = document.getElementById('alerta-mensaje');
const btnCerrarAlerta = document.getElementById('btn-cerrar-alerta');

const confirmBackdrop = document.getElementById('confirm-backdrop');
const confirmTitulo = document.getElementById('confirm-titulo');
const confirmMensaje = document.getElementById('confirm-mensaje');
const btnConfirmCancelar = document.getElementById('btn-confirm-cancelar');
const btnConfirmAceptar = document.getElementById('btn-confirm-aceptar');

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

function ocultarAlerta() {
  clearTimeout(alertaTimer);
  alertaGlobal.hidden = true;
}

function mostrarAlerta(mensaje, tipo = 'success') {
  clearTimeout(alertaTimer);
  const esError = tipo === 'error';

  alertaTitulo.textContent = esError ? 'No se pudo completar' : 'Operación exitosa';
  alertaMensaje.textContent = mensaje;
  alertaIcono.innerHTML = esError
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';

  alertaGlobal.className = `toast ${tipo}`;
  alertaGlobal.hidden = false;

  alertaTimer = setTimeout(ocultarAlerta, 4200);
}

if (btnCerrarAlerta) {
  btnCerrarAlerta.addEventListener('click', ocultarAlerta);
}

function pedirConfirmacion({ titulo, mensaje, textoConfirmar = 'Confirmar' }) {
  return new Promise((resolve) => {
    confirmTitulo.textContent = titulo;
    confirmMensaje.textContent = mensaje;
    btnConfirmAceptar.textContent = textoConfirmar;
    confirmBackdrop.hidden = false;
    btnConfirmCancelar.focus();

    function cerrar(aceptado) {
      confirmBackdrop.hidden = true;
      btnConfirmAceptar.removeEventListener('click', alAceptar);
      btnConfirmCancelar.removeEventListener('click', alCancelar);
      confirmBackdrop.removeEventListener('click', alClickFondo);
      document.removeEventListener('keydown', alPresionarEscape);
      resolve(aceptado);
    }

    function alAceptar() {
      cerrar(true);
    }
    function alCancelar() {
      cerrar(false);
    }
    function alClickFondo(e) {
      if (e.target === confirmBackdrop) cerrar(false);
    }
    function alPresionarEscape(e) {
      if (e.key === 'Escape') cerrar(false);
    }

    btnConfirmAceptar.addEventListener('click', alAceptar);
    btnConfirmCancelar.addEventListener('click', alCancelar);
    confirmBackdrop.addEventListener('click', alClickFondo);
    document.addEventListener('keydown', alPresionarEscape);
  });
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

function estaEliminado(registro) {
  return Boolean(registro && registro.deletedAt);
}

function formatearFechaEliminacion(iso) {
  if (!iso) return '-';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return String(iso);
  return fecha.toLocaleString('es-CO', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

async function cargarDatosRecurso(mostrarEstadoHttp = true) {
  const miSolicitud = ++solicitudCargaId;
  const config = RECURSOS_CONFIG[recursoActual];
  tituloRecurso.textContent = config.titulo;
  btnNuevo.textContent = `+ ${config.femenino ? 'Nueva' : 'Nuevo'} ${config.singular}`;
  contadorRegistros.textContent = 'Cargando registros...';
  estadoVacio.hidden = true;

  const recursosACargar = Array.from(new Set([recursoActual, ...(config.relaciones || [])]));

  try {
    let estadoPrincipal = null;
    const resultados = await Promise.all(
      recursosACargar.map(async (recurso) => {
        const { data, status, statusText } = await api.obtenerTodos(recurso);
        if (recurso === recursoActual) {
          estadoPrincipal = { status, statusText };
        }
        return { recurso, datos: Array.isArray(data) ? data : [] };
      })
    );

    if (miSolicitud !== solicitudCargaId) return;

    resultados.forEach(({ recurso, datos }) => {
      datosCache[recurso] = datos;
    });

    renderizarTabla();

    if (mostrarEstadoHttp && estadoPrincipal) {
      mostrarAlerta(
        `Consulta exitosa (${estadoPrincipal.status} ${estadoPrincipal.statusText}): ${config.titulo} ${config.femenino ? 'cargadas' : 'cargados'}.`,
        'success'
      );
    }
  } catch (error) {
    if (miSolicitud !== solicitudCargaId) return;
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
  const activos = registros.filter((registro) => !estaEliminado(registro));
  const eliminados = registros.filter((registro) => estaEliminado(registro));
  const baseRegistros = mostrarPapelera ? eliminados : activos;
  const termino = normalizarTexto(filtroBusqueda.value);

  if (btnPapelera) {
    btnPapelera.textContent = mostrarPapelera
      ? `Ver activos (${activos.length})`
      : `Papelera (${eliminados.length})`;
    btnPapelera.setAttribute('aria-pressed', String(mostrarPapelera));
    btnPapelera.classList.toggle('btn-trash-active', mostrarPapelera);
  }
  btnNuevo.hidden = mostrarPapelera;
  tituloRecurso.textContent = mostrarPapelera
    ? `${config.titulo} (Papelera)`
    : config.titulo;

  const columnasHTML = config.campos
    .map((campo) => `<th>${escaparHTML(campo.etiquetaTabla || campo.etiqueta)}</th>`)
    .join('');
  const columnaEliminadoHTML = mostrarPapelera ? '<th>Eliminado el</th>' : '';

  tablaCabecera.innerHTML = `<tr>${columnasHTML}${columnaEliminadoHTML}<th>Acciones</th></tr>`;

  const filtrados = baseRegistros.filter((registro) => {
    if (!termino) return true;
    return config.campos.some((campo) =>
      normalizarTexto(obtenerValorLegible(campo, registro)).includes(termino)
    );
  });

  contadorRegistros.textContent = mostrarPapelera
    ? `Papelera: mostrando ${filtrados.length} de ${baseRegistros.length} registros eliminados`
    : `Mostrando ${filtrados.length} de ${baseRegistros.length} registros`;

  if (filtrados.length === 0) {
    tablaCuerpo.innerHTML = '';
    if (baseRegistros.length === 0) {
      estadoVacio.textContent = mostrarPapelera
        ? `No hay ${config.titulo.toLowerCase()} en la papelera.`
        : `No hay ${config.titulo.toLowerCase()} registrados todavía.`;
    } else {
      estadoVacio.textContent = 'No se encontraron registros con ese criterio de búsqueda.';
    }
    estadoVacio.hidden = false;
    return;
  }

  estadoVacio.hidden = true;

  tablaCuerpo.innerHTML = filtrados
    .map((registro) => {
      const esNotaBaja =
        recursoActual === 'calificaciones' && Number(registro.nota) < 3.0;

      const celdas = config.campos
        .map((campo) => {
          const etiqueta = escaparHTML(campo.etiquetaTabla || campo.etiqueta);
          const texto = obtenerValorLegible(campo, registro);

          if (campo.nombre === 'estado') {
            const claseBadge = esEstadoPositivo(registro[campo.nombre])
              ? 'badge-active'
              : 'badge-inactive';
            return `<td data-label="${etiqueta}"><span class="badge ${claseBadge}">${escaparHTML(texto)}</span></td>`;
          }

          if (recursoActual === 'calificaciones' && campo.nombre === 'nota' && esNotaBaja) {
            return `<td data-label="${etiqueta}"><span class="badge badge-danger">${escaparHTML(texto)} (Menor a 3.0)</span></td>`;
          }

          if (recursoActual === 'cursos' && campo.nombre === 'descripcion' && texto.length > 55) {
            const textoCorto = `${texto.slice(0, 55).trimEnd()}...`;
            return `
              <td data-label="${etiqueta}" class="td-descripcion">
                <div class="descripcion-colapsable" data-completa="${escaparHTML(texto)}" data-corta="${escaparHTML(textoCorto)}" data-expandida="false">
                  <span class="descripcion-texto">${escaparHTML(textoCorto)}</span>
                  <button type="button" class="btn-link-toggle" data-accion="toggle-descripcion" aria-expanded="false">
                    Ver más
                  </button>
                </div>
              </td>`;
          }

          return `<td data-label="${etiqueta}">${escaparHTML(texto)}</td>`;
        })
        .join('');

      const celdaEliminado = mostrarPapelera
        ? `<td data-label="Eliminado el">${escaparHTML(formatearFechaEliminacion(registro.deletedAt))}</td>`
        : '';

      const idSeguro = escaparHTML(String(registro.id));
      let accionesHTML = '';

      if (mostrarPapelera) {
        accionesHTML = `
          <button type="button" class="btn btn-success btn-sm" data-accion="restaurar" data-id="${idSeguro}">
            Restaurar
          </button>
          <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar-permanente" data-id="${idSeguro}">
            Eliminar definitivo
          </button>
        `;
      } else {
        const botonEstado =
          recursoActual === 'aprendices'
            ? `<button type="button" class="btn btn-secondary btn-sm" data-accion="toggle-estado" data-id="${idSeguro}">
                 ${registro.estado === 'Activo' ? 'Desactivar' : 'Activar'}
               </button>`
            : '';

        accionesHTML = `
          ${botonEstado}
          <button type="button" class="btn btn-secondary btn-sm" data-accion="editar" data-id="${idSeguro}">
            Editar
          </button>
          <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${idSeguro}">
            Eliminar
          </button>
        `;
      }

      return `
        <tr${esNotaBaja ? ' class="row-nota-baja"' : ''}>
          ${celdas}
          ${celdaEliminado}
          <td class="td-actions" data-label="Acciones">
            <div class="table-actions">
              ${accionesHTML}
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
        const listaRelacionada = (datosCache[campo.recursoRelacionado] || []).filter(
          (item) => !estaEliminado(item) || String(item.id) === String(valorInicial)
        );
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
    if (campo.soloNumeros) {
      control.inputMode = 'numeric';
      control.pattern = '[0-9]*';
      control.addEventListener('input', () => {
        const soloDigitos = control.value.replace(/\D+/g, '');
        if (control.value !== soloDigitos) {
          control.value = soloDigitos;
        }
      });
    }
    if (campo.maxLength !== undefined) {
      control.maxLength = campo.maxLength;
      if (campo.tipo === 'number') {
        control.addEventListener('input', () => {
          if (control.value.length > campo.maxLength) {
            control.value = control.value.slice(0, campo.maxLength);
          }
        });
      }
    }
    if (campo.requerido) {
      control.required = true;
    }

    contenedor.appendChild(control);
    if (campo.tipo === 'textarea' && campo.maxLength !== undefined) {
      const contador = document.createElement('small');
      contador.className = 'char-counter';
      const actualizarContador = () => {
        contador.textContent = `${control.value.length} / ${campo.maxLength} caracteres`;
      };
      actualizarContador();
      control.addEventListener('input', actualizarContador);
      contenedor.appendChild(contador);
    }
    camposFormulario.appendChild(contenedor);
  });
}

function abrirModal(registro = null) {
  const config = RECURSOS_CONFIG[recursoActual];
  registroEditandoId = registro ? String(registro.id) : null;

  tituloModal.textContent = registro
    ? `Editar ${config.singular}`
    : `${config.femenino ? 'Nueva' : 'Nuevo'} ${config.singular}`;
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

    if (campo.maxLength !== undefined && valorCrudo.length > campo.maxLength) {
      control.focus();
      return {
        error: `El campo "${campo.etiqueta}" no puede superar los ${campo.maxLength} caracteres.`,
      };
    }

    if (campo.validarEmail && !EMAIL_REGEX.test(valorCrudo)) {
      control.focus();
      return { error: `Ingresa un correo electrónico válido en "${campo.etiqueta}".` };
    }

    if (campo.nombre === 'documento' && !/^\d{5,15}$/.test(valorCrudo)) {
      control.focus();
      return { error: 'El documento debe contener solo números (entre 5 y 15 dígitos).' };
    }

    if (campo.nombre === 'telefono' && !/^\d{7,15}$/.test(valorCrudo)) {
      control.focus();
      return { error: 'El teléfono debe contener solo números (entre 7 y 15 dígitos).' };
    }

    if (campo.nombre === 'fechaNacimiento') {
      const hoy = new Date().toISOString().slice(0, 10);
      if (valorCrudo > hoy) {
        control.focus();
        return { error: 'La fecha de nacimiento no puede ser futura.' };
      }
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

      if (campo.nombre !== 'nota' && campo.max !== undefined && numero > campo.max) {
        control.focus();
        return { error: `El campo "${campo.etiqueta}" debe ser menor o igual a ${campo.max}.` };
      }

      payload[campo.nombre] = numero;
      continue;
    }

    payload[campo.nombre] = valorCrudo;
  }

  const reglasUnicidad = {
    aprendices: { campo: 'documento', mensaje: 'un aprendiz con el documento' },
    instructores: { campo: 'documento', mensaje: 'un instructor con el documento' },
    programas: { campo: 'codigo', mensaje: 'un programa con el código' },
  };

  const reglaUnica = reglasUnicidad[recursoActual];
  if (reglaUnica && payload[reglaUnica.campo]) {
    const valorNormalizado = normalizarTexto(payload[reglaUnica.campo]);
    const duplicado = (datosCache[recursoActual] || []).some(
      (item) =>
        !estaEliminado(item) &&
        normalizarTexto(item[reglaUnica.campo]) === valorNormalizado &&
        String(item.id) !== String(registroEditandoId)
    );

    if (duplicado) {
      const controlUnico = document.getElementById(`campo-${reglaUnica.campo}`);
      if (controlUnico) controlUnico.focus();
      return {
        error: `Ya existe ${reglaUnica.mensaje} "${payload[reglaUnica.campo]}".`,
      };
    }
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
    const resultado = esEdicion
      ? await api.actualizar(recursoActual, registroEditandoId, payload)
      : await api.crear(recursoActual, payload);

    cerrarModal();
    await cargarDatosRecurso(false);
    mostrarAlerta(
      esEdicion
        ? `Registro actualizado correctamente (${resultado.status} ${resultado.statusText}).`
        : `Registro creado correctamente (${resultado.status} ${resultado.statusText}).`,
      'success'
    );
  } catch (err) {
    mostrarAlertaModal(err.message || 'Ocurrió un error al guardar el registro.', 'error');
  } finally {
    btnGuardar.disabled = false;
  }
});

function alternarMenuMovil(forzarEstado) {
  if (!btnMenuMovil || !menuRecursos) return;
  const abrir =
    typeof forzarEstado === 'boolean'
      ? forzarEstado
      : !menuRecursos.classList.contains('is-open');

  menuRecursos.classList.toggle('is-open', abrir);
  btnMenuMovil.setAttribute('aria-expanded', String(abrir));
  btnMenuMovil.setAttribute(
    'aria-label',
    abrir ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'
  );
}

if (btnMenuMovil) {
  btnMenuMovil.addEventListener('click', () => alternarMenuMovil());
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuRecursos?.classList.contains('is-open')) {
    alternarMenuMovil(false);
    btnMenuMovil?.focus();
  }
});

menuRecursos.addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-recurso]');
  if (!boton) return;

  alternarMenuMovil(false);

  const nuevoRecurso = boton.dataset.recurso;
  if (!RECURSOS_CONFIG[nuevoRecurso] || nuevoRecurso === recursoActual) return;

  recursoActual = nuevoRecurso;
  mostrarPapelera = false;
  filtroBusqueda.value = '';

  menuRecursos.querySelectorAll('.nav-btn').forEach((btn) => {
    const esActivo = btn.dataset.recurso === recursoActual;
    btn.classList.toggle('active', esActivo);
    if (esActivo) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  cargarDatosRecurso();
});

const DEPENDENCIAS_ELIMINACION = {
  instructores: [{ recurso: 'cursos', campo: 'instructorId', etiqueta: 'curso(s)' }],
  aprendices: [{ recurso: 'matriculas', campo: 'aprendizId', etiqueta: 'matrícula(s)' }],
  cursos: [{ recurso: 'matriculas', campo: 'cursoId', etiqueta: 'matrícula(s)' }],
  matriculas: [{ recurso: 'calificaciones', campo: 'matriculaId', etiqueta: 'calificación(es)' }],
};

const MENSAJES_ESTADO_PROTEGIDO = {
  programas: (reg) =>
    reg.estado === true
      ? 'No se puede eliminar un programa activo. Desactívalo primero desde Editar.'
      : null,
  aprendices: (reg) =>
    reg.estado === 'Activo'
      ? 'No se puede eliminar un aprendiz activo. Cámbialo a Inactivo primero.'
      : null,
  instructores: (reg) =>
    reg.estado === true
      ? 'No se puede eliminar un instructor activo. Desactívalo primero desde Editar.'
      : null,
  cursos: (reg) =>
    reg.estado === 'Disponible' || reg.estado === 'En curso'
      ? `No se puede eliminar un curso en estado "${reg.estado}". Cámbialo a Inactivo o Finalizado primero.`
      : null,
  matriculas: (reg) =>
    reg.estado === 'Matriculado'
      ? 'No se puede eliminar una matrícula activa (Matriculado). Cámbiala a Retirado o Finalizado primero.'
      : null,
};

async function validarEliminacion(recurso, registro, permanente = false) {
  if (!permanente) {
    const mensajeEstado = MENSAJES_ESTADO_PROTEGIDO[recurso]?.(registro);
    if (mensajeEstado) return mensajeEstado;
  }

  if (recurso === 'calificaciones' && registro.matriculaId !== undefined && registro.matriculaId !== null) {
    const { data } = await api.obtenerTodos('matriculas');
    const matriculas = Array.isArray(data) ? data : [];
    datosCache.matriculas = matriculas;

    const matricula = matriculas.find(
      (item) => String(item.id) === String(registro.matriculaId)
    );
    if (matricula && !estaEliminado(matricula)) {
      if (permanente) {
        return 'No se puede eliminar definitivamente esta calificación mientras su matrícula siga activa.';
      }
      if (matricula.estado !== 'Retirado') {
        return `No se puede eliminar una calificación vinculada a una matrícula en estado "${matricula.estado}".`;
      }
    }
  }

  const dependencias = DEPENDENCIAS_ELIMINACION[recurso] || [];
  for (const dep of dependencias) {
    const { data } = await api.obtenerTodos(dep.recurso);
    const lista = Array.isArray(data) ? data : [];
    datosCache[dep.recurso] = lista;

    const vinculados = lista.filter(
      (item) =>
        String(item[dep.campo]) === String(registro.id) &&
        (permanente || !estaEliminado(item))
    );

    if (vinculados.length > 0) {
      const singular = RECURSOS_CONFIG[recurso]?.singular || 'registro';
      return `No se puede eliminar este ${singular} porque tiene ${vinculados.length} ${dep.etiqueta} asociada(s).`;
    }
  }

  return null;
}

tablaCuerpo.addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;

  const { accion, id } = boton.dataset;

  if (accion === 'toggle-descripcion') {
    const caja = boton.closest('.descripcion-colapsable');
    if (!caja) return;
    const expandida = caja.dataset.expandida === 'true';
    const siguienteEstado = !expandida;
    const textoEl = caja.querySelector('.descripcion-texto');
    if (textoEl) {
      textoEl.textContent = siguienteEstado ? caja.dataset.completa : caja.dataset.corta;
    }
    caja.dataset.expandida = String(siguienteEstado);
    boton.setAttribute('aria-expanded', String(siguienteEstado));
    boton.textContent = siguienteEstado ? 'Ver menos' : 'Ver más';
    return;
  }

  const registro = buscarPorId(recursoActual, id);
  if (!registro) return;

  if (accion === 'editar') {
    abrirModal(registro);
    return;
  }

  if (accion === 'toggle-estado' && recursoActual === 'aprendices') {
    const nuevoEstado = registro.estado === 'Activo' ? 'Inactivo' : 'Activo';
    boton.disabled = true;
    try {
      const resultado = await api.actualizar(recursoActual, registro.id, {
        estado: nuevoEstado,
      });
      await cargarDatosRecurso(false);
      mostrarAlerta(
        `Estado del aprendiz actualizado a "${nuevoEstado}" (${resultado.status} ${resultado.statusText}).`,
        'success'
      );
    } catch (err) {
      mostrarAlerta(err.message || 'No se pudo actualizar el estado.', 'error');
    } finally {
      boton.disabled = false;
    }
    return;
  }

  if (accion === 'eliminar') {
    const config = RECURSOS_CONFIG[recursoActual];
    const demostrativo = config.femenino ? 'esta' : 'este';
    boton.disabled = true;

    try {
      const motivoBloqueo = await validarEliminacion(recursoActual, registro, false);
      if (motivoBloqueo) {
        mostrarAlerta(motivoBloqueo, 'error');
        return;
      }

      const confirmado = await pedirConfirmacion({
        titulo: 'Mover a papelera',
        mensaje: `¿Estás seguro de mover ${demostrativo} ${config.singular} a la papelera? Podrás restaurarlo después.`,
        textoConfirmar: 'Mover a papelera',
      });
      if (!confirmado) return;

      const resultado = await api.eliminar(recursoActual, registro.id);
      await cargarDatosRecurso(false);
      mostrarAlerta(
        `Registro movido a la papelera (${resultado.status} ${resultado.statusText}).`,
        'success'
      );
    } catch (err) {
      mostrarAlerta(err.message || 'No se pudo mover el registro a la papelera.', 'error');
    } finally {
      boton.disabled = false;
    }
    return;
  }

  if (accion === 'restaurar') {
    try {
      const resultado = await api.restaurar(recursoActual, registro.id);
      await cargarDatosRecurso(false);
      mostrarAlerta(
        `Registro restaurado correctamente (${resultado.status} ${resultado.statusText}).`,
        'success'
      );
    } catch (err) {
      mostrarAlerta(err.message || 'No se pudo restaurar el registro.', 'error');
    }
    return;
  }

  if (accion === 'eliminar-permanente') {
    const config = RECURSOS_CONFIG[recursoActual];
    const demostrativo = config.femenino ? 'esta' : 'este';
    boton.disabled = true;

    try {
      const motivoBloqueo = await validarEliminacion(recursoActual, registro, true);
      if (motivoBloqueo) {
        mostrarAlerta(motivoBloqueo, 'error');
        return;
      }

      const confirmado = await pedirConfirmacion({
        titulo: 'Eliminar permanentemente',
        mensaje: `¿Estás seguro de eliminar permanentemente ${demostrativo} ${config.singular}? Esta acción no se puede deshacer.`,
        textoConfirmar: 'Eliminar definitivo',
      });
      if (!confirmado) return;

      const resultado = await api.eliminarPermanente(recursoActual, registro.id);
      await cargarDatosRecurso(false);
      mostrarAlerta(
        `Registro eliminado permanentemente (${resultado.status} ${resultado.statusText}).`,
        'success'
      );
    } catch (err) {
      mostrarAlerta(err.message || 'No se pudo eliminar permanentemente el registro.', 'error');
    } finally {
      boton.disabled = false;
    }
  }
});

filtroBusqueda.addEventListener('input', renderizarTabla);
if (btnPapelera) {
  btnPapelera.addEventListener('click', () => {
    mostrarPapelera = !mostrarPapelera;
    renderizarTabla();
  });
}
btnNuevo.addEventListener('click', () => abrirModal(null));
if (btnProbar404) {
  btnProbar404.addEventListener('click', async () => {
    try {
      await api.obtenerPorId(recursoActual, 'id-inexistente-404');
    } catch (err) {
      const codigo = err.status ? `${err.status} ${err.statusText || 'Not Found'}`.trim() : 'Error';
      mostrarAlerta(
        `Prueba controlada (${codigo}): el recurso solicitado no existe en el servidor.`,
        'error'
      );
    }
  });
}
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
