const predictionService = require("../services/prediction.service");

// GET /health: el servicio está en funcionamiento
function health(req, res) {
    res.json({
        status: "ok",
        service: "prediction-service"
    });
}

// GET /ready: el modelo está cargado y puede hacer predicciones
function ready(req, res) {
    const modelVersion = predictionService.getModelVersion();

    if (predictionService.isReady()) {
        return res.json({ ready: true, modelVersion });
    }

    res.status(503).json({
        ready: false,
        modelVersion,
        message: "Model is not ready"
    });
}

// GET /features: consultar características
function getFeatures(req, res) {
    res.json({
        features: predictionService.getFeatures()
    });
}

// POST /predictions: procesar petición de predicción
async function predict(req, res) {
    try {
        const { features, meta } = req.body || {};

        const saved = await predictionService.predict(features, meta);

        res.status(201).json({
            predictionId: saved.predictionId,
            prediction: saved.prediction,
            timestamp: saved.timestamp,
            latencyMs: saved.latencyMs
        });

    } catch (error) {
        const status = error.status || 500;
        if (status === 500) console.error(error);
        res.status(status).json({
            error: status === 500
                ? "Error al ejecutar la predicción"
                : error.message
        });
    }
}

module.exports = {
    health,
    ready,
    getFeatures,
    predict
};
