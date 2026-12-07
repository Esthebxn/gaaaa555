const express = require('express');
const router = express.Router();

const CAMPOS_TEXTO = [
  'titulo', 'descripcion', 'mision', 'vision', 'valores', 'imagen_url',
  'nombre_empresa', 'slogan', 'email', 'telefono', 'historia', 'equipo'
];
const CAMPOS_IMAGEN = [
  'banner_imagen', 'equipo_imagen', 'historia_imagen', 'mision_imagen', 'vision_imagen'
];
const CAMPOS = [...CAMPOS_TEXTO, ...CAMPOS_IMAGEN];

const INSERT_NOSOTROS = `
  INSERT INTO nosotros (
    titulo, descripcion, mision, vision, valores, imagen_url,
    nombre_empresa, slogan, email, telefono, historia, equipo,
    banner_imagen, equipo_imagen, historia_imagen, mision_imagen, vision_imagen
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;

const UPDATE_NOSOTROS = `
  UPDATE nosotros SET
    titulo = CASE WHEN ? THEN ? ELSE titulo END,
    descripcion = CASE WHEN ? THEN ? ELSE descripcion END,
    mision = CASE WHEN ? THEN ? ELSE mision END,
    vision = CASE WHEN ? THEN ? ELSE vision END,
    valores = CASE WHEN ? THEN ? ELSE valores END,
    imagen_url = CASE WHEN ? THEN ? ELSE imagen_url END,
    nombre_empresa = CASE WHEN ? THEN ? ELSE nombre_empresa END,
    slogan = CASE WHEN ? THEN ? ELSE slogan END,
    email = CASE WHEN ? THEN ? ELSE email END,
    telefono = CASE WHEN ? THEN ? ELSE telefono END,
    historia = CASE WHEN ? THEN ? ELSE historia END,
    equipo = CASE WHEN ? THEN ? ELSE equipo END,
    banner_imagen = CASE WHEN ? THEN ? ELSE banner_imagen END,
    equipo_imagen = CASE WHEN ? THEN ? ELSE equipo_imagen END,
    historia_imagen = CASE WHEN ? THEN ? ELSE historia_imagen END,
    mision_imagen = CASE WHEN ? THEN ? ELSE mision_imagen END,
    vision_imagen = CASE WHEN ? THEN ? ELSE vision_imagen END
  WHERE id = ?
`;

// Crea las columnas de imagen si todavía no existen
const schemaReady = new Promise((resolve) => {
  global.db.query({ sql: 'SHOW COLUMNS FROM nosotros', timeout: 12000 }, (err, cols) => {
    if (err) {
      console.error('No se pudo revisar la tabla nosotros:', err.message);
      return resolve(false);
    }
    const existentes = cols.map((c) => c.Field);
    const faltantes = CAMPOS_IMAGEN.filter((c) => !existentes.includes(c));
    if (faltantes.length === 0) return resolve(true);

    const sql = 'ALTER TABLE nosotros ' + faltantes.map((c) => 'ADD COLUMN ' + c + ' TEXT NULL').join(', ');
    global.db.query({ sql, timeout: 12000 }, (alterErr) => {
      if (alterErr) {
        console.error('No se pudieron crear las columnas de imagen:', alterErr.message);
        return resolve(false);
      } else {
        console.log('Columnas creadas en nosotros: ' + faltantes.join(', '));
        resolve(true);
      }
    });
  });
});

// GET - Obtener información de nosotros
router.get('/', (req, res) => {
  const query = 'SELECT * FROM nosotros ORDER BY id DESC LIMIT 1';

  global.db.query({ sql: query, timeout: 12000 }, (err, results) => {
    if (err) {
      console.error('Error al obtener datos de nosotros:', err);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No se encontró información de nosotros' });
    }

    res.json(results[0]);
  });
});

// GET - Obtener todos los registros de nosotros
router.get('/all', (req, res) => {
  const query = 'SELECT * FROM nosotros ORDER BY created_at DESC';

  global.db.query({ sql: query, timeout: 12000 }, (err, results) => {
    if (err) {
      console.error('Error al obtener todos los datos de nosotros:', err);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    res.json(results);
  });
});

// GET - Obtener nosotros por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const query = 'SELECT * FROM nosotros WHERE id = ?';

  global.db.query({ sql: query, timeout: 12000 }, [id], (err, results) => {
    if (err) {
      console.error('Error al obtener nosotros por ID:', err);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No se encontró el registro' });
    }

    res.json(results[0]);
  });
});

// POST - Crear nuevo registro de nosotros
router.post('/', async (req, res) => {
  if (!(await schemaReady)) {
    return res.status(503).json({ error: 'Nosotros no está disponible temporalmente' });
  }
  if (!req.body.titulo) {
    return res.status(400).json({ error: 'El título es requerido' });
  }

  const campos = CAMPOS.filter((k) => Object.hasOwn(req.body, k));
  if (campos.some((campo) => req.body[campo] !== null && typeof req.body[campo] !== 'string')) {
    return res.status(400).json({ error: 'Los campos de Nosotros deben ser texto o null' });
  }
  const values = CAMPOS.map((campo) => campos.includes(campo) ? req.body[campo] : null);

  global.db.execute({ sql: INSERT_NOSOTROS, timeout: 12000 }, values, (err, result) => {
    if (err) {
      console.error('Error al crear registro de nosotros:', err);
      return res.status(500).json({
        error: 'Error al crear Nosotros'
      });
    }

    res.status(201).json({
      message: 'Registro creado exitosamente',
      id: result.insertId
    });
  });
});

// PUT - Actualizar registro de nosotros (solo los campos enviados)
router.put('/:id', async (req, res) => {
  if (!(await schemaReady)) {
    return res.status(503).json({ error: 'Nosotros no está disponible temporalmente' });
  }
  const { id } = req.params;

  if (!req.body.titulo) {
    return res.status(400).json({ error: 'El título es requerido' });
  }

  const campos = CAMPOS.filter((k) => Object.hasOwn(req.body, k));
  if (campos.some((campo) => req.body[campo] !== null && typeof req.body[campo] !== 'string')) {
    return res.status(400).json({ error: 'Los campos de Nosotros deben ser texto o null' });
  }
  const values = CAMPOS.flatMap((campo) => {
    const enviado = campos.includes(campo);
    return [enviado, enviado ? req.body[campo] : null];
  });
  values.push(id);

  global.db.execute({ sql: UPDATE_NOSOTROS, timeout: 12000 }, values, (err, result) => {
    if (err) {
      console.error('ERROR MYSQL AL ACTUALIZAR NOSOTROS:', {
        codigo: err.code,
        mensaje: err.message,
        detalle: err.sqlMessage,
        estado: err.sqlState
      });

      return res.status(500).json({
        error: 'Error al actualizar Nosotros'
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'No se encontró el registro para actualizar' });
    }

    res.json({ message: 'Registro actualizado exitosamente' });
  });
});

// DELETE - Eliminar registro de nosotros
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const query = 'DELETE FROM nosotros WHERE id = ?';

  global.db.query({ sql: query, timeout: 12000 }, [id], (err, result) => {
    if (err) {
      console.error('Error al eliminar registro de nosotros:', err);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'No se encontró el registro para eliminar' });
    }

    res.json({ message: 'Registro eliminado exitosamente' });
  });
});

module.exports = router;