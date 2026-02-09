import { Router } from "express";
import * as invitationController from "../features/cms/controllers/cmsController";
import { createUploader } from "../middlewares/multerMiddleware";

const router = Router();

const uploadMiddleware = createUploader({
	fields: [
		{ fieldName: "music", type: "single", allowedFormats: ["audio/mpeg", "audio/mp3"], maxSizeInMB: 10 },
		{ fieldName: "groomPhoto", type: "single", allowedFormats: ["image/jpeg", "image/png", "image/jpg"], maxSizeInMB: 2 },
		{ fieldName: "bridePhoto", type: "single", allowedFormats: ["image/jpeg", "image/png", "image/jpg"], maxSizeInMB: 2 },
		{ fieldName: "galleryPhotos", type: "array", maxCount: 10, allowedFormats: ["image/jpeg", "image/png"], maxSizeInMB: 5 },
		{ fieldName: "storyPhotos", type: "array", maxCount: 10, allowedFormats: ["image/jpeg", "image/png"], maxSizeInMB: 5 },
	],
});

router.post("/", uploadMiddleware, invitationController.create);
router.put("/:slug", uploadMiddleware, invitationController.update);
router.get("/:slug", invitationController.getBySlug);

router.post("/:slug/comments", invitationController.addComment);
router.get("/:slug/comments", invitationController.getComments);
router.put("/comments/:commentId", invitationController.updateComment);
router.delete("/comments/:commentId", invitationController.deleteComment);

export default router;
