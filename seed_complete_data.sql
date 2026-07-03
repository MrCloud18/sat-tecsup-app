-- SCRIPT COMPLETO PARA POBLAR LA BASE DE DATOS SAT TECSUP CON DATOS DE PRUEBA
-- Ejecuta esto en el SQL Editor de Supabase.

-- Habilitar pgcrypto si no está habilitado
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    v_employer_id UUID := 'a1111111-1111-1111-1111-111111111111';
    v_medical_id UUID := 'b2222222-2222-2222-2222-222222222222';
    v_password_hash TEXT := crypt('password123', gen_salt('bf'));
    v_report_id UUID;
BEGIN
    -- 1. LIMPIEZA
    DELETE FROM auth.users WHERE email IN ('ruc_20123456789_admin@sat.tecsup.local', 'ruc_20987654321_admin@sat.tecsup.local');

    -- 2. CREAR USUARIO EMPLEADOR
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'ruc_20123456789_admin@sat.tecsup.local') THEN
        INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
        VALUES (
            v_employer_id,
            '00000000-0000-0000-0000-000000000000',
            'ruc_20123456789_admin@sat.tecsup.local',
            v_password_hash,
            now(),
            '{"provider":"email","providers":["email"]}',
            '{"full_name":"Empresa de Prueba S.A."}',
            'authenticated',
            'authenticated'
        );

        INSERT INTO public.profiles (id, identifier_type, identifier, full_name)
        VALUES (v_employer_id, 'RUC', '20123456789', 'Empresa de Prueba S.A.');

        INSERT INTO public.user_roles (user_id, role)
        VALUES (v_employer_id, 'employer');

        INSERT INTO public.employer_profiles (user_id, ruc, razon_social, domicilio_principal, departamento, provincia, distrito, telefono, total_trabajadores, tamano_empresa_code, tipo_empresa_code, actividad_economica, alto_riesgo)
        VALUES (
            v_employer_id,
            '20123456789',
            'Empresa de Prueba S.A.',
            'Av. Principal 123',
            'LIMA',
            'LIMA',
            'SAN ISIDRO',
            '987654321',
            50,
            'Mediana Empresa',
            'Privada',
            'Servicios de Ingeniería',
            true
        );
    END IF;

    -- 3. CREAR USUARIO CENTRO MEDICO
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'ruc_20987654321_admin@sat.tecsup.local') THEN
        INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
        VALUES (
            v_medical_id,
            '00000000-0000-0000-0000-000000000000',
            'ruc_20987654321_admin@sat.tecsup.local',
            v_password_hash,
            now(),
            '{"provider":"email","providers":["email"]}',
            '{"full_name":"Clínica de Prueba"}',
            'authenticated',
            'authenticated'
        );

        INSERT INTO public.profiles (id, identifier_type, identifier, full_name)
        VALUES (v_medical_id, 'RUC', '20987654321', 'Clínica de Prueba');

        INSERT INTO public.user_roles (user_id, role)
        VALUES (v_medical_id, 'medical_center');

        INSERT INTO public.medical_center_profiles (user_id, nombre, ruc, telefono, direccion, departamento, provincia, distrito)
        VALUES (
            v_medical_id,
            'Clínica de Prueba',
            '20987654321',
            '01-444-5555',
            'Av. Salud 456',
            'LIMA',
            'LIMA',
            'MIRAFLORES'
        );
    END IF;

    -- 4. POBLAR TABLAS MAESTRAS (Si están vacías)
    IF NOT EXISTS (SELECT 1 FROM public.lookup_items LIMIT 1) THEN
        INSERT INTO public.lookup_items (category, code, label, sort_order) VALUES
        ('tamano_empresa', 'micro', 'Microempresa', 1),
        ('tamano_empresa', 'pequena', 'Pequeña Empresa', 2),
        ('tamano_empresa', 'mediana', 'Mediana Empresa', 3),
        ('tamano_empresa', 'gran', 'Gran Empresa', 4),
        ('tipo_empresa', 'privada', 'Privada', 1),
        ('tipo_empresa', 'publica', 'Pública', 2),
        ('tipo_empresa', 'otro', 'Otro', 3);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.ciiu_rev4 LIMIT 1) THEN
        INSERT INTO public.ciiu_rev4 (code, description) VALUES
        ('7110', 'Actividades de arquitectura e ingeniería y actividades conexas de consultoría técnica'),
        ('4610', 'Venta al por mayor a cambio de una retribución o por contrata'),
        ('8610', 'Actividades de hospitales');
    END IF;

    -- 5. INSERTAR REPORTES DE PRUEBA (EMPLEADOR)
    -- Borrador de Incidente Peligroso
    INSERT INTO public.reports (report_type, status, role_used, created_by, last_step, data)
    VALUES (
        'incident_peligroso',
        'draft',
        'employer',
        v_employer_id,
        3,
        '{
            "presentacion": {"fecha": "20/05/2026"},
            "empleador": {
                "ruc": "20123456789",
                "razon_social": "Empresa de Prueba S.A.",
                "domicilio": "Av. Principal 123",
                "departamento": "LIMA",
                "provincia": "LIMA",
                "distrito": "SAN ISIDRO",
                "telefono": "987654321",
                "tamano_empresa": "Mediana Empresa",
                "total_trabajadores": "50",
                "tipo_empresa": "Privada",
                "ciiu": "7110",
                "alto_riesgo": "SI"
            },
            "incidente": {
                "fecha": "18/05/2026",
                "hora": "10:30",
                "tipo": "Incendio",
                "descripcion": "Pequeño amago de incendio en el área de servidores por cortocircuito.",
                "trabajadores_afectados": "0"
            }
        }'::jsonb
    );

    -- Accidente Mortal Enviado
    INSERT INTO public.reports (report_type, status, role_used, created_by, last_step, data, submitted_at)
    VALUES (
        'accident_mortal',
        'submitted',
        'employer',
        v_employer_id,
        6,
        '{
            "empresa": {
                "ruc": "20123456789",
                "razon_social": "Empresa de Prueba S.A.",
                "domicilio": "Av. Principal 123",
                "departamento": "LIMA",
                "provincia": "LIMA",
                "distrito": "SAN ISIDRO",
                "total_trabajadores": "50"
            },
            "accidente": {
                "fecha": "15/05/2026",
                "hora": "14:20",
                "tipo": "Mortal",
                "descripcion": "Caída de altura durante mantenimiento de fachada.",
                "agente": "Superficie irregular"
            },
            "persona": {
                "tipo_documento": "DNI",
                "numero_documento": "44556677",
                "nombres": "Juan Carlos",
                "apellido_paterno": "Pérez",
                "apellido_materno": "García",
                "sexo": "Masculino",
                "edad": "35",
                "estado_civil": "Casado"
            }
        }'::jsonb,
        now()
    );

    -- 6. INSERTAR REPORTES DE PRUEBA (CENTRO MEDICO)
    -- Accidente No Mortal (Borrador)
    INSERT INTO public.reports (report_type, status, role_used, created_by, last_step, data)
    VALUES (
        'accident_no_mortal',
        'draft',
        'medical_center',
        v_medical_id,
        2,
        '{
            "empresa": {
                "ruc": "20554433221",
                "razon_social": "Constructora Beta",
                "departamento": "LIMA"
            },
            "accidente": {
                "fecha": "19/05/2026",
                "tipo": "Incapacitante",
                "descripcion": "Corte profundo en mano derecha con herramienta eléctrica."
            },
            "persona": {
                "tipo_documento": "DNI",
                "numero_documento": "11223344",
                "nombres": "María",
                "apellido_paterno": "López"
            }
        }'::jsonb
    );

    -- Enfermedad Ocupacional (Enviado)
    INSERT INTO public.reports (report_type, status, role_used, created_by, last_step, data, submitted_at)
    VALUES (
        'enfermedad_ocupacional',
        'submitted',
        'medical_center',
        v_medical_id,
        4,
        '{
            "empleador": {
                "ruc": "20112233445",
                "razon_social": "Minería Oro Puro"
            },
            "trabajador": {
                "tipo_documento": "DNI",
                "numero_documento": "77889900",
                "nombres": "Roberto Sánchez",
                "sexo": "Masculino",
                "edad": "48"
            },
            "enfermedad": {
                "fecha_diagnostico": "10/05/2026",
                "diagnostico": "Hipoacusia inducida por ruido",
                "descripcion": "Pérdida auditiva bilateral por exposición prolongada a ruidos de maquinaria pesada."
            }
        }'::jsonb,
        now()
    );

END $$;
