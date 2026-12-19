
import mongoose from "mongoose";
import matchModel from "../models/matchModel.js";
import teamModel from "../models/teamModels.js";




export const createMatch = async (req, res) => {

    const {
        competicion,
        temporada,
        team1,
        team2,

        golesteam1,
        golesteam2,

        cornersteam1,
        cornersteam2,

        faltasTeam1,
        faltasTeam2,

        jugadoresConFaltasTeam1,
        jugadoresConFaltasTeam2,

        tirosTotalesTeam1,
        tirosTotalesTeam2,

        tirosPuertaTeam1,
        tirosPuertaTeam2,

        estiloofteam1,
        estiloofteam2,
        estilodefteam1,
        estilodefteam2

    } = req.body;


    // ==========================================
    // 1. VALIDACIONES INICIALES
    // ==========================================

    if (
        !mongoose.isValidObjectId(team1) ||
        !mongoose.isValidObjectId(team2) ||
        String(team1) === String(team2)
    ) {
        return res.status(400).json({
            error: "Los IDs de los equipos no son válidos"
        });
    }


    // ==========================================
    // 2. VALIDAR ESTADÍSTICAS DEL PARTIDO
    // ==========================================

    const valoresPartido = [
        golesteam1,
        golesteam2,

        cornersteam1,
        cornersteam2,

        faltasTeam1,
        faltasTeam2,

        jugadoresConFaltasTeam1,
        jugadoresConFaltasTeam2,

        tirosTotalesTeam1,
        tirosTotalesTeam2,

        tirosPuertaTeam1,
        tirosPuertaTeam2
    ];

    if (
        valoresPartido.some(valor =>
            !Number.isFinite(valor) ||
            valor < 0 ||
            !Number.isInteger(valor)
        )
    ) {
        return res.status(400).json({
            error: "Todas las estadísticas deben ser números enteros no negativos"
        });
    }


    // ==========================================
    // 3. VALIDAR NÚMERO DE JUGADORES CON FALTAS
    // ==========================================

    if (
        jugadoresConFaltasTeam1 > 18 ||
        jugadoresConFaltasTeam2 > 18
    ) {
        return res.status(400).json({
            error: "El número de jugadores con faltas no puede superar 18"
        });
    }


    // ==========================================
    // 4. VALIDAR COHERENCIA DE LOS TIROS
    // ==========================================

    if (
        tirosPuertaTeam1 > tirosTotalesTeam1 ||
        tirosPuertaTeam2 > tirosTotalesTeam2
    ) {
        return res.status(400).json({
            error: "Los tiros a puerta no pueden superar los tiros totales"
        });
    }


    // ==========================================
    // 5. INICIAR TRANSACCIÓN
    // ==========================================

    const session = await mongoose.startSession();

    try {

        let resultadoMatch;

        await session.withTransaction(async () => {


            // ==========================================
            // 6. COMPROBAR QUE EXISTEN LOS EQUIPOS
            // ==========================================

            const equipos = await teamModel.find({
                _id: {
                    $in: [team1, team2]
                }
            }).session(session);

            if (equipos.length !== 2) {
                throw new Error("Uno o ambos equipos no existen");
            }


            // ==========================================
            // 7. CREAR EL ENCUENTRO
            // ==========================================

            const [match] = await matchModel.create(
                [{
                    competicion,
                    temporada,

                    team1,
                    team2,

                    golesteam1,
                    golesteam2,

                    cornersteam1,
                    cornersteam2,

                    faltasTeam1,
                    faltasTeam2,

                    jugadoresConFaltasTeam1,
                    jugadoresConFaltasTeam2,

                    tirosTotalesTeam1,
                    tirosTotalesTeam2,

                    tirosPuertaTeam1,
                    tirosPuertaTeam2,

                    estiloofteam1,
                    estiloofteam2,

                    estilodefteam1,
                    estilodefteam2

                }],
                { session }
            );

            resultadoMatch = match;


            // ==========================================
            // 8. DETERMINAR RESULTADO
            // ==========================================

            const ganaTeam1 = golesteam1 > golesteam2;
            const ganaTeam2 = golesteam2 > golesteam1;
            const empate = golesteam1 === golesteam2;


            // ==========================================
            // 9. ACTUALIZAR TEAM1
            // ==========================================

            await teamModel.updateOne(
                {
                    _id: team1
                },
                {
                    $inc: {

                        totalencuentros: 1,

                        golesafavor: golesteam1,
                        golesencontra: golesteam2,

                        cornerscreados: cornersteam1,

                        encuentrosganados: ganaTeam1 ? 1 : 0,
                        encuentrosperdidos: ganaTeam2 ? 1 : 0,
                        encuentrosempatados: empate ? 1 : 0

                    }
                },
                { session }
            );


            // ==========================================
            // 10. ACTUALIZAR TEAM2
            // ==========================================

            await teamModel.updateOne(
                {
                    _id: team2
                },
                {
                    $inc: {

                        totalencuentros: 1,

                        golesafavor: golesteam2,
                        golesencontra: golesteam1,

                        cornerscreados: cornersteam2,

                        encuentrosganados: ganaTeam2 ? 1 : 0,
                        encuentrosperdidos: ganaTeam1 ? 1 : 0,
                        encuentrosempatados: empate ? 1 : 0

                    }
                },
                { session }
            );

        });


        // ==========================================
        // 11. RESPUESTA EXITOSA
        // ==========================================

        return res.status(201).json({

            mensaje: "Encuentro registrado correctamente",

            match: resultadoMatch,

            equiposActualizados: 2

        });


    } catch (error) {

        console.error(
            "ERROR AL CREAR ENCUENTRO:",
            error
        );

        return res.status(500).json({
            error: error.message ||
                "Error al registrar el encuentro"
        });

    } finally {

        await session.endSession();

    }

};

export const updateMatchStyles = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            estiloofteam1,
            estiloofteam2,
            estilodefteam1,
            estilodefteam2
        } = req.body;

        // 1. Validar ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                error: "El ID del encuentro no es válido"
            });
        }

        // 2. Validar estilos ofensivos
        const estilosOfensivos = [
            "juego_interior",
            "juego_directo",
            "juego_exterior",
            "contraataque"
        ];

        if (
            !estilosOfensivos.includes(estiloofteam1) ||
            !estilosOfensivos.includes(estiloofteam2)
        ) {
            return res.status(400).json({
                error: "Los estilos ofensivos no son válidos"
            });
        }

        // 3. Validar estilos defensivos
        const estilosDefensivos = [
            "presion_alta",
            "bloque_medio",
            "bloque_bajo"
        ];

        if (
            !estilosDefensivos.includes(estilodefteam1) ||
            !estilosDefensivos.includes(estilodefteam2)
        ) {
            return res.status(400).json({
                error: "Los estilos defensivos no son válidos"
            });
        }

        // 4. Actualizar estilos
        const matchActualizado = await matchModel.findByIdAndUpdate(
            id,
            {
                $set: {
                    estiloofteam1,
                    estiloofteam2,
                    estilodefteam1,
                    estilodefteam2
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!matchActualizado) {
            return res.status(404).json({
                error: "No se encontró el encuentro"
            });
        }

        return res.status(200).json({
            mensaje: "Estilos tácticos actualizados correctamente",
            match: matchActualizado
        });

    } catch (error) {

        console.error("ERROR AL ACTUALIZAR ESTILOS:", error);

        return res.status(500).json({
            error: error.message ||
                "Error al actualizar los estilos tácticos"
        });

    }

};



export const getTeamMatches = async(req,res) =>{
    try {
        const {id} = req.params;
        const matches = await matchModel.find({
            $or: [
                { team1: id },
                { team2: id }
            ]
        })
        .populate('team1')
        .populate('team2');

        res.status(200).json(matches);

    } catch (error) {
        res.status(500).json({
            message: 'Error al obtener los encuentros',
            error: error.message
        });
    }
}


export const getMatchBetweenTeams = async (req, res) => {

    try {

        const { team1, team2 } = req.body;


        // ==========================================
        // 1. VALIDACIONES INICIALES
        // ==========================================

        if (
            !mongoose.isValidObjectId(team1) ||
            !mongoose.isValidObjectId(team2) ||
            String(team1) === String(team2)
        ) {
            return res.status(400).json({
                error: "Los IDs de los equipos no son válidos"
            });
        }


        // ==========================================
        // 2. BUSCAR ENCUENTROS
        // ==========================================

        const matches = await matchModel.find({

            team1: new mongoose.Types.ObjectId(team1),
            team2: new mongoose.Types.ObjectId(team2)

        })
        .populate('team1')
        .populate('team2')
        .sort({ createdAt: -1 });


        // ==========================================
        // 3. COMPROBAR RESULTADOS
        // ==========================================

        if (matches.length === 0) {
            return res.status(404).json({
                mensaje: "No se encontraron encuentros"
            });
        }


        // ==========================================
        // 4. RESPUESTA EXITOSA
        // ==========================================

        return res.status(200).json({

            mensaje: "Encuentros encontrados correctamente",
            total: matches.length,
            matches

        });


    } catch (error) {

        console.error("ERROR AL BUSCAR ENCUENTROS:", error);

        return res.status(500).json({
            error: error.message || "Error al obtener los encuentros"
        });

    }

};

export const getAllMatches = async (req, res) => {
    try {

        const encuentros = await matchModel.find()
            .populate("team1")
            .populate("team2")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            total: encuentros.length,
            matchs: encuentros
        });

    } catch (error) {
        console.error("ERROR GET ALL MATCHES:", error);

        return res.status(500).json({
            success: false,
            message: "Error al obtener todos los encuentros",
            error: error.message
        });
    }
};
