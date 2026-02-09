import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface CreateInvitationInput {
	slug: string;
	music: string;
	nama_panggilan_laki: string;
	nama_panggilan_wanita: string;
	alamat_singkat: string;
	tanggal_waktu: string;
	qrcode: string;
	quotes: string;
	laki?: {
		photo: string;
		nama_lengkap: string;
		instagram: string;
		bapak: string;
		ibu: string;
	};
	wanita?: {
		photo: string;
		nama_lengkap: string;
		instagram: string;
		bapak: string;
		ibu: string;
	};
	jalan_acara?: any[];
	gallery?: {
		photos: string[];
		video: string;
	};
	story?: any[];
	pilih_rekening?: any[];
	alamat_kirim_kado?: {
		nama_penerima: string;
		alamat: string;
		no_hp: string;
	};
	comments?: any[];
}

interface CommentInput {
	nama: string;
	pesan: string;
	waktu?: string;
	isApproved?: boolean;
}

// ==================== COMMENTS SERVICES ====================

export const addComment = async (slug: string, comment: CommentInput) => {
	const invitation = await prisma.invitation.findUnique({
		where: { slug },
	});

	if (!invitation) {
		throw new Error("Invitation not found");
	}

	const newComment = await prisma.invitationComment.create({
		data: {
			nama: comment.nama,
			pesan: comment.pesan,
			waktu: comment.waktu || new Date().toISOString().replace("T", " ").substring(0, 19),
			isApproved: comment.isApproved !== undefined ? comment.isApproved : true,
			invitationId: invitation.id,
		},
	});

	return newComment;
};

export const getComments = async (slug: string, approvedOnly: boolean = true) => {
	const invitation = await prisma.invitation.findUnique({
		where: { slug },
		include: {
			comments: {
				where: approvedOnly ? { isApproved: true } : {},
				orderBy: { createdAt: "desc" },
			},
		},
	});

	if (!invitation) {
		throw new Error("Invitation not found");
	}

	return invitation.comments;
};

export const updateComment = async (commentId: string, data: Partial<CommentInput>) => {
	const updatedComment = await prisma.invitationComment.update({
		where: { id: commentId },
		data: {
			...data,
			updatedAt: new Date(),
		},
	});

	return updatedComment;
};

export const deleteComment = async (commentId: string) => {
	await prisma.invitationComment.delete({
		where: { id: commentId },
	});

	return { success: true, message: "Comment deleted" };
};

// ==================== CREATE INVITATION ====================

export const createInvitation = async (slug: string, data: CreateInvitationInput) => {
	console.log("=== CREATE INVITATION SERVICE ===");
	console.log("Data received:", {
		slug: data.slug,
		jalan_acara_length: data.jalan_acara?.length,
		jalan_acara_type: typeof data.jalan_acara,
		jalan_acara: data.jalan_acara,
	});

	try {
		const invitationData: any = {
			slug: data.slug,
			music: data.music || "",
			guestNameM: data.nama_panggilan_laki,
			guestNameF: data.nama_panggilan_wanita,
			shortAddress: data.alamat_singkat || "",
			eventDateString: data.tanggal_waktu || "",
			qrCodeUrl: data.qrcode || "",
			quotes: data.quotes || "",
		};

		if (data.laki) {
			invitationData.groomName = data.laki.nama_lengkap || "";
			invitationData.groomPhoto = data.laki.photo || "";
			invitationData.groomIg = data.laki.instagram || "";
			invitationData.groomFather = data.laki.bapak || "";
			invitationData.groomMother = data.laki.ibu || "";
		}

		if (data.wanita) {
			invitationData.brideName = data.wanita.nama_lengkap || "";
			invitationData.bridePhoto = data.wanita.photo || "";
			invitationData.brideIg = data.wanita.instagram || "";
			invitationData.brideFather = data.wanita.bapak || "";
			invitationData.brideMother = data.wanita.ibu || "";
		}

		if (data.gallery) {
			invitationData.videoUrl = data.gallery.video || "";
			invitationData.galleryPhotos = Array.isArray(data.gallery.photos) ? data.gallery.photos : [];
		}

		if (data.alamat_kirim_kado) {
			invitationData.giftReceiver = data.alamat_kirim_kado.nama_penerima || "";
			invitationData.giftAddress = data.alamat_kirim_kado.alamat || "";
			invitationData.giftPhone = data.alamat_kirim_kado.no_hp || "";
		}

		if (data.jalan_acara && Array.isArray(data.jalan_acara)) {
			console.log(`Creating ${data.jalan_acara.length} events`);

			invitationData.events = {
				create: data.jalan_acara.map((event, index) => {
					console.log(`Event ${index + 1}:`, event);
					return {
						name: event.name || `Event ${index + 1}`,
						dateString: event.date || "",
						startTime: event.jam_start || "",
						endTime: event.jam_end || "",
						locationName: event.alamat || "",
						mapsLink: event.link_maps || "",
					};
				}),
			};
		} else {
			console.log("No events or jalan_acara is not an array");
			invitationData.events = { create: [] };
		}

		if (data.story && Array.isArray(data.story)) {
			invitationData.stories = {
				create: data.story.map((s) => ({
					title: s.head || "",
					content: s.cerita || "",
					imageUrl: s.pict || "",
				})),
			};
		} else {
			invitationData.stories = { create: [] };
		}

		if (data.pilih_rekening && Array.isArray(data.pilih_rekening)) {
			invitationData.banks = {
				create: data.pilih_rekening.map((bank) => ({
					accountName: bank.nama || "",
					accountNumber: bank.no_rek || "",
					bankName: bank.bankName || "",
				})),
			};
		} else {
			invitationData.banks = { create: [] };
		}

		if (data.comments && Array.isArray(data.comments)) {
			invitationData.comments = {
				create: data.comments.map((comment) => ({
					nama: comment.nama || "",
					pesan: comment.pesan || "",
					waktu: comment.waktu || new Date().toISOString().replace("T", " ").substring(0, 19),
					isApproved: comment.isApproved !== undefined ? comment.isApproved : true,
				})),
			};
		} else {
			invitationData.comments = { create: [] };
		}

		console.log("Final invitation data to save:", JSON.stringify(invitationData, null, 2));

		const newInvitation = await prisma.invitation.create({
			data: invitationData,
			include: {
				events: true,
				stories: true,
				banks: true,
				comments: true,
			},
		});

		console.log("Invitation created successfully:", newInvitation.id);

		return formatResponse(newInvitation);
	} catch (error: any) {
		console.error("Service create error:", error);
		console.error("Error stack:", error.stack);
		throw error;
	}
};

// ==================== GET INVITATION BY SLUG ====================

export const getInvitationBySlug = async (slug: string) => {
	const data = await prisma.invitation.findUnique({
		where: { slug },
		include: {
			events: true,
			stories: true,
			banks: true,
			comments: {
				where: { isApproved: true },
				orderBy: { createdAt: "desc" },
			},
		},
	});

	if (!data) return null;
	return formatResponse(data);
};

// ==================== UPDATE INVITATION ====================

export const updateInvitation = async (slug: string, data: CreateInvitationInput) => {
	const existingInvitation = await prisma.invitation.findUnique({
		where: { slug },
		include: { events: true, stories: true, banks: true, comments: true },
	});

	if (!existingInvitation) {
		throw new Error("Invitation not found");
	}

	const updateData: any = {};

	if (data.music !== undefined) updateData.music = data.music;
	if (data.nama_panggilan_laki !== undefined) updateData.guestNameM = data.nama_panggilan_laki;
	if (data.nama_panggilan_wanita !== undefined) updateData.guestNameF = data.nama_panggilan_wanita;
	if (data.alamat_singkat !== undefined) updateData.shortAddress = data.alamat_singkat;
	if (data.tanggal_waktu !== undefined) updateData.eventDateString = data.tanggal_waktu;
	if (data.qrcode !== undefined) updateData.qrCodeUrl = data.qrcode;
	if (data.quotes !== undefined) updateData.quotes = data.quotes;

	if (data.laki) {
		if (data.laki.photo !== undefined) updateData.groomPhoto = data.laki.photo;
		if (data.laki.nama_lengkap !== undefined) updateData.groomName = data.laki.nama_lengkap;
		if (data.laki.instagram !== undefined) updateData.groomIg = data.laki.instagram;
		if (data.laki.bapak !== undefined) updateData.groomFather = data.laki.bapak;
		if (data.laki.ibu !== undefined) updateData.groomMother = data.laki.ibu;
	}

	if (data.wanita) {
		if (data.wanita.photo !== undefined) updateData.bridePhoto = data.wanita.photo;
		if (data.wanita.nama_lengkap !== undefined) updateData.brideName = data.wanita.nama_lengkap;
		if (data.wanita.instagram !== undefined) updateData.brideIg = data.wanita.instagram;
		if (data.wanita.bapak !== undefined) updateData.brideFather = data.wanita.bapak;
		if (data.wanita.ibu !== undefined) updateData.brideMother = data.wanita.ibu;
	}

	if (data.gallery) {
		if (data.gallery.photos !== undefined) updateData.galleryPhotos = data.gallery.photos;
		if (data.gallery.video !== undefined) updateData.videoUrl = data.gallery.video;
	}

	if (data.alamat_kirim_kado) {
		if (data.alamat_kirim_kado.nama_penerima !== undefined) updateData.giftReceiver = data.alamat_kirim_kado.nama_penerima;
		if (data.alamat_kirim_kado.alamat !== undefined) updateData.giftAddress = data.alamat_kirim_kado.alamat;
		if (data.alamat_kirim_kado.no_hp !== undefined) updateData.giftPhone = data.alamat_kirim_kado.no_hp;
	}

	const relations: any = {};

	if (data.jalan_acara !== undefined) {
		await prisma.invitationEvent.deleteMany({ where: { invitationId: existingInvitation.id } });
		if (data.jalan_acara.length > 0) {
			relations.events = {
				create: data.jalan_acara.map((event) => ({
					name: event.name || "",
					dateString: event.date || "",
					startTime: event.jam_start || "",
					endTime: event.jam_end || "",
					locationName: event.alamat || "",
					mapsLink: event.link_maps || "",
				})),
			};
		}
	}

	if (data.story !== undefined) {
		await prisma.invitationStory.deleteMany({ where: { invitationId: existingInvitation.id } });
		if (data.story.length > 0) {
			relations.stories = {
				create: data.story.map((s) => ({
					title: s.head || "",
					content: s.cerita || "",
					imageUrl: s.pict || "",
				})),
			};
		}
	}

	if (data.pilih_rekening !== undefined) {
		await prisma.invitationBank.deleteMany({ where: { invitationId: existingInvitation.id } });
		if (data.pilih_rekening.length > 0) {
			relations.banks = {
				create: data.pilih_rekening.map((bank) => ({
					accountName: bank.nama || "",
					accountNumber: bank.no_rek || "",
					bankName: bank.bankName || "",
				})),
			};
		}
	}

	if (data.comments !== undefined) {
		await prisma.invitationComment.deleteMany({ where: { invitationId: existingInvitation.id } });
		if (data.comments.length > 0) {
			relations.comments = {
				create: data.comments.map((comment) => ({
					nama: comment.nama || "",
					pesan: comment.pesan || "",
					waktu: comment.waktu || new Date().toISOString().replace("T", " ").substring(0, 19),
					isApproved: comment.isApproved !== undefined ? comment.isApproved : true,
				})),
			};
		}
	}

	const finalUpdateData = {
		...updateData,
		...relations,
	};

	const updatedInvitation = await prisma.invitation.update({
		where: { slug },
		data: finalUpdateData,
		include: {
			events: true,
			stories: true,
			banks: true,
			comments: true,
		},
	});

	return formatResponse(updatedInvitation);
};

// ==================== FORMAT RESPONSE ====================

function formatResponse(data: any) {
	return {
		status: "success",
		data: {
			music: data.music,
			nama_panggilan_laki: data.guestNameM,
			nama_panggilan_wanita: data.guestNameF,
			alamat_singkat: data.shortAddress,
			tanggal_waktu: data.eventDateString,
			qrcode: data.qrCodeUrl,
			quotes: data.quotes,
			laki: {
				photo: data.groomPhoto,
				nama_lengkap: data.groomName,
				instagram: data.groomIg,
				bapak: data.groomFather,
				ibu: data.groomMother,
			},
			wanita: {
				photo: data.bridePhoto,
				nama_lengkap: data.brideName,
				instagram: data.brideIg,
				bapak: data.brideFather,
				ibu: data.brideMother,
			},
			jalan_acara:
				data.events ?
					data.events.map((e: any) => ({
						name: e.name,
						date: e.dateString,
						jam_start: e.startTime,
						jam_end: e.endTime,
						alamat: e.locationName,
						link_maps: e.mapsLink,
					}))
				:	[],
			gallery: {
				photos: data.galleryPhotos || [],
				video: data.videoUrl || "",
			},
			story:
				data.stories ?
					data.stories.map((s: any) => ({
						pict: s.imageUrl,
						head: s.title,
						cerita: s.content,
					}))
				:	[],
			pilih_rekening:
				data.banks ?
					data.banks.map((b: any) => ({
						nama: b.accountName,
						no_rek: b.accountNumber,
						bankName: b.bankName,
					}))
				:	[],
			alamat_kirim_kado: {
				nama_penerima: data.giftReceiver,
				alamat: data.giftAddress,
				no_hp: data.giftPhone,
			},
			comments:
				data.comments ?
					data.comments.map((c: any) => ({
						id: c.id,
						nama: c.nama,
						pesan: c.pesan,
						waktu: c.waktu,
						isApproved: c.isApproved,
						createdAt: c.createdAt,
						updatedAt: c.updatedAt,
					}))
				:	[],
		},
	};
}
