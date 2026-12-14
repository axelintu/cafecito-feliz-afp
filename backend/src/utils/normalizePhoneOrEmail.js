// Cleans phoneOrEmail before it is validated and saved (issue #6, decision 4).
// A value that starts with "+" is a phone: spaces, hyphens, dots and
// parentheses are removed. Anything else is an email: lowercased.
// It only cleans; whether the result is valid is the validator's job.
const PHONE_SEPARATORS = /[\s\-.()]/g;

const normalizePhoneOrEmail = (value) => {
	if (typeof value !== 'string') return value;
	const trimmed = value.trim();
	if (trimmed.startsWith('+')) {
		return trimmed.replace(PHONE_SEPARATORS, '');
	}
	return trimmed.toLowerCase();
};

export { normalizePhoneOrEmail };
