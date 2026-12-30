import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import requireRole from './requireRole.js';

const run = (user) => {
	const result = { status: null, body: null, nextCalls: 0 };
	const res = {
		status(code) {
			result.status = code;
			return this;
		},
		json(body) {
			result.body = body;
			return this;
		},
	};
	requireRole('Admin', 'Only admins')({ user }, res, () => {
		result.nextCalls += 1;
	});
	return result;
};

describe('requireRole', () => {
	test('lets the role through', () => {
		assert.deepEqual(run({ role: 'Admin' }),
			{ status: null, body: null, nextCalls: 1 });
	});

	for (const [name, user] of [
		['another role', { role: 'Seller' }],
		['a user without role', {}],
		['no user', undefined],
	]) {
		test(`answers 403 to ${name}`, () => {
			assert.deepEqual(run(user), {
				status: 403,
				body: {
					error: 'Insufficient permissions',
					message: 'Only admins',
				},
				nextCalls: 0,
			});
		});
	}
});
