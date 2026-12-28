import express from 'express';
import {
  createResource,
  getResources,
  getResource,
  updateResource,
  deleteResource,
  upvoteResource,
  downvoteResource,
  downloadResource,
  getTopResources,
  getRecentResources,
  requestResource,
} from '../controllers/resource.controller.js';
import { protect } from '../middlewares/auth.js';
import { uploadSingle } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { resourceValidation } from '../utils/validators.js';

const router = express.Router();

// Resource data and downloads are only available to authenticated users.
router.get('/', protect, getResources);
router.get('/top', protect, getTopResources);
router.get('/recent', protect, getRecentResources);
router.get('/:slug', protect, getResource);
router.get('/:id/download', protect, downloadResource);

import { authorize } from '../middlewares/roles.js';

// Protected routes
router.post('/', protect, authorize('admin', 'moderator'), uploadSingle, resourceValidation, validate, createResource);
router.put('/:id', protect, updateResource);
router.delete('/:id', protect, deleteResource);
router.post('/:id/upvote', protect, upvoteResource);
router.post('/:id/downvote', protect, downvoteResource);
router.post('/request', protect, requestResource);

export default router;
