import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhoneOrEmail } from './normalizePhoneOrEmail.js';

describe('normalizePhoneOrEmail', () => {
	describe('phones (start with "+")', () => {
		const cases = [
			['+56 9 8765 4321', '+56987654321'],
			['+52 (449) 123-4567', '+524491234567'],
			['+52.449.123.4567', '+524491234567'],
			['  +54 499 003 980  ', '+54499003980'],
			['+56987654321', '+56987654321'],
		];
		for (const [input, expected] of cases) {
			test(`"${input}" → "${expected}"`, () => {
				assert.equal(normalizePhoneOrEmail(input), expected);
			});
		}

		test('keeps other characters so the validator can reject them', () => {
			assert.equal(normalizePhoneOrEmail('+52 449 abc'), '+52449abc');
		});
	});

	describe('emails (anything else)', () => {
		test('trims and lowercases', () => {
			assert.equal(
				normalizePhoneOrEmail('  MariaGong@Alez.com '),
				'mariagong@alez.com'
			);
		});

		test('does not remove inner spaces or dots', () => {
			assert.equal(
				normalizePhoneOrEmail('maria.gong@alez.com'),
				'maria.gong@alez.com'
			);
		});
	});

	describe('values that are not a valid contact', () => {
		test('a phone without "+" is left as is for the validator', () => {
			assert.equal(normalizePhoneOrEmail('54499003980'), '54499003980');
		});

		test('an empty or blank string becomes ""', () => {
			assert.equal(normalizePhoneOrEmail(''), '');
			assert.equal(normalizePhoneOrEmail('   '), '');
		});

		test('a non-string is returned unchanged instead of throwing', () => {
			assert.equal(normalizePhoneOrEmail(12345), 12345);
			assert.equal(normalizePhoneOrEmail(undefined), undefined);
		});
	});
});
