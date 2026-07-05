function studentFields() {
  return [
    { key: 'student.full_name', label: 'Nombre completo', type: 'text', required: true },
    { key: 'student.email', label: 'Correo', type: 'text', required: true },
    { key: 'student.phone', label: 'Telefono', type: 'text', maxLength: 15 },
    { key: 'student.code', label: 'Codigo de estudiante', type: 'text', maxLength: 20 },
    { key: 'student.career', label: 'Carrera / programa', type: 'text' },
    { key: 'student.cycle', label: 'Ciclo / semestre', type: 'text', maxLength: 20 },
  ];
}

function commonEventFields() {
  return [
    { key: 'event.date', label: 'Fecha del evento', type: 'date', required: true },
    { key: 'event.time', label: 'Hora del evento', type: 'time', required: true },
    { key: 'event.location', label: 'Lugar o ambiente', type: 'text', required: true },
    { key: 'event.address', label: 'Referencia / direccion', type: 'text' },
    { key: 'event.description', label: 'Descripcion de lo ocurrido', type: 'multiline', required: true, maxLength: 600 },
  ];
}

function injuredPersonFields() {
  return [
    { key: 'affected.full_name', label: 'Persona afectada', type: 'text', required: true },
    { key: 'affected.age', label: 'Edad', type: 'number', maxLength: 2 },
    { key: 'affected.program', label: 'Programa / area', type: 'text' },
    { key: 'affected.condition', label: 'Condicion al momento del evento', type: 'text' },
  ];
}

function witnessFields() {
  return [
    { key: 'witness.full_name', label: 'Testigo principal', type: 'text' },
    { key: 'witness.phone', label: 'Telefono del testigo', type: 'text', maxLength: 15 },
    { key: 'witness.statement', label: 'Relato del testigo', type: 'multiline', maxLength: 400 },
  ];
}

function correctiveActionsFields() {
  return [
    { key: 'actions.immediate', label: 'Acciones inmediatas', type: 'multiline', required: true, maxLength: 500 },
    { key: 'actions.prevention', label: 'Medidas preventivas sugeridas', type: 'multiline', maxLength: 500 },
    { key: 'actions.observations', label: 'Observaciones adicionales', type: 'multiline', maxLength: 500 },
  ];
}

function accidentSpecificFields() {
  return [
    { key: 'accident.injury_type', label: 'Tipo de lesion', type: 'text', required: true },
    { key: 'accident.body_part', label: 'Parte del cuerpo afectada', type: 'text' },
    { key: 'accident.transfer_required', label: 'Requirio traslado o apoyo medico', type: 'boolean' },
  ];
}

function incidentSpecificFields() {
  return [
    { key: 'incident.risk_type', label: 'Tipo de riesgo detectado', type: 'text', required: true },
    { key: 'incident.exposed_count', label: 'Personas expuestas', type: 'number', required: true, maxLength: 3 },
    { key: 'incident.potential_consequence', label: 'Consecuencia potencial', type: 'multiline', maxLength: 400 },
  ];
}

export function reportTypeTitle(reportType) {
  const map = {
    accident_mortal: 'Accidente Grave o Mortal',
    incident_peligroso: 'Incidente Peligroso',
    accident_no_mortal: 'Accidente No Mortal',
    enfermedad_ocupacional: 'Afectacion o Enfermedad Asociada',
  };
  return map[reportType] ?? String(reportType ?? '');
}

export function getReportSteps({ reportType, roleUsed }) {
  const base = [
    {
      key: 'student',
      title: 'Datos del estudiante',
      fields: studentFields(),
    },
    {
      key: 'event',
      title: 'Datos del evento',
      fields: commonEventFields(),
    },
    {
      key: 'people',
      title: reportType === 'incident_peligroso' ? 'Personas y riesgo' : 'Persona afectada',
      fields: reportType === 'incident_peligroso' ? [...incidentSpecificFields(), ...witnessFields()] : [...injuredPersonFields(), ...witnessFields()],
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
      title: 'Datos de salud y exposicion',
      fields: [
        { key: 'occupational.diagnosis', label: 'Diagnostico presuntivo', type: 'text', required: true },
        { key: 'occupational.symptoms', label: 'Sintomas', type: 'multiline', required: true, maxLength: 500 },
        { key: 'occupational.exposure', label: 'Exposicion o agente causante', type: 'multiline', maxLength: 500 },
        { key: 'occupational.first_notice_date', label: 'Fecha en que se detecto', type: 'date' },
      ],
    });
  }

  if (reportType === 'accident_mortal' || reportType === 'accident_no_mortal') {
    base.splice(3, 0, {
      key: 'accident',
      title: 'Datos del accidente',
      fields: accidentSpecificFields(),
    });
  }

  return base;
}
