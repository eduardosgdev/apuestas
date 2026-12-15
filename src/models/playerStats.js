import mongoose from "mongoose";


const playerstatsSchema = mongoose.Schema({

    player: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'player',
        required: true
    },

    match: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'match',
        required: true
    },

    // Participación
    minutosjugados: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
        max: 120
    },

    titular: {
        type: Boolean,
        required: true,
        default: false
    },

    // Rendimiento ofensivo
    goles: { type: Number, required: true, default: 0 },
    asistencias: { type: Number, required: true, default: 0 },
    tirostotales: { type: Number, required: true, default: 0 },
    tirospuerta: { type: Number, required: true, default: 0 },

    // Rendimiento disciplinario
    faltascometidaspartido: {
        type: Number,
        required: true,
        default: 0
    },

    faltasrecibidaspartido: {
        type: Number,
        required: true,
        default: 0
    },
    valoracion: {
        type: Number,
        required: true,
        min: 0,
        max: 10
    }

});

playerstatsSchema.index(
    { player: 1, match: 1 },
    { unique: true }
);
const playerStatsModel = mongoose.model('playerstats',playerstatsSchema);
export default playerStatsModel;