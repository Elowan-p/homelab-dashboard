import type { SessionUser } from '#lib/server/session.js';

declare global {
	namespace App {
		interface Locals {
			user: SessionUser | null;
			token: string | null;
		}
		interface PageData {
			fetchedAt?: string;
			user?: SessionUser | null;
		}
	}
}
export {};
