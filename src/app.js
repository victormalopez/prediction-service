const express = require("express");
const predictionRoutes = require("./routes/prediction.routes");

const app = express();

// Middleware para interpretar peticiones JSON
app.use(express.json());

// Registrar rutas
app.use("/", predictionRoutes);

// JSON mal formado en el body -> 400
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "JSON no válido" });
    }
    next(err);
});

module.exports = app;
