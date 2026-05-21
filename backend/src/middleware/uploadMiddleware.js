const multer = require('multer');

// Configure multer with memory storage to handle file uploads in-memory
const storage = multer.memoryStorage();

// Set up limits (e.g., 10MB maximum file size)
const limits = {
    fileSize: 10 * 1024 * 1024, // 10MB
};

// Filter file uploads (optional - allow any file type for cloud assignment)
const fileFilter = (req, file, cb) => {
    // You can filter file extensions here if needed, e.g.:
    // if (file.mimetype === 'application/pdf' || file.mimetype === 'text/plain') { ... }
    cb(null, true);
};

const upload = multer({
    storage: storage,
    limits: limits,
    fileFilter: fileFilter,
});

module.exports = upload;
