import express from "express";
import { createMatch , getTeamMatches,getMatchBetweenTeams,getAllMatches,updateMatchStyles} from "../controllers/matchController.js";
import { authMiddleware } from "../middelwares/authMiddelware.js";

const matchRoutes = express.Router();

matchRoutes.post('/', authMiddleware(true), createMatch);
matchRoutes.put("/styles/:id", authMiddleware(true), updateMatchStyles);
matchRoutes.get('/teammatch/:id', getTeamMatches)
matchRoutes.get('/matchteams', getMatchBetweenTeams)
matchRoutes.get('/all', getAllMatches);

export default matchRoutes;