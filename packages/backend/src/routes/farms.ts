// packages/backend/src/routes/farms.ts
import { Router } from 'express';
import { farmController } from '../controllers/farmController';
import { feedbackController } from '../controllers/feedbackController';
import { authenticate } from '../lib/auth';

const router = Router();

router.use(authenticate);

router.post('/', farmController.create);
router.get('/:id', farmController.get);
router.get('/:id/overview', farmController.getOverview);
router.get('/:id/needs', farmController.getNeeds);
router.put('/:id', farmController.update);
router.post('/:id/boundary', farmController.saveBoundary);
router.post('/:id/areas', farmController.saveAreas);
router.post('/:id/features', farmController.saveFeatures);
router.post('/:id/photos', farmController.initiatePhoto);
router.post('/:id/feedback', feedbackController.create);
router.get('/:id/feedback', feedbackController.get);

export const farmsRouter = router;
