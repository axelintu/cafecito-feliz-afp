import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import authMiddleware from './authMiddleware.js';

const SECRET = 'test-secret';
const PAYLOAD = {
	userId: 'user-1',
	firstName: 'Ana',
	lastName: 'López',
	role: 'Seller',
};

const MISSING = {
	error: 'Authentication required',
	message: 'Missing authorization token',
};
const INVALID = {
	error: 'Invalid token',
	message: 'Token is malformed or expired',
};

// Runs the middleware with a fake req, res and next, and returns what it did.
// jwt.verify calls its callback synchronously when the secret is a string, so
// by the time authMiddleware returns it has either answered or called next.
// If it throws, the error reaches the test and the test fails.
const run = (authorization) => {
	const headers = authorization === undefined ? {} : { authorization };
	const result = {
		req: { headers },
		status: null,
		body: null,
		jsonCalls: 0,
		nextCalls: 0,
	};
	const res = {
		status(code) {
			result.status = code;
			return this;
		},
		json(body) {
			result.body = body;
			result.jsonCalls += 1;
			return this;
		},
	};
	authMiddleware(result.req, res, () => {
		result.nextCalls += 1;
	});
	return result;
};

const assertRejected = (result, body) => {
	assert.equal(result.status, 401);
	assert.deepEqual(result.body, body);
	assert.equal(result.jsonCalls, 1);
	assert.equal(result.nextCalls, 0);
	assert.equal(result.req.user, undefined);
};

describe('authMiddleware', () => {
	let originalSecret;

	before(() => {
		originalSecret = process.env.JWT_SECRET;
		process.env.JWT_SECRET = SECRET;
	});

	after(() => {
		process.env.JWT_SECRET = originalSecret;
	});

	describe('401 Authentication required', () => {
		test('without Authorization header', () => {
			assertRejected(run(), MISSING);
		});

		test('with an empty header', () => {
			assertRejected(run(''), MISSING);
		});

		test('with "Bearer" and no token', () => {
			assertRejected(run('Bearer'), MISSING);
		});

		test('with "Bearer " and no token', () => {
			assertRejected(run('Bearer '), MISSING);
		});

		test('with another scheme', () => {
			const token = jwt.sign(PAYLOAD, SECRET);
			assertRejected(run(`Basic ${token}`), MISSING);
		});
	});

	describe('401 Invalid token', () => {
		test('with a malformed token', () => {
			assertRejected(run('Bearer abc'), INVALID);
		});

		test('with an expired token', () => {
			const exp = Math.floor(Date.now() / 1000) - 60;
			const token = jwt.sign({ ...PAYLOAD, exp }, SECRET);
			assertRejected(run(`Bearer ${token}`), INVALID);
		});

		test('with a token signed with another secret', () => {
			const token = jwt.sign(PAYLOAD, 'other-secret');
			assertRejected(run(`Bearer ${token}`), INVALID);
		});
	});

	describe('valid token', () => {
		test('calls next once and puts the payload in req.user', () => {
			const token = jwt.sign(PAYLOAD, SECRET, { expiresIn: '5m' });
			const result = run(`Bearer ${token}`);

			assert.equal(result.nextCalls, 1);
			assert.equal(result.jsonCalls, 0);
			assert.equal(result.status, null);

			// jwt.sign adds iat and exp; the rest must be the payload as is
			const { iat, exp, ...claims } = result.req.user;
			assert.deepEqual(claims, PAYLOAD);
			assert.ok(exp > iat);
			assert.equal(result.req.userId, PAYLOAD.userId);
		});
	});
});
