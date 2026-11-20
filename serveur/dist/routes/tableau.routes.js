"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const tableauController = __importStar(require("../controllers/tableau.controller.js"));
const participationController = __importStar(require("../controllers/participation.controller.js"));
const colonneController = __importStar(require("../controllers/colonne.controller.js"));
const verifierConnexionApi_js_1 = __importDefault(require("../middlewares/verifierConnexionApi.js"));
const router = express_1.default.Router();
router.use(verifierConnexionApi_js_1.default);
router.get("/", tableauController.lister);
router.post("/", tableauController.creer);
router.get("/:id", tableauController.lire);
router.delete("/:id", tableauController.supprimer);
router.get("/:id/membres", participationController.lister);
router.post("/:id/membres", participationController.inviter);
router.get("/:id/colonnes", colonneController.lister);
router.post("/:id/colonnes", colonneController.creer);
exports.default = router;
