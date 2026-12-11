import express from 'express';
import multer from 'multer';
import authMiddleware from '../middleware/authMiddleware.js';
import { getLatestVersion, publishVersion, listVersions, updateVersion, deleteVersion } from '../controllers/AppVersionController.js';

const appVersionRouter = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB
});

appVersionRouter.get('/apigetlatestversion', getLatestVersion);
appVersionRouter.post('/apipublishversion', authMiddleware(['Admin']), upload.single('apk'), publishVersion);
appVersionRouter.get('/apilistversions', authMiddleware(['Admin']), listVersions);
appVersionRouter.put('/apiupdateversion/:id', authMiddleware(['Admin']), updateVersion);
appVersionRouter.delete('/apideleteversion/:id', authMiddleware(['Admin']), deleteVersion);

export default appVersionRouter;