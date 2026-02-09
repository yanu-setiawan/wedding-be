import crypto from "crypto";

/**
 * Generate random string untuk nama file/ID
 */
export function randomString(length: number = 16): string {
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
	let result = "";
	const timestamp = Date.now().toString(36);

	for (let i = 0; i < length; i++) {
		result += chars.charAt(Math.floor(Math.random() * chars.length));
	}

	return `${timestamp}_${result}`;
}

/**
 * Generate secure random string dengan crypto
 */
export function secureRandomString(length: number = 16): string {
	return crypto
		.randomBytes(Math.ceil(length / 2))
		.toString("hex")
		.slice(0, length);
}

/**
 * Generate unique filename dengan timestamp
 */
export function generateUniqueFilename(originalName?: string): string {
	const now = new Date();
	const timestamp = now.getTime();
	const random = secureRandomString(8);

	if (originalName) {
		const ext = originalName.slice(originalName.lastIndexOf("."));
		return `${timestamp}_${random}${ext}`;
	}

	return `${timestamp}_${random}`;
}

/**
 * Generate ID untuk database/dokumen
 */
export function generateId(prefix?: string): string {
	const timestamp = Date.now().toString(36);
	const random = secureRandomString(8);
	const id = `${timestamp}_${random}`;

	return prefix ? `${prefix}_${id}` : id;
}
