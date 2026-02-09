import { Request, Response } from "express";
import * as invitationService from "../services/cmsServices";

const parseField = (value: any): any => {
	if (typeof value === "string") {
		try {
			if (value.startsWith("[") || value.startsWith("{")) {
				return JSON.parse(value);
			}
		} catch (error) {
			console.error(`Error parsing field: ${error}`);
		}
	}
	return value;
};

// ==================== CREATE INVITATION ====================

export const create = async (req: Request, res: Response) => {
	try {
		console.log("=== CREATE INVITATION REQUEST ===");
		console.log("Body keys:", Object.keys(req.body || {}));
		console.log("Files keys:", Object.keys(req.files || {}));

		if (!req.body) {
			return res.status(400).json({
				status: 400,
				message: "Request body is missing",
				error: "req.body is undefined",
			});
		}

		const body = req.body;
		const files = (req.files || {}) as any;

		Object.keys(body).forEach((key) => {
			console.log(`  ${key}: ${typeof body[key]} = ${body[key]?.substring(0, 50)}...`);
		});

		const requiredFields = ["slug", "nama_panggilan_laki", "nama_panggilan_wanita"];
		const missingFields = requiredFields.filter((field) => !body[field]);

		if (missingFields.length > 0) {
			console.log("Missing required fields:", missingFields);
			return res.status(400).json({
				status: 400,
				message: "Data tidak lengkap",
				error: `Field yang wajib diisi: ${missingFields.join(", ")}`,
			});
		}

		const getFilePath = (fieldName: string): string | null => {
			if (files[fieldName]) {
				if (Array.isArray(files[fieldName])) {
					return files[fieldName][0]?.path || null;
				}
				return files[fieldName]?.path || null;
			}
			return null;
		};

		const getFilePaths = (fieldName: string): string[] => {
			if (files[fieldName]) {
				const fileArray = Array.isArray(files[fieldName]) ? files[fieldName] : [files[fieldName]];
				return fileArray.map((file: any) => file.path);
			}
			return [];
		};

		const parseJSONField = (value: any, fieldName: string): any[] => {
			if (!value) return [];

			try {
				if (typeof value === "string") {
					const parsed = JSON.parse(value);

					if (Array.isArray(parsed)) {
						return parsed;
					} else if (typeof parsed === "object" && parsed !== null) {
						return [parsed];
					}
				} else if (Array.isArray(value)) {
					return value;
				} else if (typeof value === "object" && value !== null) {
					return [value];
				}
			} catch (error) {
				console.error(`Error parsing ${fieldName}:`, error);
				console.log(`Raw value for ${fieldName}:`, value);
			}

			return [];
		};

		const rawData: any = {
			slug: body.slug,
			nama_panggilan_laki: body.nama_panggilan_laki,
			nama_panggilan_wanita: body.nama_panggilan_wanita,
			alamat_singkat: body.alamat_singkat || "",
			tanggal_waktu: body.tanggal_waktu || "",
			quotes: body.quotes || "",
			qrcode: body.qrcode || "",
			music: body.music || "",
		};

		const musicPath = getFilePath("music");
		if (musicPath) rawData.music = musicPath;

		const groomPhotoPath = getFilePath("groomPhoto");
		rawData.laki = {
			photo: groomPhotoPath || body.laki_photo || "",
			nama_lengkap: body.laki_nama_lengkap || "",
			instagram: body.laki_instagram || "",
			bapak: body.laki_bapak || "",
			ibu: body.laki_ibu || "",
		};

		const bridePhotoPath = getFilePath("bridePhoto");
		rawData.wanita = {
			photo: bridePhotoPath || body.wanita_photo || "",
			nama_lengkap: body.wanita_nama_lengkap || "",
			instagram: body.wanita_instagram || "",
			bapak: body.wanita_bapak || "",
			ibu: body.wanita_ibu || "",
		};

		rawData.jalan_acara = parseJSONField(body.jalan_acara, "jalan_acara");
		console.log("Parsed jalan_acara:", rawData.jalan_acara);

		const galleryPhotoPaths = getFilePaths("galleryPhotos");
		const parsedGalleryPhotos = parseJSONField(body.gallery_photos, "gallery_photos");

		rawData.gallery = {
			photos: galleryPhotoPaths.length > 0 ? galleryPhotoPaths : parsedGalleryPhotos,
			video: body.gallery_video || "",
		};

		rawData.story = parseJSONField(body.story, "story");

		rawData.pilih_rekening = parseJSONField(body.pilih_rekening, "pilih_rekening");

		rawData.alamat_kirim_kado = {
			nama_penerima: body.gift_nama_penerima || "",
			alamat: body.gift_alamat || "",
			no_hp: body.gift_no_hp || "",
		};

		rawData.comments = parseJSONField(body.comments, "comments");

		const storyPhotoPaths = getFilePaths("storyPhotos");
		if (storyPhotoPaths.length > 0 && rawData.story.length > 0) {
			rawData.story = rawData.story.map((story: any, index: number) => ({
				...story,
				pict: storyPhotoPaths[index] || story.pict || "",
			}));
		}

		const result = await invitationService.createInvitation(rawData.slug, rawData);

		res.status(201).json(result);
	} catch (error: any) {
		console.error("Controller error:", error);
		console.error("Error stack:", error.stack);

		if (error.code === "P2002") {
			return res.status(409).json({
				status: 409,
				message: "Slug sudah digunakan!",
				error: "Duplicate slug",
			});
		}

		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message || "Unknown error",
		});
	}
};

// ==================== UPDATE INVITATION ====================

export const update = async (req: Request, res: Response) => {
	try {
		const { slug } = req.params;
		const body = req.body;
		const files = (req.files || {}) as any;

		console.log("=== UPDATE INVITATION REQUEST ===");
		console.log("Slug:", slug);
		console.log("Body keys:", Object.keys(body || {}));

		if (!body) {
			return res.status(400).json({
				status: 400,
				message: "Request body is missing",
			});
		}

		const updateData: any = {};

		if (body.slug !== undefined) updateData.slug = body.slug;
		if (body.nama_panggilan_laki !== undefined) updateData.nama_panggilan_laki = body.nama_panggilan_laki;
		if (body.nama_panggilan_wanita !== undefined) updateData.nama_panggilan_wanita = body.nama_panggilan_wanita;
		if (body.alamat_singkat !== undefined) updateData.alamat_singkat = body.alamat_singkat;
		if (body.tanggal_waktu !== undefined) updateData.tanggal_waktu = body.tanggal_waktu;
		if (body.quotes !== undefined) updateData.quotes = body.quotes;
		if (body.qrcode !== undefined) updateData.qrcode = body.qrcode;
		if (body.music !== undefined) updateData.music = body.music;

		const getFilePath = (fieldName: string): string | null => {
			if (files[fieldName]) {
				if (Array.isArray(files[fieldName])) {
					return files[fieldName][0]?.path || null;
				}
				return files[fieldName]?.path || null;
			}
			return null;
		};

		const musicPath = getFilePath("music");
		if (musicPath) updateData.music = musicPath;

		const groomPhotoPath = getFilePath("groomPhoto");
		if (groomPhotoPath || body.laki_photo !== undefined || body.laki_nama_lengkap !== undefined) {
			updateData.laki = {
				photo: groomPhotoPath || body.laki_photo || "",
				nama_lengkap: body.laki_nama_lengkap || "",
				instagram: body.laki_instagram || "",
				bapak: body.laki_bapak || "",
				ibu: body.laki_ibu || "",
			};
		}

		const bridePhotoPath = getFilePath("bridePhoto");
		if (bridePhotoPath || body.wanita_photo !== undefined || body.wanita_nama_lengkap !== undefined) {
			updateData.wanita = {
				photo: bridePhotoPath || body.wanita_photo || "",
				nama_lengkap: body.wanita_nama_lengkap || "",
				instagram: body.wanita_instagram || "",
				bapak: body.wanita_bapak || "",
				ibu: body.wanita_ibu || "",
			};
		}

		if (body.jalan_acara !== undefined) {
			updateData.jalan_acara = parseField(body.jalan_acara) || [];
		}

		if (body.gallery_photos !== undefined || body.gallery_video !== undefined) {
			updateData.gallery = {
				photos: parseField(body.gallery_photos) || [],
				video: body.gallery_video || "",
			};
		}

		if (body.story !== undefined) {
			updateData.story = parseField(body.story) || [];
		}

		if (body.pilih_rekening !== undefined) {
			updateData.pilih_rekening = parseField(body.pilih_rekening) || [];
		}

		if (body.comments !== undefined) {
			updateData.comments = parseField(body.comments) || [];
		}

		if (body.gift_nama_penerima !== undefined || body.gift_alamat !== undefined || body.gift_no_hp !== undefined) {
			updateData.alamat_kirim_kado = {
				nama_penerima: body.gift_nama_penerima || "",
				alamat: body.gift_alamat || "",
				no_hp: body.gift_no_hp || "",
			};
		}

		const result = await invitationService.updateInvitation(slug, updateData);

		res.status(200).json(result);
	} catch (error: any) {
		console.error("Update error:", error);

		if (error.message === "Invitation not found") {
			return res.status(404).json({
				status: 404,
				message: "Undangan tidak ditemukan",
				error: "Not found",
			});
		}

		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message,
		});
	}
};

// ==================== GET INVITATION BY SLUG ====================

export const getBySlug = async (req: Request, res: Response) => {
	try {
		const { slug } = req.params;
		console.log("=== GET INVITATION ===");
		console.log("Slug:", slug);

		const result = await invitationService.getInvitationBySlug(slug);

		if (!result) {
			return res.status(404).json({
				status: 404,
				message: "Undangan tidak ditemukan",
				error: "Not found",
			});
		}

		res.status(200).json(result);
	} catch (error: any) {
		console.error("Get error:", error);
		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message,
		});
	}
};

// ==================== COMMENTS CONTROLLERS ====================

export const addComment = async (req: Request, res: Response) => {
	try {
		const { slug } = req.params;
		const { nama, pesan, waktu, isApproved } = req.body;

		if (!nama || !pesan) {
			return res.status(400).json({
				status: 400,
				message: "Nama dan pesan harus diisi",
				error: "Validation error",
			});
		}

		const comment = await invitationService.addComment(slug, {
			nama,
			pesan,
			waktu: waktu || new Date().toISOString().replace("T", " ").substring(0, 19),
			isApproved: isApproved !== undefined ? isApproved : true,
		});

		res.status(201).json({
			status: "success",
			message: "Komentar berhasil ditambahkan",
			data: comment,
		});
	} catch (error: any) {
		console.error("Add comment error:", error);

		if (error.message === "Invitation not found") {
			return res.status(404).json({
				status: 404,
				message: "Undangan tidak ditemukan",
				error: "Not found",
			});
		}

		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message,
		});
	}
};

export const getComments = async (req: Request, res: Response) => {
	try {
		const { slug } = req.params;
		const { approved = "true" } = req.query;

		const approvedOnly = approved === "true";

		const comments = await invitationService.getComments(slug, approvedOnly);

		res.status(200).json({
			status: "success",
			data: comments,
		});
	} catch (error: any) {
		console.error("Get comments error:", error);

		if (error.message === "Invitation not found") {
			return res.status(404).json({
				status: 404,
				message: "Undangan tidak ditemukan",
				error: "Not found",
			});
		}

		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message,
		});
	}
};

export const updateComment = async (req: Request, res: Response) => {
	try {
		const { commentId } = req.params;
		const { nama, pesan, waktu, isApproved } = req.body;

		const updatedComment = await invitationService.updateComment(commentId, {
			...(nama && { nama }),
			...(pesan && { pesan }),
			...(waktu && { waktu }),
			...(isApproved !== undefined && { isApproved }),
		});

		res.status(200).json({
			status: "success",
			message: "Komentar berhasil diperbarui",
			data: updatedComment,
		});
	} catch (error: any) {
		console.error("Update comment error:", error);

		if (error.code === "P2025") {
			return res.status(404).json({
				status: 404,
				message: "Komentar tidak ditemukan",
				error: "Not found",
			});
		}

		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message,
		});
	}
};

export const deleteComment = async (req: Request, res: Response) => {
	try {
		const { commentId } = req.params;

		const result = await invitationService.deleteComment(commentId);

		res.status(200).json({
			status: "success",
			message: "Komentar berhasil dihapus",
			data: result,
		});
	} catch (error: any) {
		console.error("Delete comment error:", error);

		if (error.code === "P2025") {
			return res.status(404).json({
				status: 404,
				message: "Komentar tidak ditemukan",
				error: "Not found",
			});
		}

		res.status(500).json({
			status: 500,
			message: "Internal Server Error",
			error: error.message,
		});
	}
};
