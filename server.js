require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./src/app");
const predictionService = require("./src/services/prediction.service");

const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/prediction";

async function iniciar() {
    // Arrancamos el servidor HTTP primero: mientras el modelo se carga,
    // GET /ready responderá 503 (tal y como indica el contrato).
    app.listen(PORT, () => {
        console.log(`Servidor en http://localhost:${PORT}`);
    });

    // Conexión con MongoDB (sin buffer: si no hay conexión, guardar falla
    // al momento con 500 en vez de quedarse esperando 10 s)
    mongoose.set("bufferCommands", false);
    mongoose.connect(MONGO_URI)
        .then(() => console.log("Conectado a MongoDB"))
        .catch(error => console.error("Error al conectar con MongoDB:", error.message));

    // Carga del modelo ONNX
    await predictionService.initModel();
}

iniciar().catch(error => {
    console.error("Error al iniciar el servicio:", error);
    process.exit(1);
});
