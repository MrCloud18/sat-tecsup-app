function commonPersonFields(prefix) {
  return [
    { key: `${prefix}.full_name`, label: 'Nombre completo', type: 'text', required: true },
    { key: `${prefix}.dni`, label: 'DNI', type: 'number', required: true, maxLength: 8 },
    { key: `${prefix}.phone`, label: 'Teléfono', type: 'text' },
    { key: `${prefix}.email`, label: 'Correo', type: 'text' },
  ];
}

function commonEventFields() {
  return [
    { key: 'event.date', label: 'Fecha del evento (DD/MM/AAAA)', type: 'text', required: true },
    { key: 'event.time', label: 'Hora aproximada (HH:MM)', type: 'text', required: true },
    { key: 'event.location', label: 'Lugar / área', type: 'text', required: true },
    { key: 'event.address', label: 'Dirección', type: 'text' },
    { key: 'event.description', label: 'Descripción de lo ocurrido', type: 'multiline', required: true },
  ];
}

function employerOrgFields() {
  return [
    { key: 'org.ruc', label: 'RUC', type: 'number', required: true, maxLength: 11 },
    { key: 'org.razon_social', label: 'Razón social', type: 'text', required: true },
    { key: 'org.domicilio_principal', label: 'Domicilio principal', type: 'text' },
    { key: 'org.telefono', label: 'Teléfono', type: 'text' },
    { key: 'org.alto_riesgo', label: 'Actividad de alto riesgo', type: 'boolean' },
  ];
}

function medicalCenterOrgFields() {
  return [
    { key: 'org.nombre', label: 'Nombre del centro', type: 'text', required: true },
    { key: 'org.ruc', label: 'RUC (opcional)', type: 'text' },
    { key: 'org.direccion', label: 'Dirección', type: 'text' },
    { key: 'org.telefono', label: 'Teléfono', type: 'text' },
  ];
}

function correctiveActionsFields() {
  return [
    { key: 'actions.immediate', label: 'Acciones inmediatas', type: 'multiline', required: true },
    { key: 'actions.prevention', label: 'Medidas preventivas', type: 'multiline' },
    { key: 'actions.observations', label: 'Observaciones', type: 'multiline' },
  ];
}

export function reportTypeTitle(reportType) {
  const map = {
    accident_mortal: 'Accidente de Trabajo Mortal',
    incident_peligroso: 'Incidente Peligroso',
    accident_no_mortal: 'Accidente de Trabajo No Mortal',
    enfermedad_ocupacional: 'Enfermedad Ocupacional',
  };
  return map[reportType] ?? String(reportType ?? '');
}

export function getReportSteps({ reportType, roleUsed }) {
  const orgFields = roleUsed === 'employer' ? employerOrgFields() : medicalCenterOrgFields();

  const base = [
    {
      key: 'org',
      title: 'Datos de la entidad',
      fields: orgFields,
    },
    {
      key: 'event',
      title: 'Datos del evento',
      fields: commonEventFields(),
    },
    {
      key: 'people',
      title: 'Personas involucradas',
      fields:
        reportType === 'incident_peligroso'
          ? [
              ...commonPersonFields('reporter'),
              { key: 'people.exposed_count', label: 'Cantidad de expuestos', type: 'number', required: true },
            ]
          : [
              ...commonPersonFields('reporter'),
              ...commonPersonFields('affected'),
              { key: 'affected.job_title', label: 'Cargo / puesto', type: 'text' },
              { key: 'affected.area', label: 'Área', type: 'text' },
            ],
    },
    {
      key: 'actions',
      title: 'Acciones y envío',
      fields: correctiveActionsFields(),
    },
  ];

  if (reportType === 'enfermedad_ocupacional') {
    base.splice(2, 0, {
      key: 'occupational',
      title: 'Datos de salud ocupacional',
      fields: [
        { key: 'occupational.diagnosis', label: 'Diagnóstico presuntivo', type: 'text', required: true },
        { key: 'occupational.symptoms', label: 'Síntomas', type: 'multiline', required: true },
        { key: 'occupational.exposure', label: 'Exposición / agente', type: 'multiline' },
      ],
    });
  }

  return base;
}
