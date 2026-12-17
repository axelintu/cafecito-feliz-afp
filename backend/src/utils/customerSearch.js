import { buildSearchRegex } from './searchRegex.js';

// Only what a phone can have: digits, "+" and separators
const PHONE_LIKE = /^[+\d\s\-.()]+$/;
const PHONE_SEPARATORS = /[\s\-.()]/g;

// Mongo filter for GET /api/customers?q=: the text can be part of the name,
// the phone or the email (issue #7, decision 3). Phones are saved without
// separators, so "+56 9 8765" has to lose its spaces to match.
function buildCustomerFilter(searchTerm) {
	if (!searchTerm) return {};

	const digits = searchTerm.replace(PHONE_SEPARATORS, '');
	const contact = PHONE_LIKE.test(searchTerm) && digits
		? digits
		: searchTerm;

	return {
		$or: [
			{ name: buildSearchRegex(searchTerm) },
			{ phoneOrEmail: buildSearchRegex(contact) },
		],
	};
}

export { buildCustomerFilter };
