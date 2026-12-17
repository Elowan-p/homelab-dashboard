import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	integer: (param) => (/^\d{1,9}$/.test(param) ? Number(param) : undefined)
});
