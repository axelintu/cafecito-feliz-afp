// Shows a stored phone the way people read it (issue #6, decision 5).
// The API always stores and returns it without format: +524491234567.
// Mexican numbers (+52 and 10 digits):
//   area code of 3 digits → +52 (449) 123 4567
//   area code of 2 digits (Mexico City, Guadalajara, Monterrey)
//                         → +52 (55) 1234 5678
// Anything else (other countries, an email) is returned as is.
const TWO_DIGIT_AREA_CODES = ['55', '56', '33', '81'];
const MEXICAN_PHONE = /^\+52(\d{10})$/;

const formatPhone = (value) => {
	const match = MEXICAN_PHONE.exec(value ?? '');
	if (!match) return value;

	const digits = match[1];
	const groups = TWO_DIGIT_AREA_CODES.includes(digits.slice(0, 2))
		? [digits.slice(0, 2), digits.slice(2, 6), digits.slice(6)]
		: [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)];
	const [areaCode, first, last] = groups;
	return `+52 (${areaCode}) ${first} ${last}`;
};

export { formatPhone };
