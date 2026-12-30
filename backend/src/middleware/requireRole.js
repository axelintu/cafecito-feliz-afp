// Goes after authMiddleware, which puts the token's data in req.user.
// 401 means "I don't know who you are"; 403, "I know, and you can't do this".
const requireRole = (role, message) => (req, res, next) => {
	if (req.user?.role !== role) {
		return res.status(403).json({
			error: 'Insufficient permissions',
			message,
		});
	}
	next();
};

export default requireRole;
