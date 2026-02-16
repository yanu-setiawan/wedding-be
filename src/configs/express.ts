import express from "express";
import cors, { CorsOptions } from "cors";
import compression from "compression";
import pinoHttp from "pino-http";
import helmet from "helmet";
import path from "path";
import { logger } from "../utils/logger";
import { respons, HttpStatus } from "../utils/respons";

// --- IMPORTS ROUTES ---
import fileRoutes from "../routes/fileRoutes";
import cmsRoutes from "../routes/cmsRoute";

import { errorHandler, notFoundHandler } from "../middlewares/errorHandler";

export const app = express();

declare module "express-serve-static-core" {
	interface Request {
		user?: any;
	}
}

app.use(
	helmet({
		contentSecurityPolicy: {
			directives: {
				defaultSrc: ["'self'"],
				scriptSrc: ["'self'", "'unsafe-inline'"],
				styleSrc: ["'self'", "'unsafe-inline'"],
				imgSrc: ["'self'", "data:", "blob:", "http:", "https:"], // Tambahkan http dan https
				fontSrc: ["'self'"],
				connectSrc: ["'self'"],
				frameAncestors: ["'none'"],
				baseUri: ["'self'"],
				formAction: ["'self'"],
				objectSrc: ["'none'"],
				scriptSrcAttr: ["'none'"],
				upgradeInsecureRequests: [],
			},
		},
		crossOriginEmbedderPolicy: false, // Nonaktifkan untuk upload file
		crossOriginOpenerPolicy: { policy: "same-origin" },
		crossOriginResourcePolicy: { policy: "cross-origin" }, // Ubah ke cross-origin
		originAgentCluster: true,
		referrerPolicy: { policy: "no-referrer" },
		strictTransportSecurity: {
			maxAge: 63072000,
			includeSubDomains: true,
			preload: true,
		},
		xContentTypeOptions: true,
		xDnsPrefetchControl: { allow: false },
		xDownloadOptions: true,
		xFrameOptions: { action: "deny" },
		xPermittedCrossDomainPolicies: { permittedPolicies: "none" },
	}),
);

app.use((req, res, next) => {
	res.setHeader("X-XSS-Protection", "0");
	res.setHeader(
		"Permissions-Policy",
		"camera=(), geolocation=(), microphone=(), fullscreen=(self), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
	);
	next();
});

const rawOrigins = process.env.ALLOWED_ORIGINS;

// Pastikan pengecekan "*" benar
const allowedOrigins = rawOrigins ? rawOrigins.split(",").map((origin) => origin.trim()) : "*";

const corsOptions: CorsOptions = {
	// Jika allowedOrigins adalah array, gunakan fungsi pengecekan
	origin: (origin, callback) => {
		// Izinkan request tanpa origin (seperti Postman atau mobile apps)
		if (!origin || allowedOrigins === "*") {
			return callback(null, true);
		}

		if (allowedOrigins.indexOf(origin) !== -1) {
			callback(null, true);
		} else {
			console.error(`CORS Blocked for origin: ${origin}`); // Log untuk debug
			callback(new Error("Not allowed by CORS"));
		}
	},
	methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
	preflightContinue: false,
	optionsSuccessStatus: 204,
	credentials: true, 
	allowedHeaders: ["Content-Type", "Authorization", "Accept", "Origin", "X-Requested-With"],
};

app.use(cors(corsOptions));

app.use(cors(corsOptions));
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(compression());

app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));

app.use(pinoHttp({ logger }));

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/", (req, res) => res.redirect("/health"));
app.get("/health", (req, res) => {
	const data = {
		status: "ok",
		timestamp: new Date().toISOString(),
		environment: process.env.NODE_ENV || "development",
	};
	return respons.success("Service is healthy", data, HttpStatus.OK, res, req);
});

app.use("/api/v1/files", fileRoutes);

app.use("/api/v1/invitations", cmsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
