import { createExecutionContext } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "../src";

const makeEnv = (supabaseUrl = "https://project.supabase.co"): Env => ({
	CLOUDFLARE_ACCOUNT_ID: "test-account",
	R2_ACCESS_KEY_ID: "test-access-key",
	R2_SECRET_ACCESS_KEY: "test-secret-key",
	SUPABASE_URL: supabaseUrl,
	CORS_ALLOWED_ORIGINS: "http://localhost:5173,http://127.0.0.1:5173",
});

const makeUploadRequest = (body: unknown, headers: HeadersInit = {}) =>
	new Request("http://example.com/api/upload-presigned-url", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Origin: "http://localhost:5173",
			Authorization: "Bearer test-access-token",
			apikey: "test-anon-key",
			...headers,
		},
		body: JSON.stringify(body),
	});

afterEach(() => {
	vi.unstubAllGlobals();
});

const handleRequest = (request: Request, env = makeEnv()) =>
	worker.fetch(request, env, createExecutionContext());

describe("R2 upload Worker", () => {
	it("allows preflight requests from configured origins", async () => {
		const response = await handleRequest(
			new Request("http://example.com/api/upload-presigned-url", {
				method: "OPTIONS",
				headers: { Origin: "http://localhost:5173" },
			}),
		);

		expect(response.status).toBe(204);
		expect(response.headers.get("Access-Control-Allow-Origin")).toBe(
			"http://localhost:5173",
		);
		expect(response.headers.get("Access-Control-Allow-Methods")).toBe(
			"POST, OPTIONS",
		);
		expect(response.headers.get("Access-Control-Allow-Headers")).toContain(
			"Authorization",
		);
		expect(response.headers.get("Access-Control-Allow-Headers")).toContain(
			"Content-Type",
		);
		expect(response.headers.get("Access-Control-Allow-Headers")).toContain(
			"apikey",
		);
	});

	it("rejects requests from origins that are not configured", async () => {
		const response = await handleRequest(
			makeUploadRequest(
				{ filename: "artwork.jpg", contentType: "image/jpeg", fileSize: 1024 },
				{ Origin: "https://untrusted.example" },
			),
		);

		expect(response.status).toBe(403);
		expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
	});

	it("fails closed when the allowed-origin configuration is missing", async () => {
		const response = await handleRequest(
			makeUploadRequest({
				filename: "artwork.jpg",
				contentType: "image/jpeg",
				fileSize: 1024,
			}),
			{ ...makeEnv(), CORS_ALLOWED_ORIGINS: "" },
		);

		expect(response.status).toBe(500);
	});

	it("rejects requests without authentication before contacting Supabase", async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal("fetch", fetchMock);
		const request = makeUploadRequest(
			{ filename: "artwork.jpg", contentType: "image/jpeg", fileSize: 1024 },
			{ Authorization: "", apikey: "" },
		);

		const response = await handleRequest(request);

		expect(response.status).toBe(401);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it.each([
		["invalid", 401],
		["expired", 401],
	])("rejects a %s access token", async (_tokenState, expectedStatus) => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
			new Response(JSON.stringify({ message: "Invalid JWT" }), {
				status: expectedStatus,
			}),
		);
		vi.stubGlobal("fetch", fetchMock);

		const response = await handleRequest(
			makeUploadRequest({
				filename: "artwork.jpg",
				contentType: "image/jpeg",
				fileSize: 1024,
			}),
		);

		expect(response.status).toBe(expectedStatus);
		expect(fetchMock).toHaveBeenCalledWith(
			new URL("https://project.supabase.co/auth/v1/user"),
			expect.objectContaining({
				headers: {
					Authorization: "Bearer test-access-token",
					apikey: "test-anon-key",
				},
			}),
		);
		await expect(response.json()).resolves.toEqual({
			error: "Invalid or expired access token",
		});
	});

	it("fails closed when Supabase token verification cannot connect", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn<typeof fetch>().mockRejectedValue(new Error("network unavailable")),
		);

		const response = await handleRequest(
			makeUploadRequest({
				filename: "artwork.jpg",
				contentType: "image/jpeg",
				fileSize: 1024,
			}),
		);

		expect(response.status).toBe(502);
		await expect(response.json()).resolves.toEqual({
			error: "Unable to verify authentication",
		});
	});

	it("rejects requests when the Supabase URL is not configured", async () => {
		const fetchMock = vi.fn<typeof fetch>();
		vi.stubGlobal("fetch", fetchMock);

		const response = await handleRequest(
			makeUploadRequest({
				filename: "artwork.jpg",
				contentType: "image/jpeg",
				fileSize: 1024,
			}),
			{ ...makeEnv(), SUPABASE_URL: "" },
		);

		expect(response.status).toBe(500);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("rejects declared file sizes above the existing 10 MB limit", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn<typeof fetch>().mockResolvedValue(
				new Response(JSON.stringify({ id: "user-id" }), { status: 200 }),
			),
		);

		const response = await handleRequest(
			makeUploadRequest({
				filename: "artwork.jpg",
				contentType: "image/jpeg",
				fileSize: 10 * 1024 * 1024 + 1,
			}),
		);

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "Invalid image metadata or declared file size exceeds 10 MB",
		});
	});

	it("issues an upload URL scoped to the verified user", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn<typeof fetch>().mockResolvedValue(
				new Response(JSON.stringify({ id: "user-id" }), { status: 200 }),
			),
		);

		const response = await handleRequest(
			makeUploadRequest({
				filename: "artwork.jpg",
				contentType: "image/jpeg",
				fileSize: 1024,
			}),
		);

		expect(response.status).toBe(200);
		const result = await response.json() as {
			presignedUrl: string
			fileKey: string
			bucketName: string
		};
		expect(result.fileKey).toMatch(
			/^users\/user-id\/exhibitions\/[0-9a-f-]{36}$/,
		);
		expect(result.bucketName).toBe("8m-exhibitions");
		const signedUrl = new URL(result.presignedUrl);
		expect(signedUrl.searchParams.get("X-Amz-Expires")).toBe(
			"900",
		);
		expect(signedUrl.searchParams.get("X-Amz-SignedHeaders")).toContain(
			"content-type",
		);
		expect(signedUrl.searchParams.get("X-Amz-SignedHeaders")).toContain(
			"content-length",
		);
	});

	it("rejects CORS preflight requests without an Origin header", async () => {
		const response = await handleRequest(
			new Request("http://example.com/api/upload-presigned-url", {
				method: "OPTIONS",
			}),
		);

		expect(response.status).toBe(400);
	});

	it("returns not found for unsupported routes", async () => {
		const response = await handleRequest(
			new Request("http://example.com/unknown", {
				headers: { Origin: "http://localhost:5173" },
			}),
		);

		expect(response.status).toBe(404);
		expect(response.headers.get("Access-Control-Allow-Origin")).toBe(
			"http://localhost:5173",
		);
		await expect(response.text()).resolves.toBe("Not Found");
	});
});
