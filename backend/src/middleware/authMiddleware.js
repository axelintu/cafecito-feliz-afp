import jwt from 'jsonwebtoken';

const authMiddleware = (req, res, next) => {
	const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
	if (scheme !== 'Bearer' || !token) {
		return res.status(401).json({
			error: 'Authentication required',
			message: 'Missing authorization token',
		});
	}
	jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
		if (err) {
			return res.status(401).json({
				error: 'Invalid token',
				message: 'Token is malformed or expired',
			});
		}

		req.user = decoded; // { userId, firstName, lastName, role }
		req.userId = decoded.userId;
		next();
	});
};

export default authMiddleware;
