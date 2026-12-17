import { redirect } from '@sveltejs/kit';
import { clearSessionCookie, LOGIN_PATH } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies }) => {
	clearSessionCookie(cookies);
	redirect(303, LOGIN_PATH);
};
