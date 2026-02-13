const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Acceso denegado. Se requiere autenticación.' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // Aquí viaja el rol: 'ADMINISTRADOR'
        next();
    } catch (error) {
        res.status(401).json({ message: 'Token inválido o expirado.' });
    }
};

// NUEVA FUNCIÓN: El escudo contra usuarios traviesos
const isAdmin = (req, res, next) => {
    // Verificamos el rol que decodificamos en verifyToken
    if (req.user && req.user.rol === 'ADMINISTRADOR') {
        next(); // Es admin, adelante.
    } else {
        res.status(403).json({ message: 'Prohibido: Se requieren permisos de ADMINISTRADOR.' });
    }
};

module.exports = { verifyToken, isAdmin };





