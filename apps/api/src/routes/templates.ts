import { Router } from 'express';
import {
  listTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from '../controllers/templates.controller.js';

const router = Router();

router.get('/', listTemplates);
router.get('/:id', getTemplate);
router.post('/', createTemplate);
router.patch('/:id', updateTemplate);
router.delete('/:id', deleteTemplate);

export { router as templateRoutes };
