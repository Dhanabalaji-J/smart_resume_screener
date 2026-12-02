const express = require("express");
const multer = require("multer");
const fs = require("fs");
const { PDFParse } = require("pdf-parse");

const { parseResume } = require("../services/resumeParser");

const router = express.Router();

// Store uploaded files in uploads folder
const upload = multer({
    dest: "uploads/",
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// Upload resume
router.post("/upload", upload.single("resume"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            status: "error",
            message: "Please upload a resume PDF"
        });
    }

    let parser;

    try {
        // Read uploaded PDF
        const dataBuffer = fs.readFileSync(req.file.path);

        // Create PDF parser
        parser = new PDFParse({
            data: dataBuffer
        });

        // Extract text
        const result = await parser.getText();
        const parsedResume = parseResume(result.text);

        return res.json({
            status: "success",
            message: "Resume uploaded and parsed successfully",
            fileName: req.file.originalname,
            extractedText: result.text,
            parsedResume
        });

    } catch (error) {
        console.error("PDF processing error:", error);

        return res.status(500).json({
            status: "error",
            message: "Failed to process resume",
            error: error.message
        });
    } finally {
        // Release parser resources even when extraction or parsing fails.
        if (parser) {
            await parser.destroy().catch(error => {
                console.error("PDF parser cleanup failed:", error.message);
            });
        }

        // Uploaded PDFs are temporary input only; never leave them on disk.
        if (req.file?.path) {
            await fs.promises.unlink(req.file.path).catch(() => {});
        }
    }
});

module.exports = router;
