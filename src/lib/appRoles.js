export const ROLE_STUDENT = 'student';
export const ROLE_ADMIN = 'admin';

export function roleLabel(role) {
  if (role === ROLE_STUDENT) return 'ESTUDIANTE';
  if (role === ROLE_ADMIN) return 'ADMIN';
  return String(role ?? '').toUpperCase();
}

export function registrationRoleLabel(role) {
  if (role === ROLE_STUDENT) return 'Estudiante';
  if (role === ROLE_ADMIN) return 'Admin';
  return String(role ?? '');
}
