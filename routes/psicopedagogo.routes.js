// backend/routes/psicopedagogo.routes.js

const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/auth.middleware");

const {
  getMisCursos,
  getEstudiantesDeMiCurso,
  asignarCurso,
  getPsicopedagogosConCarga,
  getCursosPsicopedagogo,
  eliminarAsignacion,
  getMiEstudiante,
  getMisEstudiantes,
  getExpedienteCompleto
} = require("../controllers/psicopedagogo.controller");


// RUTAS DEL PSICOPEDAGOGO AUTENTICADO

// Cursos que tiene asignados el psicopedagogo logueado
router.get("/mis-cursos", verifyToken, getMisCursos);

// Estudiantes de un curso que pertenece al psicopedagogo
router.get("/mis-cursos/:grado_id/:paralelo_id/estudiantes", verifyToken, getEstudiantesDeMiCurso);

// RUTAS DE ADMINISTRACIÓN (rector / DECE admin)

// Asignar cursos a un psicopedagogo
router.post("/asignar-bulk", verifyToken, asignarCurso);

// Ver todos los psicopedagogos con su carga académica
router.get("/", verifyToken, getPsicopedagogosConCarga);

// Ver los cursos de un psicopedagogo específico
router.get("/:id/cursos", verifyToken, getCursosPsicopedagogo);

// Eliminar una asignación de curso
router.delete("/asignacion/:id", verifyToken, eliminarAsignacion);

router.get("/estudiantes/:id", verifyToken, getMiEstudiante);

router.get('/estudiantes/:id/expediente', verifyToken, getExpedienteCompleto);

router.get('/todos-mis-estudiantes', verifyToken, getMisEstudiantes);

module.exports = router;


