const ort = require("onnxruntime-node");
const path = require("path");
const fs = require("fs");
const Prediction = require("../models/prediction.model");

// Rutas de los archivos del modelo
const modelPath = path.join(__dirname, "../../modelo/modelo.onnx");
const normPath = path.join(__dirname, "../../modelo/normalizacion.json");

const MODEL_VERSION = process.env.MODEL_VERSION || "v1.0";

// Cargar parámetros de normalización
const norm = JSON.parse(fs.readFileSync(normPath, "utf8"));

let session = null;

// Inicializar el modelo
async function initModel() {
    session = await ort.InferenceSession.create(modelPath);
    console.log("Modelo ONNX cargado correctamente");
    console.log("Entrada:", session.inputNames, "Salida:", session.outputNames);
}

function isReady() {
    return session !== null;
}

function getModelVersion() {
    return MODEL_VERSION;
}

// Obtener nombres de las características
function getFeatures() {
    return norm.features;
}

function httpError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// 1. Validar las siete características
function validar(features) {
    if (!Array.isArray(features)) {
        throw httpError(400, "features debe ser un array");
    }
    if (features.length !== norm.features.length) {
        throw httpError(400,
            `Se esperan ${norm.features.length} features (${norm.features.join(", ")})`);
    }
    if (!features.every(v => typeof v === "number" && Number.isFinite(v))) {
        throw httpError(400, "Todas las features deben ser números finitos");
    }
}

// Realizar predicción y guardarla en MongoDB
async function predict(features, meta = {}) {
    if (!isReady()) {
        throw httpError(503, "Model is not ready");
    }

    validar(features);

    const inicio = performance.now();

    // 2. Normalizar las entradas con los parámetros del entrenamiento
    const datos = features.map((valor, i) =>
        (valor - norm.mean[i]) / norm.scale[i]
    );

    // 3. Construir tensor de entrada
    const tensor = new ort.Tensor("float32", Float32Array.from(datos), [1, datos.length]);

    // 4. Ejecutar inferencia
    const resultado = await session.run({ [session.inputNames[0]]: tensor });
    const prediction = Number(resultado[session.outputNames[0]].data[0]);

    const latencyMs = Number((performance.now() - inicio).toFixed(2));

    // 5. Guardar el resultado en MongoDB
    const doc = await Prediction.create({
        features,
        featureCount: features.length,
        prediction,
        modelVersion: MODEL_VERSION,
        latencyMs,
        dataId: meta?.dataId,
        source: meta?.source,
        correlationId: meta?.correlationId
    });

    // 6. Devolver la predicción y sus metadatos
    return {
        predictionId: doc._id.toString(),
        prediction,
        timestamp: doc.createdAt.toISOString(),
        latencyMs
    };
}

module.exports = {
    initModel,
    isReady,
    getModelVersion,
    getFeatures,
    predict
};
