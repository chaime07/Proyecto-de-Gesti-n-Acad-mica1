const API_BASE_URL =
  window.location.port === '3000'
    ? ''
    : window.location.protocol === 'file:' ||
        (window.location.port && window.location.port !== '8080')
      ? 'http://localhost:8080/api'
      : '/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RECURSOS_CONFIG = {
  programas: {
    titulo: 'Programas',
    singular: 'programa',
    relaciones: [],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', placeholder: 'Ej. Análisis y Desarrollo de Software', requerido: true },
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'text', placeholder: 'Ej. ADSO', requerido: true },
      {
        nombre: 'nivel',
        etiqueta: 'Nivel',
        tipo: 'select',
        opciones: ['Técnico', 'Tecnólogo', 'Especialización'],
        requerido: true,
      },
      { nombre: 'duracion', etiqueta: 'Duración (meses)', tipo: 'number', min: 1, max: 60, placeholder: '24', requerido: true },
      { nombre: 'estado', etiqueta: 'Programa activo', etiquetaTabla: 'Estado', tipo: 'checkbox', valorDefecto: true },
    ],
  },

  aprendices: {
    titulo: 'Aprendices',
    singular: 'aprendiz',
    relaciones: [],
    campos: [
      { nombre: 'documento', etiqueta: 'Documento', tipo: 'text', placeholder: 'Ej. 1001234567', requerido: true },
      { nombre: 'nombres', etiqueta: 'Nombres', tipo: 'text', placeholder: 'Ej. Juan David', requerido: true },
      { nombre: 'apellidos', etiqueta: 'Apellidos', tipo: 'text', placeholder: 'Ej. Pérez López', requerido: true },
      { nombre: 'correo', etiqueta: 'Correo', tipo: 'email', placeholder: 'correo@ejemplo.com', requerido: true, validarEmail: true },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', placeholder: 'Ej. 3001234567', requerido: true },
      { nombre: 'fechaNacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date', requerido: true },
      { nombre: 'ciudad', etiqueta: 'Ciudad', tipo: 'text', placeholder: 'Ej. Neiva', requerido: true },
      {
        nombre: 'estado',
        etiqueta: 'Estado',
        tipo: 'select',
        opciones: ['Activo', 'Inactivo'],
        valorDefecto: 'Activo',
        requerido: true,
      },
    ],
  },

  instructores: {
    titulo: 'Instructores',
    singular: 'instructor',
    relaciones: [],
    campos: [
      { nombre: 'documento', etiqueta: 'Documento', tipo: 'text', placeholder: 'Ej. 12345678', requerido: true },
      { nombre: 'nombres', etiqueta: 'Nombres', tipo: 'text', placeholder: 'Ej. Carlos', requerido: true },
      { nombre: 'apellidos', etiqueta: 'Apellidos', tipo: 'text', placeholder: 'Ej. Ramírez', requerido: true },
      { nombre: 'correo', etiqueta: 'Correo', tipo: 'email', placeholder: 'instructor@ejemplo.com', requerido: true, validarEmail: true },
      { nombre: 'especialidad', etiqueta: 'Especialidad', tipo: 'text', placeholder: 'Ej. Desarrollo de Software', requerido: true },
      { nombre: 'estado', etiqueta: 'Instructor activo', etiquetaTabla: 'Estado', tipo: 'checkbox', valorDefecto: true },
    ],
  },

  cursos: {
    titulo: 'Cursos',
    singular: 'curso',
    relaciones: ['instructores'],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', placeholder: 'Ej. Fundamentos de Java', requerido: true },
      { nombre: 'horas', etiqueta: 'Horas', tipo: 'number', min: 1, max: 1000, placeholder: '60', requerido: true },
      {
        nombre: 'instructorId',
        etiqueta: 'Instructor',
        tipo: 'relacion',
        recursoRelacionado: 'instructores',
        requerido: true,
      },
      {
        nombre: 'estado',
        etiqueta: 'Estado',
        tipo: 'select',
        opciones: ['Disponible', 'En curso', 'Finalizado', 'Inactivo'],
        valorDefecto: 'Disponible',
        requerido: true,
      },
      {
        nombre: 'descripcion',
        etiqueta: 'Descripción',
        tipo: 'textarea',
        placeholder: 'Describe el contenido del curso...',
        requerido: true,
        anchoCompleto: true,
      },
    ],
  },

  matriculas: {
    titulo: 'Matrículas',
    singular: 'matrícula',
    relaciones: ['aprendices', 'cursos'],
    campos: [
      {
        nombre: 'aprendizId',
        etiqueta: 'Aprendiz',
        tipo: 'relacion',
        recursoRelacionado: 'aprendices',
        requerido: true,
      },
      {
        nombre: 'cursoId',
        etiqueta: 'Curso',
        tipo: 'relacion',
        recursoRelacionado: 'cursos',
        requerido: true,
      },
      { nombre: 'fechaMatricula', etiqueta: 'Fecha de matrícula', tipo: 'date', requerido: true },
      {
        nombre: 'estado',
        etiqueta: 'Estado',
        tipo: 'select',
        opciones: ['Matriculado', 'Finalizado', 'Retirado'],
        valorDefecto: 'Matriculado',
        requerido: true,
      },
    ],
  },

  calificaciones: {
    titulo: 'Calificaciones',
    singular: 'calificación',
    relaciones: ['matriculas', 'aprendices', 'cursos'],
    campos: [
      {
        nombre: 'matriculaId',
        etiqueta: 'Matrícula (Aprendiz - Curso)',
        etiquetaTabla: 'Matrícula',
        tipo: 'relacion',
        recursoRelacionado: 'matriculas',
        requerido: true,
      },
      {
        nombre: 'nota',
        etiqueta: 'Nota (0 a 5)',
        etiquetaTabla: 'Nota',
        tipo: 'number',
        min: 0,
        max: 5,
        step: '0.1',
        placeholder: 'Ej. 4.5',
        requerido: true,
      },
      { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
      {
        nombre: 'observacion',
        etiqueta: 'Observación',
        tipo: 'textarea',
        placeholder: 'Comentarios sobre el desempeño...',
        requerido: true,
        anchoCompleto: true,
      },
    ],
  },
};
