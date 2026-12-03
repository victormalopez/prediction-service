const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema({

    // Vector de características recibido (sin normalizar)
    features: {
        type: [Number],
        required: true,
        validate: {
            validator: values =>
                values.length === 7 && values.every(Number.isFinite),
            message: "Expected seven finite numeric features"
        }
    },

    featureCount: {
        type: Number,
        required: true,
        enum: [7]
    },

    // Consumo predicho por el modelo
    prediction: {
        type: Number,
        required: true
    },

    modelVersion: {
        type: String,
        required: true
    },

    latencyMs: {
        type: Number
    },

    // Metadatos enviados por el orquestador
    dataId: { type: String },         // referencia a prepared_samples
    source: { type: String },
    correlationId: { type: String }

}, {
    timestamps: true,
    collection: "predictions"
});

module.exports = mongoose.model("Prediction", predictionSchema);
