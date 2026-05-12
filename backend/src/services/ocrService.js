/**
 * OCR Service for extracting text from answer sheets
 * Uses EasyOCR or similar OCR libraries
 */

const fs = require('fs').promises;
const path = require('path');

// For MVP, we'll use a mock OCR service
// In production, integrate EasyOCR (Python) or Tesseract.js
class OCRService {
  constructor() {
    this.engine = process.env.OCR_ENGINE || 'mock'; // 'easyocr', 'tesseract', 'mock'
  }

  /**
   * Extract text from image file
   * @param {string} imagePath - Path to image file
   * @returns {Promise<object>} OCR result with extracted text and confidence
   */
  async extractText(imagePath) {
    try {
      // Check if file exists
      await fs.access(imagePath);

      if (this.engine === 'mock') {
        // Mock OCR for development
        return this.mockOCR(imagePath);
      } else if (this.engine === 'tesseract') {
        return this.tesseractOCR(imagePath);
      } else if (this.engine === 'easyocr') {
        // This would require Python integration
        return this.easyOCR(imagePath);
      }
    } catch (error) {
      console.error('OCR extraction error:', error);
      throw new Error(`Failed to extract text: ${error.message}`);
    }
  }

  /**
   * Mock OCR for development/testing
   * In production, replace with actual OCR
   */
  async mockOCR(imagePath) {
    // Simulate OCR processing
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      extractedText: `[MOCK OCR RESULT]\n\nThis is a simulated OCR result for ${path.basename(imagePath)}.\n\nIn production, this would contain actual extracted text from the answer sheet image.\n\nTo use real OCR:\n1. Install EasyOCR (Python) or Tesseract.js (Node.js)\n2. Update OCR_ENGINE in .env\n3. Update this service to call actual OCR library.\n\nSample extracted answer:\nQ1. What is data structure?\nA1. A data structure is a way of organizing data in computer memory.\n\nQ2. Explain arrays.\nA2. Arrays are linear data structures that store elements in contiguous memory locations.`,
      confidence: 0.75,
      imageQuality: 'good',
      ocrEngine: 'mock',
      processedAt: new Date(),
    };
  }

  /**
   * Tesseract.js OCR (if installed)
   */
  async tesseractOCR(imagePath) {
    // Uncomment when tesseract.js is installed
    /*
    const { createWorker } = require('tesseract.js');
    const worker = await createWorker('eng');
    const { data: { text, confidence } } = await worker.recognize(imagePath);
    await worker.terminate();
    
    return {
      extractedText: text,
      confidence: confidence / 100,
      imageQuality: confidence > 70 ? 'good' : confidence > 50 ? 'fair' : 'poor',
      ocrEngine: 'tesseract',
      processedAt: new Date(),
    };
    */
    return this.mockOCR(imagePath);
  }

  /**
   * EasyOCR via Python integration (if available)
   */
  async easyOCR(imagePath) {
    // This would require Python integration via child_process or API
    // For now, return mock
    return this.mockOCR(imagePath);
  }

  /**
   * Process multiple images (batch processing)
   * @param {string[]} imagePaths - Array of image paths
   * @returns {Promise<Array>} Array of OCR results
   */
  async extractTextBatch(imagePaths) {
    const results = [];
    for (const imagePath of imagePaths) {
      try {
        const result = await this.extractText(imagePath);
        results.push({ imagePath, ...result, success: true });
      } catch (error) {
        results.push({
          imagePath,
          success: false,
          error: error.message,
        });
      }
    }
    return results;
  }

  /**
   * Split extracted text by question numbers
   * @param {string} extractedText - Full OCR text
   * @returns {Array} Array of question-answer pairs
   */
  splitByQuestions(extractedText) {
    // Simple regex to find questions (Q1, Question 1, etc.)
    const questionRegex = /(?:Q|Question)\s*(\d+)[\.\)]\s*(.+?)(?=(?:Q|Question)\s*\d+|$)/gis;
    const matches = [];
    let match;

    while ((match = questionRegex.exec(extractedText)) !== null) {
      matches.push({
        questionNumber: parseInt(match[1]),
        questionText: match[2].trim(),
        answerText: match[2].split(/\n\n|\n{2,}/).slice(1).join('\n').trim(),
      });
    }

    // If no structured format found, split by lines
    if (matches.length === 0) {
      const lines = extractedText.split('\n');
      return lines.map((line, index) => ({
        questionNumber: index + 1,
        questionText: '',
        answerText: line.trim(),
      }));
    }

    return matches;
  }
}

module.exports = new OCRService();
